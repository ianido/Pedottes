import { sesion, partida, enlace, extras } from '../interfaz/sesion.ts';
import { registrarMarca } from '../interfaz/records.ts';
import { entradas, avisarEntrada } from '../vista/marcador.ts';
import { pedirNombre } from '../interfaz/inicio.ts';
import { avisoNombre, elemento } from '../base/pantalla.ts';
import { transmitir } from './medidas.ts';
import { SalaRed } from './sala.ts';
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

  elemento('retirarJugadores')?.replaceChildren();
  entradas.length = 0;
  partida.competitivo = false;
  enlace.codigo = '';
  enlace.invitado = false;
  extras.length = 0;
  pedirNombre();
  avisoNombre.textContent = mensaje;
}

export function enviar(datos: unknown) {
  if (enlace.canal?.abierto) {
    transmitir(enlace.canal, datos);
  }
}

export { enlaces };
