import { pedirNombre } from './inicio.js';
/** Punto de entrada y salida de una sesión. Registra los formularios una sola vez. */
import {
  elemento,
  manual,
  campo,
  avisoNombre,
  portada,
  formulario,
  nombreValido,
} from '../base/pantalla.js';
import { montarInicio, elegirPerfil, continuarMenu, validarModo, opciones } from './menu.js';
import { tactil, ampliarPantalla } from '../entrada/tactil.js';

import { partida, enlace, sonidoLocal } from './sesion.js';
import { activar, tono } from '../audio/efectos.js';
import { iniciarMarca } from './records.js';
import { comenzar } from '../red/conexion.js';
import './presentacion.ts';
if (elemento('pantalla')) {
  montarInicio();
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
if (elemento('tipo')) {
  elemento('tipo').onchange = elemento('accion').onchange = opciones;
}
