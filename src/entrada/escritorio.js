/** Traduce teclado y ratón a intenciones. El puntero se mide en coordenadas lógicas. */
import { controlesLocales, partida, enlace, sonidoLocal, riesgos, teclas } from '../base/estado.js';
import { policia } from '../juego/equipo.js';
import { poderDe, recargaDe } from '../juego/botines.js';
import { enviar, salir } from '../red/conexion.js';
import { sonidoDisparo, lanzar } from '../juego/proyectiles.js';
import { dialogoSalida, elemento, botonSalir, manual, canvas } from '../base/pantalla.js';
import { soltarMandos, marcha } from './tactil.js';
import { inicioMenu } from '../interfaz/menu.js';
import { reiniciarAudio, activar, silencio } from '../audio/efectos.js';
import { pararMusica } from '../audio/musica.js';
import { contestar } from '../juego/retos.js';
import { puedeAvanzar, sobreAvance } from '../juego/resumen.js';
import { siguiente } from '../juego/minijuegos.js';
import { iniciar } from '../juego/salas.js';
import { ocupar, legendario } from '../juego/eventos.js';
import { distancia } from '../mundo/colisiones.js';

export function disparar(u = controlesLocales.direccionX, v = controlesLocales.direccionY) {
  if (
    partida.modo !== 'juego' ||
    partida.heroe.d ||
    partida.heroe.reto ||
    partida.heroe.wc ||
    (policia(partida.heroe) && !poderDe(partida.heroe)) ||
    partida.recarga > 0
  ) {
    return;
  }
  partida.recarga = recargaDe(partida.heroe);
  if (enlace.invitado) {
    enviar({
      tiro: [u, v],
    });
    sonidoDisparo(partida.heroe);
    return;
  }
  lanzar(partida.heroe, u, v);
}

function solicitarSalida() {
  if (partida.modo === 'inicio' || dialogoSalida.open) {
    return;
  }
  soltarMandos();
  teclas.clear();
  puntero.dentro = puntero.usar = false;
  if (enlace.invitado) {
    enviar({
      mov: [0, 0, 0],
    });
  }
  elemento('detalleSalida').textContent = !enlace.codigo
    ? 'Volverás al menú y perderás el progreso de esta partida.'
    : enlace.invitado
      ? 'La partida continúa mientras decides. Si sales, los demás podrán seguir jugando.'
      : 'Eres el anfitrión. Si sales, la partida terminará para todos. El juego sigue mientras decides.';
  dialogoSalida.showModal();
}
if (botonSalir) {
  botonSalir.onclick = solicitarSalida;
  document.querySelector('#volver').onclick = () => dialogoSalida.close();
  document.querySelector('#confirmarSalida').onclick = () => salir();
  dialogoSalida.onclose = () => botonSalir.blur();
}
window.onkeydown = (e) => {
  if (dialogoSalida?.open || manual?.open || elemento('ayudaPantalla')?.open) {
    return;
  }
  if (e.code === 'Escape' && !e.repeat) {
    if (partida.modo !== 'inicio') {
      e.preventDefault();
      solicitarSalida();
    } else if (enlace.peer || (elemento('casa')?.inert && elemento('fondoMenu').hidden)) {
      salir();
    } else if (elemento('pantalla')) {
      inicioMenu();
    }
    return;
  }
  if (botonSalir && e.target === botonSalir && ['Enter', 'Space'].includes(e.code)) {
    return;
  }
  if (partida.modo === 'inicio' || e.isComposing) {
    return;
  }
  if (e.code === 'KeyR') {
    e.preventDefault();
    if (!e.repeat) {
      reiniciarAudio(true);
    }
    return;
  }
  if (e.code === 'KeyB') {
    e.preventDefault();
    if (!e.repeat) {
      sonidoLocal.conMusica = !sonidoLocal.conMusica;
      pararMusica();
      activar();
    }
    return;
  }
  if (e.code === 'F3') {
    e.preventDefault();
    if (!e.repeat) {
      enlace.mostrarRed = !enlace.mostrarRed;
    }
    return;
  }
  if (
    partida.heroe.reto &&
    (partida.modo === 'juego' || partida.modo === 'puerta') &&
    e.code !== 'KeyM'
  ) {
    contestar(e);
    return;
  }
  if (
    ![
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      'KeyM',
      'ArrowUp',
      'ArrowDown',
      'KeyA',
      'KeyW',
      'KeyS',
      'KeyD',
      'KeyQ',
      'KeyE',
      'KeyF',
      'Enter',
      'NumpadEnter',
    ].includes(e.code)
  ) {
    return;
  }
  e.preventDefault();
  if (e.repeat) {
    return;
  }
  if (e.code === 'KeyM') {
    silencio();
    return;
  }
  activar();
  if (
    partida.modo === 'resumen' ||
    partida.modo === 'victoria' ||
    partida.modo === 'derrota' ||
    partida.modo === 'reintento'
  ) {
    if (partida.modo === 'resumen') {
      if (puedeAvanzar() && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
        siguiente();
      }
      return;
    }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (partida.modo === 'reintento') {
        iniciar(partida.sala);
      } else {
        salir();
      }
    }
    return;
  }
  teclas.add(e.code);
  if (e.code === 'KeyF' && puntero.dentro) {
    puntero.usar = true;
  }
  orientar();
  if (e.code === 'KeyE') {
    enlace.invitado
      ? enviar({
          tocar: true,
        })
      : ocupar(partida.heroe);
  }
  if (e.code === 'KeyQ') {
    enlace.invitado
      ? enviar({
          especial: true,
        })
      : legendario(partida.heroe);
  }
  if (e.code === 'Space') {
    disparar();
  }
};
window.onkeyup = (e) => teclas.delete(e.code);
window.onblur = () => {
  soltarMandos();
  teclas.clear();
  puntero.dentro = puntero.usar = false;
};

function sobreSonido(e) {
  const r = canvas.getBoundingClientRect();
  return (
    Math.hypot(
      ((e.clientX - r.left) * 1560) / r.width - 939,
      ((e.clientY - r.top) * 1000) / r.height - 46,
    ) < 35
  );
}
const puntero = {
  x: 0,
  y: 0,
  dentro: false,
  usar: false,
};

function actualizarPuntero(e) {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) * 1560) / r.width;
  const y = ((e.clientY - r.top) * 1000) / r.height;
  const dentro = x >= 30 && x <= 1530 && y >= 110 && y <= 900;
  Object.assign(puntero, {
    x,
    y,
    dentro,
    usar: dentro,
  });
  canvas.style.cursor = sobreSonido(e) ? 'pointer' : dentro ? 'crosshair' : 'default';
  if (partida.modo === 'resumen') {
    return;
  }
  if (dentro) {
    orientar();
  }
}
canvas.onmousemove = actualizarPuntero;
canvas.onclick = (e) => {
  if (e.button !== 0 || partida.modo === 'inicio') {
    return;
  }
  if (sobreSonido(e)) {
    silencio();
    return;
  }
  if (['victoria', 'derrota', 'reintento'].includes(partida.modo)) {
    actualizarPuntero(e);
    if (sobreAvance(puntero.x, puntero.y)) {
      if (partida.modo === 'reintento') {
        iniciar(partida.sala);
      } else {
        salir();
      }
    }
    return;
  }
  if (partida.modo === 'resumen') {
    actualizarPuntero(e);
    if (puedeAvanzar() && sobreAvance(puntero.x, puntero.y)) {
      siguiente();
    }
    return;
  }
  if (
    partida.modo !== 'juego' ||
    partida.heroe.d ||
    partida.heroe.reto ||
    e.pointerType === 'touch' ||
    e.sourceCapabilities?.firesTouchEvents
  ) {
    return;
  }
  actualizarPuntero(e);
  if (!puntero.dentro) {
    return;
  }
  activar();
  // Apuntar al clic incluso si las flechas mantienen otro rumbo.
  const l = distancia(puntero, partida.heroe);
  if (l > 0) {
    disparar((puntero.x - partida.heroe.x) / l, (puntero.y - partida.heroe.y) / l);
  } else {
    disparar();
  }
};
canvas.onmouseleave = () => {
  puntero.dentro = puntero.usar = false;
};

export function orientar() {
  if (partida.heroe.wc || partida.heroe.d || partida.heroe.reto || riesgos.patin) {
    return 0;
  }
  if (marcha.u || marcha.v) {
    controlesLocales.direccionX = marcha.u;
    controlesLocales.direccionY = marcha.v;
    if (Math.abs(controlesLocales.direccionX) > 0.02) {
      partida.heroe.dir = Math.sign(controlesLocales.direccionX);
    }
    return Infinity;
  }
  const pulsa = (a, b) => teclas.has(a) || teclas.has(b);
  const u = pulsa('ArrowRight', 'KeyD') - pulsa('ArrowLeft', 'KeyA');
  const v = pulsa('ArrowDown', 'KeyS') - pulsa('ArrowUp', 'KeyW');
  if (u || v) {
    puntero.usar = false;
    const l = Math.hypot(u, v);
    controlesLocales.direccionX = u / l;
    controlesLocales.direccionY = v / l;
    if (u) {
      partida.heroe.dir = Math.sign(u);
    }
    return Infinity;
  }
  if (!puntero.dentro || (!puntero.usar && !teclas.has('KeyF'))) {
    return 0;
  }
  const l = distancia(puntero, partida.heroe);
  if (l <= 5) {
    return 0;
  }
  controlesLocales.direccionX = (puntero.x - partida.heroe.x) / l;
  controlesLocales.direccionY = (puntero.y - partida.heroe.y) / l;
  if (Math.abs(controlesLocales.direccionX) > 0.02) {
    partida.heroe.dir = Math.sign(controlesLocales.direccionX);
  }
  return teclas.has('KeyF') ? l - 5 : 0;
}
export { puntero };
