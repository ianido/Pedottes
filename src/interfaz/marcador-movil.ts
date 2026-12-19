import { elemento } from '../base/pantalla.ts';
import { sesion, enlace, partida } from './sesion.ts';
import { equipo } from '../juego/equipo.ts';
import { tareas } from '../juego/eventos.ts';
import { meta, tiempo } from '../juego/salas.ts';

/** El tablero conserva sus coordenadas. Solo cambia la ventana visible durante la acción. */
export class MarcadorMovil {
  #nivel = elemento('nivelMovil');
  #vidas = elemento('vidasMovil');
  #puntos = elemento('puntosMovil');
  #meta = elemento('metaMovil');
  #codigo = elemento('codigoMovil');
  #estadisticas = elemento('estadisticas');
  #tabla = elemento('tablaMovil');
  #opciones = elemento('opcionesMovil');
  #sonido = elemento('sonidoMovil');
  #modo?: string;
  constructor() {
    this.#estadisticas.onclick = () => this.#alternar(this.#tabla, this.#estadisticas);
    this.#opciones.onclick = () => this.#alternar(this.#sonido, this.#opciones);
    this.#tabla.onclick = () => this.#cerrarPaneles();
    elemento('mandos').addEventListener('pointerdown', (evento) => {
      if (evento.target instanceof Element && evento.target.closest('.palanca')) {
        this.#cerrarPaneles();
      }
    });
  }
  #alternar(panel: HTMLElement, boton: HTMLElement) {
    const abrir = panel.hidden;
    this.#cerrarPaneles();
    panel.hidden = !abrir;
    boton.setAttribute('aria-expanded', String(abrir));
  }
  #cerrarPaneles() {
    if (!this.#tabla.hidden) {
      this.#tabla.hidden = true;
      this.#estadisticas.setAttribute('aria-expanded', 'false');
    }
    if (!this.#sonido.hidden) {
      this.#sonido.hidden = true;
      this.#opciones.setAttribute('aria-expanded', 'false');
    }
  }
  actualizar() {
    const { modo, heroe, competitivo } = partida;
    const enSala = modo === 'juego' || modo === 'puerta';
    if (this.#modo !== modo) {
      this.#modo = modo;
      this.#cerrarPaneles();
      document.body.classList.toggle('tablero-movil', enSala);
      this.#estadisticas.hidden = !enSala;
    }
    if (this.#codigo.hidden === Boolean(enlace.codigo)) {
      this.#codigo.hidden = !enlace.codigo;
    }
    textoSiCambia(this.#codigo, enlace.codigo);
    if (!enSala) {
      return;
    }
    if (heroe.reto) {
      this.#cerrarPaneles();
    }
    const marcador = competitivo ? heroe.tantos : partida.puntos;
    textoSiCambia(this.#nivel, 'Sala ' + (partida.sala + 1));
    textoSiCambia(this.#vidas, '♥ ' + heroe.vidas);
    textoSiCambia(this.#puntos, (marcador || 0) + ' pts');
    textoSiCambia(
      this.#meta,
      modo === 'puerta'
        ? 'Salida ➜'
        : competitivo
          ? tiempo(sesion)
          : partida.impactos + ' / ' + meta(sesion),
    );
    if (!this.#tabla.hidden) {
      const filas = equipo(sesion).map(
        (jugador) =>
          jugador.nombre + '   ♥ ' + jugador.vidas + '   ' + (jugador.tantos || 0) + ' pts',
      );
      const tarea = tareas[heroe.mision];
      if (tarea) {
        filas.push((heroe.hecha ? '✓ +30 ' : 'Misión · ') + tarea);
      }
      textoSiCambia(this.#tabla, filas.join('\n'));
    }
  }
}

// Evitar escrituras al DOM cuando solo se mueve el personaje.

function textoSiCambia(elemento: HTMLElement, valor: string) {
  if (elemento.textContent !== valor) {
    elemento.textContent = valor;
  }
}
