import type { Comando } from './comandos.ts';

type Jugador = {
  d?: number;
  recuperando?: boolean;
  wc?: number;
  reto?: { cofre?: boolean } | null;
};
export type EstadoJugador = 'activo' | 'bano' | 'cofre' | 'carcel' | 'caido' | 'recuperando';

// Los campos ya replicados son la fuente de verdad. El escudo, el clima y los poderes se superponen.
export function estadoJugador(p: Jugador): EstadoJugador {
  if (p.recuperando) return 'recuperando';
  if (p.d) return 'caido';
  if (p.reto) return p.reto.cofre ? 'cofre' : 'carcel';
  return p.wc ? 'bano' : 'activo';
}

const transiciones: Record<EstadoJugador, EstadoJugador[]> = {
  activo: ['bano', 'cofre', 'carcel', 'caido'],
  caido: ['recuperando', 'activo'],
  recuperando: ['activo'],
  bano: ['activo'],
  cofre: ['activo'],
  carcel: ['activo'],
};

export function admiteTransicion(p: Jugador, destino: EstadoJugador) {
  return transiciones[estadoJugador(p)].includes(destino);
}

export function admiteComando(p: Jugador, tipo: Comando['tipo'], modo: string) {
  const estado = estadoJugador(p);
  if (tipo === 'mover') return estado === 'activo' && ['juego', 'puerta', 'mini'].includes(modo);
  if (modo !== 'juego') return false;
  if (tipo === 'responder') return estado === 'carcel' || estado === 'cofre';
  return estado === 'activo' || (estado === 'bano' && tipo === 'interactuar');
}
