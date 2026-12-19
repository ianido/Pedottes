import type { Jugador, Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { modalidad } from '../modalidades/reglas.ts';
/** Caídas, recuperación, donación y elección de una posición segura. */

import { admiteTransicion } from '../motor/estados.ts';
import { ajustes, datos } from '../base/parametros.ts';
import { equipo, posicion } from './equipo.ts';
import { iniciarCierre } from './transiciones.ts';
import { tierra, enLago } from '../mundo/agua.ts';
import { transitable, distancia, separacion, visible } from '../mundo/colisiones.ts';

/** @param causante Número del jugador que provocó la caída. */
export function tumbarJugador(
  sesion: SesionJuego,
  jugador: Jugador,
  duracion = datos.CaidaNino,
  causante: number | null = null,
) {
  if (!admiteTransicion(jugador, 'caido') || jugador.escudo || sesion.partida.modo !== 'juego') {
    return;
  }
  jugador.patin = null;
  if (jugador === sesion.partida.heroe) sesion.riesgos.patin = null;
  jugador.d = jugador.duracion = duracion;
  sesion.eventos.emitir('pum');
  if (!sesion.partida.competitivo) {
    sesion.partida.caidas++;
  }
  if (--jugador.vidas > 0) {
    return;
  }
  const destino = modalidad(sesion).sinVidas(equipo(sesion));
  if (destino === 'reintento') {
    sesion.partida.modo = 'reintento';
    return;
  }
  if (destino === 'derrota') {
    iniciarCierre(sesion, 'derrota');
    return;
  }
  jugador.causante = causante;
  esperarRescate(sesion, jugador);
}

function esperarRescate(sesion: SesionJuego, p: Jugador) {
  if (!admiteTransicion(p, 'recuperando')) return;
  p.recuperando = true;
  p.d = p.duracion = datos.Recuperacion;
  p.patin = p.mov = p.aparicion = null;
  p.escudo = 0;
  if (p === sesion.partida.heroe) {
    sesion.riesgos.patin = null;
  }
}

export function lugarLejano(sesion: SesionJuego, p: Jugador | null = null) {
  const lugares: (Posicion & { margen: number })[] = [];
  for (let y = 165; y < 860; y += 65) {
    for (let x = 90; x < 1490; x += 65) {
      if (!tierra(sesion, x, y) || !transitable(sesion, p, x, y)) {
        continue;
      }
      const sitio = {
        x,
        y,
      };
      if (sesion.vecinos.some((v) => distancia(v, sitio) < 95)) {
        continue;
      }
      if (
        !p &&
        sesion.terreno.ventiladores.some((f) => Math.abs(f.x - x) < 105 && Math.abs(f.y - y) < 115)
      ) {
        continue;
      }
      if (!p && sesion.premios.corazones.some((c) => distancia(c, sitio) < 80)) {
        continue;
      }
      const margen = Math.min(
        p ? distancia(p, sitio) : Infinity,
        ...equipo(sesion)
          .filter((q) => q !== p)
          .map((q) => distancia(q, sitio)),
      );
      lugares.push({
        x,
        y,
        margen,
      });
    }
  }
  lugares.sort((a, b) => b.margen - a.margen);
  if (!lugares.length) {
    return;
  }
  const { x, y } = lugares[Math.floor(sesion.azar() * Math.ceil(lugares.length * 0.12))];
  return {
    x,
    y,
  };
}

export function reaparecer(sesion: SesionJuego, jugador: Jugador) {
  Object.assign(jugador, {
    vidas: jugador.recuperando ? ajustes.participantes.vidasIniciales : Math.max(1, jugador.vidas),
    recuperando: false,
    causante: null,
    escudo: ajustes.participantes.segundosEscudo,
    d: 0,
    mov: null,
  });
  const sitio = lugarLejano(sesion, jugador);
  jugador.nado = 0;
  if (!sitio && sesion.terreno.mundo?.agua) {
    posicion(sesion, jugador);
  }
  if (sitio) {
    Object.assign(jugador, sitio, {
      aparicion: {
        ...sitio,
        inicio: sesion.partida.tiempo,
      },
    });
  }
}

export function puedeDonar(p: Jugador, q: Jugador) {
  return p !== q && q.recuperando && !p.d && !p.reto && p.vidas >= 2 && q.causante !== p.numero;
}
const radioRescate = separacion + 10;

export function recogerYReanimar(sesion: SesionJuego) {
  const grupo = equipo(sesion);
  const participaron = new Set<Jugador>();
  for (const p of equipo(sesion)) {
    if (p.d || p.reto || p.wc) {
      continue;
    }
    for (let i = sesion.premios.corazones.length - 1; i >= 0; i--) {
      if (distancia(p, sesion.premios.corazones[i]) > 36) {
        continue;
      }
      sesion.premios.corazones.splice(i, 1);
      p.vidas++;
      sesion.eventos.emitir('recogerCorazon');
    }
    if (!modalidad(sesion).donar || participaron.has(p)) {
      continue;
    }
    const q = grupo.find(
      (q) =>
        puedeDonar(p, q) &&
        !participaron.has(q) &&
        distancia(p, q) <= radioRescate &&
        visible(sesion, p, q),
    );
    if (!q) {
      continue;
    }
    participaron.add(p);
    participaron.add(q);
    Object.assign(q, {
      vidas: 1,
      d: 0,
      recuperando: false,
      causante: null,
      escudo: ajustes.participantes.segundosEscudo,
      mov: null,
      aparicion: {
        x: q.x,
        y: q.y,
        inicio: sesion.partida.tiempo,
      },
    });
    if (enLago(sesion, q)) {
      reaparecer(sesion, q);
      q.vidas = 1;
    }
    p.ficha.rescates = (p.ficha.rescates || 0) + 1;
    p.vidas--;
    p.donacion = {
      inicio: sesion.partida.tiempo,
      deltaVida: -1,
    };
    q.donacion = {
      inicio: sesion.partida.tiempo,
      deltaVida: 1,
    };
    sesion.eventos.emitir('rescate');
  }
}

export function sumar(sesion: SesionJuego, valor: number) {
  const antes = Math.floor(sesion.partida.puntos / datos.PuntosCorazon);
  sesion.partida.puntos += valor;
  for (let i = antes; i < Math.floor(sesion.partida.puntos / datos.PuntosCorazon); i++) {
    crearCorazon(sesion);
  }
}

export function crearCorazon(sesion: SesionJuego, duracion = datos.DuracionCorazon) {
  const sitio = lugarLejano(sesion, null);
  if (sitio && duracion > 0) {
    sesion.premios.corazones.push({
      ...sitio,
      vence: sesion.partida.tiempo + duracion,
    });
  }
}

export function caducarCorazones(sesion: SesionJuego) {
  for (let i = sesion.premios.estallidos.length - 1; i >= 0; i--) {
    if (sesion.partida.tiempo - sesion.premios.estallidos[i].inicio >= 0.48) {
      sesion.premios.estallidos.splice(i, 1);
    }
  }
  for (let i = sesion.premios.corazones.length - 1; i >= 0; i--) {
    const c = sesion.premios.corazones[i];
    if (sesion.partida.tiempo + 1e-8 < c.vence) {
      continue;
    }
    sesion.premios.corazones.splice(i, 1);
    sesion.premios.estallidos.push({
      x: c.x,
      y: c.y,
      inicio: sesion.partida.tiempo,
    });
  }
}
