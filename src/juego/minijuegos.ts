import type { Minijuego } from '../motor/estado.ts';
import type { Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Intermedios del modo Fiesta. Conservan el equipo de la sala anterior. */

import { nivelActual } from '../motor/catalogo.ts';
import { puedeAvanzar } from './resumen.ts';
import { iniciar } from './salas.ts';
import { equipo } from './equipo.ts';
import { distancia } from '../mundo/colisiones.ts';
import { Paso } from '../base/parametros.ts';
import { moverLocal, moverInvitados } from './ordenes.ts';

// Intermedios de fiesta. Los jugadores conservan vidas, puntos y poderes de su sala.
export function siguiente(sesion: SesionJuego) {
  if (!puedeAvanzar(sesion)) {
    return;
  }
  const { intermedio } = nivelActual(sesion);
  if (!sesion.partida.aventura.fiestero || !intermedio) {
    return iniciar(sesion, sesion.partida.sala + 1);
  }
  sesion.partida.modo = 'mini';
  sesion.eventos.emitir('limpiarEntrada');
  sesion.riesgos.patin = sesion.riesgos.rastro = sesion.riesgos.jefe = null;
  sesion.vecinos.length = sesion.nubes.length = 0;
  sesion.terreno.muebles = [];
  sesion.terreno.ventiladores = [];
  const tipo =
    intermedio === 'patata' && equipo(sesion).length === 1
      ? 0
      : ['pollo', 'lava', 'patata'].indexOf(intermedio);
  sesion.partida.aventura.mini = {
    tipo,
    fin: sesion.partida.tiempo + 20,
    cambio: sesion.partida.tiempo + (tipo === 1 ? 3.75 : 3),
    x: 780,
    y: 510,
    portador: sesion.partida.heroe.numero,
    pase: sesion.partida.tiempo + 0.8,
  };
  for (const p of equipo(sesion)) {
    Object.assign(p, {
      x: sesion.servidor ? 220 + 280 * ((p.numero - 1) % 5) : 280 + 320 * (p.numero - 1),
      y: p.numero > 5 ? 275 : 745,
      d: 0,
      patin: null,
      mov: null,
      escudo: 0,
      tantosMini: 0,
      aparicion: null,
    });
  }
}
// Probar rutas cortas y largas. Penalizar tanto a los perseguidores como a las esquinas.

export function correrPollo(sesion: SesionJuego, m: Minijuego, dt: number) {
  const grupo = equipo(sesion);
  const solo = grupo.length === 1;
  const distanciaMinima = (q: Posicion) => Math.min(...grupo.map((p) => distancia(p, q)));
  const d = distanciaMinima(m);
  if (d < 54) {
    const cerca = grupo
      .filter((p) => distancia(p, m) < 54)
      .sort((a, b) => distancia(a, m) - distancia(b, m));
    cerca[0].tantosMini++;
    let mejor = -1;
    let sitio: Posicion | undefined;
    for (let i = 0; i < 24; i++) {
      const q = {
        x: 185 + sesion.azar() * 1190,
        y: 230 + sesion.azar() * 540,
      };
      const margen = distanciaMinima(q);
      if (margen > mejor) {
        mejor = margen;
        sitio = q;
      }
      if (margen > 400) {
        break;
      }
    }
    Object.assign(m, sitio, {
      vx: 0,
      vy: 0,
      decidir: 0,
      salto: sesion.partida.tiempo,
    });
    sesion.eventos.emitir('comida');
    return;
  }
  if (!m.decidir || sesion.partida.tiempo >= m.decidir) {
    m.decidir = sesion.partida.tiempo + (solo ? 0.29 : 0.15);
    let mejor = -Infinity;
    const velocidad = solo ? 151 : 197;
    const carrera = d < 220 && Math.sin(sesion.partida.tiempo * 4.5) > 0.36 ? 1.19 : 1;
    const fase = sesion.azar() * 0.26;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12 + fase;
      const u = Math.cos(a);
      const v = Math.sin(a);
      let valor = ((m.vx || 0) * u + (m.vy || 0) * v) * 0.16 + sesion.azar() * (solo ? 55 : 14);
      for (const radio of [74, 175]) {
        const q = {
          x: m.x + u * radio,
          y: m.y + v * radio,
        };
        const borde = Math.min(q.x - 76, 1484 - q.x, q.y - 165, 840 - q.y);
        valor += Math.min(85, borde) * (borde < 0 ? 3 : 0.53);
        valor += Math.min(430, distanciaMinima(q));
        for (const p of grupo) {
          valor -= 7200 / (distancia(q, p) + 25);
        }
      }
      if (valor > mejor) {
        mejor = valor;
        m.ux = u * velocidad * carrera;
        m.uy = v * velocidad * carrera;
      }
    }
  }
  const giro = 1 - Math.exp(-dt * 10);
  m.vx = (m.vx || 0) * (1 - giro) + (m.ux ?? 0) * giro;
  m.vy = (m.vy || 0) * (1 - giro) + (m.uy ?? 0) * giro;
  m.x = Math.max(75, Math.min(1485, m.x + m.vx * dt));
  m.y = Math.max(162, Math.min(841, m.y + m.vy * dt));
}

function rondaLava(sesion: SesionJuego, m: Minijuego) {
  for (const p of equipo(sesion)) {
    if (!p.vidas) {
      continue;
    }
    if (distancia(p, m) <= 175) {
      p.tantosMini++;
      continue;
    }
    p.vidas--;
    p.quemado = sesion.partida.tiempo + 1.28;
    p.d = p.duracion = 0.78;
    p.mov = null;
    if (!p.vidas) {
      p.d = 30;
    }
    if (p === sesion.partida.heroe) {
      sesion.eventos.emitir('pum');
    }
  }
  if (equipo(sesion).every((p) => !p.vidas)) {
    sesion.partida.modo = sesion.enlace.codigo ? 'derrota' : 'reintento';
    sesion.eventos.emitir('limpiarEntrada');
    return;
  }
  m.cambio += 3.75;
  // El próximo círculo debe quedar al alcance incluso tras la caída.
  m.ultimoCentro = {
    x: m.x,
    y: m.y,
    hasta: sesion.partida.tiempo + 0.59,
  };
  const jugando = equipo(sesion).filter((p) => p.vidas > 0);
  let sitio = {
    x: 780,
    y: 510,
  };
  let mejor = Infinity;
  for (let i = 0; i < 36; i++) {
    const q = {
      x: 240 + sesion.azar() * 1080,
      y: 305 + sesion.azar() * 395,
    };
    const coste =
      Math.max(...jugando.map((p) => distancia(q, p))) + Math.max(0, 360 - distancia(m, q)) * 2;
    if (coste < mejor) {
      mejor = coste;
      sitio = q;
    }
    if (coste < 675 && distancia(m, q) > 350) {
      break;
    }
  }
  Object.assign(m, sitio);
  sesion.eventos.emitir('cambioLava');
}

export function pasoMini(sesion: SesionJuego, dt: number) {
  const m = sesion.partida.aventura.mini;
  if (!m) return;
  if (sesion.partida.tiempo >= m.fin) {
    if (!m.ganadores) {
      const max = Math.max(
        ...equipo(sesion)
          .filter((p) => p.vidas)
          .map((p) => p.tantosMini),
      );
      m.ganadores = equipo(sesion)
        .filter((p) => p.vidas && max > 0 && p.tantosMini === max)
        .map((p) => p.numero);
      sesion.eventos.emitir('celebracion');
    }
    if (sesion.partida.tiempo >= m.fin + 2.5) {
      for (const p of equipo(sesion)) {
        if (m.ganadores.includes(p.numero)) {
          p.vidas++;
        }
      }
      sesion.partida.modo = 'resumen';
      iniciar(sesion, sesion.partida.sala + 1);
    }
    return;
  }
  if (m.tipo === 1) {
    for (const p of equipo(sesion)) {
      if (p.d && p.vidas) {
        p.d = Math.max(0, p.d - dt);
      }
    }
  }
  moverLocal(sesion, Paso * dt);
  moverInvitados(sesion, dt);
  if (m.tipo === 0) {
    correrPollo(sesion, m, dt);
  } else if (m.tipo === 1) {
    if (sesion.partida.tiempo >= m.cambio) {
      rondaLava(sesion, m);
    }
  } else {
    const a = equipo(sesion).find((q) => q.numero === m.portador) || sesion.partida.heroe;
    const b = equipo(sesion).find((q) => q !== a && distancia(q, a) < 54);
    if (b && sesion.partida.tiempo >= m.pase) {
      m.portador = b.numero;
      m.pase = sesion.partida.tiempo + 1;
      sesion.eventos.emitir('pum');
    }
    if (sesion.partida.tiempo >= m.cambio) {
      for (const p of equipo(sesion)) {
        if (p !== a) {
          p.tantosMini++;
        }
      }
      m.cambio += 3;
    }
  }
}
