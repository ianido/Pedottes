import type { Transporte } from './transporte.ts';
/** Tráfico de datos y RTT. Independiente de la presentación del panel F3. */
const medidas = new WeakMap<Transporte, { enviado: number; rtt?: number; pendiente?: boolean }>();
const codificador = new TextEncoder();
const red = {
  inicio: performance.now(),
  entrada: 0,
  salida: 0,
  cuadros: 0,
  fps: 0,
  sube: 0,
  baja: 0,
};

export function transmitir(canal: Transporte, mensaje: unknown) {
  if (!canal.enviar(mensaje)) return false;
  red.salida += canal.tamanoMensaje?.salida ?? codificador.encode(JSON.stringify(mensaje)).length;
  return true;
}

export function transmitirEstado(canal: Transporte, comun: object, personal: object) {
  if (!canal.enviarEstado) return transmitir(canal, { ...comun, ...personal });
  if (!canal.enviarEstado(comun, personal)) return false;
  red.salida +=
    canal.tamanoMensaje?.salida ??
    codificador.encode(JSON.stringify({ ...comun, ...personal })).length;
  return true;
}

export function medir(canal: Transporte, mensaje: unknown, ahora = performance.now()) {
  red.entrada += canal.tamanoMensaje?.entrada ?? codificador.encode(JSON.stringify(mensaje)).length;
  if (!mensaje || typeof mensaje !== 'object') return false;
  if ('ping' in mensaje && Number.isFinite(mensaje.ping)) {
    transmitir(canal, {
      pong: mensaje.ping,
    });
    return true;
  }
  if ('pong' in mensaje && Number.isFinite(mensaje.pong)) {
    const m = medidas.get(canal);
    if (m && m.enviado === mensaje.pong && m.pendiente) {
      const ms = ahora - m.enviado;
      m.rtt = m.rtt == null ? ms : 0.75 * m.rtt + 0.25 * ms;
      m.pendiente = false;
    }
    return true;
  }
  return false;
}

export { medidas, red };

export function sondear(canales: Iterable<Transporte | null>, ahora: number) {
  for (const c of canales) {
    if (!c?.abierto) {
      continue;
    }
    let m = medidas.get(c);
    if (!m) {
      m = {
        enviado: -Infinity,
      };
      medidas.set(c, m);
    }
    if (ahora - m.enviado >= 1000) {
      m.enviado = ahora;
      m.pendiente = true;
      transmitir(c, {
        ping: ahora,
      });
    }
  }
}
