import { ajustes } from '../base/parametros.js';
import { admitir, nombreValido } from '../juego/participantes.js';
import { equipo } from '../juego/equipo.js';
import { orden } from '../juego/ordenes.js';
import { foto, paquete } from './mensajes.js';
import { medir, transmitir } from './medidas.js';
import { compensacion } from './latencia.js';

/** Autoridad de una sala. Incluye canales pendientes de alta para poder cerrarlos al salir. */
export class SalaRed {
  enlaces = new Map();
  canales = new Set();
  bases = new WeakMap();
  ultimoEnvio = -Infinity;
  constructor(sesion, avisarEntrada = () => {}, ahora = () => performance.now()) {
    this.sesion = sesion;
    this.avisarEntrada = avisarEntrada;
    this.ahora = ahora;
  }

  /** @param {import('./transporte.ts').Transporte} canal */
  aceptar(canal) {
    if (this.canales.has(canal)) return;
    this.canales.add(canal);
    canal.alCerrar(() => this.quitar(canal));
    // Un corte invalida las diferencias en vuelo. La siguiente entrega debe ser completa.
    canal.alReanudar(() => this.bases.delete(canal));
    canal.alRecibir((mensaje) => {
      if (!mensaje || typeof mensaje !== 'object' || medir(canal, mensaje, this.ahora(canal)))
        return;
      const p = this.enlaces.get(canal);
      if (p) orden(this.sesion, p, mensaje, compensacion(canal));
      else this.darAlta(canal, mensaje);
    });
  }

  darAlta(canal, o) {
    if (!nombreValido(o.nombre) || !Number.isInteger(o.perfil) || o.perfil < 0 || o.perfil > 4)
      return;
    const p = admitir(this.sesion, o);
    if (!p) {
      transmitir(canal, { error: 'La partida está llena o ya tiene policía.' });
      return;
    }
    this.enlaces.set(canal, p);
    this.avisarEntrada(p);
    for (const otro of this.enlaces.keys()) {
      if (otro.abierto) transmitir(otro, { entrada: { nombre: p.nombre, perfil: p.perfil } });
    }
  }

  publicar(ahora = this.ahora()) {
    if (!this.enlaces.size || ahora - this.ultimoEnvio < ajustes.red.estadoMs) return;
    this.ultimoEnvio = ahora;
    const estado = foto(this.sesion);
    for (const [canal, p] of this.enlaces) {
      if (!canal.abierto || canal.pendientes > ajustes.red.limiteColaBytes) continue;
      const tiempo = this.sesion.partida.tiempo;
      const aplicado =
        Math.round(
          Math.min(ajustes.red.caducidadMovimientoMs, (tiempo - (p.orden ?? tiempo)) * 1000),
        ) / 1000;
      const mensaje = { ...paquete(this.bases.get(canal), estado), numero: p.numero, aplicado };
      if (transmitir(canal, mensaje)) this.bases.set(canal, estado);
    }
  }

  quitar(canal) {
    this.canales.delete(canal);
    this.bases.delete(canal);
    const p = this.enlaces.get(canal);
    if (!p) return;
    this.enlaces.delete(canal);
    const { extras, nubes } = this.sesion;
    for (const q of equipo(this.sesion)) if (q.causante === p.numero) q.causante = null;
    const indice = extras.indexOf(p);
    if (indice >= 0) extras.splice(indice, 1);
    for (let i = nubes.length - 1; i >= 0; i--) if (nubes[i].autor === p.numero) nubes.splice(i, 1);
  }
  cerrar() {
    for (const canal of this.canales) canal.cerrar();
    this.ultimoEnvio = -Infinity;
  }
}
