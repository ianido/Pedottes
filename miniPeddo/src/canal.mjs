// Adaptador mínimo: es el único lugar que conoce la conexión de datos de PeerJS.
// Un ping usa el reloj de quien pregunta. Los relojes de dos PCs no tienen que coincidir.
import { red } from './ajustes.mjs';
const bytes = (m) => new TextEncoder().encode(JSON.stringify(m)).length;

export class Canal {
  base = null;
  rtt = null;
  enviado = -Infinity;
  esperando = false;
  constructor(conexion, trafico, recibir, cerrar) {
    this.c = conexion;
    this.trafico = trafico;
    conexion.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      trafico.baja += bytes(m);
      if (Number.isFinite(m.ping)) {
        this.enviar({ pong: m.ping });
        return;
      }
      if (m.pong !== undefined) {
        if (this.esperando && m.pong === this.enviado) {
          const muestra = performance.now() - this.enviado;
          this.rtt = this.rtt === null ? muestra : 0.75 * this.rtt + 0.25 * muestra;
          this.esperando = false;
        }
        return;
      }
      recibir(m);
    });
    conexion.on('close', cerrar);
    conexion.on('error', cerrar);
  }
  get cola() {
    return this.c.dataChannel?.bufferedAmount ?? 0;
  }
  get adelanto() {
    return Math.min(red.compensar, (this.rtt ?? 0) / 2);
  }
  enviar(m) {
    if (!this.c.open) return false;
    this.c.send(m);
    this.trafico.sube += bytes(m);
    if (m.estado) this.trafico.completas++;
    if (m.delta) this.trafico.deltas++;
    return true;
  }
  sondear(ahora) {
    if (ahora - this.enviado < red.ping || this.cola > red.cola) return;
    if (this.enviar({ ping: ahora })) {
      this.enviado = ahora;
      this.esperando = true;
    }
  }
}
