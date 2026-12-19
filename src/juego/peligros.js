/** Peste, resbalones y eructos de las primeras habitaciones. */
import { partida, riesgos, terreno } from '../base/estado.js';
import { vecinos, equipo, conJugador } from './equipo.js';
import { libre, distancia } from '../mundo/colisiones.js';
import { eructo, tono } from '../audio/efectos.js';
import { tumbar } from './vidas.js';
const radioPeste = 84;
const avisoPeste = 2;
const expansion = 0.55;

export function peste(dt) {
  if (partida.sala !== 1 || partida.modo !== 'juego') {
    riesgos.charco = null;
    return;
  }
  if (!riesgos.charco) {
    if (partida.tiempo < riesgos.proximoCharco || partida.heroe.d || partida.heroe.escudo) {
      return;
    }
    const candidatos = vecinos.filter(
      (p) =>
        p.tipo < 3 &&
        !p.d &&
        !p.objetivo &&
        !p.enojo &&
        !terreno.ventiladores.some((f) => f.visitante?.p === p) &&
        libre(p.x + 28 * p.dir, p.y + 17, 23),
    );
    if (!candidatos.length) {
      riesgos.proximoCharco = partida.tiempo + 1;
      return;
    }
    const p = candidatos[Math.floor(Math.random() * candidatos.length)];
    riesgos.charco = {
      x: p.x + 28 * p.dir,
      y: p.y + 17,
      p,
      edad: 0,
      radio: 0,
      tocado: false,
    };
    eructo();
    return;
  }
  const c = riesgos.charco;
  c.edad += dt;
  if (c.edad < avisoPeste) {
    return;
  }
  if (!c.radio) {
    tono([150, 350, 80], 'triangle', 0.19, 0.42);
  }
  const anterior = c.radio;
  c.radio = radioPeste * Math.min(1, (c.edad - avisoPeste) / expansion);
  c.afectados ??= [];
  for (const q of equipo()) {
    const d = distancia(c, q);
    if (!c.afectados.includes(q.numero) && d >= anterior && d <= c.radio) {
      c.afectados.push(q.numero);
      conJugador(q, () => tumbar(2));
    }
  }
  if (c.radio >= radioPeste) {
    riesgos.charco = null;
    riesgos.proximoCharco = partida.tiempo + 10 + Math.random() * 6;
  }
}

// Guardar el camino real de las patas para que los cuadritos rodeen obstáculos.

export function limpiarRastro() {
  riesgos.rastro = riesgos.patin = null;
  riesgos.siguienteRastro = partida.sala === 1 ? partida.tiempo + 4 : Infinity;
}

export function huellas() {
  if (partida.sala !== 1 || partida.modo !== 'juego') {
    return;
  }
  if (riesgos.rastro && partida.tiempo >= riesgos.rastro.fin) {
    riesgos.rastro = null;
  }
  for (const p of vecinos) {
    if (p.tipo !== 3 && p.tipo !== 4) {
      continue;
    }
    p.historia ??= [];
    if (!p.historia.length || distancia(p, p.historia.at(-1)) >= 17) {
      p.historia.push({
        x: p.x,
        y: p.y,
      });
      if (p.historia.length > 8) {
        p.historia.shift();
      }
    }
  }
  if (riesgos.rastro || partida.tiempo < riesgos.siguienteRastro) {
    return;
  }
  const candidatos = vecinos.filter((p) => !p.d && !p.caza && p.historia?.length >= 6);
  if (!candidatos.length) {
    return;
  }
  const p = candidatos[Math.floor(Math.random() * candidatos.length)];
  riesgos.rastro = {
    tiles: p.historia.slice(0, -1),
    fin: partida.tiempo + 7,
    encima: false,
  };
  riesgos.siguienteRastro = partida.tiempo + 11 + Math.random() * 5;
}

export function resbalar(x, y) {
  if (!riesgos.rastro) {
    return;
  }
  const pisa = riesgos.rastro.tiles.some(
    (c) => Math.abs(c.x - partida.heroe.x) <= 15 && Math.abs(c.y - partida.heroe.y) <= 15,
  );
  const u = partida.heroe.x - x;
  const v = partida.heroe.y - y;
  const l = Math.hypot(u, v);
  riesgos.rastro.pisadas ??= {};
  if (pisa && !riesgos.rastro.pisadas[partida.heroe.numero] && !riesgos.patin && l > 0.0001) {
    riesgos.patin = {
      u: u / l,
      v: v / l,
      fin: partida.tiempo + 1,
    };
    tono([420, 740, 185], 'sine', 0.1, 0.31);
  }
  riesgos.rastro.pisadas[partida.heroe.numero] = pisa;
}

// Los vecinos del taller pueden eructar aunque el jugador nunca dispare.

const alcanceHipo = 106;

export function eructosTaller() {
  if (
    partida.sala !== 2 ||
    partida.modo !== 'juego' ||
    riesgos.jefe ||
    riesgos.anuncio ||
    riesgos.pendientes ||
    partida.heroe.d ||
    partida.heroe.escudo
  ) {
    riesgos.hipo = null;
    riesgos.proximoHipo = Math.max(riesgos.proximoHipo, partida.tiempo + 4);
    return;
  }
  if (riesgos.hipo) {
    if (riesgos.hipo.p.d) {
      riesgos.hipo = null;
      riesgos.proximoHipo = partida.tiempo + 6;
      return;
    }
    if (partida.tiempo >= riesgos.hipo.fin) {
      if (!riesgos.hipo.sono) {
        riesgos.hipo.sono = true;
        eructo();
        for (const q of equipo()) {
          if (distancia(riesgos.hipo.p, q) <= alcanceHipo) {
            conJugador(q, () => tumbar());
          }
        }
      }
      if (partida.tiempo > riesgos.hipo.fin + 0.32) {
        riesgos.hipo = null;
        riesgos.proximoHipo = partida.tiempo + 10 + Math.random() * 6;
      }
    }
    return;
  }
  if (partida.tiempo < riesgos.proximoHipo) {
    return;
  }
  const opciones = vecinos.filter(
    (p) =>
      p.tipo < 3 &&
      !p.d &&
      !p.objetivo &&
      !p.enojo &&
      !terreno.ventiladores.some((f) => f.visitante?.p === p),
  );
  if (!opciones.length) {
    riesgos.proximoHipo = partida.tiempo + 1;
    return;
  }
  opciones.sort((a, b) => distancia(a, partida.heroe) - distancia(b, partida.heroe));
  riesgos.hipo = {
    p: opciones[0],
    fin: partida.tiempo + 1.8,
    sono: false,
  };
  tono([190, 340, 290], 'sine', 0.14, 0.23);
}
export { avisoPeste, radioPeste, alcanceHipo };
