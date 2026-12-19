import type { SesionJuego } from '../motor/sesion.ts';
/** Peste, resbalones y eructos de las primeras habitaciones. */

import { hayPeligro } from '../motor/catalogo.ts';
import { equipo } from './equipo.ts';
import { libre, distancia } from '../mundo/colisiones.ts';
import { tumbarJugador } from './vidas.ts';

const radioPeste = 84;
const avisoPeste = 2;
const expansion = 0.55;

export function peste(sesion: SesionJuego, dt: number) {
  if (!hayPeligro(sesion, 'charco') || sesion.partida.modo !== 'juego') {
    sesion.riesgos.charco = null;
    return;
  }
  if (!sesion.riesgos.charco) {
    if (
      sesion.partida.tiempo < sesion.riesgos.proximoCharco ||
      sesion.partida.heroe.d ||
      sesion.partida.heroe.escudo
    ) {
      return;
    }
    const candidatos = sesion.vecinos.filter(
      (p) =>
        p.tipo < 3 &&
        !p.d &&
        !p.objetivo &&
        !p.enojo &&
        !sesion.terreno.ventiladores.some((f) => f.visitante?.p === p) &&
        libre(sesion, p.x + 28 * p.dir, p.y + 17, 23),
    );
    if (!candidatos.length) {
      sesion.riesgos.proximoCharco = sesion.partida.tiempo + 1;
      return;
    }
    const p = candidatos[Math.floor(sesion.azar() * candidatos.length)];
    sesion.riesgos.charco = {
      x: p.x + 28 * p.dir,
      y: p.y + 17,
      p,
      edad: 0,
      radio: 0,
      tocado: false,
    };
    sesion.eventos.emitir('eructo');
    return;
  }
  const c = sesion.riesgos.charco;
  c.edad += dt;
  if (c.edad < avisoPeste) {
    return;
  }
  if (!c.radio) {
    sesion.eventos.emitir('avisoPeste');
  }
  const anterior = c.radio;
  c.radio = radioPeste * Math.min(1, (c.edad - avisoPeste) / expansion);
  c.afectados ??= [];
  for (const q of equipo(sesion)) {
    const d = distancia(c, q);
    if (!c.afectados.includes(q.numero) && d >= anterior && d <= c.radio) {
      c.afectados.push(q.numero);
      tumbarJugador(sesion, q, 2);
    }
  }
  if (c.radio >= radioPeste) {
    sesion.riesgos.charco = null;
    sesion.riesgos.proximoCharco = sesion.partida.tiempo + 10 + sesion.azar() * 6;
  }
}

// Guardar el camino real de las patas para que los cuadritos rodeen obstáculos.

export function limpiarRastro(sesion: SesionJuego) {
  sesion.riesgos.rastro = sesion.riesgos.patin = null;
  sesion.riesgos.siguienteRastro = hayPeligro(sesion, 'rastros')
    ? sesion.partida.tiempo + 4
    : Infinity;
}

export function huellas(sesion: SesionJuego) {
  if (!hayPeligro(sesion, 'rastros') || sesion.partida.modo !== 'juego') {
    return;
  }
  if (sesion.riesgos.rastro && sesion.partida.tiempo >= sesion.riesgos.rastro.fin) {
    sesion.riesgos.rastro = null;
  }
  for (const p of sesion.vecinos) {
    if (p.tipo !== 3 && p.tipo !== 4) {
      continue;
    }
    p.historia ??= [];
    if (!p.historia.length || distancia(p, p.historia[p.historia.length - 1]) >= 17) {
      p.historia.push({
        x: p.x,
        y: p.y,
      });
      if (p.historia.length > 8) {
        p.historia.shift();
      }
    }
  }
  if (sesion.riesgos.rastro || sesion.partida.tiempo < sesion.riesgos.siguienteRastro) {
    return;
  }
  const candidatos = sesion.vecinos.filter(
    (p) => !p.d && !p.caza && (p.historia?.length ?? 0) >= 6,
  );
  if (!candidatos.length) {
    return;
  }
  const p = candidatos[Math.floor(sesion.azar() * candidatos.length)];
  if (!p.historia) return;
  sesion.riesgos.rastro = {
    tiles: p.historia.slice(0, -1),
    fin: sesion.partida.tiempo + 7,
    encima: false,
  };
  sesion.riesgos.siguienteRastro = sesion.partida.tiempo + 11 + sesion.azar() * 5;
}

export function resbalar(
  sesion: SesionJuego,
  x: number,
  y: number,
  jugador = sesion.partida.heroe,
) {
  const soporte = jugador === sesion.partida.heroe ? sesion.riesgos : jugador;
  if (!sesion.riesgos.rastro) {
    return;
  }
  const pisa = sesion.riesgos.rastro.tiles.some(
    (c) => Math.abs(c.x - jugador.x) <= 15 && Math.abs(c.y - jugador.y) <= 15,
  );
  const u = jugador.x - x;
  const v = jugador.y - y;
  const l = Math.hypot(u, v);
  sesion.riesgos.rastro.pisadas ??= {};
  if (pisa && !sesion.riesgos.rastro.pisadas[jugador.numero] && !soporte.patin && l > 0.0001) {
    soporte.patin = {
      u: u / l,
      v: v / l,
      fin: sesion.partida.tiempo + 1,
    };
    sesion.eventos.emitir('resbalon');
  }
  sesion.riesgos.rastro.pisadas[jugador.numero] = pisa;
}

// Los vecinos del taller pueden eructar aunque el jugador nunca dispare.

const alcanceHipo = 106;

export function eructosTaller(sesion: SesionJuego) {
  if (
    !hayPeligro(sesion, 'hipo') ||
    sesion.partida.modo !== 'juego' ||
    sesion.riesgos.jefe ||
    sesion.riesgos.anuncio ||
    sesion.riesgos.pendientes ||
    sesion.partida.heroe.d ||
    sesion.partida.heroe.escudo
  ) {
    sesion.riesgos.hipo = null;
    sesion.riesgos.proximoHipo = Math.max(sesion.riesgos.proximoHipo, sesion.partida.tiempo + 4);
    return;
  }
  if (sesion.riesgos.hipo) {
    if (sesion.riesgos.hipo.p.d) {
      sesion.riesgos.hipo = null;
      sesion.riesgos.proximoHipo = sesion.partida.tiempo + 6;
      return;
    }
    if (sesion.partida.tiempo >= sesion.riesgos.hipo.fin) {
      if (!sesion.riesgos.hipo.sono) {
        sesion.riesgos.hipo.sono = true;
        sesion.eventos.emitir('eructo');
        for (const q of equipo(sesion)) {
          if (distancia(sesion.riesgos.hipo.p, q) <= alcanceHipo) {
            tumbarJugador(sesion, q);
          }
        }
      }
      if (sesion.partida.tiempo > sesion.riesgos.hipo.fin + 0.32) {
        sesion.riesgos.hipo = null;
        sesion.riesgos.proximoHipo = sesion.partida.tiempo + 10 + sesion.azar() * 6;
      }
    }
    return;
  }
  if (sesion.partida.tiempo < sesion.riesgos.proximoHipo) {
    return;
  }
  const opciones = sesion.vecinos.filter(
    (p) =>
      p.tipo < 3 &&
      !p.d &&
      !p.objetivo &&
      !p.enojo &&
      !sesion.terreno.ventiladores.some((f) => f.visitante?.p === p),
  );
  if (!opciones.length) {
    sesion.riesgos.proximoHipo = sesion.partida.tiempo + 1;
    return;
  }
  opciones.sort((a, b) => distancia(a, sesion.partida.heroe) - distancia(b, sesion.partida.heroe));
  sesion.riesgos.hipo = {
    p: opciones[0],
    fin: sesion.partida.tiempo + 1.8,
    sono: false,
  };
  sesion.eventos.emitir('avisoEructo');
}
export { avisoPeste, radioPeste, alcanceHipo };
