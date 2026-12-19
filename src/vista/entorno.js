/** Representación de fondos procedurales, meteorología y lago. */

import { sesion, terreno, partida } from '../interfaz/sesion.js';
import { barra, texto, circulo, oval, tinta, etiqueta } from './lienzo.js';
import { canvas, g } from '../base/pantalla.js';
import { temblor, intensidad } from '../mundo/clima.js';
import { reducido, tono } from '../audio/efectos.js';
import { avatar } from './actores.js';
import { lago, enLago } from '../mundo/agua.js';
import { arboles } from '../mundo/lago.js';
import { equipo } from '../juego/equipo.js';
export function sueloNuevo() {
  const { tema, suelo, acento } = terreno.mundo;
  if (!terreno.decorado) {
    barra(16, 92, 1528, 824, acento, 30);
    barra(30, 110, 1500, 790, suelo, 24);
    if (tema === 'escuela') {
      for (let i = 0; i < 19; i++) {
        barra(36, 137 + i * 41, 1488, 3, '#d79755');
      }
      for (let i = 0; i < 10; i++) {
        barra(72 + 151 * i, 145, 65, 730, '#ffefd138');
      }
      barra(538, 113, 484, 100, '#a45938');
      barra(547, 122, 466, 82, '#236561');
      texto('A B C    ✎    7 + 8 = 15', 780, 163, 31, '#fff8cb');
      for (let i = 0; i < 5; i++) {
        circulo(525 + i * 127, 506, 48, ['#ff9777', '#8bc3ef', '#c9e061', '#fa878c', '#b29be4'][i]);
      }
    } else if (tema === 'teatro') {
      barra(648, 119, 268, 780, '#b32958');
      barra(662, 119, 240, 780, '#ffcc67');
      barra(670, 119, 224, 780, '#d54b67');
      for (let i = 0; i < 20; i++) {
        barra(40 + i * 66, 110, 68, 67 + (i % 2) * 18, '#852549', 24);
        barra(43 + i * 66, 110, 54, 55 + (i % 2) * 18, '#df4667', 23);
        circulo(69 + i * 66, 156, 7, '#fff59e');
      }
      for (let j = 0; j < 4; j++) {
        texto('★', 780, 270 + j * 175, 64, '#ffc668', 3);
      }
    } else if (tema === 'plaza') {
      for (let i = 0; i < 21; i++) {
        for (let j = 0; j < 11; j++) {
          barra(37 + i * 71, 115 + j * 71, 68, 68, (i + j) % 2 ? '#c3ddeb' : '#b3d1e8', 6);
        }
      }
      barra(30, 351, 1500, 105, '#525876', 0);
      barra(561, 110, 125, 790, '#525876', 0);
      for (let i = 0; i < 23; i++) {
        barra(43 + i * 65, 400, 37, 6, '#ffdd7d');
      }
      for (let i = 0; i < 12; i++) {
        barra(620, 127 + i * 64, 6, 34, '#ffdd7d');
      }
      for (let i = 0; i < 7; i++) {
        barra(710 + i * 17, 362, 11, 80, '#fffdea', 2);
      }
    } else {
      for (let i = 0; i < 240; i++) {
        const x = 53 + ((i * 379) % 1440);
        const y = 128 + ((i * 193) % 740);
        oval(x, y, 7, 3, '#70412d29');
        if (i % 8 === 0) {
          texto(tema === 'zoo' ? '🐾' : '✿', x, y, 18, i % 3 ? '#fff6bb' : '#ff9897');
        }
      }
      if (tema === 'bosque') {
        oval(778, 501, 431, 281, '#4c9f66');
        oval(778, 501, 420, 272, '#ecc385');
        oval(778, 501, 372, 234, '#96cf68');
        for (let i = 0; i < 18; i++) {
          texto('✦', 80 + 74 * i, 143, 17, '#fbff86');
        }
      } else {
        barra(56, 355, 1452, 101, '#f9ac5d', 44);
        barra(56, 352, 1452, 93, '#ffeabe', 44);
        for (let i = 0; i < 17; i++) {
          barra(46 + i * 78, 110, 77, 43, i % 2 ? '#fff7d2' : '#37ad9c', 15);
        }
        texto('★  Z O O  ★', 780, 390, 38, '#ff9053', 4);
      }
    }
    terreno.decorado = document.createElement('canvas');
    terreno.decorado.width = 1560;
    terreno.decorado.height = 1000;
    terreno.decorado.getContext('2d').drawImage(canvas, 0, 0);
  } else {
    g.drawImage(terreno.decorado, 0, 0);
  }
  if (terreno.mundo.agua) {
    aguaVariable();
  }
  terreno.mundo.objetos.forEach(([x, y, w, h, k], i) => {
    if (terreno.clima.quitados.includes(i)) {
      return;
    }
    const [u, v] = temblor(sesion, i);
    if (terreno.clima.tipo === 'sismo') {
      barra(x - 54, y - 54, w + 108, h + 108, '#ff384951', 39);
    }
    g.save();
    g.translate(x + w / 2 + u, y + h / 2 + v);
    objeto(k, w, h);
    g.restore();
  });
}

function objeto(k, w, h) {
  const x = -w / 2;
  const y = -h / 2;
  oval(2, h / 2, w * 0.61, 12, '#38275841');
  if (k === 'arbol') {
    tronco(0, 0);
    return;
  }
  if (['pino', 'palma', 'farol'].includes(k)) {
    barra(-11, -83, 22, 110, '#633b3a');
    barra(-6, -83, 9, 105, '#ba7654');
    if (k === 'pino') {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(0, -84 - i * 26);
        g.lineTo(-60 + i * 10, 1 - i * 31);
        g.lineTo(60 - i * 10, 1 - i * 31);
        g.closePath();
        g.fillStyle = ['#127659', '#209760', '#7fce60'][i];
        g.fill();
        g.strokeStyle = '#1d5d49';
        g.lineWidth = 4;
        g.stroke();
      }
    } else if (k === 'palma') {
      for (let i = -2; i < 3; i++) {
        g.save();
        g.translate(0, -82);
        g.rotate(i * 0.98);
        oval(0, -26, 18, 42, i % 2 ? '#26895c' : '#85c649', 3);
        g.restore();
      }
      for (let i = -1; i <= 1; i++) {
        circulo(i * 16, -71 + (i % 2) * 7, 10, '#98502d', 2);
      }
    } else {
      barra(-25, -107, 50, 53, tinta);
      barra(-19, -100, 38, 38, '#fff4a5');
      barra(-31, -112, 62, 10, tinta);
      circulo(0, -119, 8, tinta);
      barra(-26, 4, 52, 23, tinta);
    }
    return;
  }
  if (k === 'pelota') {
    circulo(0, 0, 32, '#f96969', 4);
    circulo(0, 0, 20, '#ffeda9');
    circulo(0, 0, 11, '#5fcde2');
    return;
  }
  if (k === 'cono') {
    barra(-34, 19, 68, 15, tinta);
    barra(-23, -7, 46, 30, '#ff752e');
    barra(-17, -18, 34, 16, 'white');
    barra(-10, -37, 20, 22, '#ff752e');
    return;
  }
  if (k === 'rama' || k === 'troncos') {
    for (let i = -1; i <= 1; i++) {
      barra(x, i * 20 - 9, w, 21, '#814636');
      circulo(x + 12, i * 20, 11, '#ffca7b', 2);
    }
    if (k === 'rama') {
      oval(26, -28, 23, 15, '#71c037', 3);
    }
    return;
  }
  barra(x, y, w, h + 5, tinta, 11);
  barra(x + 4, y + 4, w - 8, h - 4, '#b46445', 8);
  switch (k) {
    case 'pupitre':
      barra(x + 4, y + 3, w - 8, h - 12, '#ffa84f');
      barra(-46, -19, 49, 31, '#fffcde', 3);
      for (let j = 0; j < 3; j++) {
        barra(-39, -13 + 7 * j, 34, 3, '#749ecc');
      }
      barra(14, -6, 38, 9, '#ee5369');
      break;
    case 'libros':
      for (let i = 0; i < 9; i++) {
        barra(
          x + 7 + i * 15,
          -24 + (i % 3) * 4,
          12,
          48 - (i % 3) * 4,
          ['#ffcb50', '#61d4d4', '#fd7783'][i % 3],
          3,
        );
      }
      break;
    case 'butacas':
      for (let i = -1; i <= 1; i++) {
        barra(i * 46 - 21, -34, 43, 61, '#921d45');
        barra(i * 46 - 19, -31, 38, 28, '#ff7793');
        barra(i * 46 - 18, 1, 36, 18, '#ee4268');
      }
      break;
    case 'piano':
      barra(x + 2, y, w - 4, h, tinta);
      texto('♫', 0, -16, 26, '#ffd558');
      for (let i = 0; i < 13; i++) {
        barra(x + 7 + i * 10, 0, 9, 26, '#fffbe4', 2);
        if (i % 3) {
          barra(x + 3 + i * 10, 0, 7, 15, tinta, 1);
        }
      }
      break;
    case 'muro':
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 2; j++) {
          barra(x + 4 + i * 34, y + 4 + j * 18, 32, 16, (i + j) % 2 ? '#ff9561' : '#dd7359', 3);
        }
      }
      break;
    case 'caja':
      for (let i of [-1, 1]) {
        g.save();
        g.rotate(i * 0.785);
        barra(-42, -6, 84, 12, '#ffc76e');
        g.restore();
      }
      break;
    case 'cebra':
      barra(x + 4, y + 3, w - 8, h - 5, '#fff9d9');
      for (let i = -3; i <= 3; i++) {
        barra(i * 18 - 4, -26, 9, 49, tinta, 4);
      }
      texto('🦓', 0, -30, 52);
      break;
    default:
      for (let i = -1; i <= 1; i++) {
        barra(x + 4, i * 18 - 7, w - 8, 13, '#ffb66b', 4);
      }
  }
}

function aguaVariable() {
  const r = terreno.clima.crecida;
  for (const [a, b, c] of [
    [329, 196, '#ffedb3'],
    [322, 190, '#78ebe1'],
    [305, 175, '#37c7d6'],
    [272, 153, '#229bbe'],
  ]) {
    oval(778, 501, a + r * 78, b + r * 58, c);
  }
  for (let i = 0; i < 18; i++) {
    barra(
      778 + Math.sin(i * 13) * 226 + (reducido?.matches ? 0 : Math.sin(partida.tiempo + i) * 13),
      501 + Math.cos(i * 7) * 97,
      23,
      4,
      '#b8ffff98',
    );
  }
}

function molinillo() {
  const c = terreno.clima;
  const n = intensidad(sesion);
  g.save();
  g.translate(1214, 954);
  barra(-110, -31, 219, 69, '#241832', 17);
  g.save();
  g.translate(-70, 1);
  g.rotate((c.direccion * Math.PI) / 4);
  barra(0, -3, 33, 6, '#fff6aa', 1);
  g.beginPath();
  g.moveTo(45, 0);
  g.lineTo(28, -10);
  g.lineTo(28, 10);
  g.fillStyle = '#ffe664';
  g.fill();
  if (!reducido?.matches) {
    g.rotate(partida.tiempo * n * 1.85);
  }
  for (let j = 0; j < 4; j++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(7, -19);
    g.lineTo(-11, -19);
    g.closePath();
    g.fillStyle = j % 2 ? '#63e6ff' : '#ff7386';
    g.fill();
  }
  circulo(0, 0, 5, '#fff3b8');
  g.restore();
  texto(
    ['', 'Suave', 'Medio', 'Fuerte', 'Ciclón'][n] +
      ' · ' +
      Math.ceil(c.proximoGiro - c.reloj) +
      ' s',
    34,
    -10,
    17,
  );
  for (let i = 0; i < 4; i++) {
    barra(
      -18 + i * 27,
      7,
      23,
      10,
      i < n ? ['#80edc7', '#8ae980', '#ffcb5f', '#ff6d78'][i] : '#524060',
      4,
    );
  }
  g.restore();
}
let ultimoAvisoMundo = '';

export function efectosMundo() {
  const c = terreno.clima;
  if (!c || partida.modo !== 'juego') {
    return;
  }
  if (terreno.mundo.aire) {
    molinillo();
  }
  if (!c.tipo) {
    ultimoAvisoMundo = '';
    return;
  }
  const aviso = c.reloj < c.inicio;
  const titulo = {
    sismo: 'Terremoto · ¡Aléjate de los objetos!',
    lluvia:
      'Lluvia a la ' +
      (c.mitad < 0 ? 'izquierda' : 'derecha') +
      (terreno.mundo.agua ? ' · ¡Sube el lago!' : ''),
    ciclon: 'Ciclón · ¡Esquiva objetos y rayos!',
    ovni: '¡OVNI! Sal del círculo violeta',
  }[c.tipo];
  const id = c.tipo + aviso + (c.rayo?.cayo ? c.rayo.cae : '');
  if (ultimoAvisoMundo !== id) {
    ultimoAvisoMundo = id;
    tono(
      c.rayo?.cayo
        ? [170, 72, 53]
        : c.tipo === 'ovni'
          ? [430, 780, 510, 990]
          : aviso
            ? [493, 330, 493]
            : [198, 148, 110],
      'triangle',
      0.16,
      0.45,
    );
  }
  g.save();
  g.beginPath();
  g.rect(30, 110, 1500, 790);
  g.clip();
  if (c.tipo === 'lluvia' || c.tipo === 'ciclon') {
    const izq = c.mitad === 1 ? 780 : 30;
    const ancho = c.mitad ? 750 : 1500;
    g.fillStyle = aviso ? '#6b81cb24' : '#294b9561';
    g.fillRect(izq, 110, ancho, 790);
    if (!aviso) {
      const reloj = reducido?.matches ? 0 : partida.tiempo;
      g.strokeStyle = '#cbf8ffc0';
      g.lineWidth = 2.4;
      g.beginPath();
      for (let i = 0; i < ancho * 0.15; i++) {
        const x = izq + ((i * 247 + reloj * (130 + terreno.clima.u * 112)) % ancho);
        const y = 110 + ((i * 121 + reloj * 710) % 790);
        g.moveTo(x, y);
        g.lineTo(x + terreno.clima.u * 10, y + 17);
      }
      g.stroke();
    }
    for (const o of c.volando) {
      const falta = o.sale - c.reloj;
      if (falta > 0) {
        texto(
          '!',
          Math.max(57, Math.min(1500, o.x)),
          Math.max(138, Math.min(872, o.y)),
          49,
          '#ffdd58',
          6,
        );
        continue;
      }
      g.save();
      g.translate(o.x, o.y);
      circulo(0, 0, 33, '#ffa54894', 2);
      if (!reducido?.matches) {
        g.rotate(-falta * 4);
      }
      const escala = ['arbol', 'pino', 'palma', 'farol'].includes(o.tipo) ? 0.32 : 0.55;
      g.scale(escala, escala);
      objeto(o.tipo, 90, 64);
      g.restore();
    }
    const r = c.rayo;
    if (r && c.reloj < r.cae + 0.35) {
      circulo(r.x, r.y, 72, r.cayo ? '#fff2a091' : '#ff4c706b', 3);
      texto('⚡', r.x, r.y, 43, '#ffea4f', 3);
      if (r.cayo) {
        g.strokeStyle = '#fff490';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(r.x - 23, 110);
        g.lineTo(r.x + 27, r.y - 94);
        g.lineTo(r.x - 13, r.y - 100);
        g.lineTo(r.x, r.y);
        g.stroke();
      }
    }
  }
  if (c.tipo === 'ovni') {
    const { x, y } = c.foco;
    circulo(x, y, 97, '#9b4ada66', 4);
    const h = y < 275 ? 144 : -144;
    g.save();
    g.translate(x, y);
    g.fillStyle = aviso ? '#e3a9ef66' : '#dfffa2ab';
    g.beginPath();
    g.moveTo(-24, h);
    g.lineTo(-93, 0);
    g.lineTo(93, 0);
    g.lineTo(24, h);
    g.fill();
    oval(0, h - 14, 38, 30, '#9dfbff', 4);
    oval(0, h - 15, 23, 21, '#a7ed60', 3);
    for (const i of [-1, 1]) {
      oval(i * 9, h - 17, 5, 8, tinta);
    }
    oval(0, h, 65, 17, '#9557ce', 4);
    for (let i = -2; i <= 2; i++) {
      circulo(i * 23, h, 5, '#fff686');
    }
    g.restore();
  }
  g.restore();
  etiqueta(
    titulo + (aviso ? '  ' + Math.ceil(c.inicio - c.reloj) + ' s' : ''),
    780,
    partida.heroe.y < 225 ? 861 : 133,
    540,
    '#fff19a',
  );
}

export function flotarOvni(p) {
  const falta = p.abducido - partida.tiempo;
  const arriba = p.y < 275 ? 1 : -1;
  g.translate(0, arriba * (reducido?.matches ? 0 : 127 * (1 - falta / 1.65)));
  const tam = Math.min(1, 0.25 + falta * 0.68);
  g.scale(tam, tam);
  avatar({
    ...p,
    d: 0,
  });
}

function tronco(x, y) {
  oval(x + 8, y + 7, 57, 24, '#43865488');
  barra(x - 21, y - 58, 42, 72, '#643b39');
  barra(x - 14, y - 46, 27, 56, '#ad653b');
  for (const [u, v, r] of [
    [-28, -48, 33],
    [26, -45, 37],
    [0, -74, 42],
  ]) {
    circulo(x + u, y + v, r, '#348858', 4);
    circulo(x + u - 2, y + v - 6, r - 5, '#63b84e');
    oval(x + u - 9, y + v - 19, 14, 7, '#a6dc59');
  }
  for (const i of [-1, 1]) {
    circulo(x + i * 23, y - 49, 7, '#ff8263', 2);
  }
}

export function dibujarParque() {
  if (!terreno.fondoLago) {
    barra(16, 92, 1528, 824, '#41734e', 30);
    barra(30, 110, 1500, 790, '#96d96b', 24);
    for (let i = 0; i < 205; i++) {
      const x = 52 + ((i * 379) % 1451);
      const y = 136 + ((i * 193) % 741);
      oval(x, y, 6, 3, '#78be56');
      if (i % 5 === 0) {
        texto('✿', x + 9, y - 7, 17, i % 2 ? '#fffed0' : '#ff98ac', 1);
      }
    }
    for (const [a, b, c] of [
      [467, 297, '#72bb57'],
      [458, 288, '#f1bd74'],
      [447, 277, '#ffe1a1'],
      [374, 222, '#a9df68'],
      [347, 211, '#ffdf89'],
      [331, 197, '#fff0b1'],
      [322, 190, '#77ebe4'],
      [303, 174, '#35c7d6'],
      [267, 150, '#22adcc'],
    ]) {
      oval(lago.x, lago.y, a, b, c);
    }
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      oval(778 + 412 * Math.cos(a), 501 + 247 * Math.sin(a), 10, 5, '#eac284');
    }
    for (let i = 0; i < 22; i++) {
      const x = 45 + i * 64;
      barra(x, 111, 16, 46, '#98594c', 4);
      barra(x + 3, 111, 10, 40, '#f7c487', 4);
    }
    barra(36, 122, 1350, 12, '#b1684e', 4);
    for (const [x, y, w, h] of arboles.filter((a, i) => !terreno.clima.quitados.includes(i))) {
      tronco(x + w / 2, y + h / 2);
    }
    for (const [x, y] of [
      [547, 424],
      [995, 588],
      [855, 350],
      [625, 632],
    ]) {
      oval(x, y, 21, 12, '#15797d');
      oval(x, y - 3, 20, 11, '#73c955');
      texto('✿', x - 8, y - 8, 20, '#ffacc7', 2);
    }
    terreno.fondoLago = document.createElement('canvas');
    terreno.fondoLago.width = 1560;
    terreno.fondoLago.height = 1000;
    terreno.fondoLago.getContext('2d').drawImage(canvas, 0, 0);
  } else {
    g.drawImage(terreno.fondoLago, 0, 0);
  }
  if (terreno.clima.crecida > 0) {
    aguaVariable();
    return;
  }
  for (let i = 0; i < 22; i++) {
    const x = 778 + Math.sin(i * 13) * 223;
    const y = 501 + Math.cos(i * 7) * 100;
    barra(
      x + (reducido?.matches ? 0 : Math.sin(partida.tiempo * 1.5 + i) * 12),
      y,
      17 + (i % 4) * 5,
      4,
      '#c4ffff89',
    );
  }
}

export function ondasNado(p) {
  oval(0, 0, 29, 6, '#acffffba');
  oval(0, -2, 22, 4, '#269fcf');
  for (const i of [-1, 1]) {
    circulo(i * 29, Math.sin(partida.tiempo * 9) * 3, 4, '#e8ffff');
  }
}

export function dibujarCocodrilos() {
  for (const c of terreno.cocodrilos) {
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.angulo);
    const k = reducido?.matches ? 0 : Math.sin(partida.tiempo * 13);
    oval(-14, 0, 49, 19, '#b2f5f799');
    for (let i = 4; i > 0; i--) {
      circulo(-17 - i * 8, k * i * 2, 14 - i * 2, '#3f9050', 2);
    }
    oval(-9, 0, 25, 16, '#589f40', 3);
    for (const x of [-23, -12, -1]) {
      circulo(x, 0, 5, '#c8ec63', 1);
    }
    oval(22, 0, 21, 13, '#275134', 2);
    for (const i of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        circulo(14 + j * 7, i * 11, 3, 'white');
      }
    }
    oval(22, 0, 20, 9 + k * 1.6, '#91ce49', 2);
    for (const i of [-1, 1]) {
      circulo(8, i * 9, 8, '#ffffcd', 2);
      circulo(11, i * 9, 3, tinta);
      circulo(35, i * 4, 2, tinta);
    }
    g.restore();
  }
  for (const p of equipo(sesion)) {
    if (p.mordisco > partida.tiempo) {
      etiqueta('¡ÑAM!', p.x, p.y - 62, 94, '#ffdd6f');
    }
  }
}

export function avisoLago() {
  if (!enLago(sesion, partida.heroe) || partida.heroe.d) {
    return;
  }
  const n = Math.max(0, Math.ceil(3 - (partida.heroe.nado || 0)));
  etiqueta(
    n ? 'Cocodrilo en ' + n + ' s' : '¡A la orilla!',
    780,
    177,
    222,
    n ? '#ffe473' : '#ff95a1',
  );
}
