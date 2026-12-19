/** Misiones, uso de objetos interactivos y eventos de la sala. */
import { policia, equipo, vecinos, crearVecinos, posicion } from './equipo.js';
import {
  enlace,
  partida,
  premios,
  interfazLocal,
  terreno,
  riesgos,
  controlesLocales,
  nubes,
} from '../base/estado.js';
import { trajes, preferencias } from './vestuario.js';
import { elegir, abrirReto } from './retos.js';
import { libre, distancia, visible, transitable, rumbos } from '../mundo/colisiones.js';
import { dentroAgua } from '../mundo/lago.js';
import { elemento } from '../base/pantalla.js';
import { precision } from './resumen.js';
import { cerca, tocar } from '../mundo/ventiladores.js';
import { tono, sonido, reaccion } from '../audio/efectos.js';
import { lugarLejano, crearCorazon } from './vidas.js';
import { calmar } from './vecinos.js';
import { perseguir } from './jefes.js';
import { orientar } from '../entrada/escritorio.js';
const tareas = [
  '3 personas',
  '2 mascotas',
  '30 s sin caer',
  '3 tiros con acierto',
  '1 impacto con viento',
  '1 rescate',
  '2 capturas',
];

export function prepararMision(jugador, o) {
  const opciones = policia(jugador) ? [2, 6] : [0, 1, 2, 3, 4];
  if (enlace.codigo && !partida.competitivo) {
    opciones.push(5);
  }
  Object.assign(jugador, {
    curso: ['mixto', 'reto'].includes(o.curso) ? o.curso : 'cuentas',
    traje: Number.isInteger(o.traje) && trajes[o.traje] ? o.traje : 0,
    mision: elegir(opciones),
    carga: 0,
    wc: 0,
    superFin: 0,
    intocableDesde: partida.tiempo,
    hecha: false,
    racha: 0,
    aciertoPrevio: 0,
    cofreListo: false,
  });
}

export function nuevaAventura() {
  premios.contado = 0;
  interfazLocal.anunciado = '';
  for (const p of equipo()) {
    prepararMision(p, p === partida.heroe ? preferencias() : p);
  }
  const sitio = (otro) => {
    const libres = [];
    for (let x = 135; x < 1350; x += 110) {
      for (let y = 202; y < 850; y += 103) {
        const q = {
          x,
          y,
        };
        if (
          libre(x, y, 47) &&
          (!terreno.mundo?.agua || !dentroAgua(x, y, 115)) &&
          (!otro || distancia(q, otro) > 390) &&
          equipo().every((p) => distancia(p, q) > 145) &&
          terreno.ventiladores.every((f) => distancia(f, q) > 160)
        ) {
          libres.push(q);
        }
      }
    }
    return elegir(libres);
  };
  const wc = sitio();
  partida.aventura = {
    wc,
    cofre: sitio(wc),
    fiestero: elemento('fiestero')?.value === 'si',
    proximo: partida.tiempo + 25 + Math.random() * 15,
    abuela: partida.tiempo + 5,
  };
}

export function avanceMision(p, n) {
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
      partida.tiempo - p.intocableDesde >= 30,
      p.racha >= 3,
      f.viento,
      f.rescates,
      f.capturas >= 2,
    ][p.mision]
  ) {
    p.hecha = true;
  }
}

export function medalla(p) {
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

export function ocupar(p) {
  if (partida.modo !== 'juego' || p.d || p.reto) {
    return;
  }
  if (p.wc) {
    vaciar(p);
    return;
  }
  if (terreno.ventiladores.length && cerca(p)) {
    return tocar(p);
  }
  const cercaDe = (q) => q && distancia(q, p) < 75 && visible(p, q);
  if (cercaDe(partida.aventura.wc)) {
    const dentro = equipo().find((q) => q.wc);
    if (dentro) {
      partida.aventura.golpe = partida.tiempo + 0.7;
      tono([180, 120], 'square', 0.08, 0.16);
      return;
    }
    if (!transitable(p, partida.aventura.wc.x, partida.aventura.wc.y)) {
      partida.aventura.golpe = partida.tiempo + 0.7;
      return;
    }
    Object.assign(p, partida.aventura.wc, {
      wc: partida.tiempo + 5,
      escudo: 5.1,
      mov: null,
      patin: null,
      superFin: 0,
    });
    if (p === partida.heroe) {
      riesgos.patin = null;
    }
  } else if (!p.cofreListo && cercaDe(partida.aventura.cofre)) {
    abrirReto(p, true);
  } else {
    tocar(p);
  }
}

function vaciar(p) {
  const sale = partida.tiempo >= p.wc;
  p.wc = 0;
  p.escudo = 1;
  if (!sale) {
    return;
  }
  const [u, v] = rumbos.find(([x, y]) => transitable(p, p.x + x * 55, p.y + y * 55)) || [0, -1];
  p.patin = {
    u,
    v,
    fin: partida.tiempo + 0.7,
  };
  if (p === partida.heroe) {
    riesgos.patin = p.patin;
  }
  tono([620, 190, 340, 90], 'sine', 0.19, 0.48);
}

export function legendario(p) {
  if (
    partida.modo !== 'juego' ||
    p.d ||
    p.reto ||
    p.wc ||
    p.carga < 5 ||
    p.superFin ||
    policia(p)
  ) {
    return;
  }
  p.superFin = partida.tiempo + 2;
  p.carga = 0;
  tono([120, 260, 420], 'triangle', 0.15, 0.7);
}
const eventos = [
  'Apagón',
  'Ventiladores a tope',
  'Suelo enjabonado',
  'Invasión de gatos',
  'Gravedad cero',
  'Lluvia de corazones',
];
const activo = (i) =>
  partida.modo === 'juego' &&
  partida.aventura.evento === i &&
  partida.tiempo < partida.aventura.fin;

export function empezarEvento(i) {
  Object.assign(partida.aventura, {
    evento: i,
    fin: partida.tiempo + 7,
    proximo: partida.tiempo + 25 + Math.random() * 15,
  });
  if (i === 1) {
    for (const f of terreno.ventiladores) {
      f.previo = f.activo;
      f.activo = true;
    }
  }
  if (i === 3) {
    for (let j = 0; j < 3; j++) {
      const q = lugarLejano();
      if (!q) {
        break;
      }
      vecinos.push({
        ...crearVecinos([[q.x, q.y]])[0],
        tipo: 3,
        intruso: true,
      });
    }
  }
  if (i === 5) {
    for (let j = 0; j < 4; j++) {
      crearCorazon();
    }
  }
}

export function finEvento() {
  for (const f of terreno.ventiladores) {
    if (f.previo != null) {
      f.activo = f.previo;
      delete f.previo;
    }
    if (f.visitante?.p.intruso) {
      f.visitante = null;
    }
  }
  for (let i = vecinos.length - 1; i >= 0; i--) {
    if (vecinos[i].intruso) {
      vecinos.splice(i, 1);
    }
  }
  partida.aventura.evento = null;
}

export function actividadExtra(dt) {
  if (partida.tiempo >= partida.aventura.fin && partida.aventura.evento != null) {
    finEvento();
  }
  if (partida.tiempo >= partida.aventura.proximo && !terreno.clima?.tipo) {
    empezarEvento(elegir(terreno.mundo?.aire ? [0, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5]));
  }
  for (const p of equipo()) {
    if (p.d || p.reto) {
      if (p.d) {
        p.intocableDesde = partida.tiempo;
      }
      p.superFin = 0;
      continue;
    }
    avanceMision(p);
    if (p.wc) {
      p.carga = Math.min(5, p.carga + dt * 1.4);
      if (partida.tiempo >= p.wc) {
        vaciar(p);
      }
    }
    if (p.superFin && partida.tiempo >= p.superFin) {
      p.superFin = 0;
      p.ficha.tiros++;
      nubes.push({
        x: p.x,
        y: p.y,
        autor: p.numero,
        radio: 0,
        poder: 'refresco',
        legendario: true,
        vida: 0.85,
      });
      for (const v of vecinos) {
        if (v.caza && distancia(v, p) < 300 && visible(v, p)) {
          calmar(v);
        }
      }
      sonido(false);
    }
  }
  if (partida.sala === 5 && partida.tiempo >= partida.aventura.abuela && !riesgos.jefe) {
    const a = {
      tipo: 6,
      jefe: true,
      abuela: true,
      d: 0,
      dir: -1,
      entrada: 1.8,
      alerta: 0,
      brillo: partida.tiempo,
      pasos: [],
      recalcular: 0,
      proxima: partida.tiempo + 3,
      x: 1150,
      y: 800,
    };
    if (!transitable(a, a.x, a.y)) {
      posicion(a);
    }
    vecinos.push(a);
    riesgos.jefe = a;
    partida.aventura.abuela = partida.tiempo + 16;
    partida.aventura.aviso = partida.tiempo + 2;
  }
}

export function abuela(p, dt) {
  if (partida.tiempo >= p.proxima) {
    p.proxima = partida.tiempo + 4.5;
    p.aerosol = partida.tiempo + 1.2;
    nubes.push({
      x: p.x,
      y: p.y,
      u: 0,
      v: 0,
      vida: 3,
      viento: 0,
      rival: true,
      chancleta: partida.heroe.numero,
    });
    reaccion(p, 2);
  }
  if (partida.heroe.nado) {
    return;
  }
  perseguir(p, dt);
}

export function guiar(n, dt) {
  const destino = equipo().find((q) => q.numero === n.chancleta);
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

export function deslizar() {
  for (const p of equipo()) {
    if (p.d || p.reto || p.wc || p.nado || partida.tiempo < (p.esperaJabon || 0)) {
      continue;
    }
    const v =
      p === partida.heroe
        ? orientar()
          ? {
              u: controlesLocales.direccionX,
              v: controlesLocales.direccionY,
            }
          : null
        : p.mov;
    if (!v || !Math.hypot(v.u, v.v) || (p !== partida.heroe && partida.tiempo - p.orden > 0.3)) {
      continue;
    }
    p.patin = {
      u: v.u,
      v: v.v,
      fin: partida.tiempo + 0.55,
    };
    p.esperaJabon = partida.tiempo + 1.3;
    if (p === partida.heroe) {
      riesgos.patin = p.patin;
    }
  }
}
export { activo, eventos, tareas };
