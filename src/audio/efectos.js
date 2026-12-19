/** Ciclo de vida de la sesión de audio, clips locales y síntesis de respaldo. */
import { sonidoLocal, partida, terreno, riesgos } from '../base/estado.js';
import { pararMusica } from './musica.js';
import { tactil } from '../entrada/tactil.js';
import { datos } from '../base/recursos.js';
import { enLago } from '../mundo/lago.js';
const voz = window.speechSynthesis;
voz?.getVoices();
// El audio es local. Nunca reiniciar la sesión WebRTC para cambiar el dispositivo.

export function cancelarVoz() {
  sonidoLocal.fraseActiva = null;
  sonidoLocal.limiteVoz = 0;
  voz?.cancel();
}

export function desconectarAudio() {
  pararSirena();
  pararMusica();
  sonidoLocal.bus?.disconnect();
  sonidoLocal.bus = null;
  for (const clip of audioDirecto) {
    clip?.pause();
  }
  cancelarVoz();
  sonidoLocal.ultimaVoz = -5;
  if (sonidoLocal.mudo || partida.modo === 'inicio') {
    sesionSonora('auto');
  }
}
// Solicitar la sesión multimedia durante la partida y devolverla al silenciar o salir.

export function sesionSonora(tipo) {
  try {
    const sesion = window.navigator?.audioSession;
    if (tactil && sesion && sesion.type !== tipo) {
      sesion.type = tipo;
    }
  } catch {} // La API es opcional.
}

export function activar() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (sonidoLocal.mudo || !Contexto) {
    return;
  }
  sesionSonora('playback');
  if (sonidoLocal.contexto?.state === 'closed') {
    desconectarAudio();
    sonidoLocal.contexto = null;
  }
  if (!sonidoLocal.contexto) {
    try {
      sonidoLocal.contexto = new Contexto();
    } catch {
      return;
    }
    sonidoLocal.proximoIntento = 0;
  }
  if (!sonidoLocal.bus) {
    sonidoLocal.bus = sonidoLocal.contexto.createGain();
    sonidoLocal.bus.connect(sonidoLocal.contexto.destination);
    sonidoLocal.marcaAudio = performance.now();
    sonidoLocal.relojAudio = sonidoLocal.contexto.currentTime;
  }
  if (sonidoLocal.contexto.state === 'suspended' || sonidoLocal.contexto.state === 'interrupted') {
    sonidoLocal.proximoIntento = performance.now() + 1500;
    sonidoLocal.contexto.resume().catch(() => {});
  }
}

export function reiniciarAudio(manual = false) {
  const ahora = performance.now();
  if (ahora - sonidoLocal.ultimoReinicio < (manual ? 500 : 10000)) {
    return;
  }
  sonidoLocal.ultimoReinicio = ahora;
  desconectarAudio();
  const anterior = sonidoLocal.contexto;
  sonidoLocal.contexto = null;
  clips.length = 0;
  if (anterior && anterior.state !== 'closed') {
    anterior.close?.().catch(() => {});
  }
  activar();
  if (manual) {
    sonidoLocal.avisoAudio = ahora + 2200;
  }
}

export function vigilarAudio(ahora = performance.now()) {
  if (sonidoLocal.fraseActiva && ahora >= sonidoLocal.limiteVoz) {
    cancelarVoz();
  }
  if (sonidoLocal.mudo || partida.modo === 'inicio' || document.hidden || !sonidoLocal.contexto) {
    return;
  }
  if (sonidoLocal.relojAudio !== sonidoLocal.contexto.currentTime) {
    sonidoLocal.relojAudio = sonidoLocal.contexto.currentTime;
    sonidoLocal.marcaAudio = ahora;
  }
  if (sonidoLocal.contexto.state === 'closed') {
    activar();
    return;
  }
  if (sonidoLocal.contexto.state === 'running' && ahora - sonidoLocal.marcaAudio > 1800) {
    reiniciarAudio();
    return;
  }
  if (
    (sonidoLocal.contexto.state === 'suspended' || sonidoLocal.contexto.state === 'interrupted') &&
    ahora >= sonidoLocal.proximoIntento
  ) {
    desconectarAudio();
    activar();
  }
}

export function estadoAudio() {
  if (sonidoLocal.mudo) {
    return 'Silenciado';
  }
  if (!sonidoLocal.contexto || sonidoLocal.contexto.state !== 'running') {
    return 'En pausa';
  }
  return performance.now() - sonidoLocal.marcaAudio > 1800 ? 'Sin avance' : 'Activo';
}

export function silencio() {
  sonidoLocal.mudo = !sonidoLocal.mudo;
  if (sonidoLocal.mudo) {
    desconectarAudio();
  } else {
    activar();
  }
}

export function tono(frecuencias, tipo, volumen, duracion, retraso = 0, destino = sonidoLocal.bus) {
  if (sonidoLocal.mudo || !sonidoLocal.bus) {
    return;
  }
  const o = sonidoLocal.contexto.createOscillator();
  const v = sonidoLocal.contexto.createGain();
  const a = sonidoLocal.contexto.currentTime + retraso;
  o.connect(v).connect(destino);
  o.type = tipo;
  o.frequency.setValueCurveAtTime(frecuencias, a, duracion);
  v.gain.setValueAtTime(0.001, a);
  v.gain.linearRampToValueAtTime(volumen, a + 0.015);
  v.gain.exponentialRampToValueAtTime(0.001, a + duracion);
  o.start(a);
  o.stop(a + duracion + 0.01);
}
const pedos = [
  [139, 81, 120, 63, 98, 55, 89, 45, 58, 38],
  [80, 53, 88, 69, 110, 91, 156, 127, 211],
  [184, 170, 105, 137, 89, 100, 59],
  [68, 68, 112, 70, 110, 66, 107, 44, 51, 36],
];
const clips = [];
const audioDirecto = [];

function grabacion(i, respaldo) {
  if (sonidoLocal.mudo) {
    return false;
  }
  // Un navegador sin Web Audio todavía puede reproducir los dos WAV directamente.
  if (!sonidoLocal.contexto && window.Audio) {
    try {
      const clip = (audioDirecto[i] ??= new window.Audio(datos.sonidos[i]));
      clip.currentTime = 0;
      clip.play()?.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }
  if (!sonidoLocal.contexto?.decodeAudioData || !sonidoLocal.bus) {
    return false;
  }
  if (!clips[i]) {
    const contexto = sonidoLocal.contexto;
    // La misma ruta de carga sirve para el WAV versionado y el data URI sin conexión.
    clips[i] = fetch(datos.sonidos[i])
      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error('No se pudo cargar el efecto de sonido');
        }
        return respuesta.arrayBuffer();
      })
      .then((bytes) => contexto.decodeAudioData(bytes))
      .catch(() => null);
  }
  const salida = sonidoLocal.bus;
  clips[i].then((b) => {
    if (sonidoLocal.mudo || sonidoLocal.bus !== salida) {
      return;
    }
    if (!b) {
      return respaldo();
    }
    const fuente = sonidoLocal.contexto.createBufferSource();
    const v = sonidoLocal.contexto.createGain();
    fuente.buffer = b;
    fuente.playbackRate.value = 0.9 + Math.random() * 0.35;
    v.gain.value = 0.45;
    fuente.connect(v).connect(salida);
    fuente.start();
  });
  return true;
}

export function sonido(acierto) {
  if (acierto) {
    return tono([550, 720, 930, 1100], 'sine', 0.15, 0.29);
  }
  if (!grabacion(0, pedoSintetico)) {
    pedoSintetico();
  }
}

function pedoSintetico() {
  sonidoLocal.ultimoPedo = (sonidoLocal.ultimoPedo + 1 + Math.floor(Math.random() * 3)) % 4;
  tono(
    pedos[sonidoLocal.ultimoPedo],
    sonidoLocal.ultimoPedo % 2 ? 'triangle' : 'sawtooth',
    sonidoLocal.ultimoPedo % 2 ? 0.17 : 0.075,
    0.25 + 0.048 * sonidoLocal.ultimoPedo,
  );
}

export function eructo() {
  if (!grabacion(1, eructoSintetico)) {
    eructoSintetico();
  }
}

function eructoSintetico() {
  sonidoLocal.variante = (sonidoLocal.variante + 1) % 4;
  if (sonidoLocal.variante === 1) {
    tono([110, 132, 196, 131, 87, 66, 80, 51], 'sawtooth', 0.075, 0.46);
    tono([350, 280, 182, 104], 'triangle', 0.14, 0.35);
    return;
  }
  if (sonidoLocal.variante === 2) {
    for (const r of [0, 0.19]) {
      tono([86, 127, 181, 152, 90, 60], 'square', 0.055, 0.21, r);
    }
    return;
  }
  if (sonidoLocal.variante === 3) {
    tono([65, 120, 90, 133, 113, 148, 96, 107, 64], 'sawtooth', 0.08, 0.57);
    tono([141, 260, 180, 220, 120], 'triangle', 0.15, 0.5);
    return;
  }
  tono([94, 118, 165, 158, 119, 87, 61, 53], 'square', 0.047, 0.32);
  tono([225, 305, 258, 129], 'triangle', 0.09, 0.25, 0.05);
}

export function aplausos() {
  if (!sonidoLocal.bus || sonidoLocal.mudo) {
    return;
  }
  [392, 494, 587, 784].forEach((f, i) => tono([f, f], 'triangle', 0.25, 0.53, 0.13 * i));
  const ruido = sonidoLocal.contexto.createBuffer(
    1,
    Math.floor(sonidoLocal.contexto.sampleRate * 0.09),
    sonidoLocal.contexto.sampleRate,
  );
  const muestras = ruido.getChannelData(0);
  for (let i = 0; i < muestras.length; i++) {
    muestras[i] = (Math.random() * 2 - 1) * Math.exp((-5 * i) / muestras.length);
  }
  for (let i = 0; i < 54; i++) {
    const a = sonidoLocal.contexto.createBufferSource();
    const v = sonidoLocal.contexto.createGain();
    a.buffer = ruido;
    a.playbackRate.value = 0.65 + Math.random() * 0.7;
    v.gain.value = 0.16;
    a.connect(v).connect(sonidoLocal.bus);
    a.start(sonidoLocal.contexto.currentTime + 0.18 + i * 0.026 + Math.random() * 0.09);
  }
}
const frases = ['¡Uy, qué peste!', '¡Ay, no!', '¡Me vengaré!'];

export function reaccion(p, i, anuncioVoz) {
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
    voz?.speaking
  ) {
    return;
  }
  if (!voz) {
    sonidoLocal.ultimaVoz = partida.tiempo;
    balbuceo(i);
    return;
  }
  const disponibles = voz.getVoices().filter((v) => /^es(-|$)/i.test(v.lang));
  const preferencia = (v) =>
    ({
      'es-mx': 0,
      'es-us': 1,
      'es-es': 2,
    })[v.lang.toLowerCase()] ?? 3;
  disponibles.sort((a, b) => preferencia(a) - preferencia(b));
  const locales = disponibles.filter((v) => v.localService === true);
  const remotas = disponibles.filter((v) => !v.localService);
  const elegida = locales[0] || (window.navigator?.onLine && remotas[p.tipo % remotas.length]);
  sonidoLocal.ultimaVoz = partida.tiempo;
  if (!elegida) {
    balbuceo(i);
    return;
  }
  const frase = new SpeechSynthesisUtterance(
    elegida.localService === true ? p.frase : anuncioVoz || frases[i],
  );
  frase.voice = elegida;
  frase.lang = elegida.lang;
  frase.volume = 0.9;
  frase.rate = 1;
  frase.pitch = 1;
  const inicio = partida.tiempo;
  sonidoLocal.fraseActiva = frase;
  sonidoLocal.limiteVoz = performance.now() + 4200;
  frase.onend = () => {
    if (sonidoLocal.fraseActiva === frase) {
      sonidoLocal.fraseActiva = null;
    }
  };
  frase.onerror = () => {
    if (sonidoLocal.fraseActiva !== frase) {
      return;
    }
    sonidoLocal.fraseActiva = null;
    if (!sonidoLocal.mudo && partida.tiempo - inicio < 2) {
      balbuceo(i);
    }
  };
  try {
    voz.speak(frase);
  } catch {
    frase.onerror();
  }
}

function balbuceo(i) {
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
const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)');

export function aguaSonora() {
  const nadando =
    enLago(partida.heroe) && !partida.heroe.d && !partida.heroe.reto && partida.modo === 'juego';
  if (!nadando || sonidoLocal.mudo || !sonidoLocal.bus) {
    terreno.sonabaAgua = false;
    return;
  }
  const ahora = sonidoLocal.contexto.currentTime;
  if (terreno.sonabaAgua && ahora < terreno.proximaAgua) {
    return;
  }
  terreno.proximaAgua = ahora + 0.49;
  const ruido = sonidoLocal.contexto.createBuffer(
    1,
    Math.floor(sonidoLocal.contexto.sampleRate * 0.35),
    sonidoLocal.contexto.sampleRate,
  );
  const datosAgua = ruido.getChannelData(0);
  let ola = 0;
  for (let i = 0; i < datosAgua.length; i++) {
    ola = ola * 0.905 + (Math.random() - 0.5) * 0.25;
    datosAgua[i] = ola * Math.sin((Math.PI * i) / datosAgua.length);
  }
  const fuente = sonidoLocal.contexto.createBufferSource();
  const v = sonidoLocal.contexto.createGain();
  fuente.buffer = ruido;
  v.gain.value = terreno.sonabaAgua ? 0.24 : 0.48;
  fuente.connect(v).connect(sonidoLocal.bus);
  fuente.start();
  tono([190, 440, 630], 'sine', 0.066, 0.115, 0.04);
  tono([260, 625, 860], 'sine', 0.04, 0.11, 0.17);
  terreno.sonabaAgua = true;
}

// La sirena se reproduce en cada navegador, incluso con la música desactivada.
// El reloj de audio mantiene la cadencia aunque se retrasen los cuadros de vídeo.

export function pararSirena() {
  sonidoLocal.canalSirena?.disconnect();
  sonidoLocal.canalSirena = null;
  sonidoLocal.objetivoSirena = null;
  sonidoLocal.siguienteSirena = 0;
}

export function actualizarSirena() {
  const objetivo = partida.modo === 'juego' && riesgos.jefe?.agente && riesgos.jefe.busca;
  if (!objetivo || !sonidoLocal.bus || sonidoLocal.mudo) {
    if (sonidoLocal.canalSirena) {
      pararSirena();
    }
    return;
  }
  if (objetivo !== sonidoLocal.objetivoSirena) {
    pararSirena();
    sonidoLocal.objetivoSirena = objetivo;
    sonidoLocal.canalSirena = sonidoLocal.contexto.createGain();
    sonidoLocal.canalSirena.connect(sonidoLocal.bus);
  }
  if (sonidoLocal.contexto.currentTime < sonidoLocal.siguienteSirena) {
    return;
  }
  sonidoLocal.siguienteSirena = sonidoLocal.contexto.currentTime + 2.25;
  for (let i = 0; i < 4; i++) {
    const f = i % 2 ? 615 : 855;
    tono([f * 0.94, f, f, f], 'sine', 0.21, 0.35, i * 0.255, sonidoLocal.canalSirena);
    tono([f * 1.88, f * 2, f * 2], 'triangle', 0.043, 0.29, i * 0.255, sonidoLocal.canalSirena);
  }
}

export function grunido(p) {
  tono(
    p.tipo === 3 ? [390, 270, 395, 264, 199] : [117, 95, 126, 91, 108, 68],
    'sawtooth',
    0.047,
    0.55,
  );
}

export function sonarPelea(tipo) {
  for (let i = 0; i < 4; i++) {
    const gato = tipo === 'gatos' || (tipo === 'mixta' && i % 2 === 0);
    tono(
      gato ? [380, 680 + i * 54, 910, 630, 311] : [165, 305, 228, 122, 89],
      'triangle',
      0.16,
      gato ? 0.39 : 0.2,
      0.17 * i,
    );
    tono(gato ? [740, 1130, 854, 482] : [105, 80, 116, 65], 'sawtooth', 0.047, 0.23, 0.17 * i);
  }
}
export { reducido, voz };
