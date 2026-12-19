import type { Posicion } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { cercano } from './ventiladores.ts';
import { rumbos, transitable } from './colisiones.ts';

// Hay margen alrededor de los límites jugables para comprobar los cuatro vecinos.
const PASO = 16;
const COLUMNAS = 100;
const FILAS = 64;
const SALTOS = [1, COLUMNAS, -1, -COLUMNAS];
const SIN_VISITAR = -1;
const BLOQUEADA = -2;

/**
 * Busca la ruta más corta en una cuadrícula de cuatro direcciones.
 * La memoria de trabajo dura toda la sesión. Solo el resultado contiene objetos
 * de posición, de modo que dos perseguidores pueden guardar rutas independientes.
 */
export class BuscadorRutas {
  #cola = new Uint16Array(COLUMNAS * FILAS);
  #padres = new Int16Array(COLUMNAS * FILAS);
  #origenX = 0;
  #origenY = 0;

  #x(celda: number) {
    return this.#origenX + (celda % COLUMNAS) * PASO;
  }
  #y(celda: number) {
    return this.#origenY + Math.floor(celda / COLUMNAS) * PASO;
  }

  buscar(sesion: SesionJuego, personaje: Posicion, destino: Posicion, radio: number) {
    const columna = Math.floor(personaje.x / PASO);
    const fila = Math.floor(personaje.y / PASO);
    const inicio = fila * COLUMNAS + columna;
    // Conservar las coordenadas fraccionarias al cambiar de rumbo.
    this.#origenX = personaje.x - columna * PASO;
    this.#origenY = personaje.y - fila * PASO;
    this.#padres.fill(SIN_VISITAR);
    this.#padres[inicio] = inicio;
    this.#cola[0] = inicio;
    let fin = 1;

    for (let cursor = 0; cursor < fin; cursor++) {
      const actual = this.#cola[cursor];
      const x = this.#x(actual);
      const y = this.#y(actual);
      if ((x - destino.x) ** 2 + (y - destino.y) ** 2 <= radio ** 2) {
        return this.#reconstruir(actual, inicio);
      }
      for (let rumbo = 0; rumbo < SALTOS.length; rumbo++) {
        const vecina = actual + SALTOS[rumbo];
        if (this.#padres[vecina] !== SIN_VISITAR) continue;
        const dx = rumbos[rumbo][0] * PASO;
        const dy = rumbos[rumbo][1] * PASO;
        if (!transitable(sesion, personaje, x + dx, y + dy, destino)) {
          this.#padres[vecina] = BLOQUEADA;
          continue;
        }
        // Si solo falla el punto medio, la casilla sigue siendo accesible desde otro lado.
        if (!transitable(sesion, personaje, x + dx / 2, y + dy / 2, destino)) continue;
        this.#padres[vecina] = actual;
        this.#cola[fin++] = vecina;
      }
    }
    return [];
  }

  #reconstruir(celda: number, inicio: number) {
    const camino: Posicion[] = [];
    while (celda !== inicio) {
      camino.push({ x: this.#x(celda), y: this.#y(celda) });
      celda = this.#padres[celda];
    }
    return camino;
  }
}

/** Devuelve una pila de pasos. El siguiente se consulta con at(-1) y se retira con pop(). */
export function ruta(
  sesion: SesionJuego,
  personaje: Posicion,
  destino: Posicion | null = cercano(sesion, personaje),
  radio = 62,
) {
  return destino ? sesion.buscador.buscar(sesion, personaje, destino, radio) : [];
}
