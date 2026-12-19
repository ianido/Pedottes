/** Aplicación de las órdenes de participantes remotos o simulados. */

import { conJugador, policia } from '../juego/equipo.js';
import { reaparecer } from '../juego/vidas.js';
import { velocidad } from '../mundo/lago.js';
import { mover } from '../mundo/colisiones.js';
import { resbalar } from '../juego/peligros.js';
import { resolver } from '../juego/retos.js';
import { ocupar, legendario } from '../juego/eventos.js';
import { poderDe, recargaDe } from '../juego/botines.js';
import { lanzar } from '../juego/proyectiles.js';
export function moverInvitados(sesion, dt) {
  for (const p of sesion.extras) {
    if (p.wc || p.reto || p.recuperando || (sesion.partida.modo === 'mini' && p.d)) {
      continue;
    }
    if (p.d) {
      p.d = Math.max(0, p.d - dt);
      if (!p.d) {
        reaparecer(sesion, p);
      }
      continue;
    }
    p.escudo = Math.max(0, p.escudo - dt);
    p.espera -= dt;
    if (p.patin && sesion.partida.tiempo >= p.patin.fin) {
      p.patin = null;
    }
    const m = p.patin || p.mov;
    if (m && (p.patin || sesion.partida.tiempo - p.orden < 0.3)) {
      const paso = Math.min(velocidad(sesion, p) * dt, m.resto ?? Infinity);
      const x = p.x;
      const y = p.y;
      mover(sesion, p, m.u * paso, m.v * paso);
      if (m.resto != null) {
        m.resto -= paso;
      }
      if (sesion.riesgos.rastro) {
        conJugador(sesion, p, () => resbalar(sesion, x, y));
      }
    }
  }
}

export function orden(sesion, jugador, mensaje, latenciaMs = 0) {
  if (!mensaje || typeof mensaje !== 'object') {
    return;
  }
  if (jugador.reto) {
    if (Number.isInteger(mensaje.resultado)) {
      resolver(sesion, jugador, mensaje.resultado);
    }
    return;
  }
  if (jugador.d) {
    return;
  }
  if (mensaje.tocar && sesion.partida.tiempo - (jugador.ultimoToque ?? -1) > 0.35) {
    ocupar(sesion, jugador);
    jugador.ultimoToque = sesion.partida.tiempo;
  }
  if (jugador.wc || jugador.reto) {
    return;
  }
  if (mensaje.especial) {
    legendario(sesion, jugador);
  }
  const a = mensaje.tiro || mensaje.mov;
  if (!Array.isArray(a) || a.length < 2 || !Number.isFinite(a[0]) || !Number.isFinite(a[1])) {
    return;
  }
  const l = Math.hypot(a[0], a[1]) || 1;
  const u = a[0] / l;
  const v = a[1] / l;
  if (mensaje.tiro) {
    if (
      (!policia(jugador) || poderDe(sesion, jugador)) &&
      jugador.espera <= 0 &&
      sesion.partida.modo === 'juego'
    ) {
      jugador.espera = recargaDe(sesion, jugador);
      lanzar(sesion, jugador, u, v, latenciaMs / 1000);
    }
  } else {
    jugador.mov = {
      u,
      v,
      resto: Math.max(0, Math.min(1500, Number(a[2]) || 0)),
    };
    jugador.orden = sesion.partida.tiempo;
    if (Number.isSafeInteger(mensaje.seq)) {
      jugador.seq = mensaje.seq;
    }
  }
}

/** Reserva la recarga una sola vez, también cuando el invitado predice el sonido. */
export function prepararDisparo(sesion) {
  if (
    sesion.partida.modo !== 'juego' ||
    sesion.partida.heroe.d ||
    sesion.partida.heroe.reto ||
    sesion.partida.heroe.wc ||
    (policia(sesion.partida.heroe) && !poderDe(sesion, sesion.partida.heroe)) ||
    sesion.partida.recarga > 0
  ) {
    return false;
  }
  sesion.partida.recarga = recargaDe(sesion, sesion.partida.heroe);
  return true;
}
