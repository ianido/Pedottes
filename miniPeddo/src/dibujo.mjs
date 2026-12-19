// Presentación pura. Convertimos los muñecos y el césped en imágenes reutilizables.
// No hay posiciones de juego escondidas en el canvas: todo viene de la escena.
import { visual } from './replica.mjs';
import { mundo } from './ajustes.mjs';
export const colores = ['#ffd44f', '#55cafa', '#ff849b', '#bb98ff', '#ffa266'];
export const nombre = (puesto) => (puesto ? 'J' + puesto : 'BOT');
const tinta = '#20294a';

function imagen(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  dibujar(c.getContext('2d'));
  return c;
}
function figura(g, color, trazo = 0) {
  g.fillStyle = color;
  g.fill();
  if (trazo) {
    g.lineWidth = trazo;
    g.strokeStyle = tinta;
    g.stroke();
  }
}
function ovalo(g, x, y, w, h, color, trazo = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  figura(g, color, trazo);
}
function caja(g, x, y, w, h, r, color, trazo = 0) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  figura(g, color, trazo);
}

const personajes = colores.map((color, i) =>
  imagen(320, 320, (g) => {
    g.translate(160, 160);
    g.scale(4, 4);
    g.lineCap = 'round';
    if (!i) {
      caja(g, -1, -32, 2, 17, 1, tinta);
      ovalo(g, 0, -31, 4, 4, '#fd807c', 2.5);
    } else {
      ovalo(g, -6, -20, 6, 9, color, 3);
      ovalo(g, 3, -19, 5, 7, color, 3);
    }
    for (const lado of [-1, 1]) {
      ovalo(g, lado * 13, 19, 9, 6, '#fffdf2', 3);
      ovalo(g, lado * 23, 5, 6, 8, color, 3);
    }
    caja(g, -23, -22, 46, 41, i ? 17 : 10, color, 3);
    caja(g, -21, -7, 42, 24, i ? 14 : 8, '#20294a27');
    caja(g, -21, -20, 42, 32, i ? 14 : 9, color);
    if (!i) caja(g, -19, -14, 38, 23, 8, tinta);
    for (const x of [-7, 13]) {
      ovalo(g, x, -5, 2.8, 5, i ? tinta : 'white');
      if (i) ovalo(g, x + 0.7, -7, 1, 1, 'white');
      ovalo(g, x + (x < 0 ? -4 : 3), 2.3, 4, 2.2, '#ff617d');
    }
    g.beginPath();
    g.moveTo(0, 1);
    g.quadraticCurveTo(3, 6, 6, 1);
    g.strokeStyle = i ? tinta : 'white';
    g.lineWidth = 2;
    g.stroke();
    ovalo(g, -13, -14, 3.5, 2, '#ffffff9e');
  }),
);

const nube = imagen(184, 152, (g) => {
  g.translate(92, 76);
  g.scale(2, 2);
  const bolas = [
    [-28, 9, 8],
    [-16, 2, 12],
    [-4, -7, 15],
    [12, -4, 12],
    [17, 8, 12],
    [0, 12, 15],
    [-15, 13, 10],
  ];
  for (const borde of [6, 0]) for (const [x, y, r] of bolas) ovalo(g, x, y, r, r, '#c4fa72', borde);
  ovalo(g, -9, -13, 5, 3, 'white');
  ovalo(g, 13, 6, 3, 3, '#8dd960');
  ovalo(g, -39, 19, 4, 4, '#c4fa72', 2);
});

export function portada(canvas) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    k = Math.min(devicePixelRatio, 2);
  canvas.width = w * k;
  canvas.height = h * k;
  const g = canvas.getContext('2d');
  g.scale(k, k);
  const lado = Math.min(w * 0.23, h * 0.35, (w - 412) * 0.43);
  if (lado < 85) return;
  for (const s of [-1, 1]) {
    const x = w / 2 + s * (w * 0.27 + 24),
      y = h * 0.735;
    g.save();
    g.translate(x, y);
    g.scale(-s, 1);
    ovalo(g, 0, 0, lado * 0.38, lado * 0.052, '#2878544c');
    g.rotate(-0.11);
    g.drawImage(personajes[s < 0 ? 1 : 2], -lado / 2, -lado * 0.81, lado, lado);
    g.drawImage(nube, -lado * 0.83, -lado * 0.63, lado * 0.52, lado * 0.43);
    g.restore();
  }
}

const fondo = imagen(mundo.ancho, mundo.alto, (g) => {
  g.fillStyle = '#a9e580';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  for (let y = 0; y < 560; y += 40)
    for (let x = 0; x < 1000; x += 40) {
      if ((x + y) % 80 === 0) {
        g.fillStyle = '#ffffff0e';
        g.fillRect(x, y, 40, 40);
      }
      if ((x * 3 + y * 7) % 360 === 0) {
        ovalo(g, x + 12, y + 12, 3, 1.8, '#75c86f');
        ovalo(g, x + 19, y + 9, 2, 3, '#75c86f');
      }
      if ((x * 19 + y * 23) % 1160 === 40) {
        ovalo(g, x + 23, y + 22, 5, 4, '#ffffd6');
        ovalo(g, x + 23, y + 22, 2, 2, '#ffc64d');
      }
    }
});

export function pintar(g, escena, yo, ahora) {
  g.drawImage(fondo, 0, 0);
  for (const p of Object.values(escena.actores)) {
    const { x, y } = visual(p, ahora);
    const dormido = p.dormidoHasta > escena.t;
    g.save();
    g.translate(x, y);
    ovalo(g, 0, 14, 21, 6, '#32795050');
    if (p.id === yo) {
      g.save();
      g.rotate(Math.atan2(p.v, p.u));
      g.beginPath();
      g.moveTo(39, 0);
      g.lineTo(27, -7);
      g.lineTo(27, 7);
      g.closePath();
      figura(g, '#ffdf46', 2.5);
      g.restore();
    }
    g.save();
    if (dormido) g.rotate(Math.PI / 2);
    if (p.u < 0) g.scale(-1, 1);
    g.drawImage(personajes[p.puesto], -31, -35, 62, 62);
    g.restore();
    g.translate(0, y < 49 || (p.id === yo && p.v < -0.45 && y < mundo.alto - 52) ? 40 : -39);
    const texto = dormido ? 'Zzz' : p.id === yo ? 'TÚ · ' + nombre(p.puesto) : nombre(p.puesto);
    g.translate(Math.max(0, 30 - x) - Math.max(0, x - 970), y > 539 ? -2 : 0);
    const w = texto.length > 3 ? 60 : 40;
    caja(g, -w / 2, -10, w, 20, 9, tinta);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = p.id === yo ? '#ffe661' : 'white';
    g.font = 'bold 13px Arial';
    g.fillText(texto, 0, 1);
    g.restore();
  }
  for (const n of Object.values(escena.nubes)) {
    const { x, y } = visual(n, ahora);
    g.drawImage(nube, x - 22, y - 18, 44, 36);
  }
}
