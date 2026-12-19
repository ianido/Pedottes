/** Síntesis de una nota compartida por efectos y música. */
import { sonidoLocal } from '../interfaz/sesion.ts';
export function tono(
  frecuencias: number[],
  tipo: OscillatorType,
  volumen: number,
  duracion: number,
  retraso = 0,
  destino = sonidoLocal.bus,
) {
  if (sonidoLocal.mudo || !sonidoLocal.bus || !sonidoLocal.contexto || !destino) {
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
