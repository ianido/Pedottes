import type { Vecino } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Visitas a interruptores, desplazamiento y ataques de vecinos y mascotas. */

import { hayPeligro } from '../motor/catalogo.ts';
import { cercano, cerca, tocar } from '../mundo/ventiladores.ts';
import { activo } from './actividad.ts';
import { ruta } from '../mundo/rutas.ts';
import { enLago, lagoActual } from '../mundo/agua.ts';
import { libre, bloqueador, distancia, mover, rumbos, transitable } from '../mundo/colisiones.ts';
import { datos } from '../base/parametros.ts';

export function visitar(sesion: SesionJuego, p: Vecino, fan = cercano(sesion, p)) {
  if (!fan || activo(sesion, 1)) {
    return;
  }
  const camino = ruta(sesion, p, fan);
  if (camino.length) {
    fan.visitante = {
      p,
      camino,
    };
  }
}

export function caminar(sesion: SesionJuego, vecino: Vecino, dt: number) {
  if (enLago(sesion, vecino)) {
    // Si la orilla los alcanza, los vecinos vuelven a terreno seco.
    const lago = lagoActual(sesion);
    const a = Math.atan2(vecino.y - lago.y, vecino.x - lago.x);
    const x = vecino.x + Math.cos(a) * dt * 84;
    const y = vecino.y + Math.sin(a) * dt * 84;
    if (libre(sesion, x, y, 18) && !bloqueador(sesion, vecino, x, y)) {
      vecino.x = x;
      vecino.y = y;
    }
    return;
  }
  const s = (vecino.tipo >= 3 ? 99 : 74) * dt;
  const fan = sesion.terreno.ventiladores.find((f) => f.visitante?.p === vecino);
  if (fan?.visitante) {
    const camino = fan.visitante.camino;
    const a = camino.at(-1);
    if (!a) {
      fan.visitante = null;
      return;
    }
    const l = distancia(a, vecino);
    const k = l ? Math.min(1, s / l) : 0;
    if (!mover(sesion, vecino, (a.x - vecino.x) * k, (a.y - vecino.y) * k)) {
      fan.visitante = null;
      if (cerca(sesion, vecino, fan)) {
        tocar(sesion, vecino, fan);
      } else {
        visitar(sesion, vecino, fan);
      }
      return;
    }
    if (l <= s) {
      camino.pop();
    }
    if (!camino.length) {
      // Completar la ruta aunque el evento impida cambiar el interruptor.
      fan.visitante = null;
      tocar(sesion, vecino, fan);
      vecino.rumbo =
        Math.abs(vecino.x - fan.x) > Math.abs(vecino.y - fan.y)
          ? vecino.x > fan.x
            ? 0
            : 2
          : vecino.y > fan.y
            ? 1
            : 3;
      vecino.cambio = 1;
    }
    return;
  }
  const [a, b] = rumbos[vecino.rumbo];
  vecino.cambio -= dt;
  if (!mover(sesion, vecino, a * s, b * s) || vecino.cambio <= 0) {
    const opciones = [0, 1, 2, 3].filter(
      (i) =>
        i !== vecino.rumbo &&
        transitable(sesion, vecino, vecino.x + rumbos[i][0] * 8, vecino.y + rumbos[i][1] * 8),
    );
    vecino.rumbo = opciones[Math.floor(sesion.azar() * opciones.length)] ?? (vecino.rumbo + 2) % 4;
    vecino.cambio = 0.65 + sesion.azar() * 2.6;
    // Al elegir destino, solo una persona a la vez puede ir a tocarlo.
    if (vecino.tipo < 3 && !vecino.enojo && sesion.azar() < 0.045) {
      const libres = sesion.terreno.ventiladores.filter(
        (f) => !f.visitante && distancia(vecino, f) > 180,
      );
      if (libres.length) {
        visitar(sesion, vecino, libres[Math.floor(sesion.azar() * libres.length)]);
      }
    }
  }
}

export function apuntar(sesion: SesionJuego, vecino: Vecino, blanco = sesion.partida.heroe) {
  const l = distancia(vecino, blanco);
  if (l < 85 || l > 440 || blanco.escudo || blanco.d) {
    return;
  }
  for (let i = 0; i < l; i += 6) {
    if (
      !libre(
        sesion,
        vecino.x + ((blanco.x - vecino.x) * i) / l,
        vecino.y + ((blanco.y - vecino.y) * i) / l,
        10,
      )
    ) {
      return;
    }
  }
  vecino.objetivo = {
    x: vecino.x,
    y: vecino.y,
    u: (blanco.x - vecino.x) / l,
    v: (blanco.y - vecino.y) / l,
    viento: 0,
    vida: 2.7,
    rival: true,
  };
  vecino.dir = Math.sign(vecino.objetivo.u) || 1;
  vecino.aviso = hayPeligro(sesion, 'guia') ? datos.Aviso : 1 + sesion.azar() * 0.8;
  sesion.eventos.emitir('reaccion', vecino, 2);
  vecino.enojo = false;
}

export function calmar(p: Vecino) {
  p.toques = 0;
  p.caza = false;
  p.alerta = 0;
  p.pasos = [];
  p.recalcular = 0;
}
