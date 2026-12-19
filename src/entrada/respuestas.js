import { sesion, partida, controlesLocales, enlace } from '../interfaz/sesion.js';
import { enviar } from '../red/canal.js';
import { resolver, solucion } from '../juego/retos.js';

export function contestar(evento) {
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
    if (enlace.invitado) {
      enviar({
        resultado: Number(controlesLocales.respuesta),
      });
    } else {
      resolver(sesion, partida.heroe, Number(controlesLocales.respuesta));
    }
    if (partida.heroe.reto) {
      const q = partida.heroe.reto;
      controlesLocales.errorReto =
        Number(controlesLocales.respuesta) === solucion(q) ? '' : 'Inténtalo otra vez';
    }
    controlesLocales.respuesta = '';
  }
}
