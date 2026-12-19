import { soltarMandos } from '../entrada/palancas.ts';
import {
  tactil,
  mandos,
  dialogoSalida,
  botonSalir,
  campo,
  avisoNombre,
  portada,
  elemento,
} from '../base/pantalla.ts';
import { tienda } from './vestuario.ts';
import { partida, teclas } from './sesion.ts';
import { desconectarAudio } from '../audio/efectos.ts';
import { inicioMenu } from './menu.ts';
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
