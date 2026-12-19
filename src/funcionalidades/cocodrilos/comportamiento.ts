import type { SesionJuego } from '../../motor/sesion.ts';
import type { Jugador, Cocodrilo } from '../../motor/entidades.ts';
import reglas from './configuracion.json';
import { lagoActual, enLago } from '../../mundo/agua.ts';
import { distancia } from '../../mundo/colisiones.ts';
import { equipo } from '../../juego/equipo.ts';
import { tumbarJugador } from '../../juego/vidas.ts';
export function nuevoCoco(sesion: SesionJuego, p: Jugador): Cocodrilo {
  const lago = lagoActual(sesion);
  let sitio = { x: lago.x, y: lago.y };
  for (let i = 0; i < 20; i++) {
    const a = sesion.azar() * Math.PI * 2;
    const r = Math.sqrt(sesion.azar()) * 0.9;
    sitio = {
      x: lago.x + Math.cos(a) * lago.rx * r,
      y: lago.y + Math.sin(a) * lago.ry * r,
    };
    if (distancia(p, sitio) > 170) {
      break;
    }
  }
  if (distancia(p, sitio) < 135) {
    sitio = {
      x: lago.x + (p.x > lago.x ? -225 : 225),
      y: lago.y,
    };
  }
  return {
    ...sitio,
    objetivo: p.numero,
    angulo: 0,
    inicio: sesion.partida.tiempo,
  };
}

export function actividadLago(sesion: SesionJuego, dt: number, config = reglas) {
  const jugadores: Jugador[] = equipo(sesion);
  if (!config.activo) sesion.terreno.cocodrilos.length = 0;
  for (const p of jugadores) {
    const nadando = enLago(sesion, p) && !p.d && !p.reto;
    p.nado = nadando ? (p.nado || 0) + dt : 0;
    if (
      config.activo &&
      p.nado >= config.espera - 1e-8 &&
      !sesion.terreno.cocodrilos.some((c) => c.objetivo === p.numero)
    ) {
      sesion.terreno.cocodrilos.push(nuevoCoco(sesion, p));
    }
  }
  for (let i = sesion.terreno.cocodrilos.length - 1; i >= 0; i--) {
    const c = sesion.terreno.cocodrilos[i];
    const p = jugadores.find((q) => q.numero === c.objetivo);
    if (!p?.nado) {
      sesion.terreno.cocodrilos.splice(i, 1);
      continue;
    }
    c.angulo = Math.atan2(p.y - c.y, p.x - c.x);
    const paso = Math.min(distancia(c, p), config.velocidad * dt);
    c.x += paso * Math.cos(c.angulo);
    c.y += paso * Math.sin(c.angulo);
    if (distancia(c, p) <= config.alcance && !p.escudo) {
      sesion.terreno.cocodrilos.splice(i, 1);
      p.mordisco = sesion.partida.tiempo + 0.92;
      p.nado = 0;
      tumbarJugador(sesion, p, config.caida);
    }
  }
}
