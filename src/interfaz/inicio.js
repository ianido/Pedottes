import { soltarMandos } from '../entrada/palancas.js';
import {
  tactil,
  mandos,
  dialogoSalida,
  botonSalir,
  campo,
  avisoNombre,
  portada,
  elemento,
} from '../base/pantalla.js';
import { tienda } from './vestuario.js';
import { partida, teclas } from './sesion.js';
import { desconectarAudio } from '../audio/efectos.js';
import { inicioMenu } from './menu.js';
export function pedirNombre() {
  soltarMandos();
  if (tactil) {
    mandos.hidden = true;
  }
  tienda();
  if (dialogoSalida?.open) {
    dialogoSalida.close();
  }
  if (botonSalir) {
    botonSalir.hidden = true;
  }
  partida.modo = 'inicio';
  teclas.clear();
  desconectarAudio();
  partida.jugador = '';
  campo.value = '';
  avisoNombre.textContent = '';
  portada.hidden = false;
  if (elemento('pantalla')) {
    inicioMenu();
  } else {
    campo.focus();
  }
}
