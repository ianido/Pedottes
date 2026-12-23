import { invitacionActual } from '../red/privada.ts';
import { pedirNombre } from './inicio.ts';
/** Punto de entrada y salida de una sesión. Registra los formularios una sola vez. */
import {
  elemento,
  manual,
  campo,
  avisoNombre,
  portada,
  formulario,
  nombreValido,
} from '../base/pantalla.ts';
import { montarInicio, elegirPerfil, continuarMenu, validarModo, opciones } from './menu.ts';
import { tactil, ampliarPantalla } from '../entrada/tactil.ts';

import { partida, enlace, sonidoLocal } from './sesion.ts';
import { activar, tono } from '../audio/efectos.ts';
import { iniciarMarca } from './records.ts';
import { comenzar } from '../red/conexion.ts';
import './presentacion.ts';
import { prepararMusicaInicio } from './musica-inicio.ts';
if (elemento('pantalla')) {
  montarInicio();
  prepararMusicaInicio();
}
if (manual) {
  elemento('abrirManual').onclick = () => {
    manual.showModal();
    manual.scrollTop = 0;
  };
  elemento('cerrarManual').onclick = () => manual.close();
}
elegirPerfil();

formulario.onsubmit = (e) => {
  e.preventDefault();
  if (elemento('pantalla') && !continuarMenu()) {
    return;
  }
  const nombre = campo.value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (!nombreValido(nombre)) {
    avisoNombre.textContent = 'Escribe un nombre o apodo de hasta 16 letras.';
    campo.focus();
    return;
  }
  if (enlace.peer || !validarModo()) {
    return;
  }
  iniciarMarca();
  partida.jugador = nombre;
  campo.value = '';
  campo.blur();
  portada.hidden = true;
  activar();
  if (tactil) {
    if (sonidoLocal.bus && !sonidoLocal.mudo) {
      tono([523, 659, 784], 'sine', 0.1, 0.22);
    }
    ampliarPantalla();
  }
  comenzar();
};
campo.oninput = () => (avisoNombre.textContent = '');
pedirNombre();
if (elemento('pantalla') && invitacionActual()) elemento('multi').click();
if (elemento('tipo')) {
  elemento('tipo').onchange = elemento('accion').onchange = opciones;
}
