/** Intermedios del modo Fiesta. Conservan el equipo de la sala anterior. */
import { puedeAvanzar } from './resumen.js';
import {
  partida,
  riesgos,
  terreno,
  enlace,
  controlesLocales,
  sonidoLocal,
  teclas,
  nubes,
} from '../base/estado.js';
import { iniciar } from './salas.js';
import { g } from '../base/pantalla.js';
import { vecinos, equipo } from './equipo.js';
import { distancia, mover } from '../mundo/colisiones.js';
import { sonidoComida } from './botines.js';
import { sonido, tono, aplausos, reducido } from '../audio/efectos.js';
import { orientar } from '../entrada/escritorio.js';
import { Paso } from '../base/recursos.js';
import { moverInvitados } from '../red/anfitrion.js';
import { barra, circulo, texto, tinta, oval, etiqueta } from '../vista/lienzo.js';
import { visual } from '../red/latencia.js';
import { avatar } from '../vista/actores.js';

// Intermedios de fiesta. Los jugadores conservan vidas, puntos y poderes de su sala.
const juegosCortos = ['¡Atrapa al pollo!', '¡El suelo es lava!', '¡Pasa la patata!'];

export function siguiente() {
  if (!puedeAvanzar()) {
    return;
  }
  if (!partida.aventura.fiestero || partida.sala % 2 || partida.sala > 4) {
    return iniciar(partida.sala + 1);
  }
  partida.modo = 'mini';
  teclas.clear();
  riesgos.patin = riesgos.rastro = riesgos.jefe = null;
  vecinos.length = nubes.length = 0;
  terreno.muebles = [];
  terreno.ventiladores = [];
  const tipo = partida.sala === 4 && equipo().length === 1 ? 0 : partida.sala / 2;
  partida.aventura.mini = {
    tipo,
    fin: partida.tiempo + 20,
    cambio: partida.tiempo + (tipo === 1 ? 3.75 : 3),
    x: 780,
    y: 510,
    portador: 1,
    pase: partida.tiempo + 0.8,
  };
  for (const p of equipo()) {
    Object.assign(p, {
      x: 280 + 320 * (p.numero - 1),
      y: 745,
      d: 0,
      patin: null,
      mov: null,
      escudo: 0,
      tantosMini: 0,
      aparicion: null,
    });
  }
}
// Probar rutas cortas y largas. Penalizar tanto a los perseguidores como a las esquinas.

export function correrPollo(m, dt) {
  const grupo = equipo();
  const solo = grupo.length === 1;
  const distanciaMinima = (q) => Math.min(...grupo.map((p) => distancia(p, q)));
  const d = distanciaMinima(m);
  if (d < 54) {
    const cerca = grupo
      .filter((p) => distancia(p, m) < 54)
      .sort((a, b) => distancia(a, m) - distancia(b, m));
    cerca[0].tantosMini++;
    let mejor = -1;
    let sitio;
    for (let i = 0; i < 24; i++) {
      const q = {
        x: 185 + Math.random() * 1190,
        y: 230 + Math.random() * 540,
      };
      const margen = distanciaMinima(q);
      if (margen > mejor) {
        mejor = margen;
        sitio = q;
      }
      if (margen > 400) {
        break;
      }
    }
    Object.assign(m, sitio, {
      vx: 0,
      vy: 0,
      decidir: 0,
      salto: partida.tiempo,
    });
    sonidoComida();
    return;
  }
  if (!m.decidir || partida.tiempo >= m.decidir) {
    m.decidir = partida.tiempo + (solo ? 0.29 : 0.15);
    let mejor = -Infinity;
    const velocidad = solo ? 151 : 197;
    const carrera = d < 220 && Math.sin(partida.tiempo * 4.5) > 0.36 ? 1.19 : 1;
    const fase = Math.random() * 0.26;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12 + fase;
      const u = Math.cos(a);
      const v = Math.sin(a);
      let valor = ((m.vx || 0) * u + (m.vy || 0) * v) * 0.16 + Math.random() * (solo ? 55 : 14);
      for (const radio of [74, 175]) {
        const q = {
          x: m.x + u * radio,
          y: m.y + v * radio,
        };
        const borde = Math.min(q.x - 76, 1484 - q.x, q.y - 165, 840 - q.y);
        valor += Math.min(85, borde) * (borde < 0 ? 3 : 0.53);
        valor += Math.min(430, distanciaMinima(q));
        for (const p of grupo) {
          valor -= 7200 / (distancia(q, p) + 25);
        }
      }
      if (valor > mejor) {
        mejor = valor;
        m.ux = u * velocidad * carrera;
        m.uy = v * velocidad * carrera;
      }
    }
  }
  const giro = 1 - Math.exp(-dt * 10);
  m.vx = (m.vx || 0) * (1 - giro) + m.ux * giro;
  m.vy = (m.vy || 0) * (1 - giro) + m.uy * giro;
  m.x = Math.max(75, Math.min(1485, m.x + m.vx * dt));
  m.y = Math.max(162, Math.min(841, m.y + m.vy * dt));
}

function rondaLava(m) {
  for (const p of equipo()) {
    if (!p.vidas) {
      continue;
    }
    if (distancia(p, m) <= 175) {
      p.tantosMini++;
      continue;
    }
    p.vidas--;
    p.quemado = partida.tiempo + 1.28;
    p.d = p.duracion = 0.78;
    p.mov = null;
    if (!p.vidas) {
      p.d = 30;
    }
    if (p === partida.heroe) {
      sonido(false);
    }
  }
  if (equipo().every((p) => !p.vidas)) {
    partida.modo = enlace.codigo ? 'derrota' : 'reintento';
    teclas.clear();
    return;
  }
  m.cambio += 3.75;
  // El próximo círculo debe quedar al alcance incluso tras la caída.
  m.ultimoCentro = {
    x: m.x,
    y: m.y,
    hasta: partida.tiempo + 0.59,
  };
  const jugando = equipo().filter((p) => p.vidas > 0);
  let sitio = {
    x: 780,
    y: 510,
  };
  let mejor = Infinity;
  for (let i = 0; i < 36; i++) {
    const q = {
      x: 240 + Math.random() * 1080,
      y: 305 + Math.random() * 395,
    };
    const coste =
      Math.max(...jugando.map((p) => distancia(q, p))) + Math.max(0, 360 - distancia(m, q)) * 2;
    if (coste < mejor) {
      mejor = coste;
      sitio = q;
    }
    if (coste < 675 && distancia(m, q) > 350) {
      break;
    }
  }
  Object.assign(m, sitio);
  tono([330, 440, 660], 'triangle', 0.15, 0.26);
}

export function pasoMini(dt) {
  const m = partida.aventura.mini;
  if (partida.tiempo >= m.fin) {
    if (!m.ganadores) {
      const max = Math.max(
        ...equipo()
          .filter((p) => p.vidas)
          .map((p) => p.tantosMini),
      );
      m.ganadores = equipo()
        .filter((p) => p.vidas && max > 0 && p.tantosMini === max)
        .map((p) => p.numero);
      aplausos();
    }
    if (partida.tiempo >= m.fin + 2.5) {
      for (const p of equipo()) {
        if (m.ganadores.includes(p.numero)) {
          p.vidas++;
        }
      }
      partida.modo = 'resumen';
      iniciar(partida.sala + 1);
    }
    return;
  }
  if (m.tipo === 1) {
    for (const p of equipo()) {
      if (p.d && p.vidas) {
        p.d = Math.max(0, p.d - dt);
      }
    }
  }
  const paso = Math.min(orientar(), Paso * dt);
  if (paso) {
    mover(partida.heroe, controlesLocales.direccionX * paso, controlesLocales.direccionY * paso);
  }
  moverInvitados(dt);
  if (m.tipo === 0) {
    correrPollo(m, dt);
  } else if (m.tipo === 1) {
    if (partida.tiempo >= m.cambio) {
      rondaLava(m);
    }
  } else {
    const a = equipo().find((q) => q.numero === m.portador) || partida.heroe;
    const b = equipo().find((q) => q !== a && distancia(q, a) < 54);
    if (b && partida.tiempo >= m.pase) {
      m.portador = b.numero;
      m.pase = partida.tiempo + 1;
      sonido(false);
    }
    if (partida.tiempo >= m.cambio) {
      for (const p of equipo()) {
        if (p !== a) {
          p.tantosMini++;
        }
      }
      m.cambio += 3;
    }
  }
}

export function pintarMini() {
  const m = partida.aventura.mini;
  g.fillStyle = '#322242';
  g.fillRect(0, 0, 1560, 1000);
  barra(30, 110, 1500, 790, m.tipo === 1 ? '#df5545' : '#347596', 22);
  for (let x = 80; x < 1500; x += 90) {
    for (let y = 155; y < 890; y += 90) {
      circulo(x, y, 7, '#ffffff24');
    }
  }
  circulo(939, 46, 30, sonidoLocal.mudo ? '#b13b5d' : '#367595');
  texto(sonidoLocal.mudo ? '×' : '♫', 939, 46, 34);
  texto(juegosCortos[m.tipo], 310, 52, 39, '#ffdc57');
  texto(Math.max(0, Math.ceil(m.fin - partida.tiempo)) + ' s', 780, 51, 42);
  texto(enlace.codigo, 1180, 54, 24);
  if (m.tipo === 1) {
    const queda = Math.min(m.cambio, m.fin) - partida.tiempo;
    if (m.ultimoCentro?.hasta > partida.tiempo) {
      const { x, y, hasta } = m.ultimoCentro;
      g.save();
      g.globalAlpha = (hasta - partida.tiempo) * 1.2;
      circulo(x, y, 175, '#873848', 5);
      texto('0', x, y, 62, '#ffd96c');
      g.restore();
    }
    circulo(m.x, m.y, 175, '#86efaf', 6);
    g.beginPath();
    g.arc(m.x, m.y, 160, -Math.PI / 2, -Math.PI / 2 + (Math.max(0, queda) * 2 * Math.PI) / 3.75);
    g.strokeStyle = queda < 1 ? '#f54a3b' : '#2e995e';
    g.lineWidth = 10;
    g.stroke();
    texto(m.cambio < m.fin ? Math.max(0, Math.ceil(queda)) : '✓', m.x, m.y, 62, tinta);
  }
  if (!m.tipo) {
    g.save();
    g.translate(m.x, m.y);
    g.scale(m.vx < 0 ? -1 : 1, 1);
    oval(0, 19, 28, 7, '#14264066');
    const brinco = reducido?.matches ? 0 : Math.sin(partida.tiempo * 24) * 4;
    for (const i of [-1, 1]) {
      barra(i * 10 - 5, 14 + i * brinco, 14, 7, '#ff9c31');
    }
    g.translate(0, -Math.abs(brinco));
    circulo(-21, -7, 11, '#ffbd56', 3);
    circulo(8, -25, 12, '#ff6473', 3);
    circulo(0, 0, 23, '#fffbdc', 3);
    oval(-12, 0, 13, 8, '#ffdb7b', 2);
    circulo(10, -7, 4, tinta);
    barra(17, -2, 17, 9, '#ff9a29');
    g.restore();
  }
  for (const p of equipo()) {
    const pos = visual(p);
    g.save();
    g.translate(pos.x, pos.y);
    avatar(p);
    g.restore();
    if (m.tipo === 2 && p.numero === m.portador) {
      etiqueta('¡Patata!', pos.x, pos.y - 78, 132, '#ffbd6b');
    }
    if (m.tipo === 1 && (p.quemado > partida.tiempo || !p.vidas)) {
      etiqueta(p.vidas ? '¡Ay!  −1 ♥' : 'Fuera de la prueba', pos.x, pos.y - 72, 200, '#ffcf55');
    }
    texto(
      p.nombre + (m.tipo === 1 ? '  ♥ ' + p.vidas : '') + '  ★ ' + p.tantosMini,
      pos.x,
      pos.y + 44,
      21,
      'white',
      4,
    );
  }
  texto(
    [
      'Toca al pollo tantas veces como puedas',
      '¡Entra al círculo verde antes del cero o pierdes una vida!',
      'Toca a otro para pasarle la patata. Cada 3 s puntúan quienes estén libres.',
    ][m.tipo],
    780,
    950,
    26,
  );
  if (m.ganadores) {
    etiqueta(
      m.ganadores.length
        ? '♥ +1    ' +
            equipo()
              .filter((p) => m.ganadores.includes(p.numero))
              .map((p) => p.nombre)
              .join('  •  ')
        : '¡Buen intento!',
      780,
      458,
      1210,
      '#ffde59',
    );
  }
}
