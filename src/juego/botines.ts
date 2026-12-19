import type { Jugador, Vecino, Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { otorgarPoder, vigente } from '../motor/efectos.ts';
/** Comida y recompensas al derrotar a un jefe, con recogida exclusiva. */

import { Recarga, datos } from '../base/parametros.ts';
import { distancia, rumbos, libre, visible } from '../mundo/colisiones.ts';
import { catalogoBase, habilidad } from '../motor/catalogo.ts';

const { menu, habilidades: comidas } = catalogoBase;
const poderDe = (sesion: SesionJuego, p: Jugador) =>
  vigente(p.poder, sesion.partida.tiempo)?.tipo ?? null;
const recargaDe = (sesion: SesionJuego, p: Jugador) =>
  habilidad(sesion, poderDe(sesion, p))?.segundosRecarga ?? Recarga;

// El anfitrión elige la comida y resuelve el primer contacto de cada paso.
export function soltarComida(sesion: SesionJuego, p: Posicion) {
  const { menu } = sesion.catalogo;
  const tipo = menu[Math.floor(sesion.azar() * menu.length)];
  const sitio = {
    x: p.x,
    y: p.y,
  };
  if (sesion.premios.botines.some((c) => distancia(c, p) < 55)) {
    for (const [u, v] of rumbos) {
      const q = {
        x: p.x + u * 64,
        y: p.y + v * 64,
      };
      if (
        libre(sesion, q.x, q.y, 21) &&
        visible(sesion, p, q) &&
        !sesion.premios.botines.some((c) => distancia(c, q) < 55)
      ) {
        Object.assign(sitio, q);
        break;
      }
    }
  }
  sesion.premios.botines.push({
    ...sitio,
    tipo,
    id: ++sesion.premios.idComida,
    inicio: sesion.partida.tiempo,
  });
}

function instanteContacto(a: Posicion, p: Jugador, c: Posicion) {
  const dx = a.x - c.x;
  const dy = a.y - c.y;
  const u = p.x - a.x;
  const v = p.y - a.y;
  const r = dx * dx + dy * dy - 38 * 38;
  if (r <= 0) {
    return 0;
  }
  const l = u * u + v * v;
  const b = dx * u + dy * v;
  const d = b * b - l * r;
  if (!l || b >= 0 || d < 0) {
    return Infinity;
  }
  const fraccion = (-b - Math.sqrt(d)) / l;
  return fraccion <= 1 ? fraccion : Infinity;
}

export function recogerComida(sesion: SesionJuego, antes: [Jugador, Posicion][] | null) {
  if (!antes) {
    return;
  }
  for (let i = sesion.premios.botines.length - 1; i >= 0; i--) {
    const c = sesion.premios.botines[i];
    let primero = Infinity;
    let ganador: Jugador | null = null;
    for (const [jugador, a] of antes) {
      if (jugador.d || jugador.reto || !visible(sesion, jugador, c)) {
        continue;
      }
      const instante = instanteContacto(a, jugador, c);
      if (instante === Infinity) {
        continue;
      }
      if (instante < primero || (instante === primero && sesion.azar() < 0.5)) {
        primero = instante;
        ganador = jugador;
      }
    }
    if (!ganador) {
      continue;
    }
    sesion.premios.botines.splice(i, 1);
    otorgarPoder(ganador, c.tipo, c.id, datos.DuracionPoder, sesion.partida.tiempo);
    sesion.eventos.emitir('comida');
  }
}
const duracionPum = 1.05;

export function explotarJefe(sesion: SesionJuego, p: Vecino) {
  const e = {
    id: ++sesion.premios.secuenciaJefe,
    x: p.x,
    y: p.y - 18,
    inicio: sesion.partida.tiempo,
    rosa: !!p.lanza,
    agente: !!p.agente,
  };
  sesion.premios.explosiones.push(e);
  sesion.eventos.emitir('jefeDerrotado', e);
}

export { poderDe, recargaDe, comidas, menu, duracionPum };
