import type { Jugador } from '../motor/entidades.ts';
import { g } from '../base/pantalla.ts';
import { barra, circulo, tinta, texto } from './lienzo.ts';
import { policia } from '../juego/equipo.ts';
import { tintes } from '../juego/vestuario.ts';
export function vestir(p: Pick<Jugador, 'traje' | 'd' | 'dir' | 'perfil'>) {
  if (!p.traje || p.d) {
    return;
  }
  const c = tintes[p.traje];
  barra(-13, 0, 26, 13, c, 4);
  for (const x of [-12, 12]) {
    circulo(x, 4, 5, c, 1);
  }
  g.save();
  if (policia(p)) {
    g.translate(0, -14);
  }
  switch (p.traje) {
    case 1:
      for (let i = -1; i <= 1; i++) {
        circulo(i * 11, -40 + Math.abs(i) * 3, 6, '#ff9d43', 2);
      }
      barra(-20, -39, 40, 15, c);
      for (const x of [-11, 11]) {
        circulo(x, -33, 5, 'white', 2);
      }
      for (const x of [-11, 11]) {
        circulo(x + p.dir, -33, 2, tinta);
      }
      break;
    case 2:
      circulo(0, -16, 25, '#8bebff44');
      g.beginPath();
      g.arc(0, -16, 24, 0, Math.PI * 2);
      g.strokeStyle = 'white';
      g.lineWidth = 4;
      g.stroke();
      for (const x of [-25, 25]) {
        barra(x - 4, -21, 8, 16, '#7ab8fb');
      }
      break;
    case 3:
      barra(-21, -35, 42, 16, '#383553');
      barra(-21, -11, 42, 10, '#383553');
      barra(-20, -27, 40, 6, c);
      barra(-32 * p.dir - 8, -24, 20, 6, c);
      break;
    case 4:
      barra(-22, -33, 44, 9, tinta);
      barra(-15, -44, 30, 16, tinta);
      texto('★', 0, -36, 16, '#ffdb5a');
      circulo(-8, -16, 6, tinta);
      break;
    case 5:
      barra(-2, -48, 4, 15, tinta);
      circulo(0, -49, 5, '#ff6373', 2);
      barra(-21, -37, 42, 13, '#90b4cc', 3);
      for (const x of [-23, 23]) {
        barra(x - 4, -24, 8, 18, c, 3);
      }
      for (const x of [-10, 0, 10]) {
        circulo(x, -30, 3, c);
      }
      break;
    case 6:
      for (let i = 0; i < 5; i++) {
        circulo(-16 + i * 8, -31, 7, ['#ff92bd', '#ffd85a', '#baf884', '#75dcff', '#bda1ff'][i], 1);
      }
      for (let i = 0; i < 6; i++) {
        barra(i - 6, -37 - 3 * i, 12 - 2 * i, 4, i % 2 ? '#fff5d7' : '#ffa9d2');
      }
      break;
    case 7:
      for (const x of [-17, 17]) {
        circulo(x, -25, 9, '#ebe5e7', 2);
      }
      for (const x of [-9, 9]) {
        circulo(x, -15, 7, '#a5f7ff55', 2);
      }
      for (const x of [-5, 5]) {
        circulo(x, -7, 5, 'white');
      }
      break;
    case 8:
      for (const x of [-7, 0, 7]) {
        circulo(x, -39, 6, '#ff5256', 2);
      }
      barra(-22, -38, 44, 15, c);
      barra(-8, -29, 16, 8, '#ff9244');
      for (const x of [-12, 12]) {
        circulo(x, -32, 3, tinta);
      }
  }
  g.restore();
}
