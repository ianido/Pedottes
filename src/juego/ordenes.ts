import type { SesionJuego } from '../motor/sesion.ts';
import type { Jugador, Movimiento } from '../motor/entidades.ts';
/** Punto de entrada común de mandos, bots y mensajes WebRTC. */
import { decodificar } from '../motor/comandos.ts';
import { admiteComando } from '../motor/estados.ts';
import { ajustes } from '../base/parametros.js';
import { policia } from '../juego/equipo.ts';
import { reaparecer } from '../juego/vidas.js';
import { velocidad } from '../mundo/lago.ts';
import { mover } from '../mundo/colisiones.js';
import { resbalar } from '../juego/peligros.js';
import { resolver } from '../juego/retos.js';
import { ocupar, legendario } from '../juego/eventos.js';
import { poderDe, recargaDe } from '../juego/botines.js';
import { lanzar } from '../juego/proyectiles.js';

export function moverInvitados(sesion: SesionJuego, dt: number) {
  for (const p of sesion.extras) {
    if (p.wc || p.reto || p.recuperando || (sesion.partida.modo === 'mini' && p.d)) {
      continue;
    }
    if (p.d) {
      p.d = Math.max(0, p.d - dt);
      if (!p.d) {
        reaparecer(sesion, p);
      }
      continue;
    }
    p.escudo = Math.max(0, p.escudo - dt);
    p.espera -= dt;
    if (p.patin && sesion.partida.tiempo >= p.patin.fin) {
      p.patin = null;
    }
    const m = p.patin || p.mov;
    if (
      m &&
      (p.patin ||
        sesion.partida.tiempo - (p.orden ?? -Infinity) < ajustes.red.caducidadMovimientoMs / 1000)
    ) {
      avanzarMovimiento(sesion, p, m, velocidad(sesion, p) * dt);
    }
  }
}

function avanzarMovimiento(sesion: SesionJuego, p: Jugador, m: Movimiento, limite: number) {
  const paso = Math.min(limite, m.resto ?? Infinity);
  const { x, y } = p;
  if (paso > 0) mover(sesion, p, m.u * paso, m.v * paso);
  if (m.resto != null) m.resto -= paso;
  if (sesion.riesgos.rastro) resbalar(sesion, x, y, p);
}

export function moverLocal(sesion: SesionJuego, limite: number) {
  const muestra = sesion.entrada.orientar();
  const { direccionX: x, direccionY: y } = sesion.controlesLocales;
  const p = sesion.partida.heroe;
  if (muestra !== undefined)
    ejecutarComando(sesion, p, { tipo: 'mover', x, y, distancia: Math.min(1500, muestra) });
  if (
    p.mov &&
    sesion.partida.tiempo - (p.orden ?? -Infinity) < ajustes.red.caducidadMovimientoMs / 1000 &&
    admiteComando(p, 'mover', sesion.partida.modo)
  )
    avanzarMovimiento(sesion, p, p.mov, limite);
}

export function orden(sesion: SesionJuego, jugador: Jugador, mensaje: unknown, latenciaMs = 0) {
  const comando = decodificar(mensaje);
  // Limitar únicamente la repetición de paquetes de interacción, nunca el teclado local.
  if (comando?.tipo === 'interactuar' && jugador !== sesion.partida.heroe) {
    if (sesion.partida.tiempo - (jugador.ultimoToque ?? -1) <= 0.35) return false;
    jugador.ultimoToque = sesion.partida.tiempo;
  }
  return comando !== null && ejecutarComando(sesion, jugador, comando, latenciaMs);
}

/** @param {import('../motor/comandos.ts').Comando} comando */
export function ejecutarComando(
  sesion: SesionJuego,
  jugador: Jugador,
  comando: import('../motor/comandos.ts').Comando,
  latenciaMs = 0,
) {
  const { modo, tiempo } = sesion.partida;
  if (!admiteComando(jugador, comando.tipo, modo)) return false;
  switch (comando.tipo) {
    case 'responder':
      if (!Number.isSafeInteger(comando.respuesta)) return false;
      resolver(sesion, jugador, comando.respuesta);
      return true;
    case 'interactuar':
      ocupar(sesion, jugador);
      return true;
    case 'especial':
      legendario(sesion, jugador);
      return true;
    case 'mover':
    case 'disparar': {
      const longitud = Math.hypot(comando.x, comando.y);
      if (!Number.isFinite(comando.x) || !Number.isFinite(comando.y) || !Number.isFinite(longitud))
        return false;
      const u = comando.x / (longitud || 1);
      const v = comando.y / (longitud || 1);
      if (comando.tipo === 'disparar') {
        if (!longitud || !prepararDisparo(sesion, jugador)) return false;
        lanzar(sesion, jugador, u, v, latenciaMs / 1000);
      } else {
        if (!Number.isFinite(comando.distancia)) return false;
        jugador.mov = { u, v, resto: Math.max(0, Math.min(1500, comando.distancia)) };
        jugador.orden = tiempo;
        if (Number.isSafeInteger(comando.secuencia)) jugador.seq = comando.secuencia;
      }
      return true;
    }
    default:
      return false;
  }
}

/** El invitado reserva la recarga al predecir el sonido. La autoridad vuelve a validarla. */
export function prepararDisparo(sesion: SesionJuego, jugador = sesion.partida.heroe) {
  const local = jugador === sesion.partida.heroe;
  if (
    !admiteComando(jugador, 'disparar', sesion.partida.modo) ||
    (policia(jugador) && !poderDe(sesion, jugador)) ||
    (local ? sesion.partida.recarga : jugador.espera) > 0
  )
    return false;
  const recarga = recargaDe(sesion, jugador);
  if (local) sesion.partida.recarga = recarga;
  else jugador.espera = recarga;
  return true;
}
