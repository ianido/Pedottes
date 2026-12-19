import { sesion, partida, enlace } from '../interfaz/sesion.js';
import { codificar } from '../motor/comandos.ts';
import { ejecutarComando, prepararDisparo } from '../juego/ordenes.js';
import { sonidoDisparo } from '../juego/proyectiles.js';
import { enviar } from '../red/canal.js';

/** El anfitrión simula directamente. El invitado deja al anfitrión la decisión final. */
export function mandar(comando) {
  if (!enlace.invitado) return ejecutarComando(sesion, partida.heroe, comando);
  if (comando.tipo === 'disparar') {
    if (!prepararDisparo(sesion)) return;
    sonidoDisparo(sesion, partida.heroe);
  }
  enviar(codificar(comando));
}
