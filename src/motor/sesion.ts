import {
  EstadoPartida,
  EstadoTerreno,
  EstadoRiesgos,
  EstadoEnlace,
  EstadoControlesLocales,
  EstadoPremios,
} from './estado.ts';
import { BuscadorRutas } from '../mundo/rutas.ts';
import { catalogoBase, type Catalogo } from './catalogo.ts';
import { ajustes } from '../base/parametros.ts';
import { Eventos } from './eventos.ts';

export interface Entrada {
  orientar(): number | undefined;
  procesarDisparo(): void;
  preferencias(): { traje: number; curso: string };
  fiesta(): boolean;
}

export const capacidadPiloto = 10;
export interface OpcionesSesion {
  servidor?: boolean;
  catalogo?: Catalogo;
  azar?: () => number;
  ahora?: () => number;
  entrada?: Entrada;
}

import {
  RegistroEntidades,
  type Jugador,
  type Nube,
  type Posicion,
  type Vecino,
} from './entidades.ts';
export type { Posicion } from './entidades.ts';
type Muestra = { t: number; cuerpos: Map<object, Posicion> };

/** Una instancia por mundo. El reloj real se usa solo para el límite de las preguntas.
 * Los adaptadores y pruebas pueden inyectar sus propias entradas y fuentes de tiempo. */
export class SesionJuego {
  readonly capacidad: number;
  readonly servidor: boolean;
  readonly catalogo: Catalogo;
  readonly partida = new EstadoPartida();
  readonly terreno = new EstadoTerreno();
  readonly riesgos = new EstadoRiesgos();
  readonly enlace = new EstadoEnlace();
  readonly controlesLocales = new EstadoControlesLocales();
  readonly premios = new EstadoPremios();

  readonly entidades = new RegistroEntidades();
  readonly nubes: Nube[] = [];
  readonly vecinos: Vecino[] = [];
  readonly extras: Jugador[] = [];
  readonly historial: Muestra[] = [];
  readonly limitesReto = new WeakMap<object, number>();
  readonly alcanzados = new WeakMap<object, WeakSet<object>>();
  readonly buscador = new BuscadorRutas();
  readonly eventos = new Eventos();
  readonly azar: () => number;
  readonly ahora: () => number;
  entrada: Entrada;
  constructor(opciones: OpcionesSesion = {}) {
    this.servidor = opciones.servidor ?? false;
    this.capacidad = this.servidor ? capacidadPiloto : ajustes.participantes.maximo;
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
