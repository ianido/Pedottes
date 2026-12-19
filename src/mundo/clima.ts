import type { Jugador, Nube, Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Viento, lluvia y peligros de los escenarios generados. */

import { ajustes } from '../base/parametros.ts';
import { elegir } from '../juego/retos.ts';
import { equipo } from '../juego/equipo.ts';
import { distancia } from './colisiones.ts';
import { tumbarJugador } from '../juego/vidas.ts';

export function girarViento(sesion: SesionJuego) {
  const clima = sesion.terreno.clima;
  if (!clima) return;

  const anterior = clima.direccion;
  clima.direccion =
    anterior == null
      ? Math.floor(sesion.azar() * 8)
      : (anterior + 1 + Math.floor(sesion.azar() * 7)) % 8;
  const a = (clima.direccion * Math.PI) / 4;
  clima.u = Math.cos(a);
  clima.v = Math.sin(a);
  clima.fuerza =
    anterior == null
      ? 1 + Math.floor(sesion.azar() * 3)
      : 1 + ((clima.fuerza + Math.floor(sesion.azar() * 2)) % 3);
}
const tormenta = (sesion: SesionJuego) =>
  sesion.terreno.clima?.tipo === 'ciclon' &&
  sesion.terreno.clima.reloj >= sesion.terreno.clima.inicio;
const intensidad = (sesion: SesionJuego) =>
  tormenta(sesion) ? 4 : (sesion.terreno.clima?.fuerza ?? 0);

export function soplar(sesion: SesionJuego, n: Nube, dt: number) {
  const clima = sesion.terreno.clima;
  if (!clima) return;

  const k = 1 - Math.exp(-4.2 * dt);
  const f = [0, 45, 86, 132, 205][intensidad(sesion)];
  n.viento += (clima.u * f - n.viento) * k;
  n.vertical = (n.vertical || 0) * (1 - k) + clima.v * f * k;
  n.vientoUsado = true;
}
const llueve = (sesion: SesionJuego, p: Posicion) =>
  sesion.partida.modo === 'juego' &&
  !!sesion.terreno.clima &&
  (tormenta(sesion) ||
    (sesion.terreno.clima?.tipo === 'lluvia' &&
      sesion.terreno.clima.reloj >= sesion.terreno.clima.inicio)) &&
  (!sesion.terreno.clima.mitad || (p.x < 780 ? -1 : 1) === sesion.terreno.clima.mitad);
const peligroso = (p: Jugador) => !p.d && !p.reto && !p.wc && !p.escudo;

export function provocar(sesion: SesionJuego, tipo: string) {
  if (!sesion.terreno.clima || !sesion.terreno.mundo?.riesgos.includes(tipo)) {
    return false;
  }
  const inicio = sesion.terreno.clima.reloj + 2.2;
  const blanco = elegir(sesion, equipo(sesion).filter(peligroso)) || sesion.partida.heroe;
  Object.assign(sesion.terreno.clima, {
    tipo,
    inicio,
    fin:
      inicio +
      (
        {
          sismo: 4,
          ovni: 2.7,
          lluvia: 10,
          ciclon: 10,
        } as Record<string, number>
      )[tipo],
    mitad: tipo === 'lluvia' ? elegir(sesion, [-1, 1]) : 0,
    foco: {
      x: blanco.x,
      y: blanco.y,
    },
    rayo: null,
    lanzar: inicio,
    proximoRayo: inicio,
    sacudidas: [],
    atrapados: [],
    arranque: false,
  });
  return true;
}

function moverEscombros(sesion: SesionJuego, dt: number) {
  const c = sesion.terreno.clima;
  if (!c || !sesion.terreno.mundo) return;
  if (c.reloj >= c.lanzar) {
    c.lanzar = c.reloj + 0.96;
    const objetos = sesion.terreno.mundo.objetos;
    const candidatos = objetos
      .map((_, i) => i)
      .filter((i) => !c.quitados.includes(i) && objetos[i][4] !== 'muro');
    let x: number;
    let y: number;
    let tipo: string;
    if (!c.arranque && candidatos.length) {
      const i = elegir(sesion, candidatos);
      const [a, b, w, h, k] = sesion.terreno.mundo.objetos[i];
      c.arranque = true;
      c.quitados.push(i);
      x = a + w / 2;
      y = b + h / 2;
      tipo = k;
      actualizarSolidos(sesion);
    } else {
      // Proyectar un carril hacia atrás hasta el borde de barlovento.
      const px = 160 + sesion.azar() * 1230;
      const py = 190 + sesion.azar() * 620;
      const d = Math.min(
        Math.abs(c.u) < 0.001 ? Infinity : (px - (c.u > 0 ? 12 : 1548)) / c.u,
        Math.abs(c.v) < 0.001 ? Infinity : (py - (c.v > 0 ? 95 : 915)) / c.v,
      );
      x = px - c.u * d;
      y = py - c.v * d;
      tipo = elegir(sesion, sesion.terreno.mundo.carga ?? ['caja']);
    }
    c.volando.push({
      x,
      y,
      tipo,
      sale: c.reloj + 0.85,
    });
  }
  for (let i = c.volando.length - 1; i >= 0; i--) {
    const o = c.volando[i];
    if (c.reloj < o.sale) {
      continue;
    }
    o.x += c.u * 298 * dt;
    o.y += c.v * 298 * dt;
    const p = equipo(sesion).find((q) => peligroso(q) && distancia(q, o) < 42);
    if (p) {
      tumbarJugador(sesion, p, 1.45);
    }
    if (p || o.x < 0 || o.x > 1560 || o.y < 80 || o.y > 930) {
      c.volando.splice(i, 1);
    }
  }
  if (c.reloj >= c.proximoRayo) {
    const p = elegir(sesion, equipo(sesion).filter(peligroso));
    if (p) {
      c.rayo = {
        x: p.x,
        y: p.y,
        cae: c.reloj + 1.55,
      };
    }
    c.proximoRayo = c.reloj + 3.4;
  }
  const r = c.rayo;
  if (r && !r.cayo && c.reloj >= r.cae) {
    r.cayo = true;
    for (const p of equipo(sesion)) {
      if (peligroso(p) && distancia(p, r) < 72) {
        tumbarJugador(sesion, p, 1.5);
      }
    }
  }
}

export function actualizarSolidos(sesion: SesionJuego) {
  const clima = sesion.terreno.clima;
  if (!clima || !sesion.terreno.mundo) return;
  sesion.terreno.muebles = sesion.terreno.mundo.objetos
    .filter((_, i) => !clima.quitados.includes(i))
    .map(([x, y, w, h]) => [x, y, w, h]);
  sesion.terreno.muebles.push([1380, 110, 150, 120]);
  sesion.terreno.fondoLago = null;
}

function sacudir(sesion: SesionJuego) {
  const c = sesion.terreno.clima;
  if (!c || !sesion.terreno.mundo) return;
  for (const p of equipo(sesion)) {
    if (!peligroso(p) || c.sacudidas.includes(p.numero)) {
      continue;
    }
    for (const [i, [x, y, w, h]] of sesion.terreno.mundo.objetos.entries()) {
      if (c.quitados.includes(i)) {
        continue;
      }
      const [a, b] = temblor(sesion, i);
      if (
        Math.hypot(
          Math.max(x + a - p.x, 0, p.x - x - a - w),
          Math.max(y + b - p.y, 0, p.y - y - b - h),
        ) <= 22
      ) {
        c.sacudidas.push(p.numero);
        tumbarJugador(sesion, p, 1.45);
        break;
      }
    }
  }
}

export function temblor(sesion: SesionJuego, i: number) {
  if (
    sesion.terreno.clima?.tipo !== 'sismo' ||
    sesion.terreno.clima.reloj < sesion.terreno.clima.inicio
  ) {
    return [0, 0];
  }
  const fase = (sesion.terreno.clima.reloj - sesion.terreno.clima.inicio) * 7 + i;
  return [32 * Math.cos(fase), 28 * Math.sin(fase)];
}

export function actividadMundo(sesion: SesionJuego, dt: number) {
  const c = sesion.terreno.clima;
  if (!c || !sesion.terreno.mundo) return;

  c.reloj += dt;
  if (sesion.terreno.mundo.aire && c.reloj >= c.proximoGiro - 1e-8) {
    c.proximoGiro += ajustes.clima.segundosGiro;
    girarViento(sesion);
  }
  if (!c.tipo && c.reloj >= c.proximo && sesion.terreno.mundo.riesgos.length) {
    if (
      sesion.partida.aventura.evento == null ||
      sesion.partida.aventura.fin <= sesion.partida.tiempo
    ) {
      provocar(
        sesion,
        sesion.terreno.mundo.riesgos[c.ciclo++ % sesion.terreno.mundo.riesgos.length],
      );
    }
  }
  const activo = c.tipo && c.reloj >= c.inicio;
  if (sesion.terreno.mundo.agua) {
    const crecer = activo && (c.tipo === 'lluvia' || c.tipo === 'ciclon');
    c.crecida = Math.min(1, Math.max(0, c.crecida + (crecer ? dt / 6 : -dt / 8)));
  }
  if (!activo) {
    return;
  }
  if (c.tipo === 'sismo') {
    sacudir(sesion);
  }
  if (c.tipo === 'ciclon') {
    moverEscombros(sesion, dt);
  }
  if (c.tipo === 'ovni') {
    for (const p of equipo(sesion)) {
      if (peligroso(p) && !c.atrapados.includes(p.numero) && distancia(c.foco, p) < 97) {
        c.atrapados.push(p.numero);
        p.d = p.duracion = 1.65;
        p.abducido = sesion.partida.tiempo + 1.65;
        p.superFin = 0;
        p.patin = null;
        if (p === sesion.partida.heroe) {
          sesion.riesgos.patin = null;
        }
      }
    }
  }
  if (c.reloj >= c.fin) {
    c.tipo = null;
    c.proximo = c.reloj + 9 + sesion.azar() * 4;
    c.volando = [];
    c.rayo = null;
  }
}

// El decorado estático se pinta una vez. Los objetos móviles se dibujan encima.
export { intensidad, llueve };
