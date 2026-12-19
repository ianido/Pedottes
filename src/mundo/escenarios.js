/** Genera el plano de cada escenario a partir de una semilla compartida. */

import { datos } from '../base/parametros.js';
import { arboles } from './lago.js';
import { girarViento } from './clima.js';
// El anfitrión baraja los destinos. La semilla basta para reconstruir el plano en cada navegador.
const destinos = {
  parque: {
    nombre: 'PARQUE',
    aire: true,
    agua: true,
    carga: ['rama', 'banco', 'pelota'],
    riesgos: ['lluvia', 'ovni', 'ciclon'],
  },
  escuela: {
    nombre: 'ESCUELA',
    suelo: '#ffdc99',
    acento: '#328484',
    piezas: ['pupitre', 'libros', 'muro'],
    riesgos: ['sismo'],
  },
  teatro: {
    nombre: 'TEATRO',
    suelo: '#a892ca',
    acento: '#bf3961',
    piezas: ['butacas', 'caja', 'piano'],
    riesgos: ['sismo'],
  },
  bosque: {
    nombre: 'BOSQUE',
    suelo: '#82c676',
    acento: '#186859',
    aire: true,
    agua: true,
    piezas: ['pino', 'troncos', 'pino'],
    carga: ['rama', 'troncos'],
    riesgos: ['ciclon', 'lluvia', 'ovni'],
  },
  zoo: {
    nombre: 'ZOO',
    suelo: '#ffdf97',
    acento: '#ce6b36',
    aire: true,
    piezas: ['palma', 'cebra', 'caja'],
    carga: ['caja', 'pelota', 'rama'],
    riesgos: ['ovni', 'ciclon', 'lluvia', 'sismo'],
  },
  plaza: {
    nombre: 'PLAZA',
    suelo: '#a8cdde',
    acento: '#4073a6',
    aire: true,
    piezas: ['banco', 'farol', 'muro', 'caja'],
    carga: ['banco', 'caja', 'cono'],
    riesgos: ['sismo', 'lluvia', 'ciclon', 'ovni'],
  },
};
const ultimaSala = datos.Metas.length - 1;
const campistas = [
  [370, 280],
  [868, 194],
  [1368, 416],
  [103, 586],
  [637, 820],
  [1140, 798],
];

export function generarMundo({ tema, semilla }) {
  const d = destinos[tema];
  const objetos = [];
  let z = semilla;
  const azar = () => (z = (Math.imul(1664525, z) + 1013904223) >>> 0) / 4294967296;
  if (tema === 'parque') {
    return {
      ...d,
      tema,
      objetos: arboles.map((a) => [...a, 'arbol']),
    };
  }
  // Las franjas entre celdas quedan libres para caminar, incluso con cuatro jugadores.
  for (const x of [228, 490, 752, 1014, 1260]) {
    for (const y of [263, 506, 733]) {
      if (d.agua && x > 300 && x < 1150) {
        continue;
      }
      if (azar() < 0.21 && y !== 506) {
        continue;
      }
      const tipo = d.piezas[Math.floor(azar() * d.piezas.length)];
      const w = ['pino', 'farol', 'palma'].includes(tipo) ? 56 : tipo === 'caja' ? 76 : 144;
      const h = tipo === 'muro' ? 42 : tipo === 'caja' ? 76 : 60;
      objetos.push([
        Math.round(x - w / 2 + azar() * 28 - 14),
        Math.round(y - h / 2 + azar() * 34 - 17),
        w,
        h,
        tipo,
      ]);
    }
  }
  return {
    ...d,
    tema,
    objetos,
  };
}

export function montarPlano(sesion, p) {
  sesion.terreno.plano = p;
  sesion.terreno.mundo = p ? generarMundo(p) : null;
  sesion.terreno.decorado = sesion.terreno.fondoLago = null;
}

export function prepararMundo(sesion, n, reintento) {
  if (!n) {
    sesion.terreno.itinerario = [];
  }
  if (!sesion.terreno.itinerario.length && n >= 6) {
    sesion.terreno.itinerario = Object.keys(destinos).filter((k) => k !== 'parque');
    for (let i = sesion.terreno.itinerario.length - 1; i > 0; i--) {
      const j = Math.floor(sesion.azar() * (i + 1));
      [sesion.terreno.itinerario[i], sesion.terreno.itinerario[j]] = [
        sesion.terreno.itinerario[j],
        sesion.terreno.itinerario[i],
      ];
    }
  }
  if (!reintento || !sesion.terreno.plano) {
    montarPlano(
      sesion,
      n < 5
        ? null
        : {
            tema: n === 5 ? 'parque' : sesion.terreno.itinerario[n - 6],
            semilla: Math.floor(sesion.azar() * 4294967296),
          },
    );
  } else {
    montarPlano(sesion, sesion.terreno.plano);
  }
  sesion.terreno.clima = sesion.terreno.mundo
    ? {
        reloj: 0,
        proximo: 7,
        proximoGiro: 10,
        ciclo: 0,
        volando: [],
        quitados: [],
        crecida: 0,
      }
    : null;
  if (sesion.terreno.mundo?.aire) {
    girarViento(sesion);
  }
}
export { ultimaSala, destinos, campistas };
