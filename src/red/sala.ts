import type { Jugador } from '../motor/entidades.ts';
import type { Suceso } from './sucesos.ts';
import { esAlta, type Instantanea } from './protocolo.ts';
import type { Transporte } from './transporte.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { observar, versionSucesos } from './sucesos.ts';
import { ajustes } from '../base/parametros.ts';
import { admitir, retirar } from '../juego/participantes.ts';

import { orden } from '../juego/ordenes.ts';
import { foto, paquete } from './mensajes.ts';
import { medir, transmitir, transmitirEstado } from './medidas.ts';
import { compensacion } from './latencia.ts';

/** Autoridad de una sala. Incluye canales pendientes de alta para poder cerrarlos al salir. */
export class SalaRed {
  enlaces = new Map<Transporte, Jugador>();
  canales = new Set<Transporte>();
  colas = new Map<Transporte, Suceso[]>();
  bases = new WeakMap<Transporte, Instantanea>();
  private proximoEnvio = -Infinity;
  constructor(
    private sesion: SesionJuego,
    private avisarEntrada: (p: Jugador) => void = () => {},
    private ahora: (canal?: Transporte) => number = () => performance.now(),
  ) {
    observar(sesion, (e) => {
      for (const cola of this.colas.values()) {
        if (cola.length >= 32) cola.shift();
        cola.push(e);
      }
    });
  }

  aceptar(canal: Transporte, titular = false) {
    if (this.canales.has(canal)) return;
    this.canales.add(canal);
    // El proceso de partidas enlaza el primer canal al héroe ya creado.
    if (titular && this.sesion.servidor) {
      this.enlaces.set(canal, this.sesion.partida.heroe);
      this.colas.set(canal, []);
    }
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

  darAlta(canal: Transporte, o: unknown) {
    if (!esAlta(o)) return;
    const p = admitir(this.sesion, o);
    if (!p) {
      transmitir(canal, { error: 'La partida está llena o ya tiene policía.' });
      return;
    }
    this.enlaces.set(canal, p);
    if (o.versionSucesos === versionSucesos) this.colas.set(canal, []);
    this.avisarEntrada(p);
    for (const otro of this.enlaces.keys()) {
      if (otro.abierto) transmitir(otro, { entrada: { nombre: p.nombre, perfil: p.perfil } });
    }
  }

  publicar(ahora = this.ahora()) {
    if (!this.enlaces.size || ahora < this.proximoEnvio) return;
    const periodo = ajustes.red.estadoMs;
    // En Node el retraso de cada ciclo no se acumula. Si el proceso se
    // detiene, se envía una sola foto actual y se descartan los plazos vencidos.
    const tarde = ahora - this.proximoEnvio;
    this.proximoEnvio =
      this.sesion.servidor && tarde < periodo ? this.proximoEnvio + periodo : ahora + periodo;
    const estado = foto(this.sesion);
    // Los canales al día suelen compartir la misma base. Un canal con retraso
    // conserva su propia diferencia y el acuse y los sucesos son individuales.
    const paquetes = new Map<Instantanea | undefined, ReturnType<typeof paquete>>();
    for (const [canal, p] of this.enlaces) {
      if (!canal.abierto || canal.pendientes > ajustes.red.limiteColaBytes) continue;
      const tiempo = this.sesion.partida.tiempo;
      const aplicado =
        Math.round(
          Math.min(ajustes.red.caducidadMovimientoMs, (tiempo - (p.orden ?? tiempo)) * 1000),
        ) / 1000;
      const base = this.bases.get(canal);
      let datos = paquetes.get(base);
      if (!datos) {
        datos = paquete(base, estado);
        paquetes.set(base, datos);
      }
      const mensaje = { numero: p.numero, aplicado };
      const cola = this.colas.get(canal);
      if (cola) Object.assign(mensaje, { versionSucesos, sucesos: cola.slice() });
      if (transmitirEstado(canal, datos, mensaje)) {
        this.bases.set(canal, estado);
        if (cola) cola.length = 0;
      }
    }
  }

  quitar(canal: Transporte) {
    this.colas.delete(canal);
    this.canales.delete(canal);
    this.bases.delete(canal);
    const p = this.enlaces.get(canal);
    if (!p) return;
    this.enlaces.delete(canal);
    retirar(this.sesion, p);
  }
  cerrar() {
    for (const canal of this.canales) canal.cerrar();
    this.proximoEnvio = -Infinity;
  }
}
