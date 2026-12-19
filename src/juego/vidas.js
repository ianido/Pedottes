/** Caídas, recuperación, donación y elección de una posición segura. */
import { datos } from '../base/recursos.js';
import { partida, riesgos, enlace, terreno, premios } from '../base/estado.js';
import { sonido, tono, reducido } from '../audio/efectos.js';
import { equipo, vecinos, posicion } from './equipo.js';
import { cerrarSala } from './resumen.js';
import { tierra, enLago } from '../mundo/lago.js';
import { transitable, distancia, separacion, visible } from '../mundo/colisiones.js';
import { circulo, texto, etiqueta } from '../vista/lienzo.js';
import { g } from '../base/pantalla.js';

export function tumbar(duracion = datos.CaidaNino, causante = null) {
  if (partida.heroe.reto || partida.heroe.d || partida.heroe.escudo || partida.modo !== 'juego') {
    return;
  }
  riesgos.patin = null;
  partida.heroe.d = partida.heroe.duracion = duracion;
  sonido(false);
  if (!partida.competitivo) {
    partida.caidas++;
  }
  if (--partida.heroe.vidas > 0) {
    return;
  }
  if (!enlace.codigo) {
    partida.modo = 'reintento';
    return;
  }
  if (equipo().length > 1 && equipo().every((p) => p.vidas <= 0)) {
    cerrarSala('derrota');
    return;
  }
  partida.heroe.causante = causante;
  esperarRescate(partida.heroe);
}

function esperarRescate(p) {
  p.recuperando = true;
  p.d = p.duracion = datos.Recuperacion;
  p.patin = p.mov = p.aparicion = null;
  p.escudo = 0;
  if (p === partida.heroe) {
    riesgos.patin = null;
  }
}

export function lugarLejano(p) {
  const lugares = [];
  for (let y = 165; y < 860; y += 65) {
    for (let x = 90; x < 1490; x += 65) {
      if (!tierra(x, y) || !transitable(p, x, y)) {
        continue;
      }
      const sitio = {
        x,
        y,
      };
      if (vecinos.some((v) => distancia(v, sitio) < 95)) {
        continue;
      }
      if (
        !p &&
        terreno.ventiladores.some((f) => Math.abs(f.x - x) < 105 && Math.abs(f.y - y) < 115)
      ) {
        continue;
      }
      if (!p && premios.corazones.some((c) => distancia(c, sitio) < 80)) {
        continue;
      }
      const margen = Math.min(
        p ? distancia(p, sitio) : Infinity,
        ...equipo()
          .filter((q) => q !== p)
          .map((q) => distancia(q, sitio)),
      );
      lugares.push({
        x,
        y,
        margen,
      });
    }
  }
  lugares.sort((a, b) => b.margen - a.margen);
  if (!lugares.length) {
    return;
  }
  const { x, y } = lugares[Math.floor(Math.random() * Math.ceil(lugares.length * 0.12))];
  return {
    x,
    y,
  };
}

export function reaparecer(jugador) {
  Object.assign(jugador, {
    vidas: jugador.recuperando ? 3 : Math.max(1, jugador.vidas),
    recuperando: false,
    causante: null,
    escudo: 2,
    d: 0,
    mov: null,
  });
  const sitio = lugarLejano(jugador);
  jugador.nado = 0;
  if (!sitio && terreno.mundo?.agua) {
    posicion(jugador);
  }
  if (sitio) {
    Object.assign(jugador, sitio, {
      aparicion: {
        ...sitio,
        inicio: partida.tiempo,
      },
    });
  }
}

export function puedeDonar(p, q) {
  return p !== q && q.recuperando && !p.d && !p.reto && p.vidas >= 2 && q.causante !== p.numero;
}
const radioRescate = separacion + 10;

export function avisoRescate() {
  tono([440, 660, 990], 'triangle', 0.2, 0.4);
}

export function recogerYReanimar() {
  const grupo = equipo();
  const participaron = new Set();
  for (const p of equipo()) {
    if (p.d || p.reto || p.wc) {
      continue;
    }
    for (let i = premios.corazones.length - 1; i >= 0; i--) {
      if (distancia(p, premios.corazones[i]) > 36) {
        continue;
      }
      premios.corazones.splice(i, 1);
      p.vidas++;
      tono([520, 660, 880], 'sine', 0.22, 0.35);
    }
    if (!enlace.codigo || participaron.has(p)) {
      continue;
    }
    const q = grupo.find(
      (q) =>
        puedeDonar(p, q) &&
        !participaron.has(q) &&
        distancia(p, q) <= radioRescate &&
        visible(p, q),
    );
    if (!q) {
      continue;
    }
    participaron.add(p);
    participaron.add(q);
    Object.assign(q, {
      vidas: 1,
      d: 0,
      recuperando: false,
      causante: null,
      escudo: 2,
      mov: null,
      aparicion: {
        x: q.x,
        y: q.y,
        inicio: partida.tiempo,
      },
    });
    if (enLago(q)) {
      reaparecer(q);
      q.vidas = 1;
    }
    p.ficha.rescates = (p.ficha.rescates || 0) + 1;
    p.vidas--;
    p.donacion = {
      inicio: partida.tiempo,
      deltaVida: -1,
    };
    q.donacion = {
      inicio: partida.tiempo,
      deltaVida: 1,
    };
    avisoRescate();
  }
}

export function sumar(valor) {
  const antes = Math.floor(partida.puntos / datos.PuntosCorazon);
  partida.puntos += valor;
  for (let i = antes; i < Math.floor(partida.puntos / datos.PuntosCorazon); i++) {
    crearCorazon();
  }
}

export function crearCorazon(duracion = datos.DuracionCorazon) {
  const sitio = lugarLejano(null);
  if (sitio && duracion > 0) {
    premios.corazones.push({
      ...sitio,
      vence: partida.tiempo + duracion,
    });
  }
}

export function caducarCorazones() {
  for (let i = premios.estallidos.length - 1; i >= 0; i--) {
    if (partida.tiempo - premios.estallidos[i].inicio >= 0.48) {
      premios.estallidos.splice(i, 1);
    }
  }
  for (let i = premios.corazones.length - 1; i >= 0; i--) {
    const c = premios.corazones[i];
    if (partida.tiempo + 1e-8 < c.vence) {
      continue;
    }
    premios.corazones.splice(i, 1);
    premios.estallidos.push({
      x: c.x,
      y: c.y,
      inicio: partida.tiempo,
    });
  }
}

export function dibujarCorazones() {
  if (partida.modo !== 'juego' && partida.modo !== 'puerta') {
    return;
  }
  for (const c of premios.corazones) {
    const falta = c.vence - partida.tiempo;
    const y = c.y + (reducido?.matches ? 0 : 4 * Math.sin(partida.tiempo * 4));
    circulo(c.x, y, 23, '#fff3bb', 3);
    texto('♥', c.x, y + 2, 35, '#ff3766', 3);
    if (falta <= 3) {
      etiqueta(Math.max(1, Math.ceil(falta)) + ' s', c.x, y - 39, 52, '#ffdf68');
    } else {
      texto('✦', c.x + 16, y - 16, 21, '#ffef71', 3);
    }
  }
  for (const e of premios.estallidos) {
    const k = Math.min(1, Math.max(0, (partida.tiempo - e.inicio) / 0.48));
    if (e.inicio > premios.ultimoPop + 0.09) {
      premios.ultimoPop = e.inicio;
      tono([380, 810, 135], 'triangle', 0.12, 0.17);
    }
    g.save();
    g.globalAlpha = 1 - k;
    texto('✹', e.x, e.y, reducido?.matches ? 42 : 40 + 40 * k, '#ffe667', 3);
    if (!reducido?.matches) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const r = (18 + 52 * k) * (i % 2 ? 0.8 : 1);
        circulo(
          e.x + Math.cos(a) * r,
          e.y + Math.sin(a) * r + 16 * k * k,
          6 - 4 * k,
          i % 2 ? '#ff4973' : '#ffdb59',
          2,
        );
      }
    }
    g.restore();
  }
}
