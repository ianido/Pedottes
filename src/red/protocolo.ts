/** Mensajes del canal v11. Los datos del otro navegador llegan como unknown. */
import type { Instantanea } from '../motor/estado.ts';
export type { Instantanea };
import type { Jugador } from '../motor/entidades.ts';
import type { Suceso } from './sucesos.ts';
import { trajes } from '../juego/vestuario.ts';
import { nombreValido } from '../juego/participantes.ts';

export type Alta = Pick<Jugador, 'nombre' | 'perfil'> & {
  versionSucesos?: number;
  traje?: number;
  curso?: string;
};
export const listas = ['jugadores', 'vecinos', 'nubes', 'ventiladores'] as const;
export type Grupo = (typeof listas)[number];
export type Fila = [Grupo, number, Record<string, unknown>];
export interface Mensaje {
  entrada?: Alta;
  error?: string;
  numero?: number;
  aplicado?: number;
  estado?: Instantanea;
  delta?: Partial<Instantanea>;
  filas?: Fila[];
  versionSucesos?: number;
  sucesos?: Suceso[];
}
function objeto(dato: unknown): dato is Record<string, unknown> {
  return !!dato && typeof dato === 'object' && !Array.isArray(dato);
}
export function esAlta(o: unknown): o is Alta {
  return (
    objeto(o) &&
    nombreValido(o.nombre) &&
    typeof o.perfil === 'number' &&
    Number.isInteger(o.perfil) &&
    o.perfil >= 0 &&
    o.perfil <= 4 &&
    (o.traje === undefined ||
      (typeof o.traje === 'number' &&
        Number.isInteger(o.traje) &&
        o.traje >= 0 &&
        o.traje < trajes.length)) &&
    (o.curso === undefined || typeof o.curso === 'string') &&
    (o.versionSucesos === undefined || Number.isInteger(o.versionSucesos))
  );
}
// Comprueba el sobre. La réplica valida la sala, la identidad y el modo tras unir las diferencias.
export function esMensaje(m: unknown): m is Mensaje {
  if (!objeto(m)) return false;
  if (m.entrada !== undefined) return esAlta(m.entrada);
  if (m.error !== undefined) return typeof m.error === 'string';
  return (
    Number.isInteger(m.numero) &&
    (m.aplicado === undefined || Number.isFinite(m.aplicado)) &&
    (objeto(m.estado) || (objeto(m.delta) && Array.isArray(m.filas))) &&
    (m.sucesos === undefined || Array.isArray(m.sucesos))
  );
}
