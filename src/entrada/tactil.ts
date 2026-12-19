import type { Palanca } from './palancas.ts';
import type { Posicion } from '../motor/entidades.ts';
/** Captura independiente por dedo. La asistencia solo afecta al tiro, nunca a la marcha. */

import { mandar } from './comandos.ts';
import { marcha, miraMovil, soltar, soltarMandos } from './palancas.ts';
import { elemento, dialogoSalida, tactil, mandos } from '../base/pantalla.ts';
import {
  sesion,
  controlesLocales,
  partida,
  sonidoLocal,
  teclas,
  extras,
  vecinos,
} from '../interfaz/sesion.ts';
import { policia } from '../juego/equipo.ts';
import { Caida } from '../base/recursos.ts';
import { distancia, visible } from '../mundo/colisiones.ts';
import { disparar, puntero } from './escritorio.ts';
import { activar, estadoAudio, reiniciarAudio, silencio, tono } from '../audio/efectos.ts';
import { cerca, cercano } from '../mundo/ventiladores.ts';
import { activo } from '../juego/eventos.ts';
import { poderDe } from '../juego/botines.ts';
import { pararMusica } from '../audio/musica.ts';
import { contestar } from './respuestas.ts';
let ultimoModo = '';
let inicioToque = 0;
let tiroEnToque = false;

export function tiroTactil() {
  if (miraMovil.dedo !== null) {
    if (miraMovil.u || miraMovil.v) {
      return miraMovil;
    }
    if (controlesLocales.asistencia) {
      // En duelo los rivales tienen prioridad. Nunca elegir a un compañero.
      const grupos = partida.competitivo ? [extras, vecinos] : [vecinos];
      for (const grupo of grupos) {
        let objetivo: Posicion | null = null;
        let mejor = Caida * 2.5;
        for (const q of grupo) {
          if (q.d || ('numero' in q ? q.reto || q.escudo || q.wc || q.recuperando : q.entrada)) {
            continue;
          }
          const d = distancia(q, partida.heroe);
          if (d > 0 && d < mejor && visible(sesion, partida.heroe, q)) {
            objetivo = q;
            mejor = d;
          }
        }
        if (objetivo) {
          return {
            u: (objetivo.x - partida.heroe.x) / mejor,
            v: (objetivo.y - partida.heroe.y) / mejor,
          };
        }
      }
    }
  }
  return {
    u: controlesLocales.direccionX,
    v: controlesLocales.direccionY,
  };
}

function fuegoMovil() {
  if (partida.recarga > 0) {
    return;
  }
  const { u, v } = tiroTactil();
  disparar(u, v);
  tiroEnToque = true;
}

export function procesarDisparo() {
  if (miraMovil.dedo !== null) {
    // Dar tiempo a arrastrar antes de interpretar un toque en el centro.
    if (miraMovil.u || miraMovil.v || performance.now() - inicioToque > 105) {
      fuegoMovil();
    }
  } else if (teclas.has('Space')) {
    disparar();
  }
}

export function montarPalanca(m: Palanca) {
  const el = m.el;
  function moverDedo(e: PointerEvent) {
    if (e.pointerId !== m.dedo) {
      return;
    }
    const x = e.clientX - m.x;
    const y = e.clientY - m.y;
    const d = Math.hypot(x, y);
    const k = d > m.radio * (m === miraMovil ? 0.56 : 0.3) ? 1 / d : 0;
    const escala = Math.min(d, m.radio) * k;
    m.u = x * k;
    m.v = y * k;
    (el.firstElementChild as HTMLElement).style.transform =
      'translate(' + x * escala + 'px,' + y * escala + 'px)';
  }
  el.onpointerdown = (e) => {
    if (m.dedo !== null || e.button !== 0 || dialogoSalida.open || partida.heroe.reto) {
      return;
    }
    e.preventDefault();
    activar();
    puntero.usar = puntero.dentro = false;
    const r = el.getBoundingClientRect();
    m.dedo = e.pointerId;
    m.x = r.left + r.width / 2;
    m.y = r.top + r.height / 2;
    m.radio = r.width * 0.32;
    el.setPointerCapture(e.pointerId);
    el.classList.add('pulsada');
    if (m === miraMovil) {
      inicioToque = performance.now();
      tiroEnToque = false;
    }
    moverDedo(e);
  };
  el.onpointermove = moverDedo;
  el.onpointerup = (e) => {
    if (e.pointerId !== m.dedo) {
      return;
    }
    if (m === miraMovil && !tiroEnToque) {
      fuegoMovil();
    }
    soltar(m);
  };
  el.onpointercancel = el.onlostpointercapture = (e) => {
    if (m.dedo === e.pointerId) {
      soltar(m);
    }
  };
}
const independiente = () =>
  window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
const esIOS = () =>
  /iPhone|iPad|iPod/.test(window.navigator.userAgent) ||
  (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

export async function ampliarPantalla(explicar = false) {
  if (document.fullscreenElement || independiente()) {
    return;
  }
  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    try {
      await document.documentElement.requestFullscreen({
        navigationUI: 'hide',
      });
      return;
    } catch {}
  }
  if (!explicar) {
    return;
  }
  soltarMandos();
  elemento('explicaPantalla').textContent = esIOS()
    ? 'En Safari, toca Compartir y luego Añadir a pantalla de inicio. Activa «Abrir como app web» si aparece. Abre Pedottes desde su icono al terminar esta partida.'
    : 'El navegador no permitió la pantalla completa. Prueba a añadir Pedottes a la pantalla de inicio desde el menú del navegador y abre el icono después de la partida.';
  elemento('ayudaPantalla').showModal();
}

function accionCercana() {
  if (partida.heroe.wc) {
    return 'Salir WC';
  }
  if (cerca(sesion, partida.heroe)) {
    return activo(sesion, 1) ? '' : cercano(sesion, partida.heroe)?.activo ? 'Apagar' : 'Encender';
  }
  const cercaDe = (q: Posicion | undefined) =>
    q && distancia(partida.heroe, q) < 75 && visible(sesion, partida.heroe, q);
  if (cercaDe(partida.aventura.wc)) {
    return 'Baño';
  }
  if (!partida.heroe.cofreListo && cercaDe(partida.aventura.cofre)) {
    return 'Cofre';
  }
  return '';
}

export function actualizarMandos() {
  const reto = !!partida.heroe.reto && partida.modo === 'juego';
  if (audioAnterior !== sonidoLocal.mudo || musicaAnterior !== sonidoLocal.conMusica) {
    reflejarAudio();
  }
  const jugar = partida.modo === 'juego' || partida.modo === 'puerta' || partida.modo === 'mini';
  const libre = jugar && !reto && !partida.heroe.d && !partida.heroe.wc && !dialogoSalida.open;
  const lanzar =
    libre &&
    partida.modo === 'juego' &&
    (!policia(partida.heroe) || poderDe(sesion, partida.heroe));
  if (!libre || ultimoModo !== partida.modo) {
    soltarMandos();
  }
  if (!lanzar) {
    soltar(miraMovil);
  }
  ultimoModo = partida.modo;
  mandos.hidden = !jugar;
  marcha.el.hidden = !libre;
  miraMovil.el.hidden = !lanzar;
  elemento('numeros').hidden = !reto;
  elemento('asistencia').hidden = !lanzar;
  elemento('superTiro').hidden = !(lanzar && partida.heroe.carga >= 5 && !policia(partida.heroe));
  const uso = partida.modo === 'juego' && !reto && !partida.heroe.d ? accionCercana() : '';
  const boton = elemento('usar');
  boton.hidden = !uso;
  if (boton.textContent !== uso) {
    boton.textContent = uso;
  }
}
let audioAnterior: boolean | undefined;
let musicaAnterior: boolean | undefined;

function reflejarAudio() {
  audioAnterior = sonidoLocal.mudo;
  musicaAnterior = sonidoLocal.conMusica;
  elemento('musicaTactil').setAttribute(
    'aria-pressed',
    String(sonidoLocal.conMusica && !sonidoLocal.mudo),
  );
  elemento('audioTactil').textContent = sonidoLocal.mudo ? '🔇' : '🔊';
}
if (tactil) {
  document.body.classList.add('tactil');
  elemento('girar').hidden = false;
  montarPalanca(marcha);
  montarPalanca(miraMovil);
  // Safari puede reservar el doble toque aunque los eventos de puntero ya se manejen.
  // Cancelar sólo en las palancas, que nunca dependen del clic sintetizado.
  for (const m of [marcha, miraMovil]) {
    const impedirZoom = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };
    m.el.addEventListener('touchend', impedirZoom, {
      passive: false,
    });
    m.el.addEventListener('dblclick', impedirZoom);
  }
  // En iOS el final del toque también cuenta como gesto para reanudar Web Audio.
  document.addEventListener(
    'touchend',
    () => {
      if (partida.modo === 'inicio' || sonidoLocal.mudo) {
        return;
      }
      if (estadoAudio() === 'Sin avance') {
        reiniciarAudio(true);
      } else if (estadoAudio() !== 'Activo') {
        activar();
      }
    },
    {
      capture: true,
      passive: true,
    },
  );
  window.addEventListener('pageshow', () => {
    if (partida.modo !== 'inicio' && !sonidoLocal.mudo) {
      activar();
    }
  });
  window.addEventListener('resize', soltarMandos);
  document.addEventListener('visibilitychange', soltarMandos);
  mandos.oncontextmenu = (e) => e.preventDefault();
  const asist = elemento('asistencia');
  try {
    controlesLocales.asistencia = localStorage.getItem('pedottes.auto') !== 'no';
  } catch {}
  function reflejar() {
    asist.textContent = controlesLocales.asistencia ? '◎ Auto' : '◎ Manual';
    asist.setAttribute('aria-pressed', String(controlesLocales.asistencia));
    reflejarAudio();
  }
  asist.onclick = () => {
    controlesLocales.asistencia = !controlesLocales.asistencia;
    reflejar();
    try {
      localStorage.setItem('pedottes.auto', controlesLocales.asistencia ? 'si' : 'no');
    } catch {}
  };
  elemento('pistaIOS').hidden = !esIOS() || independiente();
  elemento('ampliar').hidden = !!independiente();
  elemento('ampliar').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : ampliarPantalla(true);
  elemento('cerrarPantalla').onclick = () => elemento('ayudaPantalla').close();
  elemento('usar').onclick = () => mandar({ tipo: 'interactuar' });
  elemento('superTiro').onclick = () => mandar({ tipo: 'especial' });
  elemento('musicaTactil').onclick = () => {
    sonidoLocal.conMusica = !sonidoLocal.conMusica;
    pararMusica();
    activar();
    reflejar();
  };
  elemento('audioTactil').onclick = () => {
    if (!sonidoLocal.mudo && sonidoLocal.contexto && estadoAudio() !== 'Activo') {
      reiniciarAudio(true);
    } else {
      silencio();
    }
    if (!sonidoLocal.mudo && sonidoLocal.bus) {
      tono([523, 784], 'sine', 0.12, 0.2);
    }
    reflejar();
  };
  reflejar();
  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Backspace', '0', 'Enter']) {
    const b = document.createElement('button');
    b.textContent = key === 'Enter' ? '✓' : key === 'Backspace' ? '⌫' : key;
    b.onclick = () => {
      if (partida.heroe.reto) {
        contestar({
          key,
          preventDefault() {},
        });
      }
    };
    elemento('numeros').append(b);
  }
}
export { marcha, tactil, mandos, miraMovil };
