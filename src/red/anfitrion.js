/** Valida órdenes y publica el estado autoritativo a intervalos de 50 ms. */
import { extras, conJugador, policia } from '../juego/equipo.js';
import { partida, riesgos, enlace } from '../base/estado.js';
import { reaparecer } from '../juego/vidas.js';
import { velocidad } from '../mundo/lago.js';
import { mover } from '../mundo/colisiones.js';
import { resbalar } from '../juego/peligros.js';
import { resolver } from '../juego/retos.js';
import { ocupar, legendario } from '../juego/eventos.js';
import { poderDe, recargaDe } from '../juego/botines.js';
import { lanzar } from '../juego/proyectiles.js';
import { salir, enlaces } from './conexion.js';
import { foto, paquete, bases } from './mensajes.js';
import { transmitir } from './diagnostico.js';

export function moverInvitados(dt) {
  for (const p of extras) {
    if (p.wc || p.reto || p.recuperando || (partida.modo === 'mini' && p.d)) {
      continue;
    }
    if (p.d) {
      p.d = Math.max(0, p.d - dt);
      if (!p.d) {
        reaparecer(p);
      }
      continue;
    }
    p.escudo = Math.max(0, p.escudo - dt);
    p.espera -= dt;
    if (p.patin && partida.tiempo >= p.patin.fin) {
      p.patin = null;
    }
    const m = p.patin || p.mov;
    if (m && (p.patin || partida.tiempo - p.orden < 0.3)) {
      const paso = Math.min(velocidad(p) * dt, m.resto ?? Infinity);
      const x = p.x;
      const y = p.y;
      mover(p, m.u * paso, m.v * paso);
      if (m.resto != null) {
        m.resto -= paso;
      }
      if (riesgos.rastro) {
        conJugador(p, () => resbalar(x, y));
      }
    }
  }
}

export function orden(jugador, mensaje, latenciaMs = 0) {
  if (!mensaje || typeof mensaje !== 'object') {
    return;
  }
  if (jugador.reto) {
    if (Number.isInteger(mensaje.resultado)) {
      resolver(jugador, mensaje.resultado);
    }
    return;
  }
  if (jugador.d) {
    return;
  }
  if (mensaje.tocar && partida.tiempo - (jugador.ultimoToque ?? -1) > 0.35) {
    ocupar(jugador);
    jugador.ultimoToque = partida.tiempo;
  }
  if (jugador.wc || jugador.reto) {
    return;
  }
  if (mensaje.especial) {
    legendario(jugador);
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
      (!policia(jugador) || poderDe(jugador)) &&
      jugador.espera <= 0 &&
      partida.modo === 'juego'
    ) {
      jugador.espera = recargaDe(jugador);
      lanzar(jugador, u, v, latenciaMs / 1000);
    }
  } else {
    jugador.mov = {
      u,
      v,
      resto: Math.max(0, Math.min(1500, Number(a[2]) || 0)),
    };
    jugador.orden = partida.tiempo;
    if (Number.isSafeInteger(mensaje.seq)) {
      jugador.seq = mensaje.seq;
    }
  }
}

export function sincronizar() {
  if (enlace.invitado && enlace.ultimoEstado && performance.now() - enlace.ultimoEstado > 30000) {
    return salir('Se perdió la conexión.');
  }
  if (!enlaces.size || performance.now() - enlace.ultimoEnvio < 50) {
    return;
  }
  enlace.ultimoEnvio = performance.now();
  const estado = foto();
  for (const [c, p] of enlaces) {
    if (!c.open || c.dataChannel?.bufferedAmount > 8192) {
      continue;
    }
    const aplicado =
      Math.round(Math.min(0.3, partida.tiempo - (p.orden ?? partida.tiempo)) * 1000) / 1000;
    transmitir(c, {
      ...paquete(bases.get(c), estado),
      numero: p.numero,
      aplicado,
    });
    bases.set(c, estado);
  }
}
