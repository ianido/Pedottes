import {
  EstadoPartida,
  EstadoTerreno,
  EstadoRiesgos,
  EstadoEnlace,
  EstadoControlesLocales,
  EstadoPremios,
} from '../base/estado.js';
import { BuscadorRutas } from '../mundo/rutas.js';
import { catalogoBase, type Catalogo } from './catalogo.ts';
import { Eventos } from './eventos.ts';

export interface Entrada {
  orientar(): number | undefined;
  procesarDisparo(): void;
  preferencias(): { traje: number; curso: string };
  fiesta(): boolean;
}

export interface OpcionesSesion {
  catalogo?: Catalogo;
  azar?: () => number;
  ahora?: () => number;
  entrada?: Entrada;
}

export type Posicion = { x: number; y: number };
type Muestra = { t: number; cuerpos: Map<object, Posicion> };

/** Una instancia por mundo. El reloj real se usa solo para el límite de las preguntas.
 * Los adaptadores y pruebas pueden inyectar sus propias entradas y fuentes de tiempo. */
export class SesionJuego {
  readonly catalogo: Catalogo;
  readonly partida = new EstadoPartida();
  readonly terreno = new EstadoTerreno();
  readonly riesgos = new EstadoRiesgos();
  readonly enlace = new EstadoEnlace();
  readonly controlesLocales = new EstadoControlesLocales();
  readonly premios = new EstadoPremios();

  readonly nubes: Posicion[] = [];
  readonly vecinos: Posicion[] = [];
  readonly extras: Posicion[] = [];
  readonly historial: Muestra[] = [];
  readonly limitesReto = new WeakMap<object, number>();
  readonly alcanzados = new WeakMap<object, WeakSet<object>>();
  readonly buscador = new BuscadorRutas();
  readonly eventos = new Eventos();
  readonly azar: () => number;
  readonly ahora: () => number;
  entrada: Entrada;
  constructor(opciones: OpcionesSesion = {}) {
    this.catalogo = opciones.catalogo ?? catalogoBase;
    this.azar = opciones.azar ?? (() => Math.random());
    this.ahora = opciones.ahora ?? (() => performance.now());
    this.entrada = opciones.entrada ?? {
      orientar: () => undefined,
      procesarDisparo: () => {},
      preferencias: () => ({ traje: 0, curso: 'cuentas' }),
      fiesta: () => false,
    };
  }
}
