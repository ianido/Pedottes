import { nombreValido } from '../juego/participantes.ts';
/** Coordenadas lógicas, imágenes precargadas y referencias compartidas al DOM. */
import { datos } from './recursos.ts';
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;

function imagen(src: string) {
  const i = new Image();
  i.src = src;
  return i;
}
const fondos = datos.fondos.map(imagen);
const figuras = datos.figuras.map((f) => f.map(imagen));
type Campo =
  | 'disfraz'
  | 'tipo'
  | 'destino'
  | 'claveSala'
  | 'reglas'
  | 'accion'
  | 'nombre'
  | 'codigo'
  | 'curso'
  | 'fiestero'
  | 'publicar'
  | 'perfil';
type Dialogo = 'salida' | 'manual' | 'ayudaPantalla';
function elemento(id: 'transporte'): HTMLSelectElement;
function elemento(id: Campo): HTMLInputElement;
function elemento(id: Dialogo): HTMLDialogElement;
function elemento<T extends HTMLElement = HTMLElement>(id: string): T;
function elemento(id: string) {
  return document.querySelector<HTMLElement>('#' + id)!;
}
const botonSalir = elemento<HTMLButtonElement>('salir');
const dialogoSalida = elemento('salida');
const portada = elemento('inicio');
const campo = elemento('nombre');
const avisoNombre = elemento('aviso');
const formulario = document.querySelector('form')!;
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
