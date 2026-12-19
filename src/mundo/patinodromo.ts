import { crearJefe } from '../juego/equipo.ts';
import type { Vecino } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Patrullas, peleas de animales y ataques espontáneos de la quinta sala. */
import { equipo, policia, jefes, posicion, masCercano } from '../juego/equipo.ts';
import { transitable, distancia, visible } from './colisiones.ts';
import { apuntar } from '../juego/vecinos.ts';

const patinadores = [
  [260, 390],
  [630, 242],
  [1280, 510],
  [425, 535],
  [953, 766],
  [550, 563],
  [1070, 810],
];

export function reiniciarParque(sesion: SesionJuego) {
  sesion.riesgos.proximaPatrulla = sesion.partida.tiempo + 7;
  sesion.riesgos.proximoTiro = sesion.partida.tiempo + 2.6;
  sesion.riesgos.proximaPelea = sesion.partida.tiempo + 4;
  sesion.eventos.emitir('finSirena');
}

export function objetivoPolicia(sesion: SesionJuego, p: Vecino) {
  const opciones = equipo(sesion).filter((q) => !policia(q) && !q.d && !q.reto);
  let q = opciones.find((q) => q.numero === p.busca);
  if (!q && opciones.length) {
    q = opciones[Math.floor(sesion.azar() * opciones.length)];
    p.busca = q.numero;
    p.pasos = [];
    p.recalcular = 0;
  }
  if (!q) {
    p.busca = null;
  }
  return q;
}

export function actividadParque(sesion: SesionJuego, dt: number) {
  if (
    sesion.partida.tiempo >= sesion.riesgos.proximaPatrulla &&
    !jefes(sesion).length &&
    equipo(sesion).some((q) => !policia(q))
  ) {
    const agente = crearJefe({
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
      brillo: sesion.partida.tiempo,
    });
    if (!transitable(sesion, agente, agente.x, agente.y)) {
      posicion(sesion, agente);
    }
    sesion.entidades.identificar(agente);
    sesion.vecinos.push(agente);
    sesion.riesgos.jefe = agente;
    sesion.riesgos.proximaPatrulla = sesion.partida.tiempo + 15;
    sesion.eventos.emitir('destello');
  }
  if (sesion.partida.tiempo >= sesion.riesgos.proximoTiro) {
    sesion.riesgos.proximoTiro = sesion.partida.tiempo + 0.7;
    for (const v of sesion.vecinos.filter((p) => p.tipo < 3 && !p.d && !p.objetivo)) {
      const q = masCercano(sesion, v);
      if (!q || q.d) {
        continue;
      }
      apuntar(sesion, v, q);
      if (v.objetivo) {
        for (const f of sesion.terreno.ventiladores) {
          if (f.visitante?.p === v) {
            f.visitante = null;
          }
        }
        v.brillo = sesion.partida.tiempo;
        sesion.eventos.emitir('alerta', v);
        sesion.riesgos.proximoTiro = sesion.partida.tiempo + 3 + sesion.azar() * 2;
        break;
      }
    }
  }
  const libres = sesion.vecinos.filter(
    (p) => (p.tipo === 3 || p.tipo === 4) && !p.d && !p.caza && !(p.pelea > sesion.partida.tiempo),
  );
  if (sesion.partida.tiempo >= sesion.riesgos.proximaPelea) {
    const pares: [Vecino, Vecino][] = [];
    for (const [i, p] of libres.entries()) {
      for (const q of libres.slice(i + 1)) {
        if (!p.mira && !q.mira && distancia(p, q) < 145 && visible(sesion, p, q)) {
          pares.push([p, q]);
        }
      }
    }
    if (pares.length) {
      const [p, q] = pares[Math.floor(sesion.azar() * pares.length)];
      p.pelea = q.pelea = sesion.partida.tiempo + 1.65;
      p.sonidoPelea = p.tipo === q.tipo ? (p.tipo === 3 ? 'gatos' : 'perros') : 'mixta';
      q.sonidoPelea = null;
      sesion.eventos.emitir('pelea', p.sonidoPelea);
      p.dir = Math.sign(q.x - p.x) || 1;
      q.dir = -p.dir;
      sesion.riesgos.proximaPelea = sesion.partida.tiempo + 6;
    }
  }
  for (const p of libres) {
    if (p.pelea > sesion.partida.tiempo) {
      continue;
    }
    const q = equipo(sesion).find((q) => q.numero === p.mira) || masCercano(sesion, p);
    if (!q || q.d || q.reto || q.escudo || distancia(q, p) > 158 || !visible(sesion, p, q)) {
      p.mira = 0;
      continue;
    }
    if (!p.mira) {
      p.mira = q.numero;
      p.grunir = 1.25;
      sesion.eventos.emitir('grunido', p);
    }
    p.dir = Math.sign(q.x - p.x) || 1;
    p.grunir = (p.grunir ?? 0) - dt;
    if (p.grunir <= 0) {
      p.mira = 0;
      p.caza = true;
      p.alerta = 0.2;
      p.brillo = sesion.partida.tiempo;
      sesion.eventos.emitir('alerta', p);
    }
  }
}
export { patinadores };
