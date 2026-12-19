import type { Plano, Clima } from '../motor/estado.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Genera el plano de cada escenario a partir de una semilla compartida. */

import { ajustes } from '../base/parametros.ts';
import { catalogoBase } from '../motor/catalogo.ts';
import { arboles } from './lago.ts';
import { girarViento } from './clima.ts';

// El anfitrión baraja los destinos. La semilla basta para reconstruir el plano en cada navegador.
const { destinos } = catalogoBase;
const ultimaSala = catalogoBase.niveles.length - 1;
const campistas = [
  [370, 280],
  [868, 194],
  [1368, 416],
  [103, 586],
  [637, 820],
  [1140, 798],
];

export function generarMundo({ tema, semilla }: Plano, temas = destinos) {
  const d = temas[tema];
  const objetos: import('../motor/estado.ts').Mundo['objetos'] = [];
  let z = semilla;
  const azar = () => (z = (Math.imul(1664525, z) + 1013904223) >>> 0) / 4294967296;
  if (tema === 'parque') {
    return {
      ...d,
      tema,
      objetos: arboles.map(([x, y, w, h]): [number, number, number, number, string] => [
        x,
        y,
        w,
        h,
        'arbol',
      ]),
    };
  }
  if (!d.piezas?.length) throw Error('Destino sin piezas');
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

export function montarPlano(sesion: SesionJuego, p: Plano | null) {
  sesion.terreno.plano = p;
  sesion.terreno.mundo = p ? generarMundo(p, sesion.catalogo.destinos) : null;
  sesion.terreno.decorado = sesion.terreno.fondoLago = null;
}

// El laboratorio y la campaña estrenan su propio estado al cargar un escenario.
export function crearClima(): Clima {
  return {
    reloj: 0,
    inicio: 0,
    fin: 0,
    mitad: 0,
    u: 0,
    v: 0,
    fuerza: 0,
    lanzar: 0,
    proximoRayo: 0,
    arranque: false,
    atrapados: [],
    sacudidas: [],
    foco: { x: 0, y: 0 },
    rayo: null,
    proximo: 7,
    proximoGiro: ajustes.clima.segundosGiro,
    ciclo: 0,
    volando: [],
    quitados: [],
    crecida: 0,
  };
}

export function prepararMundo(sesion: SesionJuego, n: number, reintento: boolean) {
  const nivel = sesion.catalogo.niveles[n];
  if (!n) {
    sesion.terreno.itinerario = [];
  }
  if (!sesion.terreno.itinerario.length && nivel.generador === 'sorteo') {
    sesion.terreno.itinerario = [...sesion.catalogo.sorteo];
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
      nivel.generador === 'fijo'
        ? null
        : {
            tema:
              nivel.tema ??
              sesion.terreno.itinerario[
                sesion.catalogo.niveles.slice(0, n).filter((q) => q.generador === 'sorteo').length
              ],
            semilla: Math.floor(sesion.azar() * 4294967296),
          },
    );
  } else {
    montarPlano(sesion, sesion.terreno.plano);
  }
  sesion.terreno.clima = sesion.terreno.mundo ? crearClima() : null;
  if (sesion.terreno.mundo?.aire) {
    girarViento(sesion);
  }
}
export { ultimaSala, destinos, campistas };
