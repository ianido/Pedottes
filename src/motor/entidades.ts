import definiciones from '../../config/entidades.json';
import type { Efecto } from './efectos.ts';
export type Posicion = { x: number; y: number };
export interface Cuerpo extends Posicion {
  idEntidad?: number;
  d: number;
  dir: number;
}
export interface Salud {
  vidas: number;
  escudo: number;
  recuperando: boolean;
  causante?: number | null;
}
export interface Inventario {
  poder: Efecto | null;
  modificadores?: Efecto[];
}
export type Movimiento = { u: number; v: number; resto?: number };
export type Pregunta =
  | { a: number; b: number; suma: boolean; titulo?: never; correcta?: never; opciones?: never }
  | { titulo: string; correcta: number; opciones: string[]; a?: never; b?: never; suma?: never };
export type Reto = Pregunta & { cofre: boolean; vence: number };
export interface Jugador extends Cuerpo, Salud, Inventario {
  numero: number;
  perfil: number;
  nombre: string;
  tantos: number;
  aciertos: number;
  espera: number;
  wc: number;
  patin?: (Movimiento & { fin: number }) | null;
  mov?: Movimiento | null;
  orden?: number;
  seq?: number;
  ultimoToque?: number;
  aparicion?: (Posicion & { inicio: number }) | null;
  donacion?: { inicio: number; deltaVida: number } | null;
  hielo?: number;
  reto: Reto | null;
  carga: number;
  cofreListo: boolean;
  curso: string;
  superFin: number;
  intocableDesde: number;
  mision: number;
  hecha: boolean;
  racha: number;
  aciertoPrevio: number;
  abducido?: number;
  duracion?: number;
  esperaJabon?: number;
  quemado?: number;
  tantosMini: number;
  nado: number;
  mordisco: number;
  traje: number;
  ficha: ReturnType<typeof import('../juego/estadisticas.ts').nuevaFicha>;
}
export interface Nube extends Posicion {
  u: number;
  v: number;
  vida: number;
  viento: number;
  vertical?: number;
  vientoUsado?: boolean;
  legendario?: boolean;
  chancleta?: number;
  turno?: number;
  traje?: number;
  rebotes?: number;
  giro?: number;
  acerto?: boolean;
  rival?: boolean;
  autor?: number;
  poder?: string;
  adelanto?: number;
  radio?: number;
  estrella?: boolean;
}
export interface Capacidades {
  persecucion?: { velocidad: number; radioDeteccion?: number };
  natacion?: number;
  captura?: string;
  mordida?: { impactos: number };
  disparo?: boolean;
}
export interface Vecino extends Cuerpo {
  tipo: number;
  abuela?: boolean;
  busca?: number | null;
  frase?: string;
  hasta?: number;
  grunir?: number;
  historia?: Posicion[];
  intruso?: boolean;
  lanza?: boolean;
  proxima?: number;
  recarga?: number;
  sonidoPelea?: 'gatos' | 'perros' | 'mixta' | null;
  jefe?: boolean;
  aerosol?: number;
  hielo?: number;
  agente?: boolean;
  patines?: boolean;
  entrada: number;
  rumbo: number;
  cambio: number;
  caza: boolean;
  enojo: boolean;
  objetivo: Nube | null;
  alerta: number;
  recalcular: number;
  pasos: Posicion[];
  mordida: number;
  toques: number;
  aviso: number;
  pelea: number;
  mira: number;
  brillo: number;
  componentes?: Capacidades;
}
export interface Cocodrilo extends Posicion {
  objetivo: number;
  angulo: number;
  inicio: number;
}

export function componer(...clases: (keyof typeof definiciones)[]): Capacidades {
  const resultado: Capacidades = {};
  for (const clase of clases) Object.assign(resultado, definiciones[clase]);
  return structuredClone(resultado);
}
// Durante la transición los actores antiguos pueden cambiar de tipo al preparar la sala.
export function capacidades(p: Vecino): Capacidades {
  if (p.componentes) return p.componentes;
  if (p.patines) return definiciones.patinador;
  if (p.agente) return definiciones.policia;
  if (p.jefe) return definiciones.jefe;
  return p.tipo === 3 || p.tipo === 4 ? definiciones.mascota : definiciones.vecino;
}
export class RegistroEntidades {
  private siguiente = 0;
  identificar<T extends Cuerpo>(actor: T) {
    return (actor.idEntidad ??= ++this.siguiente);
  }
  *con(actores: Iterable<Vecino>, componente: keyof Capacidades) {
    for (const actor of actores) if (capacidades(actor)[componente]) yield actor;
  }
}
