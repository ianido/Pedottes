/** Desbloqueos del vestuario y dibujo de disfraces. */
import { premios, partida } from '../base/estado.js';
import { elemento, g, canvas } from '../base/pantalla.js';
import { avatar } from '../vista/actores.js';
import { barra, circulo, tinta, texto } from '../vista/lienzo.js';
import { policia } from './equipo.js';
const trajes = [
  'Sin disfraz',
  'Dinosaurio',
  'Astronauta',
  'Ninja',
  'Pirata',
  'Robot',
  'Unicornio',
  'Abuelo',
  'Pollo gigante',
];
const precios = [0, 0, 0, 0, 50, 120, 220, 350, 500];
const tintes = [
  '',
  '#88ef61',
  '#c8edff',
  '#bf96ff',
  '#ff9898',
  '#98ffff',
  '#ffa7f4',
  '#ffde82',
  '#fff080',
];

export function tienda() {
  try {
    premios.saldo = Number(localStorage.getItem('pedottes.estrellas')) || premios.saldo;
  } catch {}
  const lista = elemento('disfraz');
  if (!lista) {
    return;
  }
  const moverTraje = (paso) => {
    const libres = precios.filter((p) => p <= premios.saldo).length;
    const i = (Number(lista.value) + paso + libres) % libres;
    lista.value = i;
    elemento('trajeActual').textContent = trajes[i];
  };
  moverTraje(0);
  elemento('anteriorTraje').onclick = () => moverTraje(-1);
  elemento('otroTraje').onclick = () => moverTraje(1);
  const siguiente = precios.find((p) => p > premios.saldo);
  elemento('pistaTraje').textContent = siguiente
    ? 'Juega para desbloquear más. Faltan ' + (siguiente - premios.saldo) + ' pts.'
    : '¡Tienes todos los disfraces!';
  elemento('saldo').textContent = premios.saldo + ' pts de vestuario';
}
let ultimoTraje = -1;

export function probarVestuario() {
  const traje = preferencias().traje;
  if (ultimoTraje === traje) {
    return;
  }
  ultimoTraje = traje;
  document.querySelectorAll('#equipo canvas').forEach((im, i) => {
    // Reutilizar el dibujo del juego antes de pintar el fondo del menú.
    g.clearRect(0, 0, 200, 220);
    g.save();
    g.translate(100, 147);
    g.scale(2, 2);
    avatar({
      perfil: i,
      dir: 1,
      d: 0,
      traje,
    });
    g.restore();
    const ctx = im.getContext('2d');
    ctx.clearRect(0, 0, 200, 220);
    ctx.drawImage(canvas, 0, 0, 200, 220, 0, 0, 200, 220);
  });
}

export function contabilizar() {
  if (!partida.heroe.ficha) {
    return;
  }
  const valor = partida.heroe.ficha.puntos + partida.heroe.ficha.bono;
  if (valor <= premios.contado) {
    return;
  }
  premios.saldo += valor - premios.contado;
  premios.contado = valor;
  try {
    localStorage.setItem('pedottes.estrellas', String(premios.saldo));
  } catch {}
}
const preferencias = () => ({
  traje: Number(elemento('disfraz')?.value) || 0,
  curso: elemento('curso')?.value || 'cuentas',
});

export function vestir(p) {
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
export { tintes, preferencias, trajes, precios };
