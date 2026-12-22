import type { Jugador, Reto } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { otorgarPoder } from '../motor/efectos.ts';
/** Preguntas educativas, cárcel y cofre. Cada jugador tiene un plazo independiente. */

import { admiteTransicion } from '../motor/estados.ts';
import { policia, posicion } from './equipo.ts';
import { transitable } from '../mundo/colisiones.ts';

import { ajustes, datos } from '../base/parametros.ts';

export function operacion(sesion: SesionJuego) {
  const min = sesion.azar() < 0.5 ? 10 : 100;
  const numero = () => min + Math.floor(sesion.azar() * 9 * min);
  const suma = sesion.azar() < 0.5;
  let primero: number;
  let segundo: number;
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
const segundosReto = ajustes.balance.segundosReto;

export function abrirReto(sesion: SesionJuego, jugador: Jugador, cofre: boolean) {
  if (!admiteTransicion(jugador, cofre ? 'cofre' : 'carcel')) return false;
  jugador.reto = {
    ...pregunta(sesion, jugador),
    cofre,
    vence: sesion.partida.tiempo + segundosReto,
  };
  sesion.limitesReto.set(jugador.reto, sesion.ahora() + segundosReto * 1000);
  jugador.mov = jugador.patin = null;
  if (jugador === sesion.partida.heroe) {
    sesion.eventos.emitir('limpiarEntrada');
    sesion.controlesLocales.respuesta = sesion.controlesLocales.errorReto = '';
    sesion.riesgos.patin = null;
  }
  return true;
}

export function encerrar(sesion: SesionJuego, p: Jugador) {
  if (p.reto || p.d || p.escudo || policia(p) || sesion.partida.modo !== 'juego') {
    return;
  }
  if (!abrirReto(sesion, p, false)) return;
  p.x = (sesion.servidor ? 1402 : 1412) + ((p.numero - 1) % 5) * 26;
  p.y = p.numero > 5 ? 158 : 198;
  sesion.eventos.emitir('captura');
}

export function cerrarReto(sesion: SesionJuego, jugador: Jugador, acierto = false) {
  const q = jugador.reto;
  if (!q) {
    return;
  }
  jugador.reto = null;
  jugador.mov = jugador.patin = null;
  if (jugador === sesion.partida.heroe) {
    sesion.eventos.emitir('limpiarEntrada');
    sesion.controlesLocales.respuesta = sesion.controlesLocales.errorReto = '';
    sesion.riesgos.patin = null;
  }
  if (q.cofre) {
    jugador.cofreListo = true;
  }
  // Otro personaje puede haber ocupado el lugar durante la pregunta.
  if (!q.cofre || !transitable(sesion, jugador, jugador.x, jugador.y)) {
    posicion(sesion, jugador);
  }
  jugador.escudo = 3;
  if (!acierto) {
    return;
  }
  jugador.ficha.preguntas = (jugador.ficha.preguntas || 0) + 1;
  if (q.cofre) {
    otorgarPoder(
      jugador,
      elegir(sesion, sesion.catalogo.menu),
      ++sesion.premios.idComida,
      datos.DuracionPoder,
      sesion.partida.tiempo,
    );
    sesion.eventos.emitir('comida');
  }
  sesion.eventos.emitir('acierto');
}

export function revisarReto(sesion: SesionJuego, jugador: Jugador) {
  const q = jugador.reto;
  if (!q) {
    return false;
  }
  const real = ((sesion.limitesReto.get(q) ?? Infinity) - sesion.ahora()) / 1000;
  if (real < q.vence - sesion.partida.tiempo - 0.1) {
    q.vence = sesion.partida.tiempo + real;
  }
  if (q.vence - sesion.partida.tiempo <= 1e-8 || real <= 0) {
    cerrarReto(sesion, jugador);
    return false;
  }
  return true;
}

export function resolver(sesion: SesionJuego, jugador: Jugador, respuesta: number) {
  if (
    sesion.partida.modo !== 'juego' ||
    !revisarReto(sesion, jugador) ||
    !jugador.reto ||
    respuesta !== solucion(jugador.reto)
  ) {
    return false;
  }
  cerrarReto(sesion, jugador, true);
  return true;
}

const temas: [string, string, string, string, number][][] = [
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
const elegir = <T>(sesion: SesionJuego, a: readonly T[]) => a[Math.floor(sesion.azar() * a.length)];

function pregunta(sesion: SesionJuego, jugador: Jugador) {
  if (jugador.curso === 'cuentas' || !jugador.curso || sesion.azar() < 0.25) {
    return operacion(sesion);
  }
  const [titulo, a, b, c, correcta] = elegir(sesion, temas[Number(jugador.curso === 'reto')]);
  return {
    titulo,
    correcta,
    opciones: [a, b, c],
  };
}
const solucion = (q: Reto) => q.correcta ?? (q.suma ? q.a + q.b : q.a - q.b);
export { segundosReto, elegir, solucion };
