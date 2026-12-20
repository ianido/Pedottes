import sala from '../../audio/podio-sala.mp3';
import final from '../../audio/podio-final.mp3';
import palmas from '../../audio/aplausos.mp3';
import cohete from '../../audio/cohete.mp3';
import { sonidoLocal } from '../interfaz/sesion.ts';
import { vuelo } from '../interfaz/cohetes.ts';

// Recursos locales. En la página autónoma esbuild incrusta las mismas pistas.
// Las descargas nunca arrancan audio por su cuenta si ya se cerró el podio.
const clips = new Map<string, AudioBuffer | null>();
function precargar(ctx: AudioContext, ruta: string) {
  if (clips.has(ruta)) return;
  clips.set(ruta, null);
  fetch(ruta)
    .then((r) => {
      if (!r.ok) throw Error('Audio no disponible');
      return r.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => clips.set(ruta, buffer))
    .catch(() => {
      clips.delete(ruta);
      console.warn('No se pudo cargar un sonido del podio.');
    });
}

const fuentes = new Set<AudioBufferSourceNode>();
let tema: AudioBufferSourceNode | undefined;
let inicio = -1;
let ultimoCohete = -1;
let aplaudido = false;
let temaIniciado = false;
let busActual: GainNode | undefined;
let precargaIniciada = false;

export function detenerPodio() {
  for (const fuente of fuentes) fuente.stop();
  fuentes.clear();
  tema = undefined;
  temaIniciado = aplaudido = false;
  busActual = undefined;
  inicio = -1;
}

function tocar(
  ctx: AudioContext,
  bus: GainNode,
  buffer: AudioBuffer,
  volumen: number,
  desde = 0,
  velocidad = 1,
) {
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  fuente.playbackRate.value = velocidad;
  const ganancia = ctx.createGain();
  ganancia.gain.value = volumen;
  fuente.connect(ganancia).connect(bus);
  fuentes.add(fuente);
  fuente.onended = () => fuentes.delete(fuente);
  fuente.start(ctx.currentTime + Math.max(0, -desde), Math.max(0, desde) * velocidad);
  return fuente;
}

/** Una sola banda por pantalla, incluso cuando llegan muchas fotos de red.
 * B controla solo la melodía. M corta también el público y los cohetes. */
export function sonidoPodio(modo: string, desde: number, ahora: number, reducido: boolean) {
  const { contexto: ctx, bus, mudo, conMusica } = sonidoLocal;
  const cierre = modo === 'victoria' || modo === 'derrota';
  const podio = modo === 'resumen' || cierre;
  const activo = ctx?.state === 'running' && bus && !mudo && !document.hidden;
  if (inicio !== -1 && (!podio || !activo || desde !== inicio || bus !== busActual)) detenerPodio();
  if (!activo) return;
  if (modo === 'juego' && !precargaIniciada) {
    precargaIniciada = true;
    // Decodificar durante la partida, fuera del arranque de la portada.
    for (const ruta of [palmas, cohete, sala, final]) precargar(ctx, ruta);
  }
  if (!podio) return;
  const ruta = cierre ? final : sala;
  if (inicio === -1) {
    inicio = desde;
    busActual = bus;
    ultimoCohete = -2;
    for (const archivo of [ruta, palmas, cohete]) precargar(ctx, archivo);
  }
  const t = Math.max(0, (ahora - desde) / 1000);
  if (!conMusica && tema) {
    tema.stop();
    tema = undefined;
    temaIniciado = false;
  }
  const musica = clips.get(ruta);
  if (conMusica && !temaIniciado && musica && t < musica.duration) {
    tema = tocar(ctx, bus, musica, 0.69, t);
    temaIniciado = true;
  }
  const publico = clips.get(palmas);
  if (!aplaudido && publico && t < publico.duration) {
    tocar(ctx, bus, publico, 0.51, t - 0.26);
    aplaudido = true;
  }
  const petardo = clips.get(cohete);
  if (!cierre || !petardo || t - ultimoCohete < 1.28) return;
  // Alternar tres de los seis cohetes y espaciar los sonidos tras la música.
  // Con movimiento reducido, solo se oye un cohete al presentar el podio.
  if (reducido && (ultimoCohete >= 0 || t > 1)) return;
  for (const i of [0, 3, 5]) {
    const falta = vuelo(t, i).hastaEstallido;
    if (falta < 0.59 || falta > 0.82) continue;
    if (t > 22 && t - ultimoCohete < 3.7) return;
    const velocidad = i === 0 ? 1.04 : i === 3 ? 0.92 : 1.14;
    // El golpe de la grabación está a 714 ms, después del silbido.
    tocar(ctx, bus, petardo, t > 22 ? 0.27 : 0.53, 0.714 / velocidad - falta, velocidad);
    ultimoCohete = t;
    break;
  }
}
