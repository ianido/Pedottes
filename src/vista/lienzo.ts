/** Primitivas Canvas 2D. Las posiciones se expresan en píxeles del tablero de 1560 × 1000. */
import { g } from '../base/pantalla.ts';
const tinta = '#322442';

export function circulo(x: number, y: number, r: number, c: string, b = 0) {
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

export function texto(s: string | number, x: number, y: number, tam: number, c = 'white', b = 0) {
  g.font = '900 ' + tam + 'px Arial Black, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (b) {
    g.strokeStyle = tinta;
    g.lineWidth = b;
    g.strokeText(String(s), x, y);
  }
  g.fillStyle = c;
  g.fillText(String(s), x, y);
}

export function etiqueta(s: string, x: number, y: number, w: number, color: string) {
  g.fillStyle = tinta;
  g.beginPath();
  g.roundRect(x - w / 2, y - 16, w, 32, 10);
  g.fill();
  texto(s, x, y, 17, color);
}

export function barra(x: number, y: number, w: number, h: number, color: string, r = 9) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function oval(x: number, y: number, a: number, b: number, color: string, borde = 0) {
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
