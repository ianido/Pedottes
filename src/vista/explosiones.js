import { partida, premios } from '../interfaz/sesion.js';
import { reducido } from '../audio/efectos.js';
import { g } from '../base/pantalla.js';
import { tinta, texto } from '../vista/lienzo.js';
import { duracionPum } from '../juego/botines.js';

export function dibujarExplosiones() {
  if (!premios.explosiones.length) {
    return;
  }
  g.save();
  g.beginPath();
  g.rect(30, 110, 1500, 790);
  g.clip();
  for (const e of premios.explosiones) {
    const edad = Math.max(0, partida.tiempo - e.inicio);
    const k = edad / duracionPum;
    if (k >= 1) {
      continue;
    }
    const acento = e.rosa ? '#ff559b' : e.agente ? '#6feaff' : '#ff8b38';
    const colores = [acento, '#fff07b', '#72ffe1', '#ff84cb', '#fff6cf'];
    const quieto = reducido?.matches;
    const radio = quieto ? 60 : 18 + 72 * (1 - (1 - Math.min(1, edad / 0.29)) ** 3);
    g.save();
    g.translate(e.x, e.y);
    if (edad < 0.5) {
      g.globalAlpha = 1 - edad * 2;
      g.beginPath();
      g.arc(0, 0, radio * 1.29, 0, Math.PI * 2);
      g.strokeStyle = '#fff4bc';
      g.lineWidth = 8;
      g.stroke();
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        const r = radio * (i % 2 ? 0.64 : 1);
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.lineWidth = 5;
      g.strokeStyle = tinta;
      g.stroke();
      g.fillStyle = acento;
      g.fill();
    }
    if (!quieto) {
      g.globalAlpha = Math.min(1, (1 - k) * 2);
      for (let i = 0; i < 28; i++) {
        const a = i * 2.4 + e.id;
        const r = (98 + (i % 6) * 18) * (1 - (1 - k) ** 3);
        g.save();
        g.translate(Math.cos(a) * r, Math.sin(a) * r - 88 * k + 182 * k * k);
        g.rotate(a + 6 * k);
        if (i % 4 === 0) {
          texto('★', 0, 0, 25, colores[i % 5], 3);
        } else {
          g.fillStyle = colores[i % 5];
          g.fillRect(-4, -8, 8, 16);
        }
        g.restore();
      }
    }
    g.restore();
    g.save();
    g.globalAlpha = Math.min(1, (1 - k) * 4);
    g.translate(Math.max(122, Math.min(1438, e.x)), Math.max(159, e.y - (quieto ? 0 : 70 * k)));
    if (!quieto) {
      g.rotate(-0.12);
    }
    const tam = quieto ? 41 : 42 + 14 * Math.sin(Math.PI * Math.min(1, edad / 0.3));
    texto('¡PUM!', 0, 4, tam, acento, 10);
    texto('¡PUM!', 0, 0, tam, '#fff39a', 5);
    g.restore();
  }
  g.restore();
}
