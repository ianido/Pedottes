import type { Explosion } from '../motor/estado.ts';
import { tono } from './efectos.ts';
export function sonidoComida() {
  [523, 659, 784, 1046].forEach((f, i) => tono([f * 0.9, f, f], 'sine', 0.15, 0.21, i * 0.065));
}

export function victoriaJefe(e: Explosion) {
  const tonoBase = e.rosa ? 587 : e.agente ? 494 : 523;
  tono([200, 95, 57, 39], 'sine', 0.31, 0.31);
  tono([360, 183, 73], 'triangle', 0.11, 0.18);
  [1, 1.25, 1.5, 2].forEach((k, i) => {
    const f = tonoBase * k;
    tono([f * 0.96, f, f], 'triangle', 0.135, 0.29, 0.075 + i * 0.075);
  });
}

export function avisoRescate() {
  tono([440, 660, 990], 'triangle', 0.2, 0.4);
}
