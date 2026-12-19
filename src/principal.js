/** Reloj de animación y coordinación de los subsistemas. */
import './interfaz/portada.js';
import { partida, enlace, sonidoLocal } from './base/estado.js';
import { ajustarLienzo } from './interfaz/resolucion.js';
import { probarVestuario, contabilizar } from './juego/vestuario.js';
import { botonSalir, dialogoSalida, canvas, fondos, figuras } from './base/pantalla.js';
import { tactil, actualizarMandos } from './entrada/tactil.js';
import { controles } from './red/invitado.js';
import { avanzar } from './juego/simulacion.js';
import { puntero } from './entrada/escritorio.js';
import { sobreAvance, puedeAvanzar } from './juego/resumen.js';
import { sincronizar } from './red/anfitrion.js';
import { vigilarAudio, actualizarSirena, aguaSonora, estadoAudio } from './audio/efectos.js';
import { musica } from './audio/musica.js';
import { pintarMini } from './juego/minijuegos.js';
import { registrarMarca } from './interfaz/records.js';
import { pintar } from './vista/escena.js';
import { velo } from './vista/avisos.js';
import { dibujarComidas, avisosExtra } from './vista/objetos.js';
import { dibujarExplosiones } from './juego/botines.js';
import { efectosMundo } from './vista/entorno.js';
import { panel, final, bienvenida } from './vista/marcador.js';
import { diagnostico } from './red/diagnostico.js';
import { etiqueta } from './vista/lienzo.js';
import { MarcadorMovil } from './interfaz/marcador-movil.js';
const marcador = tactil ? new MarcadorMovil() : null;
const MAXIMO_RETRASO = 0.08;
const PASO_FISICA = 0.01;
let anterior = performance.now();

/** El invitado predice el movimiento. El anfitrión detecta colisiones en pasos de hasta 10 ms. */
function simular(dt) {
  if (dialogoSalida.open && !enlace.codigo) {
    return;
  }
  if (enlace.invitado) {
    controles(dt);
    return;
  }
  while (dt > 0) {
    const paso = Math.min(dt, PASO_FISICA);
    avanzar(paso);
    dt -= paso;
  }
}

function cuadro(ahora) {
  const dt = Math.min(MAXIMO_RETRASO, (ahora - anterior) / 1000);
  anterior = ahora;
  if (partida.modo === 'inicio') {
    marcador?.actualizar();
    ajustarLienzo();
    probarVestuario();
    requestAnimationFrame(cuadro);
    return;
  }
  botonSalir.hidden = false;
  simular(dt);
  if (tactil) {
    actualizarMandos();
    marcador.actualizar();
  }
  if (partida.modo === 'resumen') {
    canvas.style.cursor =
      puntero.dentro && sobreAvance(puntero.x, puntero.y) && puedeAvanzar() ? 'pointer' : 'default';
  }
  ajustarLienzo();
  sincronizar();
  vigilarAudio();
  actualizarSirena();
  aguaSonora();
  musica();
  if (partida.modo === 'mini') {
    pintarMini();
    requestAnimationFrame(cuadro);
    return;
  }
  dibujarSala();
  requestAnimationFrame(cuadro);
}

function dibujarSala() {
  contabilizar();
  registrarMarca();
  pintar();
  velo();
  dibujarComidas();
  dibujarExplosiones();
  avisosExtra();
  efectosMundo();
  panel();
  final();
  bienvenida();
  diagnostico();
  if (performance.now() < sonidoLocal.avisoAudio) {
    etiqueta(
      sonidoLocal.mudo
        ? 'Audio silenciado • M para activar'
        : estadoAudio() === 'Activo'
          ? 'Audio reiniciado'
          : 'Pulsa R para reactivar audio',
      780,
      873,
      360,
      '#fff2a0',
    );
  }
}
Promise.all([...fondos, ...figuras.flat()].map((i) => i.decode())).then(() =>
  requestAnimationFrame(cuadro),
);
