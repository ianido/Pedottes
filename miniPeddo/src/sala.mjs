// Dos papeles para una misma ventana. Solo el creador construye una Partida.
// Ningún navegador invitado toma decisiones aleatorias sobre el bot.
import { red, mundo } from './ajustes.mjs';
import { Partida } from './motor.mjs';
import { foto, publicar } from './fotos.mjs';
import { Replica } from './replica.mjs';
import { Canal } from './canal.mjs';

export class Sala {
  trafico = { sube: 0, baja: 0, completas: 0, deltas: 0 };
  canales = new Set();
  cerrada = false;
  activa = false;
  secuencia = 0;
  ultimaOrden = -Infinity;
  ultimoEnvio = -Infinity;
  acumulado = 0;
  mirada = [1, 0];

  constructor(codigo, listo, fallo) {
    this.invitado = !!codigo;
    this.codigo = codigo;
    this.listo = listo;
    this.fallo = fallo;
    if (this.invitado) this.replica = new Replica();
    else this.motor = new Partida();
  }

  // PeerServer presenta a los extremos. Cada conexión posterior es un RTCDataChannel.
  abrir(intento = 0) {
    if (!this.invitado)
      this.codigo = String(10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000));
    const nombre = red.prefijo + this.codigo;
    const peer = (this.peer = new window.Peer(this.invitado ? undefined : nombre, {
      secure: true,
    }));
    this.limite = setTimeout(
      () => this.fallar('Se agotó la espera. Comprueba la conexión y el código.'),
      red.conectar,
    );
    peer.on('open', () => {
      if (peer !== this.peer || this.activa) return;
      if (!this.invitado) {
        this.iniciar();
        return;
      }
      const c = peer.connect(nombre, { serialization: 'json', reliable: true });
      this.conectarInvitado(c);
    });
    peer.on('connection', (c) => {
      if (this.invitado || !this.activa || this.cerrada) return c.close();
      this.aceptar(c);
    });
    peer.on('error', (e) => {
      if (this.cerrada || peer !== this.peer) return;
      if (!this.invitado && e.type === 'unavailable-id' && intento < 4) {
        clearTimeout(this.limite);
        this.peer = null;
        peer.destroy();
        this.abrir(intento + 1);
        return;
      }
      if (!this.activa || peer.destroyed)
        this.fallar(
          e.type === 'peer-unavailable'
            ? 'No encontramos esa sala. Comprueba las cinco cifras.'
            : 'No se pudo conectar con PeerJS. Comprueba Internet.',
        );
    });
    peer.on('disconnected', () => {
      if (peer === this.peer && !peer.destroyed && !this.cerrada) peer.reconnect();
    });
  }

  iniciar() {
    clearTimeout(this.limite);
    this.activa = true;
    this.anterior = performance.now();
    this.listo();
  }
  fallar(mensaje) {
    if (this.cerrada) return;
    this.cerrar();
    this.fallo(mensaje);
  }
  cerrar() {
    this.cerrada = true;
    this.activa = false;
    clearTimeout(this.limite);
    this.peer?.destroy();
    this.canales.clear();
  }

  // Solo el anfitrión sigue este camino. Tras el alta recordamos al jugador
  // en esta función. No confiamos en un identificador enviado por el invitado.
  aceptar(c) {
    let jugador = null,
      cerrado = false;
    // Un canal se vincula una sola vez a una plaza. Cerrar elimina también sus nubes.
    const espera = setTimeout(() => c.close(), red.conectar);
    const retirar = () => {
      if (cerrado) return;
      cerrado = true;
      clearTimeout(espera);
      this.canales.delete(canal);
      if (jugador) this.motor.salir(jugador.id);
    };
    const canal = new Canal(
      c,
      this.trafico,
      (m) => {
        if (cerrado || this.cerrada) return;
        if (jugador) {
          this.motor.orden(jugador, m, canal.adelanto);
          return;
        }
        if (m.tipo !== 'entrar') return;
        jugador = this.motor.entrar();
        if (!jugador) {
          canal.enviar({ llena: true });
          return;
        }
        clearTimeout(espera);
        canal.jugador = jugador;
        this.canales.add(canal);
        publicar(canal, foto(this.motor), jugador);
      },
      retirar,
    );
  }

  // El invitado espera la primera foto antes de activar el teclado.
  // Las siguientes fotos y diferencias usan el mismo canal, en el mismo orden.
  conectarInvitado(c) {
    const salir = () => this.fallar('Se cerró la conexión con el anfitrión.');
    const canal = (this.servidor = new Canal(
      c,
      this.trafico,
      (m) => {
        if (this.cerrada) return;
        if (m.llena) return this.fallar('La sala ya tiene cuatro jugadores.');
        const ahora = performance.now();
        if (!this.replica.recibir(m, ahora)) return;
        if (m.estado) this.trafico.completas++;
        if (m.delta) this.trafico.deltas++;
        this.ultimaFoto = ahora;
        if (!this.activa) {
          const yo = this.replica.escena.actores[this.id];
          this.mirada = [yo.u, yo.v];
          this.iniciar();
        }
      },
      salir,
    ));
    c.on('open', () => {
      this.canales.add(canal);
      canal.enviar({ tipo: 'entrar' });
    });
  }

  get id() {
    return this.invitado ? this.replica.id : 1;
  }
  get escena() {
    return this.invitado ? this.replica.escena : this.motor;
  }

  // Cambiar de dirección y detenerse se comunican de inmediato. Al mantener una flecha
  // renovamos la intención, así el anfitrión puede olvidar una orden que quedó huérfana.
  mover(dir, ahora, cambio = false) {
    if (
      !this.activa ||
      (!cambio && (!(dir[0] || dir[1]) || ahora - this.ultimaOrden < red.renovar))
    )
      return;
    if (dir[0] || dir[1]) this.mirada = dir;
    const m = { tipo: 'mover', dir, seq: ++this.secuencia };
    this.ultimaOrden = ahora;
    if (this.invitado) {
      if (this.servidor.enviar(m)) this.replica.guardar(m);
    } else this.motor.orden(this.motor.actores[1], m);
  }
  disparar() {
    if (!this.activa) return;
    const m = { tipo: 'tiro', dir: this.mirada };
    if (this.invitado) this.servidor.enviar(m);
    else this.motor.orden(this.motor.actores[1], m);
  }

  // El reloj de red es independiente del ritmo al que el monitor pinta fotogramas.
  actualizar(ahora, dir) {
    if (!this.activa) return;
    const ms = Math.min(1000, ahora - this.anterior);
    this.anterior = ahora;
    for (const c of this.canales) c.sondear(ahora);
    this.mover(dir, ahora);
    if (this.invitado) {
      if (ahora - this.ultimaFoto > red.silencio)
        return this.fallar('El anfitrión dejó de enviar el estado.');
      const e = this.replica.escena;
      if (e.actores[this.id].dormidoHasta <= e.t) this.replica.predecir(ms);
      return;
    }
    this.acumulado += ms;
    while (this.acumulado >= mundo.paso) {
      this.motor.paso();
      this.acumulado -= mundo.paso;
    }
    if (!this.canales.size || ahora - this.ultimoEnvio < red.publicar) return;
    this.ultimoEnvio = ahora;
    const estado = foto(this.motor); // una sola foto, una base distinta por canal
    for (const c of this.canales) publicar(c, estado, c.jugador);
  }
}
