import { partida, premios } from '../interfaz/sesion.ts';
import { tono, reducido } from '../audio/efectos.ts';
import { circulo, texto, etiqueta } from '../vista/lienzo.ts';
import { g } from '../base/pantalla.ts';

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
