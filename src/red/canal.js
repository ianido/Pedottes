import { sesion, partida, enlace, extras } from '../interfaz/sesion.js';
import { registrarMarca } from '../interfaz/records.js';
import { entradas, avisarEntrada } from '../vista/marcador.js';
import { pedirNombre } from '../interfaz/inicio.js';
import { avisoNombre } from '../base/pantalla.js';
import { transmitir } from './medidas.js';
import { SalaRed } from './sala.js';
export const salaRed = new SalaRed(sesion, avisarEntrada);
const enlaces = salaRed.enlaces;

export function salir(mensaje = '') {
  if (partida.modo !== 'inicio') {
    registrarMarca(true);
  }
  const previo = enlace.peer;
  enlace.peer = null;
  enlace.canal?.cerrar();
  salaRed.cerrar();
  previo?.destroy();
  enlace.canal = null;

  entradas.length = 0;
  partida.competitivo = false;
  enlace.codigo = '';
  enlace.invitado = false;
  extras.length = 0;
  pedirNombre();
  avisoNombre.textContent = mensaje;
}

export function enviar(datos) {
  if (enlace.canal?.abierto) {
    transmitir(enlace.canal, datos);
  }
}

export { enlaces };
