import type { Vecino } from '../motor/entidades.ts';
import { partida, sonidoLocal } from '../interfaz/sesion.ts';
import { tactil } from '../base/pantalla.ts';
import { tono } from './tono.ts';
import archivo from '../../audio/voces.wav';
import marcas from '../../audio/voces.json';

export const voz = window.speechSynthesis;
type SolicitudVoz = { fuente?: AudioBufferSourceNode };
const buffers = new WeakMap<AudioContext, Promise<AudioBuffer | null>>();
let reproduccion: SolicitudVoz | null = null;
let pendiente: (() => void) | null = null;

/** Las doce frases comparten una descarga y se decodifican una sola vez por contexto. */
export function precargarVoces() {
  const contexto = sonidoLocal.contexto;
  if (!contexto?.decodeAudioData) return null;
  if (!buffers.has(contexto)) {
    const carga = fetch(archivo.replace('data:audio/wave;', 'data:audio/wav;'))
      .then((r) => {
        if (!r.ok) throw Error('Voces no disponibles');
        return r.arrayBuffer();
      })
      .then((datos) => contexto.decodeAudioData(datos))
      .catch(() => {
        buffers.delete(contexto);
        return null;
      });
    buffers.set(contexto, carga);
  }
  return buffers.get(contexto);
}

export function cancelarVoz() {
  const anterior = reproduccion;
  reproduccion = null;
  anterior?.fuente?.stop();
  pendiente = null;
  sonidoLocal.fraseActiva = null;
  sonidoLocal.limiteVoz = 0;
  if (!tactil) voz?.cancel();
}

export function vigilarVoz(ahora: number) {
  if (!sonidoLocal.fraseActiva || ahora < sonidoLocal.limiteVoz) return;
  const respaldo = pendiente;
  cancelarVoz();
  respaldo?.();
}

function reproducirClip(texto: string, i: number) {
  if (sonidoLocal.mudo || !sonidoLocal.bus || reproduccion) return;
  const marcasPorFrase: Record<string, number[]> = marcas;
  const marca = marcasPorFrase[texto];
  const carga = marca && precargarVoces();
  if (!carga) return balbuceo(i);
  const salida = sonidoLocal.bus;
  const solicitud: SolicitudVoz = {};
  reproduccion = solicitud;
  carga
    .then((buffer) => {
      if (reproduccion !== solicitud || sonidoLocal.bus !== salida || sonidoLocal.mudo) return;
      if (!buffer) {
        reproduccion = null;
        balbuceo(i);
        return;
      }
      const contexto = sonidoLocal.contexto;
      if (!contexto) return;
      const fuente = contexto.createBufferSource();
      solicitud.fuente = fuente;
      fuente.buffer = buffer;
      const volumen = contexto.createGain();
      volumen.gain.value = 0.9;
      fuente.connect(volumen).connect(salida);
      fuente.onended = () => {
        if (reproduccion === solicitud) reproduccion = null;
      };
      fuente.start(0, marca[0], marca[1]);
    })
    .catch(() => {
      if (reproduccion === solicitud) {
        reproduccion = null;
        balbuceo(i);
      }
    });
}

const frases = ['¡Uy, qué peste!', '¡Ay, no!', '¡Me vengaré!'];

export function reaccion(
  p: Pick<Vecino, 'tipo' | 'frase' | 'hasta'>,
  i: number,
  anuncioVoz?: string,
) {
  // Un nombre nunca se entrega a motores de voz remotos.
  const personal = i === 2 && partida.jugador.length > 0 && Math.random() < 0.55;
  const amenaza = personal && Math.random() < 0.5 ? '¡Ahora verás' : '¡Ya vas a ver';
  p.frase = personal ? amenaza + ', ' + partida.jugador + '!' : frases[i];
  if (anuncioVoz) {
    p.frase = anuncioVoz;
  }
  p.hasta = partida.tiempo + (personal ? 2 : 1.25);
  if (
    sonidoLocal.mudo ||
    !sonidoLocal.bus ||
    partida.tiempo - sonidoLocal.ultimaVoz < 1.1 ||
    reproduccion
  )
    return;
  const generica = anuncioVoz || (personal ? amenaza + '!' : frases[i]);
  const respaldo = () => reproducirClip(generica, i);
  sonidoLocal.ultimaVoz = partida.tiempo;
  // El dispositivo táctil ya activó Web Audio con un gesto, incluso si no ofrece voces españolas.
  if (tactil || !voz || typeof SpeechSynthesisUtterance === 'undefined') return respaldo();
  if (voz.speaking && sonidoLocal.fraseActiva) return;
  let disponibles: SpeechSynthesisVoice[];
  try {
    disponibles = voz.getVoices().filter((v) => /^es([-_]|$)/i.test(v.lang));
  } catch {
    return respaldo();
  }
  const preferencia = (v: SpeechSynthesisVoice) =>
    ({
      'es-mx': 0,
      'es-us': 1,
      'es-es': 2,
    })[v.lang.toLowerCase()] ?? 3;
  disponibles.sort((a, b) => preferencia(a) - preferencia(b));
  const locales = disponibles.filter((v) => v.localService === true);
  const remotas = disponibles.filter((v) => !v.localService);
  const elegida = locales[0] || (window.navigator?.onLine && remotas[p.tipo % remotas.length]);
  if (!elegida || voz.speaking) return respaldo();
  const frase = new SpeechSynthesisUtterance(elegida.localService === true ? p.frase : generica);
  frase.voice = elegida;
  frase.lang = elegida.lang;
  frase.volume = 0.9;
  frase.rate = frase.pitch = 1;
  sonidoLocal.fraseActiva = frase;
  // Si el sintetizador rechaza el inicio sin lanzar un error, reproducir el clip local una vez.
  pendiente = respaldo;
  sonidoLocal.limiteVoz = performance.now() + 850;
  frase.onstart = () => {
    if (sonidoLocal.fraseActiva !== frase) return;
    pendiente = null;
    sonidoLocal.limiteVoz = performance.now() + 4200;
  };
  const terminar = () => {
    if (sonidoLocal.fraseActiva !== frase) return;
    pendiente = null;
    sonidoLocal.fraseActiva = null;
  };
  const fallar = () => {
    if (sonidoLocal.fraseActiva !== frase) return;
    const recuperar = pendiente;
    terminar();
    recuperar?.();
  };
  try {
    frase.onend = terminar;
    frase.onerror = fallar;
    voz.speak(frase);
  } catch {
    fallar();
  }
}

function balbuceo(i: number) {
  tono(
    [
      [410, 690, 330],
      [640, 420, 270],
      [280, 180, 320],
    ][i],
    'triangle',
    0.17,
    0.27,
  );
  tono([420, 210], 'sine', 0.09, 0.19, 0.21);
}
