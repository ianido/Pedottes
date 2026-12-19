import { elemento } from '../base/pantalla.ts';
// La marcha usa el mismo vector que el teclado. El disparo conserva su propio rumbo.
export type Palanca = {
  el: HTMLElement;
  x: number;
  y: number;
  radio: number;
  dedo: number | null;
  u: number;
  v: number;
};
const palanca = (id: string): Palanca => ({
  el: elemento(id),
  dedo: null,
  x: 0,
  y: 0,
  radio: 0,
  u: 0,
  v: 0,
});
const marcha = palanca('andar');
const miraMovil = palanca('lanzador');
function soltar(m: Palanca) {
  if (m.dedo === null) {
    return;
  }
  m.dedo = null;
  m.u = m.v = 0;
  (m.el.firstElementChild as HTMLElement).style.transform = '';
  m.el.classList.remove('pulsada');
}

export function soltarMandos() {
  soltar(marcha);
  soltar(miraMovil);
}

export { marcha, miraMovil, soltar };
