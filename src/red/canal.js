import { partida, enlace, extras } from '../interfaz/sesion.js';
import { registrarMarca } from '../interfaz/records.js';
import { entradas } from '../vista/marcador.js';
import { pedirNombre } from '../interfaz/inicio.js';
import { avisoNombre } from '../base/pantalla.js';
import { transmitir } from './medidas.js';
const enlaces = new Map();

export function salir(mensaje = '') {
  if (partida.modo !== 'inicio') {
    registrarMarca(true);
  }
  const previo = enlace.peer;
  enlace.peer = null;
  previo?.destroy();
  enlace.canal = null;
  enlaces.clear();
  entradas.length = 0;
  partida.competitivo = false;
  enlace.codigo = '';
  enlace.invitado = false;
  extras.length = 0;
  pedirNombre();
  avisoNombre.textContent = mensaje;
}

export function enviar(datos) {
  if (enlace.canal?.open) {
    transmitir(enlace.canal, datos);
  }
}

export { enlaces };
