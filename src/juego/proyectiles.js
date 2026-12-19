/** Lanzamiento, viento, rebotes y detección de impactos. Cada nube conserva su autor. */
import { guiar, activo } from './eventos.js';
import { terreno, nubes } from '../base/estado.js';
import { soplar } from '../mundo/clima.js';
import { Viento, Caida } from '../base/recursos.js';
import { libre, distancia, visible } from '../mundo/colisiones.js';
import { poderDe } from './botines.js';
import { eructo, tono, sonido } from '../audio/efectos.js';
import { policia } from './equipo.js';
// El aire acelera la nube lateralmente. Fuera del chorro conserva inercia.

export function desplazar(nube, dt) {
  if (nube.poder === 'refresco') {
    nube.vida -= dt;
    nube.radio = Math.min(nube.legendario ? 300 : 175, nube.radio + 385 * dt);
    return nube.vida > 0;
  }
  if (nube.chancleta) {
    guiar(nube, dt);
  }
  const x = nube.x;
  const y = nube.y;
  let fuerza = 0;
  for (const f of terreno.ventiladores) {
    const x = (nube.x - f.x) * f.dir - 23.4;
    const y = nube.y - f.y;
    if (f.activo && x > 0 && x < f.largo && Math.abs(y) < 33) {
      fuerza += f.dir * Math.cos((Math.PI * y) / 66);
    }
  }
  if (fuerza) {
    nube.vientoUsado = true;
  }
  if (terreno.mundo?.aire) {
    soplar(nube, dt);
  } else if (fuerza) {
    nube.viento +=
      (Math.sign(fuerza) * Viento - nube.viento) * (1 - Math.exp(-7 * Math.abs(fuerza) * dt));
  } else {
    nube.viento *= Math.exp(-2.4 * dt);
  }
  const rapidez = nube.rival
    ? 185
    : nube.poder === 'chile'
      ? Caida * 1.7
      : nube.poder === 'brocoli'
        ? Math.max(0, nube.vida - 3) * 160
        : Caida;
  nube.x += (nube.u * rapidez + nube.viento) * dt;
  nube.y += (nube.v * rapidez + (nube.vertical || 0)) * dt;
  nube.vida -= dt;
  return nube.vida > 0 && (libre(nube.x, nube.y, radioNube(nube)) || rebotar(nube, x, y));
}

export function sonidoDisparo(p) {
  if (poderDe(p) === 'refresco') {
    eructo();
  } else if (policia(p)) {
    tono([550, 950, 390], 'triangle', 0.12, 0.18);
  } else {
    sonido(false);
  }
}

export function lanzar(jugador, direccionX, direccionY, adelanto = 0) {
  const poder = poderDe(jugador);
  for (const angulo of poder === 'frijoles' ? [0, -0.3, 0.3] : [0]) {
    const co = Math.cos(angulo);
    const si = Math.sin(angulo);
    const nube = {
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
    if (poder === 'refresco') {
      nube.radio = 0;
      nube.vida = 0.55;
    }
    if (poder === 'brocoli') {
      nube.vida = 4.5;
    }
    if (activo(4)) {
      nube.rebotes = 5;
    }
    if (poder === 'ajo') {
      nube.rebotes = 3;
      nube.vida = 4;
    }
    nubes.push(nube);
    jugador.ficha.tiros++;
  }
  sonidoDisparo(jugador);
}
// Rebote en la cara del obstáculo, sin atravesar el mueble al girar.

function rebotar(n, x, y) {
  if (!n.rebotes) {
    return false;
  }
  n.rebotes--;
  const horizontal = libre(n.x, y, radioNube(n));
  const vertical = libre(x, n.y, radioNube(n));
  if (!horizontal || vertical) {
    n.u = -n.u;
    n.x = x;
    n.viento = 0;
  }
  if (!vertical || horizontal) {
    n.v = -n.v;
    n.y = y;
  }
  tono([490, 790], 'triangle', 0.075, 0.11);
  return true;
}
const alcanzados = new WeakMap();
const escalaNube = 0.8;
const radioNube = (n) => (n.estrella ? 10 : 10 * escalaNube);

export function puedeAlcanzar(n, q, lugar, radio) {
  if (!lugar) {
    return false;
  }
  if (n.poder === 'refresco' || n.poder === 'brocoli') {
    const alcance =
      n.poder === 'refresco' ? n.radio + 15 : radio - 10 + 32 * (n.estrella ? 1 : escalaNube);
    return distancia(lugar, n) < alcance && !alcanzados.get(n)?.has(q) && visible(n, lugar);
  }
  return distancia(lugar, n) < radio - 10 + radioNube(n);
}

export function consumirNube(n, i, q) {
  if (n.poder === 'refresco' || n.poder === 'brocoli') {
    if (!alcanzados.has(n)) {
      alcanzados.set(n, new WeakSet());
    }
    alcanzados.get(n).add(q);
  } else {
    nubes.splice(i, 1);
  }
}
export { escalaNube, radioNube };
