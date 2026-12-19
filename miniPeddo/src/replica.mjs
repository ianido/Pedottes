// El invitado conserva una copia exacta y otra que puede mover sin esperar la red.
import { red } from './ajustes.mjs';
import { mover } from './motor.mjs';
import { reconstruir } from './fotos.mjs';

// Solo las copias remotas tienen transición. El campo "desde" del motor mide
// la antigüedad de una orden y nunca contiene coordenadas de dibujo.
const transiciones = new WeakMap();

export function visual(objeto, ahora) {
  const a = transiciones.get(objeto);
  if (!a) return objeto;
  const f = Math.min(1, Math.max(0, (ahora - a.ms) / red.interpolar));
  return { x: a.x + (objeto.x - a.x) * f, y: a.y + (objeto.y - a.y) * f };
}

export class Replica {
  base = null;
  escena = null;
  pendientes = [];

  guardar(orden) {
    this.pendientes.push({ ...orden, ms: 0 });
    if (this.pendientes.length > red.pendientes) this.pendientes.shift();
  }

  predecir(ms) {
    const m = this.pendientes.at(-1);
    if (!m) return;
    const paso = Math.min(ms, red.caducar - m.ms);
    mover(this.escena.actores[this.id], m.dir, paso);
    m.ms += paso;
  }

  /** La base reproduce la foto del anfitrión. Nunca la adelantamos a mano.
   * La escena sí puede cambiar para predecir al usuario y suavizar al resto.
   * Ejemplo: de 50 ms predichos y 30 confirmados, solo se repiten 20. */
  recibir(paquete, ahora) {
    const base = reconstruir(this.base, paquete);
    if (!base?.actores?.[paquete.yo]) return false;
    this.base = base;
    this.id = paquete.yo;
    const nueva = structuredClone(base);
    const yo = nueva.actores[this.id];
    const anterior = this.escena;

    // Si se durmió, el movimiento pendiente ya no tiene sentido.
    if (yo.dormidoHasta > nueva.t || yo.dormidoHasta !== anterior?.actores[this.id]?.dormidoHasta) {
      this.pendientes = [];
    } else {
      this.pendientes = this.pendientes.filter((m) => m.seq >= yo.seq);
      for (const m of this.pendientes) {
        const hecho = m.seq === yo.seq ? paquete.aplicado : 0;
        mover(yo, m.dir, Math.max(0, m.ms - hecho));
      }
    }
    // La animación parte de donde se veía el objeto, incluso si llegó otra foto a mitad.
    for (const grupo of ['actores', 'nubes']) {
      for (const p of Object.values(nueva[grupo])) {
        const previo = anterior?.[grupo][p.id];
        if (
          !previo ||
          p === yo ||
          p.dormidoHasta > nueva.t ||
          p.dormidoHasta !== previo.dormidoHasta
        )
          continue;
        const { x, y } = visual(previo, ahora);
        if (Math.hypot(x - p.x, y - p.y) <= red.salto) transiciones.set(p, { x, y, ms: ahora });
      }
    }

    this.escena = nueva;
    return true;
  }
}
