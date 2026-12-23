import { premios, partida } from './sesion.ts';
import { elemento, g, canvas } from '../base/pantalla.ts';
import { avatar } from '../vista/actores.ts';

import { trajes, precios } from '../juego/vestuario.ts';

export function tienda() {
  try {
    premios.saldo = Number(localStorage.getItem('pedottes.estrellas')) || premios.saldo;
  } catch {}
  const lista = elemento('disfraz');
  if (!lista) {
    return;
  }
  const moverTraje = (paso: number) => {
    const libres = precios.filter((p) => p <= premios.saldo).length;
    const i = (Number(lista.value) + paso + libres) % libres;
    lista.value = String(i);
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
  document.querySelectorAll<HTMLCanvasElement>('#equipo canvas').forEach((im, i) => {
    dibujarRetrato(im, i, traje);
  });
}

export function dibujarRetrato(im: HTMLCanvasElement, perfil: number, traje: number) {
  // Reutilizar el dibujo del juego antes de pintar el fondo del menú.
  g.clearRect(0, 0, 200, 220);
  g.save();
  g.translate(100, 147);
  g.scale(2, 2);
  avatar({
    perfil,
    dir: 1,
    d: 0,
    traje,
  });
  g.restore();
  const ctx = im.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 200, 220);
  ctx.drawImage(canvas, 0, 0, 200, 220, 0, 0, 200, 220);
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

export { preferencias };
