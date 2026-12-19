import { g } from '../base/pantalla.ts';
import { circulo, oval } from './lienzo.ts';

const colores = ['#ffd74e', '#ff80af', '#65f5ea', '#adf67a', '#d4b0ff'];
const vuelta = Math.PI * 2;

export function brillo(x: number, y: number, r: number, color = '#fff6b5') {
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x + 1, y - 1, x + r * 0.8, y);
  g.quadraticCurveTo(x + 1, y + 1, x, y + r);
  g.quadraticCurveTo(x - 1, y + 1, x - r * 0.8, y);
  g.quadraticCurveTo(x - 1, y - 1, x, y - r);
  g.fillStyle = color;
  g.fill();
}

// Cada cohete describe su propio ciclo en tiempo local. Sin temporizadores
// ni listas de partículas que sigan creciendo una vez cerrada la pantalla.
function fuegos(t: number) {
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const ciclo = t / (2.65 + i * 0.085) + i * 0.39;
    const ronda = Math.floor(ciclo);
    const fase = ciclo - ronda;
    const lado = i % 2 ? 1 : -1;
    const x = 780 + lado * (405 + ((ronda * 131 + i * 109) % 272));
    const y = 186 + ((ronda * 229 + i * 163) % 355);
    const color = colores[(ronda + i) % 5];
    g.strokeStyle = color;
    if (fase < 0.28) {
      const u = 1 - fase / 0.28;
      const px = x + lado * 72 * u,
        py = y + 580 * u * u;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + lado * 11, py + 12 + u * 95);
      g.stroke();
      brillo(px, py, 12);
      continue;
    }
    const u = (fase - 0.28) / 0.72;
    const radio = (110 + (i % 3) * 35) * (1 - (1 - u) ** 3);
    g.globalAlpha = Math.min(1, (1 - u) * 1.7);
    g.lineWidth = 6 - 3 * u;
    g.beginPath();
    for (let j = 0; j < 26; j++) {
      const ang = (j * vuelta) / 26 + i;
      const r = radio * (j % 2 ? 1 : 0.68);
      const dx = Math.cos(ang) * r,
        dy = Math.sin(ang) * r;
      const alto = y + 104 * u * u;
      g.moveTo(x + dx * 0.68, alto + dy * 0.68 - 21 * u);
      g.lineTo(x + dx, alto + dy);
      if (j % 2) {
        const r = 4 - u * 2;
        g.fillStyle = '#fff8d1';
        g.fillRect(x + dx - r, alto + dy - r, r * 2, r * 2);
      }
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  g.restore();
}

function banderines(lado: number, t: number) {
  g.save();
  g.translate(lado === 1 ? 0 : 1560, 0);
  g.scale(lado * 0.81, 0.89);
  g.beginPath();
  g.moveTo(0, 39);
  g.quadraticCurveTo(265, 172, 485, -18);
  g.strokeStyle = '#2a194e';
  g.lineWidth = 6;
  g.stroke();
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.48) / 7;
    g.save();
    g.translate(530 * u - 45 * u * u, 39 + 266 * u - 323 * u * u);
    g.rotate(Math.atan2(266 - 646 * u, 530 - 90 * u) + 0.061 * Math.sin(t * 2 + i));
    g.beginPath();
    g.moveTo(-27, 0);
    g.lineTo(27, 0);
    g.lineTo(0, 58);
    g.closePath();
    g.fillStyle = colores[i % 5];
    g.fill();
    g.strokeStyle = '#35234d';
    g.lineWidth = 4;
    g.stroke();
    g.restore();
  }
  g.restore();
}

export function fiesta(t: number, final: boolean, animar: boolean) {
  const cielo = g.createLinearGradient(0, 0, 0, 1000);
  cielo.addColorStop(0, final ? '#171440' : '#27499d');
  cielo.addColorStop(0.54, final ? '#683aa0' : '#5899df');
  cielo.addColorStop(0.79, final ? '#ff939d' : '#ffceb1');
  g.fillStyle = cielo;
  g.fillRect(0, 0, 1560, 1000);
  for (let i = 0; i < 65; i++) {
    const x = (i * 373) % 1560,
      y = (i * i * 191) % 682;
    if (i % 3) circulo(x, y, 2.6, '#ffffff99');
    else brillo(x, y, 8 + 4 * Math.sin(i + 2 * t));
  }
  if (final) fuegos(animar ? t : 1.23);
  else {
    for (let i = 0; i < 64; i++) {
      g.save();
      g.translate(
        ((i * 137) % 1560) + 18 * Math.sin(i + t * 3),
        ((i * 271 + t * (93 + (i % 5) * 26)) % 860) - 32,
      );
      g.rotate(i + t * 3);
      g.fillStyle = colores[i % 5];
      g.fillRect(-5, -8, 10, 16);
      g.restore();
    }
  }
  for (const lado of [-1, 1]) {
    banderines(lado, t);
    const x = 780 + lado * 720;
    oval(x, 883, 680, 301, final ? '#47317b' : '#4c69b1');
    for (let i = 0; i < 7; i++) {
      const cx = x - lado * i * 82;
      const y = 666 + i * 18;
      const h = 65 + ((i * 79) % 148);
      g.fillStyle = final ? '#342563' : '#414887';
      g.fillRect(cx - 10, y - h, 20, h + 40);
      oval(cx, y - h, 54, 73, final ? '#342563' : '#414887');
    }
    oval(x, 949, 935, 307, '#251d51');
    for (let i = 0; i < 13; i++) circulo(x - lado * i * 35, 660 + i * i * 0.68, 5, colores[i % 5]);
  }
  oval(780, 923, 956, 271, '#251d51');
  oval(780, 978, 1180, 246, '#322562');
  oval(780, 1060, 975, 238, '#392a70');
}
