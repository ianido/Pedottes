/** Preguntas educativas, cárcel y cofre. Cada jugador tiene un plazo independiente. */
import { partida, controlesLocales, riesgos, premios, enlace, teclas } from '../base/estado.js';
import { policia, posicion } from './equipo.js';
import { tono, sonido } from '../audio/efectos.js';
import { transitable } from '../mundo/colisiones.js';
import { menu, sonidoComida } from './botines.js';
import { datos } from '../base/recursos.js';
import { enviar } from '../red/conexion.js';

export function operacion() {
  const min = Math.random() < 0.5 ? 10 : 100;
  const numero = () => min + Math.floor(Math.random() * 9 * min);
  const suma = Math.random() < 0.5;
  let primero;
  let segundo;
  do {
    primero = numero();
    segundo = numero();
  } while (
    suma ? (primero % 10) + (segundo % 10) < 10 : primero <= segundo || primero % 10 >= segundo % 10
  );
  return {
    a: primero,
    b: segundo,
    suma,
  };
}
// El anfitrión comparte el vencimiento en tiempo de juego. El reloj local
// también acota la espera cuando el navegador ralentiza la simulación.
const segundosReto = 30;
const limitesReto = new WeakMap();

export function abrirReto(jugador, cofre) {
  jugador.reto = {
    ...pregunta(jugador),
    cofre,
    vence: partida.tiempo + segundosReto,
  };
  limitesReto.set(jugador.reto, performance.now() + segundosReto * 1000);
  jugador.mov = jugador.patin = null;
  if (jugador === (partida.jugadorOriginal || partida.heroe)) {
    teclas.clear();
    controlesLocales.respuesta = controlesLocales.errorReto = '';
  }
  if (jugador === partida.heroe) {
    riesgos.patin = null;
  }
}

export function encerrar(p) {
  if (p.reto || p.d || p.escudo || policia(p) || partida.modo !== 'juego') {
    return;
  }
  abrirReto(p, false);
  p.x = 1412 + (p.numero - 1) * 26;
  p.y = 198;
  tono([400, 240, 155], 'triangle', 0.2, 0.45);
}

export function cerrarReto(jugador, acierto = false) {
  const q = jugador.reto;
  if (!q) {
    return;
  }
  jugador.reto = null;
  jugador.mov = jugador.patin = null;
  if (jugador === (partida.jugadorOriginal || partida.heroe)) {
    teclas.clear();
    controlesLocales.respuesta = controlesLocales.errorReto = '';
  }
  if (jugador === partida.heroe) {
    riesgos.patin = null;
  }
  if (q.cofre) {
    jugador.cofreListo = true;
  }
  // Otro personaje puede haber ocupado el lugar durante la pregunta.
  if (!q.cofre || !transitable(jugador, jugador.x, jugador.y)) {
    posicion(jugador);
  }
  jugador.escudo = 3;
  if (!acierto) {
    return;
  }
  jugador.ficha.preguntas = (jugador.ficha.preguntas || 0) + 1;
  if (q.cofre) {
    jugador.poder = {
      tipo: elegir(menu),
      id: ++premios.idComida,
      fin: partida.tiempo + datos.DuracionPoder,
    };
    sonidoComida();
  }
  sonido(true);
}

export function revisarReto(jugador) {
  const q = jugador.reto;
  if (!q) {
    return false;
  }
  const real = (limitesReto.get(q) - performance.now()) / 1000;
  if (real < q.vence - partida.tiempo - 0.1) {
    q.vence = partida.tiempo + real;
  }
  if (q.vence - partida.tiempo <= 1e-8 || real <= 0) {
    cerrarReto(jugador);
    return false;
  }
  return true;
}

export function resolver(jugador, respuesta) {
  if (partida.modo !== 'juego' || !revisarReto(jugador) || respuesta !== solucion(jugador.reto)) {
    return false;
  }
  cerrarReto(jugador, true);
  return true;
}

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
      resolver(partida.heroe, Number(controlesLocales.respuesta));
    }
    if (partida.heroe.reto) {
      const q = partida.heroe.reto;
      controlesLocales.errorReto =
        Number(controlesLocales.respuesta) === solucion(q) ? '' : 'Inténtalo otra vez';
    }
    controlesLocales.respuesta = '';
  }
}
const temas = [
  [
    ['¿Cuál es un mamífero?', 'Delfín', 'Tiburón', 'Rana', 1],
    ['¿Dónde está México?', 'África', 'América', 'Europa', 2],
    ['¿Qué significa «green»?', 'Rojo', 'Azul', 'Verde', 3],
    ['¿Qué sigue?  3, 6, 9…', '10', '11', '12', 3],
    ['¿Qué planeta habitamos?', 'Marte', 'Tierra', 'Venus', 2],
    ['¿Qué animal pone huevos?', 'Gallina', 'Gato', 'Vaca', 1],
  ],
  [
    ['¿Qué río pasa por París?', 'Sena', 'Támesis', 'Danubio', 1],
    ['¿Qué sigue?  2, 6, 12, 20…', '26', '28', '30', 3],
    ['¿Qué animal es un marsupial?', 'Panda', 'Koala', 'Nutria', 2],
    ['Pasado de «go» en inglés', 'Goes', 'Gone', 'Went', 3],
    ['¿Quién pintó el Guernica?', 'Picasso', 'Dalí', 'Monet', 1],
    ['¿Cuánto es 15 % de 240?', '24', '36', '48', 2],
  ],
];
const elegir = (a) => a[Math.floor(Math.random() * a.length)];

function pregunta(jugador) {
  if (jugador.curso === 'cuentas' || !jugador.curso || Math.random() < 0.25) {
    return operacion();
  }
  const [titulo, ...resto] = elegir(temas[Number(jugador.curso === 'reto')]);
  return {
    titulo,
    correcta: resto.pop(),
    opciones: resto,
  };
}
const solucion = (q) => q.correcta ?? (q.suma ? q.a + q.b : q.a - q.b);
export { segundosReto, elegir, solucion };
