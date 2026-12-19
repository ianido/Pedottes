import type { Jugador, Nube, Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Lanzamiento, viento, rebotes y detección de impactos. Cada nube conserva su autor. */

import { habilidad } from '../motor/catalogo.ts';
import { guiar, activo } from './eventos.ts';
import { soplar } from '../mundo/clima.ts';
import { Viento, Caida } from '../base/parametros.ts';
import { libre, distancia, visible } from '../mundo/colisiones.ts';
import { poderDe } from './botines.ts';
import { policia } from './equipo.ts';

// El aire acelera la nube lateralmente. Fuera del chorro conserva inercia.

export function desplazar(sesion: SesionJuego, nube: Nube, dt: number) {
  const efecto = habilidad(sesion, nube.poder);
  if (efecto?.area === 'onda') {
    nube.vida -= dt;
    nube.radio = Math.min(nube.legendario ? 300 : 175, (nube.radio ?? 0) + 385 * dt);
    return nube.vida > 0;
  }
  if (nube.chancleta) {
    guiar(sesion, nube, dt);
  }
  const x = nube.x;
  const y = nube.y;
  let fuerza = 0;
  for (const f of sesion.terreno.ventiladores) {
    const x = (nube.x - f.x) * f.dir - 23.4;
    const y = nube.y - f.y;
    if (f.activo && x > 0 && x < f.largo && Math.abs(y) < 33) {
      fuerza += f.dir * Math.cos((Math.PI * y) / 66);
    }
  }
  if (fuerza) {
    nube.vientoUsado = true;
  }
  if (sesion.terreno.mundo?.aire) {
    soplar(sesion, nube, dt);
  } else if (fuerza) {
    nube.viento +=
      (Math.sign(fuerza) * Viento - nube.viento) * (1 - Math.exp(-7 * Math.abs(fuerza) * dt));
  } else {
    nube.viento *= Math.exp(-2.4 * dt);
  }
  const rapidez = nube.rival
    ? 185
    : efecto?.area === 'gigante'
      ? Math.max(0, nube.vida - 3) * 160
      : Caida * (efecto?.factorVelocidad ?? 1);
  nube.x += (nube.u * rapidez + nube.viento) * dt;
  nube.y += (nube.v * rapidez + (nube.vertical || 0)) * dt;
  nube.vida -= dt;
  return (
    nube.vida > 0 && (libre(sesion, nube.x, nube.y, radioNube(nube)) || rebotar(sesion, nube, x, y))
  );
}

export function sonidoDisparo(sesion: SesionJuego, p: Jugador) {
  if (habilidad(sesion, poderDe(sesion, p))?.area === 'onda') {
    sesion.eventos.emitir('eructo');
  } else if (policia(p)) {
    sesion.eventos.emitir('estrella');
  } else {
    sesion.eventos.emitir('pum');
  }
}

export function lanzar(
  sesion: SesionJuego,
  jugador: Jugador,
  direccionX: number,
  direccionY: number,
  adelanto = 0,
) {
  const poder = poderDe(sesion, jugador);
  const efecto = habilidad(sesion, poder);
  for (const angulo of efecto?.angulos ?? [0]) {
    const co = Math.cos(angulo);
    const si = Math.sin(angulo);
    const nube: Nube = {
      traje: jugador.traje,
      turno: jugador.ficha.tiros + 1,
      autor: jugador.numero,
      x: jugador.x,
      y: jugador.y,
      u: direccionX * co - direccionY * si,
      v: direccionX * si + direccionY * co,
      viento: 0,
      vida: 2.5,
    };
    if (adelanto) {
      nube.adelanto = adelanto;
    }
    if (poder) {
      nube.poder = poder;
    }
    if (policia(jugador)) {
      nube.estrella = true;
    }
    if (efecto?.area === 'onda') nube.radio = 0;
    if (efecto?.segundosVuelo) nube.vida = efecto.segundosVuelo;
    if (activo(sesion, 4)) nube.rebotes = 5;
    if (efecto?.rebotes) nube.rebotes = efecto.rebotes;
    sesion.nubes.push(nube);
    jugador.ficha.tiros++;
  }
  sonidoDisparo(sesion, jugador);
}
// Rebote en la cara del obstáculo, sin atravesar el mueble al girar.

function rebotar(sesion: SesionJuego, n: Nube, x: number, y: number) {
  if (!n.rebotes) {
    return false;
  }
  n.rebotes--;
  const horizontal = libre(sesion, n.x, y, radioNube(n));
  const vertical = libre(sesion, x, n.y, radioNube(n));
  if (!horizontal || vertical) {
    n.u = -n.u;
    n.x = x;
    n.viento = 0;
  }
  if (!vertical || horizontal) {
    n.v = -n.v;
    n.y = y;
  }
  sesion.eventos.emitir('rebote');
  return true;
}

const escalaNube = 0.8;
const radioNube = (n: Nube) => (n.estrella ? 10 : 10 * escalaNube);

export function puedeAlcanzar(
  sesion: SesionJuego,
  n: Nube,
  q: Posicion,
  lugar: Posicion | undefined,
  radio: number,
) {
  if (!lugar) {
    return false;
  }
  if (habilidad(sesion, n.poder)?.area) {
    const alcance =
      habilidad(sesion, n.poder)?.area === 'onda'
        ? (n.radio ?? 0) + 15
        : radio - 10 + 32 * (n.estrella ? 1 : escalaNube);
    return (
      distancia(lugar, n) < alcance &&
      !sesion.alcanzados.get(n)?.has(q) &&
      visible(sesion, n, lugar)
    );
  }
  return distancia(lugar, n) < radio - 10 + radioNube(n);
}

export function consumirNube(sesion: SesionJuego, n: Nube, i: number, q: Posicion) {
  if (habilidad(sesion, n.poder)?.area) {
    if (!sesion.alcanzados.has(n)) {
      sesion.alcanzados.set(n, new WeakSet());
    }
    sesion.alcanzados.get(n)?.add(q);
  } else {
    sesion.nubes.splice(i, 1);
  }
}
export { escalaNube, radioNube };
