/** Alternancia de jefes y comportamiento de persecución. */

import { policia, equipo, jefes, posicion } from './equipo.js';
import { distancia, separacion, transitable, mover } from '../mundo/colisiones.js';
import { encerrar } from './retos.js';
import { anotar, premiar, meta } from './salas.js';
import { Duracion } from '../base/parametros.js';

import { apuntar, calmar } from './vecinos.js';
import { explotarJefe, soltarComida } from './botines.js';
import { enLago } from '../mundo/agua.js';
import { tumbar } from './vidas.js';
import { ruta } from '../mundo/rutas.js';
export function agenteHumano(sesion, p) {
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

export function doble(sesion, dt) {
  if (
    sesion.partida.sala !== 3 ||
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
  ]) {
    const p = {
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
    };
    if (!transitable(sesion, p, p.x, p.y)) {
      posicion(sesion, p);
    }
    sesion.vecinos.push(p);
    sesion.riesgos.jefe = p;
  }
}

export function rival(sesion, p, dt) {
  if (p.abuela) {
    return abuela(sesion, p, dt);
  }
  if (p.lanza && !sesion.partida.heroe.d && !sesion.partida.heroe.reto) {
    p.recarga -= dt;
    if (p.objetivo) {
      p.aviso -= dt;
      if (p.aviso <= 0) {
        sesion.nubes.push(p.objetivo);
        p.objetivo = null;
        p.recarga = 3;
      }
      return;
    }
    if (p.recarga <= 0) {
      apuntar(sesion, p);
      p.recarga = 0.4;
    }
  }
  perseguir(sesion, p, dt);
}

export function entrada(sesion, dt) {
  if (
    sesion.partida.sala !== 2 ||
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
  sesion.riesgos.jefe = {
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
  };
  sesion.vecinos.push(sesion.riesgos.jefe);
}

export function huir(sesion, p = sesion.riesgos.jefe, autor) {
  const indice = sesion.vecinos.indexOf(p);
  if (indice < 0) {
    return;
  }
  sesion.vecinos.splice(indice, 1);
  if (autor != null) {
    explotarJefe(sesion, p);
    soltarComida(sesion, p);
  }
  if (sesion.partida.sala !== 4 || autor != null) {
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

export function perseguir(sesion, perseguidor, dt) {
  if (perseguidor.alerta > 0) {
    perseguidor.alerta = Math.max(0, perseguidor.alerta - dt);
    return;
  }
  if (
    sesion.partida.heroe.d ||
    sesion.partida.heroe.escudo ||
    sesion.partida.heroe.reto ||
    enLago(sesion, sesion.partida.heroe)
  ) {
    return;
  }
  if (distancia(perseguidor, sesion.partida.heroe) <= separacion + 2) {
    if (perseguidor.agente) {
      encerrar(sesion, sesion.partida.heroe);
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
    tumbar(sesion);
    return;
  }
  // Se vuelve a buscar el camino cuando cambia la posición del niño.
  perseguidor.recalcular -= dt;
  if (perseguidor.recalcular <= 0) {
    perseguidor.pasos = ruta(sesion, perseguidor, sesion.partida.heroe, 24);
    perseguidor.recalcular = 0.34;
  }
  const a = perseguidor.pasos.at(-1);
  if (!a) {
    return;
  }
  const l = distancia(a, perseguidor);
  const s = (perseguidor.patines ? 236 : perseguidor.jefe ? 182 : 153) * dt;
  const k = Math.min(1, s / l);
  if (!mover(sesion, perseguidor, (a.x - perseguidor.x) * k, (a.y - perseguidor.y) * k)) {
    perseguidor.pasos = [];
    return;
  }
  if (l <= s) {
    perseguidor.pasos.pop();
  }
}

export function abuela(sesion, p, dt) {
  if (sesion.partida.tiempo >= p.proxima) {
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
      chancleta: sesion.partida.heroe.numero,
    });
    sesion.eventos.emitir('reaccion', p, 2);
  }
  if (sesion.partida.heroe.nado) {
    return;
  }
  perseguir(sesion, p, dt);
}
