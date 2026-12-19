/** Primitivas Canvas 2D. Las posiciones se expresan en píxeles del tablero de 1560 × 1000. */
import { g } from '../base/pantalla.js';
const tinta = '#322442';

export function circulo(x, y, r, c, b = 0) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = c;
  g.fill();
  if (b) {
    g.strokeStyle = tinta;
    g.lineWidth = b;
    g.stroke();
  }
}

export function texto(s, x, y, tam, c = 'white', b = 0) {
  g.font = '900 ' + tam + 'px Arial Black, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (b) {
    g.strokeStyle = tinta;
    g.lineWidth = b;
    g.strokeText(s, x, y);
  }
  g.fillStyle = c;
  g.fillText(s, x, y);
}

export function etiqueta(s, x, y, w, color) {
  g.fillStyle = tinta;
  g.beginPath();
  g.roundRect(x - w / 2, y - 16, w, 32, 10);
  g.fill();
  texto(s, x, y, 17, color);
}

export function barra(x, y, w, h, color, r = 9) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function oval(x, y, a, b, color, borde = 0) {
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  if (borde) {
    g.lineWidth = borde;
    g.strokeStyle = tinta;
    g.stroke();
  }
}
export { tinta };
