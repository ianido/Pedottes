/** Publica el estado autoritativo a intervalos de 50 ms. */

import { sesion, partida, enlace } from '../interfaz/sesion.js';
import { salir, enlaces } from './canal.js';
import { foto, paquete, bases } from './mensajes.js';
import { transmitir } from './medidas.js';
export function sincronizar() {
  if (enlace.invitado && enlace.ultimoEstado && performance.now() - enlace.ultimoEstado > 30000) {
    return salir('Se perdió la conexión.');
  }
  if (!enlaces.size || performance.now() - enlace.ultimoEnvio < 50) {
    return;
  }
  enlace.ultimoEnvio = performance.now();
  const estado = foto(sesion);
  for (const [c, p] of enlaces) {
    if (!c.open || c.dataChannel?.bufferedAmount > 8192) {
      continue;
    }
    const aplicado =
      Math.round(Math.min(0.3, partida.tiempo - (p.orden ?? partida.tiempo)) * 1000) / 1000;
    transmitir(c, {
      ...paquete(bases.get(c), estado),
      numero: p.numero,
      aplicado,
    });
    bases.set(c, estado);
  }
}
