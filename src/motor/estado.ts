/** Estado de la sesión local. Se preservan las claves del protocolo al serializar. */
import { datos } from '../base/parametros.ts';
import { nuevaFicha } from '../juego/estadisticas.ts';
import type { Jugador, Posicion, Vecino, Cocodrilo, Nube } from './entidades.ts';
export function crearJugador(numero: number, nombre: string, perfil: number): Jugador {
  return {
    numero,
    nombre,
    perfil,
    x: 245,
    y: 499,
    dir: 1,
    d: 0,
    escudo: 0,
    vidas: 0,
    recuperando: false,
    tantos: 0,
    aciertos: 0,
    reto: null,
    nado: 0,
    mordisco: 0,
    traje: 0,
    ficha: nuevaFicha(),
    poder: null,
    espera: 0,
    tantosMini: 0,
    wc: 0,
    carga: 0,
    cofreListo: false,
    curso: 'cuentas',
    superFin: 0,
    intocableDesde: 0,
    mision: 0,
    hecha: false,
    racha: 0,
    aciertoPrevio: 0,
  };
}
export interface Plano {
  tema: string;
  semilla: number;
}
export interface Ventilador extends Posicion {
  activo: boolean;
  dir: number;
  angulo: number;
  largo: number;
  previo?: boolean | null;
  visitante: { p: Vecino; camino: Posicion[] } | null;
}
export interface Minijuego extends Posicion {
  tipo: number;
  fin: number;
  cambio: number;
  portador: number;
  pase: number;
  ganadores?: number[];
  ultimoCentro?: Posicion & { hasta: number };
  vx?: number;
  vy?: number;
  ux?: number;
  uy?: number;
  decidir?: number;
  salto?: number;
}
export interface Aventura {
  wc?: Posicion;
  cofre?: Posicion;
  fiestero?: boolean;
  proximo: number;
  abuela: number;
  evento?: number | null;
  fin: number;
  golpe?: number;
  aviso?: number;
  mini?: Minijuego;
}
export type Explosion = import('./eventos.ts').Notificaciones['jefeDerrotado'][0];
export interface Mundo {
  suelo?: string;
  acento?: string;
  carga?: string[];
  tema: string;
  nombre: string;
  aire?: boolean;
  agua?: boolean;
  lago?: Posicion & { rx: number; ry: number };
  salida?: number;
  riesgos: string[];
  objetos: [number, number, number, number, string][];
}
export interface Clima {
  reloj: number;
  crecida: number;
  tipo?: string | null;
  inicio: number;
  fin: number;
  mitad: number;
  quitados: number[];
  volando: (Posicion & { tipo: string; sale: number })[];
  u: number;
  v: number;
  direccion?: number;
  fuerza: number;
  ciclo: number;
  proximo: number;
  proximoGiro: number;
  lanzar: number;
  proximoRayo: number;
  arranque: boolean;
  atrapados: number[];
  sacudidas: number[];
  foco: Posicion;
  rayo: (Posicion & { cae: number; cayo?: boolean }) | null;
}

/** Reloj en segundos y progreso. El modo distingue inicio, juego, puerta, mini y los resultados. */
export class EstadoPartida {
  tiempo = 0;
  puntos = 0;
  recarga = 0;
  sala = 0;
  impactos = 0;
  caidas = 0;
  modo = 'juego';
  inicioConfeti = -10;
  competitivo = false;
  restante = 0;
  baseSala = 0;
  inicioResumen = 0;
  aventura: Aventura = { proximo: Infinity, abuela: Infinity, fin: 0 };
  heroe = crearJugador(1, '', 0);
  perfil = 0;
  jugador = '';
}

/** Geometría del mundo activo. Las imágenes en caché solo existen en el cliente. */
export class EstadoTerreno {
  muebles = datos.muebles.map((rectangulo) => rectangulo.slice());
  ventiladores: Ventilador[] = [];
  mundo: Mundo | null = null;
  plano: { tema: string; semilla: number } | null = null;
  clima: Clima | null = null;
  cocodrilos: Cocodrilo[] = [];
  itinerario: string[] = [];
  fondoFijo: { sala: number; lienzo: HTMLCanvasElement } | null = null;
  decorado: HTMLCanvasElement | null = null;
  fondoLago: HTMLCanvasElement | null | undefined;
  proximaAgua = 0;
  sonabaAgua = false;
}

/** Peligros y avisos activos en la sala. El anfitrión controla sus plazos. */
export class EstadoRiesgos {
  charco:
    | (Posicion & { p: Vecino; edad: number; radio: number; afectados?: number[]; tocado: boolean })
    | null = null;
  proximoCharco = Infinity;
  jefe: Vecino | null = null;
  personas = 0;
  pendientes = 0;
  anuncio = 0;
  rastro: {
    tiles: Posicion[];
    fin: number;
    encima: boolean;
    pisadas?: Record<number, boolean>;
  } | null = null;
  patin: { u: number; v: number; fin: number } | null = null;
  siguienteRastro = Infinity;
  hipo: { p: Vecino; fin: number; sono: boolean } | null = null;
  proximoHipo = Infinity;
  turno = 0;
  ola = 0;
  proximaPatrulla = Infinity;
  proximoTiro = Infinity;
  proximaPelea = Infinity;
}

// El protocolo exige mensajes JSON fiables y ordenados durante cada tramo conectado.
export interface Transporte {
  /** Tamaño del último mensaje de aplicación para transportes que ya tienen los bytes. */
  readonly tamanoMensaje?: { entrada: number; salida: number };
  readonly abierto: boolean;
  readonly pendientes: number;
  enviar(mensaje: unknown): boolean;
  /** Transporte que puede reutilizar los campos comunes de una publicación. */
  enviarEstado?(comun: object, personal: object): boolean;
  alRecibir(accion: (mensaje: unknown) => void): () => void;
  alCerrar(accion: () => void): () => void;
  alReanudar(accion: () => void): () => void;
  cerrar(): void;
}

/** Campos que el anfitrión comparte con cada réplica del juego. */
export type Instantanea = Pick<
  EstadoPartida,
  | 'aventura'
  | 'inicioResumen'
  | 'competitivo'
  | 'restante'
  | 'sala'
  | 'caidas'
  | 'impactos'
  | 'puntos'
  | 'modo'
> &
  Pick<EstadoTerreno, 'plano' | 'clima' | 'cocodrilos' | 'ventiladores'> &
  Pick<EstadoPremios, 'corazones' | 'botines' | 'explosiones' | 'estallidos'> &
  Pick<
    EstadoRiesgos,
    'personas' | 'pendientes' | 'anuncio' | 'ola' | 'charco' | 'hipo' | 'rastro'
  > & { t: number; fiesta: number; vecinos: Vecino[]; jugadores: Jugador[]; nubes: Nube[] };

/** Conexión PeerJS y cola local de movimientos aún no confirmados. */
export class EstadoEnlace {
  codigo = '';
  invitado = false;
  peer: { destroy(): void; open: boolean } | null = null;
  canal: Transporte | null = null;
  ultimoEnvio = 0;
  ultimoEstado = 0;
  baseRecibida: Instantanea | null = null;
  secuencia = 0;
  movimientos: { seq: number; u: number; v: number; dt: number; resto: number }[] = [];
  andando = false;
  mostrarRed = false;
}

/** Dirección normalizada, respuesta al acertijo y preferencias de asistencia. */
export class EstadoControlesLocales {
  direccionX = 0;
  direccionY = -1;
  respuesta = '';
  errorReto = '';
  asistencia = true;
}

/** Coleccionables y efectos con una vida limitada en segundos. */
export class EstadoPremios {
  explosiones: Explosion[] = [];
  secuenciaJefe = 0;
  corazones: (Posicion & { vence: number })[] = [];
  estallidos: (Posicion & { inicio: number })[] = [];
  ultimoPop = -1;
  botines: (Posicion & { tipo: string; id: number; inicio: number })[] = [];
  idComida = 0;
  saldo = 0;
  contado = 0;
}
