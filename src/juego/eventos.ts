import { crearJefe } from './equipo.ts';
import type { Jugador, Nube, Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Misiones, uso de objetos interactivos y eventos de la sala. */

import { hayPeligro } from '../motor/catalogo.ts';
import { ajustes } from '../base/parametros.ts';
import { admiteTransicion } from '../motor/estados.ts';
import { policia, equipo, crearVecinos, posicion } from './equipo.ts';
import { trajes } from './vestuario.ts';
import { elegir, abrirReto } from './retos.ts';
import { libre, distancia, visible, transitable, rumbos } from '../mundo/colisiones.ts';
import { dentroAgua } from '../mundo/agua.ts';
import { precision } from './estadisticas.ts';
import { cerca, tocar } from '../mundo/ventiladores.ts';
import { lugarLejano, crearCorazon } from './vidas.ts';
import { calmar } from './vecinos.ts';

const tareas = [
  '3 personas',
  '2 mascotas',
  '30 s sin caer',
  '3 tiros con acierto',
  '1 impacto con viento',
  '1 rescate',
  '2 capturas',
];

export function prepararMision(
  sesion: SesionJuego,
  jugador: Jugador,
  o: { traje?: number; curso?: string },
) {
  const opciones = policia(jugador) ? [2, 6] : [0, 1, 2, 3, 4];
  if (sesion.enlace.codigo && !sesion.partida.competitivo) {
    opciones.push(5);
  }
  Object.assign(jugador, {
    curso: o.curso && ['mixto', 'reto'].includes(o.curso) ? o.curso : 'cuentas',
    traje: o.traje !== undefined && Number.isInteger(o.traje) && trajes[o.traje] ? o.traje : 0,
    mision: elegir(sesion, opciones),
    carga: 0,
    wc: 0,
    superFin: 0,
    intocableDesde: sesion.partida.tiempo,
    hecha: false,
    racha: 0,
    aciertoPrevio: 0,
    cofreListo: false,
  });
}

export function nuevaAventura(sesion: SesionJuego) {
  sesion.premios.contado = 0;

  for (const p of equipo(sesion)) {
    prepararMision(sesion, p, p === sesion.partida.heroe ? sesion.entrada.preferencias() : p);
  }
  const sitio = (otro?: Posicion) => {
    const libres: Posicion[] = [];
    for (let x = 135; x < 1350; x += 110) {
      for (let y = 202; y < 850; y += 103) {
        const q = {
          x,
          y,
        };
        if (
          libre(sesion, x, y, 47) &&
          (!sesion.terreno.mundo?.agua || !dentroAgua(sesion, x, y, 115)) &&
          (!otro || distancia(q, otro) > 390) &&
          equipo(sesion).every((p) => distancia(p, q) > 145) &&
          sesion.terreno.ventiladores.every((f) => distancia(f, q) > 160)
        ) {
          libres.push(q);
        }
      }
    }
    return elegir(sesion, libres);
  };
  const wc = sitio();
  sesion.partida.aventura = {
    wc,
    cofre: sitio(wc),
    fin: 0,
    fiestero: sesion.entrada.fiesta(),
    proximo: sesion.partida.tiempo + 25 + sesion.azar() * 15,
    abuela: sesion.partida.tiempo + 5,
  };
}

export function avanceMision(sesion: SesionJuego, p: Jugador, n?: Nube) {
  const f = p.ficha;
  if (n) {
    if (n.vientoUsado) {
      f.viento = true;
    }
    if (n.turno && p.aciertoPrevio !== n.turno) {
      p.racha = p.aciertoPrevio === n.turno - 1 ? p.racha + 1 : 1;
      p.aciertoPrevio = n.turno;
    }
  }
  if (
    [
      f.gente >= 3,
      f.gatos + f.perros >= 2,
      sesion.partida.tiempo - p.intocableDesde >= 30,
      p.racha >= 3,
      f.viento,
      f.rescates,
      f.capturas >= 2,
    ][p.mision]
  ) {
    p.hecha = true;
  }
}

export function medalla(p: Jugador) {
  const f = p.ficha;
  return f.rescates
    ? 'Ángel del equipo'
    : f.preguntas
      ? 'Cerebrito'
      : f.capturas
        ? 'Superagente'
        : f.viento
          ? 'Domavientos'
          : f.gatos + f.perros > f.gente
            ? 'Encantamascotas'
            : precision(f) >= 80
              ? 'Puntería de oro'
              : f.gente
                ? 'Rey del caos'
                : 'Explorador';
}

export function ocupar(sesion: SesionJuego, p: Jugador) {
  if (sesion.partida.modo !== 'juego' || p.d || p.reto) {
    return;
  }
  if (p.wc) {
    vaciar(sesion, p);
    return;
  }
  if (sesion.terreno.ventiladores.length && cerca(sesion, p)) {
    return tocar(sesion, p);
  }
  const cercaDe = (q: Posicion) => q && distancia(q, p) < 75 && visible(sesion, p, q);
  if (sesion.partida.aventura.wc && cercaDe(sesion.partida.aventura.wc)) {
    const dentro = equipo(sesion).find((q) => q.wc);
    if (dentro) {
      sesion.partida.aventura.golpe = sesion.partida.tiempo + 0.7;
      sesion.eventos.emitir('llamar');
      return;
    }
    if (!transitable(sesion, p, sesion.partida.aventura.wc.x, sesion.partida.aventura.wc.y)) {
      sesion.partida.aventura.golpe = sesion.partida.tiempo + 0.7;
      return;
    }
    if (!admiteTransicion(p, 'bano')) return;
    Object.assign(p, sesion.partida.aventura.wc, {
      wc: sesion.partida.tiempo + 5,
      escudo: 5.1,
      mov: null,
      patin: null,
      superFin: 0,
    });
    if (p === sesion.partida.heroe) {
      sesion.riesgos.patin = null;
    }
  } else if (
    !p.cofreListo &&
    sesion.partida.aventura.cofre &&
    cercaDe(sesion.partida.aventura.cofre)
  ) {
    abrirReto(sesion, p, true);
  } else {
    tocar(sesion, p);
  }
}

function vaciar(sesion: SesionJuego, p: Jugador) {
  const sale = sesion.partida.tiempo >= p.wc;
  p.wc = 0;
  p.escudo = 1;
  if (!sale) {
    return;
  }
  const [u, v] = rumbos.find(([x, y]) => transitable(sesion, p, p.x + x * 55, p.y + y * 55)) || [
    0, -1,
  ];
  p.patin = {
    u,
    v,
    fin: sesion.partida.tiempo + 0.7,
  };
  if (p === sesion.partida.heroe) {
    sesion.riesgos.patin = p.patin;
  }
  sesion.eventos.emitir('salidaBano');
}

export function legendario(sesion: SesionJuego, p: Jugador) {
  if (
    sesion.partida.modo !== 'juego' ||
    p.d ||
    p.reto ||
    p.wc ||
    p.carga < 5 ||
    p.superFin ||
    policia(p)
  ) {
    return;
  }
  p.superFin = sesion.partida.tiempo + 2;
  p.carga = 0;
  sesion.eventos.emitir('prepararOnda');
}
export function empezarEvento(sesion: SesionJuego, i: number) {
  Object.assign(sesion.partida.aventura, {
    evento: i,
    fin: sesion.partida.tiempo + 7,
    proximo: sesion.partida.tiempo + 25 + sesion.azar() * 15,
  });
  if (i === 1) {
    for (const f of sesion.terreno.ventiladores) {
      f.previo = f.activo;
      f.activo = true;
    }
  }
  if (i === 3) {
    for (let j = 0; j < 3; j++) {
      const q = lugarLejano(sesion);
      if (!q) {
        break;
      }
      const intruso = {
        ...crearVecinos(sesion, [[q.x, q.y]])[0],
        tipo: 3,
        intruso: true,
      };
      sesion.entidades.identificar(intruso);
      sesion.vecinos.push(intruso);
    }
  }
  if (i === 5) {
    for (let j = 0; j < 4; j++) {
      crearCorazon(sesion);
    }
  }
}

export function finEvento(sesion: SesionJuego) {
  for (const f of sesion.terreno.ventiladores) {
    if (f.previo != null) {
      f.activo = f.previo;
      delete f.previo;
    }
    if (f.visitante?.p.intruso) {
      f.visitante = null;
    }
  }
  for (let i = sesion.vecinos.length - 1; i >= 0; i--) {
    if (sesion.vecinos[i].intruso) {
      sesion.vecinos.splice(i, 1);
    }
  }
  sesion.partida.aventura.evento = null;
}

export function actividadExtra(sesion: SesionJuego, dt: number) {
  if (
    sesion.partida.tiempo >= sesion.partida.aventura.fin &&
    sesion.partida.aventura.evento != null
  ) {
    finEvento(sesion);
  }
  if (sesion.partida.tiempo >= sesion.partida.aventura.proximo && !sesion.terreno.clima?.tipo) {
    empezarEvento(
      sesion,
      elegir(sesion, sesion.terreno.mundo?.aire ? [0, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5]),
    );
  }
  for (const p of equipo(sesion)) {
    if (p.d || p.reto) {
      if (p.d) {
        p.intocableDesde = sesion.partida.tiempo;
      }
      p.superFin = 0;
      continue;
    }
    avanceMision(sesion, p);
    if (p.wc) {
      p.carga = Math.min(5, p.carga + dt * 1.4);
      if (sesion.partida.tiempo >= p.wc) {
        vaciar(sesion, p);
      }
    }
    if (p.superFin && sesion.partida.tiempo >= p.superFin) {
      p.superFin = 0;
      p.ficha.tiros++;
      sesion.nubes.push({
        x: p.x,
        y: p.y,
        autor: p.numero,
        radio: 0,
        u: 0,
        v: 0,
        viento: 0,
        poder: 'refresco',
        legendario: true,
        vida: 0.85,
      });
      for (const v of sesion.vecinos) {
        if (v.caza && distancia(v, p) < 300 && visible(sesion, v, p)) {
          calmar(v);
        }
      }
      sesion.eventos.emitir('pum');
    }
  }
  if (
    hayPeligro(sesion, 'abuela') &&
    sesion.partida.tiempo >= sesion.partida.aventura.abuela &&
    !sesion.riesgos.jefe
  ) {
    const a = crearJefe({
      tipo: 6,
      jefe: true,
      abuela: true,
      d: 0,
      dir: -1,
      entrada: 1.8,
      alerta: 0,
      brillo: sesion.partida.tiempo,
      pasos: [],
      recalcular: 0,
      proxima: sesion.partida.tiempo + 3,
      x: 1150,
      y: 800,
    });
    if (!transitable(sesion, a, a.x, a.y)) {
      posicion(sesion, a);
    }
    sesion.entidades.identificar(a);
    sesion.vecinos.push(a);
    sesion.riesgos.jefe = a;
    sesion.partida.aventura.abuela = sesion.partida.tiempo + 16;
    sesion.partida.aventura.aviso = sesion.partida.tiempo + 2;
  }
}

export function guiar(sesion: SesionJuego, n: Nube, dt: number) {
  const destino = equipo(sesion).find((q) => q.numero === n.chancleta);
  if (!destino) {
    return;
  }
  const angulo = Math.atan2(destino.y - n.y, destino.x - n.x);
  n.giro ??= angulo;
  const giro = Math.atan2(Math.sin(angulo - n.giro), Math.cos(angulo - n.giro));
  n.giro += Math.sign(giro) * Math.min(Math.abs(giro), dt * 1.55);
  n.u = Math.cos(n.giro);
  n.v = Math.sin(n.giro);
}

export function deslizar(sesion: SesionJuego) {
  for (const p of equipo(sesion)) {
    if (p.d || p.reto || p.wc || p.nado || sesion.partida.tiempo < (p.esperaJabon || 0)) {
      continue;
    }
    const v = p.mov;
    if (
      !v ||
      !v.resto ||
      !Math.hypot(v.u, v.v) ||
      sesion.partida.tiempo - (p.orden ?? -Infinity) > ajustes.red.caducidadMovimientoMs / 1000
    )
      continue;
    p.patin = {
      u: v.u,
      v: v.v,
      fin: sesion.partida.tiempo + 0.55,
    };
    p.esperaJabon = sesion.partida.tiempo + 1.3;
    if (p === sesion.partida.heroe) {
      sesion.riesgos.patin = p.patin;
    }
  }
}
export { activo, eventos } from './actividad.ts';
export { tareas };
