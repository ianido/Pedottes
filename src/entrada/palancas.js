import { elemento } from '../base/pantalla.js';
// La marcha usa el mismo vector que el teclado. El disparo conserva su propio rumbo.
const palanca = (id) => ({
  el: elemento(id),
  dedo: null,
  u: 0,
  v: 0,
});
const marcha = palanca('andar');
const miraMovil = palanca('lanzador');
function soltar(m) {
  if (m.dedo === null) {
    return;
  }
  m.dedo = null;
  m.u = m.v = 0;
  m.el.firstElementChild.style.transform = '';
  m.el.classList.remove('pulsada');
}

export function soltarMandos() {
  soltar(marcha);
  soltar(miraMovil);
}

export { marcha, miraMovil, soltar };
