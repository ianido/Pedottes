import type { Comando } from '../motor/comandos.ts';
import { sesion, partida, enlace } from '../interfaz/sesion.ts';
import { codificar } from '../motor/comandos.ts';
import { ejecutarComando, prepararDisparo } from '../juego/ordenes.ts';
import { sonidoDisparo } from '../juego/proyectiles.ts';
import { enviar } from '../red/canal.ts';

/** El anfitrión simula directamente. El invitado deja al anfitrión la decisión final. */
export function mandar(comando: Comando) {
  if (!enlace.invitado) return ejecutarComando(sesion, partida.heroe, comando);
  if (comando.tipo === 'disparar') {
    if (!prepararDisparo(sesion)) return;
    sonidoDisparo(sesion, partida.heroe);
  }
  enviar(codificar(comando));
}
