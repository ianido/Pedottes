import { readFileSync } from 'node:fs';
import { empaquetarEstado } from './obj/juego.mjs';
const { planos, config } = JSON.parse(readFileSync('obj/datos.json'));
const vel = config.balance.velocidadJugadorPxS / 120,
  rapidez = config.combate.velocidadNubePxS / 120;
const recarga = Math.ceil(config.combate.segundosRecarga * 60),
  premio = config.puntuacion.puntosImpacto;
const r = (x) => Math.floor(x * 1000 + 0.5) / 1000;
const dist = (a, x, y) => (x - a.x) * (x - a.x) + (y - a.y) * (y - a.y);

// Equivalente a Sala.cs. No incluir las reglas extra del motor completo en esta comparación.
export class Sala {
  paso = 0;
  ultimoSegundo = 0;
  nubes = [];
  completa = true;
  cantidad = 0;
  impactos = 0;
  disparos = 0;
  constructor(plano) {
    const { estado, muebles } = planos[plano];
    this.estado = { ...estado };
    this.muebles = muebles;
    this.actores = [...estado.jugadores, ...estado.vecinos].map((p, i) => ({
      datos: { ...p },
      x: p.x,
      y: p.y,
      activo: i >= 10,
      orden: -100,
      u: 0,
      v: 0,
      resto: 0,
      disponible: 0,
      puntos: 0,
      seq: 0,
      dormido: 0,
      tiros: 0,
    }));
  }
  alta(nombre, perfil) {
    const i = this.actores.findIndex((p) => !p.activo);
    if (i < 0) return -1;
    const p = this.actores[i];
    p.activo = true;
    p.datos.nombre = nombre;
    p.datos.perfil = perfil;
    p.puntos = p.tiros = p.dormido = p.seq = p.disponible = p.resto = 0;
    this.cantidad++;
    this.completa = true;
    return i;
  }
  baja(i) {
    this.actores[i].activo = false;
    this.cantidad--;
    this.completa = true;
    this.nubes = this.nubes.filter((n) => n.autor !== i);
  }
  orden(i, m) {
    const mov = Object.hasOwn(m, 'mov'),
      v = mov ? m.mov : m.tiro;
    if (
      mov === Object.hasOwn(m, 'tiro') ||
      !Array.isArray(v) ||
      v.length !== (mov ? 3 : 2) ||
      !v.every(Number.isFinite) ||
      Math.abs(v[0]) > 2 ||
      Math.abs(v[1]) > 2
    )
      throw Error('orden');
    let [x, y] = v;
    const l = Math.sqrt(x * x + y * y);
    if (l > 0) {
      x /= l;
      y /= l;
    }
    const p = this.actores[i];
    if (mov) {
      p.u = x;
      p.v = y;
      p.resto = Math.max(0, Math.min(v[2], 1500));
      p.orden = this.paso;
      if (Number.isInteger(m.seq) && m.seq >= 0 && m.seq <= 2147483647) p.seq = m.seq;
    } else if (l > 0 && !p.dormido && this.paso >= p.disponible) {
      p.disponible = this.paso + recarga;
      p.tiros++;
      this.disparos++;
      this.nubes.push({ x: p.x, y: p.y, u: x, v: y, autor: i, turno: p.tiros, vida: 300 });
    }
  }
  libre(x, y, r) {
    if (x < 30 + r || x > 1530 - r || y < 110 + r || y > 900 - r) return false;
    for (const m of this.muebles)
      if (x > m[0] - r && x < m[0] + m[2] + r && y > m[1] - r && y < m[1] + m[3] + r) return false;
    return true;
  }
  cabe(p, x, y) {
    if (!this.libre(x, y, 18)) return false;
    for (const q of this.actores)
      if (q !== p && q.activo && dist(q, x, y) < 43.2 * 43.2) return false;
    return true;
  }
  avanzar() {
    for (let sub = 0; sub < 2; sub++) {
      for (const [i, p] of this.actores.entries()) {
        if (!p.activo) continue;
        if (p.dormido > 0) {
          p.dormido--;
          continue;
        }
        let dx, dy;
        if (i < 10) {
          if (this.paso - p.orden >= 18 || p.resto <= 0) continue;
          const d = Math.min(vel, p.resto);
          dx = p.u * d;
          dy = p.v * d;
          p.resto -= d;
        } else {
          const dir = (Math.floor(this.paso / 60) + i) % 4;
          dx = dir === 0 ? 0.5 : dir === 2 ? -0.5 : 0;
          dy = dir === 1 ? 0.5 : dir === 3 ? -0.5 : 0;
        }
        if (this.cabe(p, p.x + dx, p.y)) p.x += dx;
        if (this.cabe(p, p.x, p.y + dy)) p.y += dy;
      }
      for (let k = this.nubes.length - 1; k >= 0; k--) {
        const n = this.nubes[k];
        n.x += n.u * rapidez;
        n.y += n.v * rapidez;
        if (--n.vida <= 0 || !this.libre(n.x, n.y, 8)) {
          this.nubes.splice(k, 1);
          continue;
        }
        for (let j = 0; j < this.actores.length; j++) {
          const q = this.actores[j];
          if (j === n.autor || !q.activo || q.dormido > 0 || dist(q, n.x, n.y) >= 26 * 26) continue;
          q.dormido = j < 10 ? 180 : 360;
          this.actores[n.autor].puntos += premio * (j < 10 ? 3 : 1);
          this.impactos++;
          this.nubes.splice(k, 1);
          break;
        }
      }
    }
    this.paso++;
  }
  publicar(enviar) {
    const total = this.completa || Math.floor(this.paso / 60) !== this.ultimoSegundo;
    this.ultimoSegundo = Math.floor(this.paso / 60);
    this.completa = false;
    const filas = [],
      jugadores = [],
      vecinos = [];
    for (const [i, p] of this.actores.entries()) {
      if (!p.activo) continue;
      const d = total ? p.datos : {};
      d.x = r(p.x);
      d.y = r(p.y);
      d.d = r(p.dormido / 120);
      if (i < 10) {
        d.tantos = p.puntos;
        d.seq = p.seq;
      }
      const lista = i < 10 ? jugadores : vecinos;
      if (!total) filas.push([i < 10 ? 'jugadores' : 'vecinos', lista.length, d]);
      lista.push(d);
    }
    const datos = total ? this.estado : {};
    datos.t = r(this.paso / 60);
    datos.restante = r(90 - (this.paso % 5400) / 60);
    datos.nubes = this.nubes.map((n) => ({
      x: r(n.x),
      y: r(n.y),
      u: r(n.u),
      v: r(n.v),
      vida: r(n.vida / 120),
      autor: n.autor + 1,
      turno: n.turno,
      traje: 0,
      viento: 0,
    }));
    const msg = {};
    if (total) {
      datos.jugadores = jugadores;
      datos.vecinos = vecinos;
      msg.estado = datos;
    } else {
      msg.delta = datos;
      msg.filas = filas;
    }
    for (let i = 0; i < 10; i++) {
      if (!this.actores[i].activo) continue;
      enviar(i, empaquetarEstado(msg, { numero: i + 1, aplicado: 0 }));
    }
  }
}
