import { enlace } from '../interfaz/sesion.ts';
import { salir, salaRed } from './canal.ts';

/** El reloj de caducidad del canal sigue avanzando aunque la partida se detenga. */
export function sincronizar() {
  const ahora = performance.now();
  if (enlace.invitado && enlace.ultimoEstado && ahora - enlace.ultimoEstado > 30000)
    return salir('Se perdió la conexión.');
  if (!enlace.invitado) salaRed.publicar(ahora);
}
