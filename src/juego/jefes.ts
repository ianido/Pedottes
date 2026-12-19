import { crearJefe } from './equipo.ts';
import type { Jugador, Vecino } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Alternancia de jefes y comportamiento de persecución. */

import { capacidades } from '../motor/entidades.ts';
import { hayPeligro } from '../motor/catalogo.ts';
import { policia, equipo, jefes, posicion } from './equipo.ts';
import { distancia, separacion, transitable } from '../mundo/colisiones.ts';
import { encerrar } from './retos.ts';
import { anotar, premiar, meta } from './salas.ts';
import { Duracion } from '../base/parametros.ts';

import { apuntar, calmar } from './vecinos.ts';
import { explotarJefe, soltarComida } from './botines.ts';
import { enLago } from '../mundo/agua.ts';
import { tumbarJugador } from './vidas.ts';
import { seguirRuta, velocidadPersecucion, avanzarAtaque } from './comportamientos.ts';

export function agenteHumano(sesion: SesionJuego, p: Jugador) {
  if (p.wc || p.reto || !policia(p) || p.d || sesion.partida.modo !== 'juego') {
    return;
  }
  if (sesion.partida.competitivo) {
    for (const q of equipo(sesion)) {
      if (q !== p && !q.reto && !q.d && !q.escudo && distancia(p, q) <= separacion + 3) {
        encerrar(sesion, q);
        p.ficha.capturas++;
        anotar(sesion, p, true);
      }
    }
  }
  // En solitario o en equipo la misión del policía es atrapar a los vecinos.
  if (!sesion.partida.competitivo) {
    const q = sesion.vecinos.find((v) => v.tipo < 3 && !v.d && distancia(p, v) <= separacion + 3);
    if (q) {
      q.d = Duracion;
      q.objetivo = null;
      q.enojo = false;
      p.ficha.capturas++;
      premiar(sesion, q, p.numero);
    }
    for (const v of jefes(sesion)) {
      if (!v.entrada && distancia(p, v) <= separacion + 3) {
        p.ficha.capturas++;
        huir(sesion, v, p.numero);
      }
    }
  }
}

export function doble(sesion: SesionJuego, dt: number) {
  if (
    !hayPeligro(sesion, 'pareja') ||
    sesion.partida.modo !== 'juego' ||
    jefes(sesion).length ||
    (!sesion.partida.competitivo && sesion.riesgos.ola >= meta(sesion) / 2)
  ) {
    return;
  }
  if (!sesion.riesgos.anuncio) {
    sesion.riesgos.anuncio = 1.8;
    sesion.eventos.emitir('avisoDoble');
  }
  sesion.riesgos.anuncio -= dt;
  if (sesion.riesgos.anuncio > 0) {
    return;
  }
  sesion.riesgos.anuncio = 0;
  sesion.riesgos.ola++;
  sesion.eventos.emitir('destello');
  for (const [x, lanza] of [
    [102, false],
    [1410, true],
  ] as const) {
    const p = crearJefe({
      x,
      y: 451,
      jefe: true,
      lanza,
      tipo: 6,
      dir: lanza ? -1 : 1,
      d: 0,
      pasos: [],
      recalcular: 0,
      entrada: 0,
      alerta: 1,
      brillo: sesion.partida.tiempo,
      recarga: 2,
    });
    if (!transitable(sesion, p, p.x, p.y)) {
      posicion(sesion, p);
    }
    sesion.entidades.identificar(p);
    sesion.vecinos.push(p);
    sesion.riesgos.jefe = p;
  }
}

export function rival(sesion: SesionJuego, p: Vecino, dt: number, blanco = sesion.partida.heroe) {
  if (p.abuela) {
    return abuela(sesion, p, dt, blanco);
  }
  if (p.lanza && !blanco.d && !blanco.reto) {
    p.recarga = (p.recarga ?? 0) - dt;
    if (p.objetivo) {
      if (avanzarAtaque(sesion, p, dt)) p.recarga = 3;
      return;
    }
    if (p.recarga <= 0) {
      apuntar(sesion, p, blanco);
      p.recarga = 0.4;
    }
  }
  perseguir(sesion, p, dt, blanco);
}

export function entrada(sesion: SesionJuego, dt: number) {
  if (
    !hayPeligro(sesion, 'refuerzos') ||
    sesion.riesgos.jefe ||
    !sesion.riesgos.pendientes ||
    sesion.partida.modo !== 'juego'
  ) {
    return;
  }
  if (!sesion.riesgos.anuncio) {
    sesion.riesgos.anuncio = 1.6;
    sesion.eventos.emitir('avisoTaller');
  }
  sesion.riesgos.anuncio = Math.max(0.001, sesion.riesgos.anuncio - dt);
  if (sesion.riesgos.anuncio > 0.001 || sesion.partida.heroe.d) {
    return;
  }
  // Si alguien tapa el umbral, buscar espacio a sus lados sin empujarlo.
  const y = [211, 157, 265].find((y) => transitable(sesion, null, 717, y));
  if (!y) {
    return;
  }
  sesion.riesgos.pendientes--;
  sesion.riesgos.anuncio = 0;
  sesion.eventos.emitir('destello');
  sesion.riesgos.jefe = crearJefe({
    jefe: true,
    agente: ++sesion.riesgos.turno % 2 === 0 && equipo(sesion).some((q) => !policia(q)),
    x: 717,
    y,
    tipo: 6,
    dir: -1,
    d: 0,
    pasos: [],
    recalcular: 0,
    entrada: 0.4,
    alerta: 0.55,
    brillo: sesion.partida.tiempo,
  });
  sesion.entidades.identificar(sesion.riesgos.jefe);
  sesion.vecinos.push(sesion.riesgos.jefe);
}

export function huir(sesion: SesionJuego, p = sesion.riesgos.jefe, autor?: number) {
  if (!p) return;
  const indice = sesion.vecinos.indexOf(p);
  if (indice < 0) {
    return;
  }
  sesion.vecinos.splice(indice, 1);
  if (autor != null) {
    explotarJefe(sesion, p);
    soltarComida(sesion, p);
  }
  if (!hayPeligro(sesion, 'patines') || autor != null) {
    premiar(sesion, p, autor);
  }
  sesion.riesgos.jefe = jefes(sesion)[0] || null;
  if (!sesion.riesgos.jefe) {
    sesion.eventos.emitir('finMusica');
  }
  if (sesion.partida.modo !== 'juego') {
    sesion.riesgos.pendientes = 0;
  }
  if (autor == null) {
    sesion.eventos.emitir('retirada');
  }
}

export function perseguir(
  sesion: SesionJuego,
  perseguidor: Vecino,
  dt: number,
  blanco = sesion.partida.heroe,
) {
  if (perseguidor.alerta > 0) {
    perseguidor.alerta = Math.max(0, perseguidor.alerta - dt);
    return;
  }
  const rasgos = capacidades(perseguidor);
  if (blanco.d || blanco.escudo || blanco.reto || (!rasgos.natacion && enLago(sesion, blanco))) {
    return;
  }
  if (distancia(perseguidor, blanco) <= separacion + 2) {
    if (rasgos.captura === 'carcel') {
      encerrar(sesion, blanco);
      huir(sesion, perseguidor);
      return;
    }
    if (perseguidor.jefe) {
      perseguidor.pasos = [];
      perseguidor.recalcular = 0;
    } else {
      calmar(perseguidor);
      perseguidor.mordida = sesion.partida.tiempo + 0.85;
    }
    tumbarJugador(sesion, blanco);
    return;
  }
  seguirRuta(
    sesion,
    perseguidor,
    blanco,
    dt,
    velocidadPersecucion(perseguidor) *
      (rasgos.natacion && enLago(sesion, perseguidor) ? rasgos.natacion : 1),
  );
}

export function abuela(sesion: SesionJuego, p: Vecino, dt: number, blanco = sesion.partida.heroe) {
  if (sesion.partida.tiempo >= (p.proxima ?? 0)) {
    p.proxima = sesion.partida.tiempo + 4.5;
    p.aerosol = sesion.partida.tiempo + 1.2;
    sesion.nubes.push({
      x: p.x,
      y: p.y,
      u: 0,
      v: 0,
      vida: 3,
      viento: 0,
      rival: true,
      chancleta: blanco.numero,
    });
    sesion.eventos.emitir('reaccion', p, 2);
  }
  if (blanco.nado) {
    return;
  }
  perseguir(sesion, p, dt, blanco);
}
