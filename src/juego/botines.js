/** Comida y recompensas al derrotar a un jefe, con recogida exclusiva. */
import { partida, premios } from '../base/estado.js';
import { Recarga, datos } from '../base/recursos.js';
import { distancia, rumbos, libre, visible } from '../mundo/colisiones.js';
import { tono, reducido } from '../audio/efectos.js';
import { g } from '../base/pantalla.js';
import { tinta, texto } from '../vista/lienzo.js';

// El anfitrión elige la comida y resuelve el primer contacto de cada paso.
const comidas = {
  chile: {
    nombre: 'Chile',
    efecto: 'Fuego rápido',
    color: '#ff793f',
  },
  frijoles: {
    nombre: 'Frijoles',
    efecto: 'Disparo triple',
    color: '#ffab91',
  },
  refresco: {
    nombre: 'Refresco',
    efecto: 'Eructo expansivo',
    color: '#ffdc54',
  },
  brocoli: {
    nombre: 'Brócoli',
    efecto: 'Nube gigante',
    color: '#75e863',
  },
  helado: {
    nombre: 'Helado',
    efecto: 'Congelación',
    color: '#89eeff',
  },
  ajo: {
    nombre: 'Ajo',
    efecto: 'Tres rebotes',
    color: '#dcacff',
  },
};
const menu = Object.keys(comidas);
const poderDe = (p) => (p.poder && p.poder.fin > partida.tiempo + 1e-8 ? p.poder.tipo : null);
const recargaDe = (p) => (poderDe(p) === 'refresco' ? 1.25 : Recarga);

export function soltarComida(p) {
  const tipo = menu[Math.floor(Math.random() * menu.length)];
  const sitio = {
    x: p.x,
    y: p.y,
  };
  if (premios.botines.some((c) => distancia(c, p) < 55)) {
    for (const [u, v] of rumbos) {
      const q = {
        x: p.x + u * 64,
        y: p.y + v * 64,
      };
      if (
        libre(q.x, q.y, 21) &&
        visible(p, q) &&
        !premios.botines.some((c) => distancia(c, q) < 55)
      ) {
        Object.assign(sitio, q);
        break;
      }
    }
  }
  premios.botines.push({
    ...sitio,
    tipo,
    id: ++premios.idComida,
    inicio: partida.tiempo,
  });
}

export function sonidoComida() {
  [523, 659, 784, 1046].forEach((f, i) => tono([f * 0.9, f, f], 'sine', 0.15, 0.21, i * 0.065));
}

function instanteContacto(a, p, c) {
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

export function recogerComida(antes) {
  if (!antes) {
    return;
  }
  for (let i = premios.botines.length - 1; i >= 0; i--) {
    const c = premios.botines[i];
    let primero = Infinity;
    let ganador = null;
    for (const [jugador, a] of antes) {
      if (jugador.d || jugador.reto || !visible(jugador, c)) {
        continue;
      }
      const instante = instanteContacto(a, jugador, c);
      if (instante === Infinity) {
        continue;
      }
      if (instante < primero || (instante === primero && Math.random() < 0.5)) {
        primero = instante;
        ganador = jugador;
      }
    }
    if (!ganador) {
      continue;
    }
    premios.botines.splice(i, 1);
    ganador.poder = {
      tipo: c.tipo,
      id: c.id,
      fin: partida.tiempo + datos.DuracionPoder,
    };
    sonidoComida();
  }
}
const duracionPum = 1.05;

export function victoriaJefe(e) {
  const tonoBase = e.rosa ? 587 : e.agente ? 494 : 523;
  tono([200, 95, 57, 39], 'sine', 0.31, 0.31);
  tono([360, 183, 73], 'triangle', 0.11, 0.18);
  [1, 1.25, 1.5, 2].forEach((k, i) => {
    const f = tonoBase * k;
    tono([f * 0.96, f, f], 'triangle', 0.135, 0.29, 0.075 + i * 0.075);
  });
}

export function explotarJefe(p) {
  const e = {
    id: ++premios.secuenciaJefe,
    x: p.x,
    y: p.y - 18,
    inicio: partida.tiempo,
    rosa: !!p.lanza,
    agente: !!p.agente,
  };
  premios.explosiones.push(e);
  victoriaJefe(e);
}

export function dibujarExplosiones() {
  if (!premios.explosiones.length) {
    return;
  }
  g.save();
  g.beginPath();
  g.rect(30, 110, 1500, 790);
  g.clip();
  for (const e of premios.explosiones) {
    const edad = Math.max(0, partida.tiempo - e.inicio);
    const k = edad / duracionPum;
    if (k >= 1) {
      continue;
    }
    const acento = e.rosa ? '#ff559b' : e.agente ? '#6feaff' : '#ff8b38';
    const colores = [acento, '#fff07b', '#72ffe1', '#ff84cb', '#fff6cf'];
    const quieto = reducido?.matches;
    const radio = quieto ? 60 : 18 + 72 * (1 - (1 - Math.min(1, edad / 0.29)) ** 3);
    g.save();
    g.translate(e.x, e.y);
    if (edad < 0.5) {
      g.globalAlpha = 1 - edad * 2;
      g.beginPath();
      g.arc(0, 0, radio * 1.29, 0, Math.PI * 2);
      g.strokeStyle = '#fff4bc';
      g.lineWidth = 8;
      g.stroke();
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        const r = radio * (i % 2 ? 0.64 : 1);
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.lineWidth = 5;
      g.strokeStyle = tinta;
      g.stroke();
      g.fillStyle = acento;
      g.fill();
    }
    if (!quieto) {
      g.globalAlpha = Math.min(1, (1 - k) * 2);
      for (let i = 0; i < 28; i++) {
        const a = i * 2.4 + e.id;
        const r = (98 + (i % 6) * 18) * (1 - (1 - k) ** 3);
        g.save();
        g.translate(Math.cos(a) * r, Math.sin(a) * r - 88 * k + 182 * k * k);
        g.rotate(a + 6 * k);
        if (i % 4 === 0) {
          texto('★', 0, 0, 25, colores[i % 5], 3);
        } else {
          g.fillStyle = colores[i % 5];
          g.fillRect(-4, -8, 8, 16);
        }
        g.restore();
      }
    }
    g.restore();
    g.save();
    g.globalAlpha = Math.min(1, (1 - k) * 4);
    g.translate(Math.max(122, Math.min(1438, e.x)), Math.max(159, e.y - (quieto ? 0 : 70 * k)));
    if (!quieto) {
      g.rotate(-0.12);
    }
    const tam = quieto ? 41 : 42 + 14 * Math.sin(Math.PI * Math.min(1, edad / 0.3));
    texto('¡PUM!', 0, 4, tam, acento, 10);
    texto('¡PUM!', 0, 0, tam, '#fff39a', 5);
    g.restore();
  }
  g.restore();
}
export { poderDe, recargaDe, comidas, menu, duracionPum };
