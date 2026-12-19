// Mundo autoritativo. Sin DOM, temporizadores, sockets ni dibujo.
// El bot y los jugadores usan la misma función de movimiento, también en la predicción.
import { mundo as M, red } from './ajustes.mjs';

/** Aceptamos solo dos números finitos. Dividir entre la longitud evita acelerar
 * al pulsar dos flechas o recibir una orden con un vector arbitrariamente grande. */
export function direccion(vector) {
  if (!Array.isArray(vector) || vector.length !== 2 || !vector.every(Number.isFinite)) return null;
  const [x, y] = vector,
    longitud = Math.hypot(x, y);
  if (!Number.isFinite(longitud)) return null;
  return longitud ? [x / longitud, y / longitud] : [0, 0];
}

export function mover(p, [u, v], ms) {
  if (!u && !v) return;
  const limitar = (x, max) => Math.max(M.radio, Math.min(max - M.radio, x));
  p.x = limitar(p.x + (u * M.velocidad * ms) / 1000, M.ancho);
  p.y = limitar(p.y + (v * M.velocidad * ms) / 1000, M.alto);
  p.u = u;
  p.v = v; // Si suelta las flechas, sigue mirando hacia allí.
}

const salidas = [
  [500, 280],
  [150, 280],
  [850, 280],
  [500, 100],
  [500, 460],
];
function personaje(id, puesto) {
  const [x, y] = salidas[puesto];
  return {
    id,
    puesto,
    x,
    y,
    u: x > 500 ? -1 : 1,
    v: 0,
    puntos: 0,
    dormidoHasta: 0,
    seq: 0,
    // Estos campos son privados del motor y nunca viajan en una foto.
    entrada: [0, 0],
    desde: 0,
    listo: 0,
  };
}

export class Partida {
  t = 0;
  actores = [personaje(0, 0), personaje(1, 1)]; // 0 es el bot, 1 el creador.
  nubes = [];
  historial = [];
  siguienteId = 2;
  siguienteNube = 1;
  impacto = null;
  girar = 0;

  entrar() {
    const puesto = [2, 3, 4].find((n) => !this.actores.some((p) => p.puesto === n));
    if (!puesto || this.actores.length - 1 >= red.cupo) return null;
    // Se reutiliza el color, pero nunca la identidad histórica de una persona.
    const p = personaje(this.siguienteId++, puesto);
    this.actores.push(p);
    return p;
  }
  salir(id) {
    this.actores = this.actores.filter((p) => p.id !== id);
    this.nubes = this.nubes.filter((n) => n.autor !== id);
  }

  // El canal determina quién envía. El invitado jamás fija su posición ni sus puntos.
  orden(p, m, adelanto = 0) {
    if (!m || typeof m !== 'object' || p.dormidoHasta > this.t) return;
    if (m.tipo === 'mover') {
      const d = direccion(m.dir);
      if (!d || !Number.isSafeInteger(m.seq) || m.seq <= p.seq) return;
      p.seq = m.seq;
      p.entrada = d;
      p.desde = this.t;
    }
    if (m.tipo === 'tiro' && this.t >= p.listo) {
      const d = direccion(m.dir);
      if (!d || (!d[0] && !d[1])) return;
      p.listo = this.t + M.recarga;
      const n = {
        id: this.siguienteNube++,
        autor: p.id,
        x: p.x,
        y: p.y,
        u: d[0],
        v: d[1],
        vida: M.vuelo,
      };
      // Solo se adelanta esta nube. Nadie más vuelve atrás en el mundo actual.
      let falta = Math.max(0, Math.min(red.compensar, adelanto));
      while (falta > 0) {
        const paso = Math.min(M.paso, falta);
        falta -= paso;
        const antes = this.historial.findLast((h) => h.t <= this.t - falta);
        if (!this.volar(n, paso, antes)) return;
      }
      this.nubes.push(n);
    }
  }

  /** Un subpaso recorre como máximo 4,35 unidades con los ajustes iniciales.
   * Si hay historial se compara con el pasado y se anota en el presente.
   * Devuelve true mientras la nube deba seguir existiendo. */
  volar(n, ms, antes) {
    n.x += (n.u * M.velocidadNube * ms) / 1000;
    n.y += (n.v * M.velocidadNube * ms) / 1000;
    n.vida -= ms;
    if (n.vida <= 0 || n.x < 0 || n.x > M.ancho || n.y < 0 || n.y > M.alto) return false;
    for (const p of this.actores) {
      if (p.id === n.autor || p.dormidoHasta > this.t) continue;
      const blanco = antes ? antes.cuerpos.get(p.id) : p;
      if (!blanco || Math.hypot(n.x - blanco.x, n.y - blanco.y) > M.radio + 12) continue;
      p.dormidoHasta = this.t + M.descanso;
      p.entrada = [0, 0];
      const autor = this.actores.find((a) => a.id === n.autor);
      autor.puntos++;
      // El último hecho numerado sirve para el panel, los puntos siempre los decide el motor.
      this.impacto = { id: (this.impacto?.id ?? 0) + 1, origen: autor.puesto, destino: p.puesto };
      return false;
    }
    return true;
  }

  paso() {
    this.t += M.paso;
    const bot = this.actores[0];
    if (
      this.t >= this.girar ||
      bot.x <= M.radio ||
      bot.x >= M.ancho - M.radio ||
      bot.y <= M.radio ||
      bot.y >= M.alto - M.radio
    ) {
      const a = Math.random() * Math.PI * 2;
      bot.entrada = [Math.cos(a), Math.sin(a)];
      this.girar = this.t + 700 + Math.random() * 1400;
    }
    const cuerpos = new Map();
    for (const p of this.actores) {
      if (p.dormidoHasta > this.t) continue;
      if (!p.id || this.t - p.desde <= red.caducar) mover(p, p.entrada, M.paso);
      cuerpos.set(p.id, { x: p.x, y: p.y });
    }
    this.historial.push({ t: this.t, cuerpos });
    while (this.historial[0].t < this.t - red.historial) this.historial.shift();
    this.nubes = this.nubes.filter((n) => this.volar(n, M.paso));
  }
}
