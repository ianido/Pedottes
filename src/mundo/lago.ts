import type { SesionJuego } from '../motor/sesion.ts';
/** Natación, velocidad y persecución de cocodrilos. */

import { enLago } from './agua.ts';
import { Paso } from '../base/parametros.js';
import { llueve } from './clima.js';
import { velocidadModificada } from '../motor/efectos.ts';
const excursionistas = [
  [346, 305],
  [721, 194],
  [1190, 394],
  [192, 628],
  [641, 798],
  [1350, 807],
];
const arboles = [
  [110, 208],
  [331, 204],
  [899, 192],
  [1240, 238],
  [1400, 468],
  [1232, 715],
  [485, 791],
  [157, 772],
  [353, 581],
  [110, 384],
].map(([x, y]) => [x - 30, y - 21, 60, 42]);

export { nuevoCoco, actividadLago } from '../funcionalidades/cocodrilos/comportamiento.ts';
const velocidad = (sesion: SesionJuego, p: import('../motor/entidades.ts').Jugador) =>
  velocidadModificada(
    Paso,
    enLago(sesion, p),
    llueve(sesion, p),
    p.modificadores,
    sesion.partida.tiempo,
  );
export { arboles, velocidad, excursionistas };
