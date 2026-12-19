/** Coordenadas lógicas, imágenes precargadas y referencias compartidas al DOM. */
import { datos } from './recursos.js';
const canvas = document.querySelector('canvas');
const g = canvas.getContext('2d');

function imagen(src) {
  const i = new Image();
  i.src = src;
  return i;
}
const fondos = datos.fondos.map(imagen);
const figuras = datos.figuras.map((f) => f.map(imagen));
const botonSalir = document.querySelector('#salir');
const dialogoSalida = document.querySelector('#salida');
const elemento = (id) => document.querySelector('#' + id);
const nombreValido = (nombre) =>
  typeof nombre === 'string' && /^[\p{L}][\p{L}\p{M} '’\-]{0,15}$/u.test(nombre);
const portada = document.querySelector('#inicio');
const campo = document.querySelector('#nombre');
const avisoNombre = document.querySelector('#aviso');
const formulario = document.querySelector('form');
const manual = elemento('manual');
export {
  dialogoSalida,
  elemento,
  botonSalir,
  manual,
  canvas,
  formulario,
  avisoNombre,
  campo,
  nombreValido,
  portada,
  g,
  figuras,
  fondos,
};
export const mandos = elemento('mandos');
export const tactil =
  !!mandos &&
  (window.navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);
