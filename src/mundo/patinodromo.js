/** Patrullas, peleas de animales y ataques espontáneos de la quinta sala. */
import { riesgos, partida, terreno } from '../base/estado.js';
import { pararSirena, reducido, sonarPelea, grunido } from '../audio/efectos.js';
import { barra, texto, circulo, tinta } from '../vista/lienzo.js';
import {
  equipo,
  policia,
  jefes,
  posicion,
  vecinos,
  masCercano,
  conJugador,
} from '../juego/equipo.js';
import { transitable, distancia, visible } from './colisiones.js';
import { destellar, avisar } from '../vista/avisos.js';
import { apuntar } from '../juego/vecinos.js';
const parque = [
  [190, 240, 225, 72],
  [575, 416, 380, 86],
  [1000, 222, 218, 76],
  [280, 636, 162, 76],
  [1030, 590, 190, 81],
];
const patinadores = [
  [260, 390],
  [630, 242],
  [1280, 510],
  [425, 535],
  [953, 766],
  [550, 563],
  [1070, 810],
];

export function reiniciarParque() {
  riesgos.proximaPatrulla = partida.tiempo + 7;
  riesgos.proximoTiro = partida.tiempo + 2.6;
  riesgos.proximaPelea = partida.tiempo + 4;
  pararSirena();
}

export function pistaPatines() {
  barra(66, 144, 1427, 718, '#596dcd', 225);
  barra(84, 162, 1391, 682, '#b8f9f4', 205);
  barra(100, 178, 1359, 650, '#7584de', 192);
  barra(197, 275, 1165, 456, '#85e1de', 136);
  for (let i = 0; i < 10; i++) {
    texto('➜', 320 + i * 100, 218, 34, '#d6e6ff');
    texto('⬅', 320 + i * 100, 779, 30, '#d6e6ff');
  }
  texto('★  CLUB  ★', 770, 564, 42, '#4286b5');
}

export function objetivoPolicia(p) {
  const opciones = equipo().filter((q) => !policia(q) && !q.d && !q.reto);
  let q = opciones.find((q) => q.numero === p.busca);
  if (!q && opciones.length) {
    q = opciones[Math.floor(Math.random() * opciones.length)];
    p.busca = q.numero;
    p.pasos = [];
    p.recalcular = 0;
  }
  if (!q) {
    p.busca = null;
  }
  return q;
}

export function baliza(p) {
  if (p.patines) {
    for (const x of [-12, 12]) {
      barra(x - 8, 13, 18, 6, '#ffbc54');
      circulo(x - 5, 21, 4, '#b3ebff', 2);
      circulo(x + 6, 21, 4, '#b3ebff', 2);
    }
  }
  if (!p.busca || partida.modo !== 'juego') {
    return;
  }
  const par = reducido?.matches || Math.floor(partida.tiempo * 4) % 2 === 0;
  barra(-19, -52, 38, 14, tinta, 6);
  barra(-16, -50, 15, 10, par ? '#ff536a' : '#973447', 4);
  barra(1, -50, 15, 10, !par || reducido?.matches ? '#6cf4ff' : '#2f68af', 4);
}

export function actividadParque(dt) {
  if (
    partida.tiempo >= riesgos.proximaPatrulla &&
    !jefes().length &&
    equipo().some((q) => !policia(q))
  ) {
    const agente = {
      tipo: 6,
      jefe: true,
      agente: true,
      patines: true,
      x: 1320,
      y: 185,
      dir: -1,
      d: 0,
      alerta: 1.25,
      entrada: 0.45,
      pasos: [],
      recalcular: 0,
      brillo: partida.tiempo,
    };
    if (!transitable(agente, agente.x, agente.y)) {
      posicion(agente);
    }
    vecinos.push(agente);
    riesgos.jefe = agente;
    riesgos.proximaPatrulla = partida.tiempo + 15;
    destellar();
  }
  if (partida.tiempo >= riesgos.proximoTiro) {
    riesgos.proximoTiro = partida.tiempo + 0.7;
    for (const v of vecinos.filter((p) => p.tipo < 3 && !p.d && !p.objetivo)) {
      const q = masCercano(v);
      if (!q || q.d) {
        continue;
      }
      conJugador(q, () => apuntar(v));
      if (v.objetivo) {
        for (const f of terreno.ventiladores) {
          if (f.visitante?.p === v) {
            f.visitante = null;
          }
        }
        avisar(v);
        riesgos.proximoTiro = partida.tiempo + 3 + Math.random() * 2;
        break;
      }
    }
  }
  const libres = vecinos.filter(
    (p) => (p.tipo === 3 || p.tipo === 4) && !p.d && !p.caza && !(p.pelea > partida.tiempo),
  );
  if (partida.tiempo >= riesgos.proximaPelea) {
    const pares = [];
    for (const [i, p] of libres.entries()) {
      for (const q of libres.slice(i + 1)) {
        if (!p.mira && !q.mira && distancia(p, q) < 145 && visible(p, q)) {
          pares.push([p, q]);
        }
      }
    }
    if (pares.length) {
      const [p, q] = pares[Math.floor(Math.random() * pares.length)];
      p.pelea = q.pelea = partida.tiempo + 1.65;
      p.sonidoPelea = p.tipo === q.tipo ? (p.tipo === 3 ? 'gatos' : 'perros') : 'mixta';
      q.sonidoPelea = null;
      sonarPelea(p.sonidoPelea);
      p.dir = Math.sign(q.x - p.x) || 1;
      q.dir = -p.dir;
      riesgos.proximaPelea = partida.tiempo + 6;
    }
  }
  for (const p of libres) {
    if (p.pelea > partida.tiempo) {
      continue;
    }
    const q = equipo().find((q) => q.numero === p.mira) || masCercano(p);
    if (!q || q.d || q.reto || q.escudo || distancia(q, p) > 158 || !visible(p, q)) {
      p.mira = 0;
      continue;
    }
    if (!p.mira) {
      p.mira = q.numero;
      p.grunir = 1.25;
      grunido(p);
    }
    p.dir = Math.sign(q.x - p.x) || 1;
    p.grunir -= dt;
    if (p.grunir <= 0) {
      p.mira = 0;
      p.caza = true;
      p.alerta = 0.2;
      avisar(p);
    }
  }
}
export { parque, patinadores };
