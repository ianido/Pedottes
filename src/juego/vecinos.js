/** Visitas a interruptores, desplazamiento y ataques de vecinos y mascotas. */
import { cercano, cerca, tocar } from '../mundo/ventiladores.js';
import { activo } from './eventos.js';
import { ruta } from '../mundo/rutas.js';
import { enLago, lago } from '../mundo/lago.js';
import { libre, bloqueador, distancia, mover, rumbos, transitable } from '../mundo/colisiones.js';
import { terreno, partida } from '../base/estado.js';
import { datos } from '../base/recursos.js';
import { reaccion } from '../audio/efectos.js';

export function visitar(p, fan = cercano(p)) {
  if (!fan || activo(1)) {
    return;
  }
  const camino = ruta(p, fan);
  if (camino.length) {
    fan.visitante = {
      p,
      camino,
    };
  }
}

export function caminar(vecino, dt) {
  if (enLago(vecino)) {
    // Si la orilla los alcanza, los vecinos vuelven a terreno seco.
    const a = Math.atan2(vecino.y - lago.y, vecino.x - lago.x);
    const x = vecino.x + Math.cos(a) * dt * 84;
    const y = vecino.y + Math.sin(a) * dt * 84;
    if (libre(x, y, 18) && !bloqueador(vecino, x, y)) {
      vecino.x = x;
      vecino.y = y;
    }
    return;
  }
  const s = (vecino.tipo >= 3 ? 99 : 74) * dt;
  const fan = terreno.ventiladores.find((f) => f.visitante?.p === vecino);
  if (fan) {
    const camino = fan.visitante.camino;
    const a = camino.at(-1);
    if (!a) {
      fan.visitante = null;
      return;
    }
    const l = distancia(a, vecino);
    const k = l ? Math.min(1, s / l) : 0;
    if (!mover(vecino, (a.x - vecino.x) * k, (a.y - vecino.y) * k)) {
      fan.visitante = null;
      if (cerca(vecino, fan)) {
        tocar(vecino, fan);
      } else {
        visitar(vecino, fan);
      }
      return;
    }
    if (l <= s) {
      camino.pop();
    }
    if (!camino.length) {
      // Completar la ruta aunque el evento impida cambiar el interruptor.
      fan.visitante = null;
      tocar(vecino, fan);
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
  if (!mover(vecino, a * s, b * s) || vecino.cambio <= 0) {
    const opciones = [0, 1, 2, 3].filter(
      (i) =>
        i !== vecino.rumbo &&
        transitable(vecino, vecino.x + rumbos[i][0] * 8, vecino.y + rumbos[i][1] * 8),
    );
    vecino.rumbo = opciones[Math.floor(Math.random() * opciones.length)] ?? (vecino.rumbo + 2) % 4;
    vecino.cambio = 0.65 + Math.random() * 2.6;
    // Al elegir destino, solo una persona a la vez puede ir a tocarlo.
    if (vecino.tipo < 3 && !vecino.enojo && Math.random() < 0.045) {
      const libres = terreno.ventiladores.filter((f) => !f.visitante && distancia(vecino, f) > 180);
      if (libres.length) {
        visitar(vecino, libres[Math.floor(Math.random() * libres.length)]);
      }
    }
  }
}

export function apuntar(vecino) {
  const l = distancia(vecino, partida.heroe);
  if (l < 85 || l > 440 || partida.heroe.escudo || partida.heroe.d) {
    return;
  }
  for (let i = 0; i < l; i += 6) {
    if (
      !libre(
        vecino.x + ((partida.heroe.x - vecino.x) * i) / l,
        vecino.y + ((partida.heroe.y - vecino.y) * i) / l,
        10,
      )
    ) {
      return;
    }
  }
  vecino.objetivo = {
    x: vecino.x,
    y: vecino.y,
    u: (partida.heroe.x - vecino.x) / l,
    v: (partida.heroe.y - vecino.y) / l,
    viento: 0,
    vida: 2.7,
    rival: true,
  };
  vecino.dir = Math.sign(vecino.objetivo.u) || 1;
  vecino.aviso = partida.sala === 0 ? datos.Aviso : 1 + Math.random() * 0.8;
  reaccion(vecino, 2);
  vecino.enojo = false;
}

export function calmar(p) {
  p.toques = 0;
  p.caza = false;
  p.alerta = 0;
  p.pasos = [];
  p.recalcular = 0;
}
