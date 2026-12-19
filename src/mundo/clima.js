/** Viento, lluvia y peligros de los escenarios generados. */
import { terreno, partida, riesgos } from '../base/estado.js';
import { elegir } from '../juego/retos.js';
import { equipo, conJugador } from '../juego/equipo.js';
import { distancia } from './colisiones.js';
import { tumbar } from '../juego/vidas.js';

export function girarViento() {
  const anterior = terreno.clima.direccion;
  terreno.clima.direccion =
    anterior == null
      ? Math.floor(Math.random() * 8)
      : (anterior + 1 + Math.floor(Math.random() * 7)) % 8;
  const a = (terreno.clima.direccion * Math.PI) / 4;
  terreno.clima.u = Math.cos(a);
  terreno.clima.v = Math.sin(a);
  terreno.clima.fuerza =
    anterior == null
      ? 1 + Math.floor(Math.random() * 3)
      : 1 + ((terreno.clima.fuerza + Math.floor(Math.random() * 2)) % 3);
}
const tormenta = () =>
  terreno.clima?.tipo === 'ciclon' && terreno.clima.reloj >= terreno.clima.inicio;
const intensidad = () => (tormenta() ? 4 : terreno.clima.fuerza);

export function soplar(n, dt) {
  const k = 1 - Math.exp(-4.2 * dt);
  const f = [0, 45, 86, 132, 205][intensidad()];
  n.viento += (terreno.clima.u * f - n.viento) * k;
  n.vertical = (n.vertical || 0) * (1 - k) + terreno.clima.v * f * k;
  n.vientoUsado = true;
}
const llueve = (p) =>
  partida.modo === 'juego' &&
  (tormenta() ||
    (terreno.clima?.tipo === 'lluvia' && terreno.clima.reloj >= terreno.clima.inicio)) &&
  (!terreno.clima.mitad || (p.x < 780 ? -1 : 1) === terreno.clima.mitad);
const peligroso = (p) => !p.d && !p.reto && !p.wc && !p.escudo;

export function provocar(tipo) {
  if (!terreno.mundo?.riesgos.includes(tipo)) {
    return false;
  }
  const inicio = terreno.clima.reloj + 2.2;
  const blanco = elegir(equipo().filter(peligroso)) || partida.heroe;
  Object.assign(terreno.clima, {
    tipo,
    inicio,
    fin:
      inicio +
      {
        sismo: 4,
        ovni: 2.7,
        lluvia: 10,
        ciclon: 10,
      }[tipo],
    mitad: tipo === 'lluvia' ? elegir([-1, 1]) : 0,
    foco: {
      x: blanco.x,
      y: blanco.y,
    },
    rayo: null,
    lanzar: inicio,
    proximoRayo: inicio,
    sacudidas: [],
    atrapados: [],
    arranque: false,
  });
  return true;
}

function moverEscombros(dt) {
  const c = terreno.clima;
  if (c.reloj >= c.lanzar) {
    c.lanzar = c.reloj + 0.96;
    const candidatos = terreno.mundo.objetos
      .map((a, i) => i)
      .filter((i) => !c.quitados.includes(i) && terreno.mundo.objetos[i][4] !== 'muro');
    let x;
    let y;
    let tipo;
    if (!c.arranque && candidatos.length) {
      const i = elegir(candidatos);
      const [a, b, w, h, k] = terreno.mundo.objetos[i];
      c.arranque = true;
      c.quitados.push(i);
      x = a + w / 2;
      y = b + h / 2;
      tipo = k;
      actualizarSolidos();
    } else {
      // Proyectar un carril hacia atrás hasta el borde de barlovento.
      const px = 160 + Math.random() * 1230;
      const py = 190 + Math.random() * 620;
      const d = Math.min(
        Math.abs(c.u) < 0.001 ? Infinity : (px - (c.u > 0 ? 12 : 1548)) / c.u,
        Math.abs(c.v) < 0.001 ? Infinity : (py - (c.v > 0 ? 95 : 915)) / c.v,
      );
      x = px - c.u * d;
      y = py - c.v * d;
      tipo = elegir(terreno.mundo.carga);
    }
    c.volando.push({
      x,
      y,
      tipo,
      sale: c.reloj + 0.85,
    });
  }
  for (let i = c.volando.length - 1; i >= 0; i--) {
    const o = c.volando[i];
    if (c.reloj < o.sale) {
      continue;
    }
    o.x += c.u * 298 * dt;
    o.y += c.v * 298 * dt;
    const p = equipo().find((q) => peligroso(q) && distancia(q, o) < 42);
    if (p) {
      conJugador(p, () => tumbar(1.45));
    }
    if (p || o.x < 0 || o.x > 1560 || o.y < 80 || o.y > 930) {
      c.volando.splice(i, 1);
    }
  }
  if (c.reloj >= c.proximoRayo) {
    const p = elegir(equipo().filter(peligroso));
    if (p) {
      c.rayo = {
        x: p.x,
        y: p.y,
        cae: c.reloj + 1.55,
      };
    }
    c.proximoRayo = c.reloj + 3.4;
  }
  const r = c.rayo;
  if (r && !r.cayo && c.reloj >= r.cae) {
    r.cayo = true;
    for (const p of equipo()) {
      if (peligroso(p) && distancia(p, r) < 72) {
        conJugador(p, () => tumbar(1.5));
      }
    }
  }
}

export function actualizarSolidos() {
  terreno.muebles = terreno.mundo.objetos
    .filter((a, i) => !terreno.clima.quitados.includes(i))
    .map((a) => a.slice(0, 4));
  terreno.muebles.push([1380, 110, 150, 120]);
  terreno.fondoLago = null;
}

function sacudir() {
  const c = terreno.clima;
  for (const p of equipo()) {
    if (!peligroso(p) || c.sacudidas.includes(p.numero)) {
      continue;
    }
    for (const [i, [x, y, w, h]] of terreno.mundo.objetos.entries()) {
      if (c.quitados.includes(i)) {
        continue;
      }
      const [a, b] = temblor(i);
      if (
        Math.hypot(
          Math.max(x + a - p.x, 0, p.x - x - a - w),
          Math.max(y + b - p.y, 0, p.y - y - b - h),
        ) <= 22
      ) {
        c.sacudidas.push(p.numero);
        conJugador(p, () => tumbar(1.45));
        break;
      }
    }
  }
}

export function temblor(i) {
  if (terreno.clima?.tipo !== 'sismo' || terreno.clima.reloj < terreno.clima.inicio) {
    return [0, 0];
  }
  const fase = (terreno.clima.reloj - terreno.clima.inicio) * 7 + i;
  return [32 * Math.cos(fase), 28 * Math.sin(fase)];
}

export function actividadMundo(dt) {
  const c = terreno.clima;
  if (!c) {
    return;
  }
  c.reloj += dt;
  if (terreno.mundo.aire && c.reloj >= c.proximoGiro - 1e-8) {
    c.proximoGiro += 10;
    girarViento();
  }
  if (!c.tipo && c.reloj >= c.proximo) {
    if (partida.aventura.evento == null || partida.aventura.fin <= partida.tiempo) {
      provocar(terreno.mundo.riesgos[c.ciclo++ % terreno.mundo.riesgos.length]);
    }
  }
  const activo = c.tipo && c.reloj >= c.inicio;
  if (terreno.mundo.agua) {
    const crecer = activo && (c.tipo === 'lluvia' || c.tipo === 'ciclon');
    c.crecida = Math.min(1, Math.max(0, c.crecida + (crecer ? dt / 6 : -dt / 8)));
  }
  if (!activo) {
    return;
  }
  if (c.tipo === 'sismo') {
    sacudir();
  }
  if (c.tipo === 'ciclon') {
    moverEscombros(dt);
  }
  if (c.tipo === 'ovni') {
    for (const p of equipo()) {
      if (peligroso(p) && !c.atrapados.includes(p.numero) && distancia(c.foco, p) < 97) {
        c.atrapados.push(p.numero);
        p.d = p.duracion = 1.65;
        p.abducido = partida.tiempo + 1.65;
        p.superFin = 0;
        p.patin = null;
        if (p === partida.heroe) {
          riesgos.patin = null;
        }
      }
    }
  }
  if (c.reloj >= c.fin) {
    c.tipo = null;
    c.proximo = c.reloj + 9 + Math.random() * 4;
    c.volando = [];
    c.rayo = null;
  }
}

// El decorado estático se pinta una vez. Los objetos móviles se dibujan encima.
export { intensidad, llueve };
