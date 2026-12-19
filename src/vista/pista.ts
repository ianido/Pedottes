import type { Vecino } from '../motor/entidades.ts';
import { partida } from '../interfaz/sesion.ts';
import { reducido } from '../audio/efectos.ts';
import { barra, texto, circulo, tinta } from '../vista/lienzo.ts';

export function pistaPatines() {
  barra(66, 144, 1427, 718, '#596dcd', 225);
  barra(84, 162, 1391, 682, '#b8f9f4', 205);
  barra(100, 178, 1359, 650, '#7584de', 192);
  barra(197, 275, 1165, 456, '#85e1de', 136);
  for (let i = 0; i < 10; i++) {
    texto('➜', 320 + i * 100, 218, 34, '#d6e6ff');
    texto('⬅', 320 + i * 100, 779, 30, '#d6e6ff');
  }
  texto('★  CLUB  ★', 770, 564, 42, '#4286b5');
}

export function baliza(p: Vecino) {
  if (p.patines) {
    for (const x of [-12, 12]) {
      barra(x - 8, 13, 18, 6, '#ffbc54');
      circulo(x - 5, 21, 4, '#b3ebff', 2);
      circulo(x + 6, 21, 4, '#b3ebff', 2);
    }
  }
  if (!p.busca || partida.modo !== 'juego') {
    return;
  }
  const par = reducido?.matches || Math.floor(partida.tiempo * 4) % 2 === 0;
  barra(-19, -52, 38, 14, tinta, 6);
  barra(-16, -50, 15, 10, par ? '#ff536a' : '#973447', 4);
  barra(1, -50, 15, 10, !par || reducido?.matches ? '#6cf4ff' : '#2f68af', 4);
}
