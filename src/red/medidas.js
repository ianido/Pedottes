/** Tráfico de datos y RTT. Independiente de la presentación del panel F3. */
const medidas = new WeakMap();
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

export function transmitir(canal, mensaje) {
  red.salida += codificador.encode(JSON.stringify(mensaje)).length;
  canal.send(mensaje);
}

export function medir(canal, mensaje) {
  red.entrada += codificador.encode(JSON.stringify(mensaje)).length;
  if (Number.isFinite(mensaje?.ping)) {
    transmitir(canal, {
      pong: mensaje.ping,
    });
    return true;
  }
  if (Number.isFinite(mensaje?.pong)) {
    const m = medidas.get(canal);
    if (m && m.enviado === mensaje.pong && m.pendiente) {
      const ms = performance.now() - m.enviado;
      m.rtt = m.rtt == null ? ms : 0.75 * m.rtt + 0.25 * ms;
      m.pendiente = false;
    }
    return true;
  }
  return false;
}

export { medidas, red };
