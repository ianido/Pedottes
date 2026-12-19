/** Alternancia de jefes y comportamiento de persecución. */
import { policia, equipo, vecinos, jefes, posicion } from './equipo.js';
import { partida, riesgos, premios, nubes } from '../base/estado.js';
import { distancia, separacion, transitable, mover } from '../mundo/colisiones.js';
import { encerrar } from './retos.js';
import { anotar, premiar, meta } from './salas.js';
import { Duracion } from '../base/recursos.js';
import { tono } from '../audio/efectos.js';
import { destellar } from '../vista/avisos.js';
import { abuela } from './eventos.js';
import { apuntar, calmar } from './vecinos.js';
import { explotarJefe, soltarComida } from './botines.js';
import { pararMusica } from '../audio/musica.js';
import { enLago } from '../mundo/lago.js';
import { tumbar } from './vidas.js';
import { ruta } from '../mundo/rutas.js';

export function agenteHumano(p) {
  if (p.wc || p.reto || !policia(p) || p.d || partida.modo !== 'juego') {
    return;
  }
  if (partida.competitivo) {
    for (const q of equipo()) {
      if (q !== p && !q.reto && !q.d && !q.escudo && distancia(p, q) <= separacion + 3) {
        encerrar(q);
        p.ficha.capturas++;
        anotar(p, true);
      }
    }
  }
  // En solitario o en equipo la misión del policía es atrapar a los vecinos.
  if (!partida.competitivo) {
    const q = vecinos.find((v) => v.tipo < 3 && !v.d && distancia(p, v) <= separacion + 3);
    if (q) {
      q.d = Duracion;
      q.objetivo = null;
      q.enojo = false;
      p.ficha.capturas++;
      premiar(q, p.numero);
    }
    for (const v of jefes()) {
      if (!v.entrada && distancia(p, v) <= separacion + 3) {
        p.ficha.capturas++;
        huir(v, p.numero);
      }
    }
  }
}

export function doble(dt) {
  if (
    partida.sala !== 3 ||
    partida.modo !== 'juego' ||
    jefes().length ||
    (!partida.competitivo && riesgos.ola >= meta() / 2)
  ) {
    return;
  }
  if (!riesgos.anuncio) {
    riesgos.anuncio = 1.8;
    tono([160, 320, 180], 'triangle', 0.25, 0.6);
  }
  riesgos.anuncio -= dt;
  if (riesgos.anuncio > 0) {
    return;
  }
  riesgos.anuncio = 0;
  riesgos.ola++;
  destellar();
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
      brillo: partida.tiempo,
      recarga: 2,
    };
    if (!transitable(p, p.x, p.y)) {
      posicion(p);
    }
    vecinos.push(p);
    riesgos.jefe = p;
  }
}

export function rival(p, dt) {
  if (p.abuela) {
    return abuela(p, dt);
  }
  if (p.lanza && !partida.heroe.d && !partida.heroe.reto) {
    p.recarga -= dt;
    if (p.objetivo) {
      p.aviso -= dt;
      if (p.aviso <= 0) {
        nubes.push(p.objetivo);
        p.objetivo = null;
        p.recarga = 3;
      }
      return;
    }
    if (p.recarga <= 0) {
      apuntar(p);
      p.recarga = 0.4;
    }
  }
  perseguir(p, dt);
}

export function reiniciarJefe() {
  premios.explosiones = [];
  riesgos.jefe = null;
  riesgos.personas = riesgos.pendientes = riesgos.anuncio = 0;
}

export function entrada(dt) {
  if (partida.sala !== 2 || riesgos.jefe || !riesgos.pendientes || partida.modo !== 'juego') {
    return;
  }
  if (!riesgos.anuncio) {
    riesgos.anuncio = 1.6;
    tono([190, 240, 190, 310], 'triangle', 0.2, 0.55);
  }
  riesgos.anuncio = Math.max(0.001, riesgos.anuncio - dt);
  if (riesgos.anuncio > 0.001 || partida.heroe.d) {
    return;
  }
  // Si alguien tapa el umbral, buscar espacio a sus lados sin empujarlo.
  const y = [211, 157, 265].find((y) => transitable(null, 717, y));
  if (!y) {
    return;
  }
  riesgos.pendientes--;
  riesgos.anuncio = 0;
  destellar();
  riesgos.jefe = {
    jefe: true,
    agente: ++riesgos.turno % 2 === 0 && equipo().some((q) => !policia(q)),
    x: 717,
    y,
    tipo: 6,
    dir: -1,
    d: 0,
    pasos: [],
    recalcular: 0,
    entrada: 0.4,
    alerta: 0.55,
    brillo: partida.tiempo,
  };
  vecinos.push(riesgos.jefe);
}

export function huir(p = riesgos.jefe, autor) {
  const indice = vecinos.indexOf(p);
  if (indice < 0) {
    return;
  }
  vecinos.splice(indice, 1);
  if (autor != null) {
    explotarJefe(p);
    soltarComida(p);
  }
  if (partida.sala !== 4 || autor != null) {
    premiar(p, autor);
  }
  riesgos.jefe = jefes()[0] || null;
  if (!riesgos.jefe) {
    pararMusica();
  }
  if (partida.modo !== 'juego') {
    riesgos.pendientes = 0;
  }
  if (autor == null) {
    tono([600, 900, 1300], 'sine', 0.15, 0.27);
  }
}

export function perseguir(perseguidor, dt) {
  if (perseguidor.alerta > 0) {
    perseguidor.alerta = Math.max(0, perseguidor.alerta - dt);
    return;
  }
  if (partida.heroe.d || partida.heroe.escudo || partida.heroe.reto || enLago(partida.heroe)) {
    return;
  }
  if (distancia(perseguidor, partida.heroe) <= separacion + 2) {
    if (perseguidor.agente) {
      encerrar(partida.heroe);
      huir(perseguidor);
      return;
    }
    if (perseguidor.jefe) {
      perseguidor.pasos = [];
      perseguidor.recalcular = 0;
    } else {
      calmar(perseguidor);
      perseguidor.mordida = partida.tiempo + 0.85;
    }
    tumbar();
    return;
  }
  // Se vuelve a buscar el camino cuando cambia la posición del niño.
  perseguidor.recalcular -= dt;
  if (perseguidor.recalcular <= 0) {
    perseguidor.pasos = ruta(perseguidor, partida.heroe, 24);
    perseguidor.recalcular = 0.34;
  }
  const a = perseguidor.pasos.at(-1);
  if (!a) {
    return;
  }
  const l = distancia(a, perseguidor);
  const s = (perseguidor.patines ? 236 : perseguidor.jefe ? 182 : 153) * dt;
  const k = Math.min(1, s / l);
  if (!mover(perseguidor, (a.x - perseguidor.x) * k, (a.y - perseguidor.y) * k)) {
    perseguidor.pasos = [];
    return;
  }
  if (l <= s) {
    perseguidor.pasos.pop();
  }
}
