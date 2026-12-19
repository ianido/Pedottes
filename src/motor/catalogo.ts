import nivelesBase from '../../config/niveles.json';
import comidasBase from '../../config/habilidades.json';
import destinosBase from '../../config/destinos.json';

interface Habilidad {
  nombre: string;
  efecto: string;
  color: string;
  angulos?: number[];
  factorVelocidad?: number;
  area?: 'gigante' | 'onda';
  segundosHielo?: number;
  segundosRecarga?: number;
  segundosVuelo?: number;
  rebotes?: number;
}
interface Destino {
  nombre: string;
  riesgos: string[];
  suelo?: string;
  acento?: string;
  piezas?: string[];
  aire?: boolean;
  agua?: boolean;
  carga?: string[];
}
type Nivel = {
  id: string;
  objetivo: string;
  meta: number;
  generador: string;
  peligros: string[];
  tema?: string;
  plano?: number;
  intermedio?: string;
};
interface Extensiones {
  niveles?: Nivel[];
  habilidades?: Record<string, Habilidad>;
  destinos?: Record<string, Destino>;
}

/** Las extensiones pertenecen a la sesión que las solicita. Los datos base permanecen intactos. */
export function crearCatalogo(extra: Extensiones = {}) {
  const niveles: Nivel[] = [...nivelesBase, ...(extra.niveles ?? [])];
  const habilidades: Record<string, Habilidad> = {
    ...(comidasBase as Record<string, Habilidad>),
    ...extra.habilidades,
  };
  const destinos: Record<string, Destino> = { ...destinosBase, ...extra.destinos };
  const fijos = new Set(niveles.map((n) => n.tema));
  const sorteo = Object.keys(destinos).filter((k) => !fijos.has(k));
  return { niveles, habilidades, destinos, sorteo, menu: Object.keys(habilidades) };
}
export type Catalogo = ReturnType<typeof crearCatalogo>;
export const catalogoBase = crearCatalogo();

type Mundo = { catalogo: Catalogo; partida: { sala: number } };
export function nivelActual(s: Mundo) {
  return s.catalogo.niveles[s.partida.sala];
}
export function hayPeligro(s: Mundo, tipo: string) {
  return nivelActual(s).peligros.includes(tipo);
}
export function habilidad(s: Mundo, tipo?: string | null) {
  return tipo ? s.catalogo.habilidades[tipo] : undefined;
}
