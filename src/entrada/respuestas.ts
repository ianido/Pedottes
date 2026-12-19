import { partida, controlesLocales } from '../interfaz/sesion.ts';
import { mandar } from './comandos.ts';
import { solucion } from '../juego/retos.ts';

export function contestar(
  evento: Pick<KeyboardEvent, 'key' | 'preventDefault'> & { repeat?: boolean },
) {
  evento.preventDefault();
  if (evento.repeat) {
    return;
  }
  if (/^\d$/.test(evento.key) && controlesLocales.respuesta.length < 4) {
    controlesLocales.respuesta += evento.key;
    controlesLocales.errorReto = '';
  }
  if (evento.key === 'Backspace') {
    controlesLocales.respuesta = controlesLocales.respuesta.slice(0, -1);
  }
  if (evento.key === 'Enter' && controlesLocales.respuesta) {
    mandar({ tipo: 'responder', respuesta: Number(controlesLocales.respuesta) });
    if (partida.heroe.reto) {
      const q = partida.heroe.reto;
      controlesLocales.errorReto =
        Number(controlesLocales.respuesta) === solucion(q) ? '' : 'Inténtalo otra vez';
    }
    controlesLocales.respuesta = '';
  }
}
