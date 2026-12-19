import { elemento } from '../base/pantalla.ts';
import { partida, sonidoLocal } from './sesion.ts';
import { activar, silencio } from '../audio/efectos.ts';
import { pararMusica, reiniciarMusica, musica } from '../audio/musica.ts';

let boton: HTMLButtonElement;
let observado: AudioContext | null | undefined;
function reflejar() {
  const suena =
    !sonidoLocal.mudo && sonidoLocal.conMusica && sonidoLocal.contexto?.state === 'running';
  boton.setAttribute('aria-pressed', String(suena));
  boton.querySelector('b')!.textContent = suena ? 'Música' : 'Activar música';
  boton.title = suena ? 'Pausar música (B)' : 'Activar música (B)';
}

// Algunos navegadores mantienen el contexto suspendido hasta el primer gesto.
function intentar() {
  if (!boton || partida.modo !== 'inicio' || document.hidden) return;
  if (sonidoLocal.conMusica && !sonidoLocal.mudo) {
    if (!sonidoLocal.bus || sonidoLocal.contexto?.state !== 'running') activar();
    if (observado !== sonidoLocal.contexto) {
      observado?.removeEventListener('statechange', reflejar);
      observado = sonidoLocal.contexto;
      observado?.addEventListener('statechange', reflejar);
    }
    musica();
  } else pararMusica();
  reflejar();
}

export function iniciarMusicaInicio() {
  reiniciarMusica();
  intentar();
}

export function prepararMusicaInicio() {
  boton = elemento<HTMLButtonElement>('musicaInicio');
  boton.onclick = () => {
    const encendida = boton.getAttribute('aria-pressed') === 'true';
    sonidoLocal.conMusica = !encendida;
    if (!encendida && sonidoLocal.mudo) silencio();
    intentar();
  };
  const gesto = (e: Event) => {
    if (partida.modo !== 'inicio' || boton.contains(e.target as Node)) return;
    if (sonidoLocal.contexto?.state !== 'running') intentar();
  };
  document.addEventListener('pointerdown', gesto, true);
  document.addEventListener('touchend', gesto, { capture: true, passive: true });
  document.addEventListener('keydown', (e) => {
    if (
      partida.modo !== 'inicio' ||
      e.repeat ||
      e.isComposing ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return;
    if (e.target instanceof HTMLInputElement || elemento('casa').inert) {
      gesto(e);
      return;
    }
    if (e.code === 'KeyB') boton.click();
    else if (e.code === 'KeyM') {
      silencio();
      intentar();
    } else gesto(e);
  });
  document.addEventListener('visibilitychange', () => {
    if (partida.modo !== 'inicio') return;
    if (document.hidden) pararMusica();
    else intentar();
  });
}
