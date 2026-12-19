/** Estado de la sesión local. Se preservan las claves del protocolo al serializar. */
import { datos } from '../base/parametros.js';
import { nuevaFicha } from '../juego/estadisticas.ts';
import type { Jugador, Posicion, Vecino, Cocodrilo } from './entidades.ts';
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
  };
}
export interface Mundo {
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
  tipo?: string;
  inicio: number;
  fin: number;
  mitad: number;
  quitados: number[];
  volando: (Posicion & { tipo: string })[];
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
  aventura = {};
  heroe = crearJugador(1, '', 0);
  perfil = 0;
  jugador = '';
}

/** Geometría del mundo activo. Las imágenes en caché solo existen en el cliente. */
export class EstadoTerreno {
  muebles = datos.muebles.map((rectangulo) => rectangulo.slice());
  ventiladores: (Posicion & {
    activo: boolean;
    dir: number;
    angulo: number;
    visitante: { p: Vecino } | null;
  })[] = [];
  mundo: Mundo | null = null;
  plano: { tema: string; semilla: number } | null = null;
  clima: Clima | null = null;
  cocodrilos: Cocodrilo[] = [];
  itinerario: string[] = [];
  fondoFeria = null;
  decorado = null;
  fondoLago = undefined;
  proximaAgua = 0;
  sonabaAgua = false;
}

/** Peligros y avisos activos en la sala. El anfitrión controla sus plazos. */
export class EstadoRiesgos {
  charco: { p: Vecino; edad: number } | null = null;
  proximoCharco = Infinity;
  jefe: Vecino | null = null;
  personas = 0;
  pendientes = 0;
  anuncio = 0;
  rastro = null;
  patin: { u: number; v: number; fin: number } | null = null;
  siguienteRastro = Infinity;
  hipo: { p: Vecino } | null = null;
  proximoHipo = Infinity;
  turno = 0;
  ola = 0;
  proximaPatrulla = undefined;
  proximoTiro = undefined;
  proximaPelea = undefined;
}

/** Conexión PeerJS y cola local de movimientos aún no confirmados. */
export class EstadoEnlace {
  codigo = '';
  invitado = false;
  peer = null;
  canal = null;
  ultimoEnvio = 0;
  ultimoEstado = 0;
  baseRecibida = null;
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
  explosiones: (Posicion & { id: number; inicio: number })[] = [];
  secuenciaJefe = 0;
  corazones: (Posicion & { vence: number })[] = [];
  estallidos: Posicion[] = [];
  ultimoPop = -1;
  botines: (Posicion & { tipo: string })[] = [];
  idComida = 0;
  saldo = 0;
  contado = 0;
}
