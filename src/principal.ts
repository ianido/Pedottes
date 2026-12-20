import './interfaz/portada.ts';
/** Reloj de animación y coordinación de los subsistemas. */
import { sesion, partida, enlace, sonidoLocal } from './interfaz/sesion.ts';
import { ajustarLienzo } from './interfaz/resolucion.ts';
import { probarVestuario, contabilizar } from './interfaz/vestuario.ts';
import { botonSalir, dialogoSalida, canvas, fondos, figuras } from './base/pantalla.ts';
import { tactil, actualizarMandos } from './entrada/tactil.ts';
import { controles } from './red/invitado.ts';
import { simularIntervalo } from './motor/reloj.ts';
import { puntero } from './entrada/escritorio.ts';
import { sobreAvance, sobreDetalles, esResultado, vistaResultado } from './entrada/zonas.ts';
import { puedeAvanzar } from './juego/resumen.ts';
import { sincronizar } from './red/anfitrion.ts';
import {
  vigilarAudio,
  actualizarSirena,
  aguaSonora,
  estadoAudio,
  reducido,
} from './audio/efectos.ts';
import { sonidoPodio, detenerPodio } from './audio/podio.ts';
import { musica } from './audio/musica.ts';
import { pintarMini } from './vista/intermedios.ts';
import { registrarMarca } from './interfaz/records.ts';
import { pintar } from './vista/escena.ts';
import { velo } from './vista/avisos.ts';
import { dibujarComidas, avisosExtra } from './vista/objetos.ts';
import { dibujarExplosiones } from './vista/explosiones.ts';
import { efectosMundo } from './vista/entorno.ts';
import { panel, final, bienvenida } from './vista/marcador.ts';
import { diagnostico } from './red/diagnostico.ts';
import { etiqueta } from './vista/lienzo.ts';
import { MarcadorMovil } from './interfaz/marcador-movil.ts';
const marcador = tactil ? new MarcadorMovil() : null;
const MAXIMO_RETRASO = 0.08;

let anterior = performance.now();

/** El invitado predice el movimiento. El anfitrión detecta colisiones en pasos de hasta 10 ms. */
function simular(dt: number) {
  if (dialogoSalida.open && !enlace.codigo) {
    return;
  }
  if (enlace.invitado) {
    controles(dt);
    return;
  }
  simularIntervalo(sesion, dt);
}

function cuadro(ahora: number) {
  const dt = Math.min(MAXIMO_RETRASO, (ahora - anterior) / 1000);
  anterior = ahora;
  if (!esResultado(partida.modo) && vistaResultado.desde) {
    detenerPodio();
    vistaResultado.desde = 0;
    vistaResultado.detalles = false;
  }
  if (partida.modo === 'inicio') {
    marcador?.actualizar();
    ajustarLienzo();
    probarVestuario();
    musica();
    requestAnimationFrame(cuadro);
    return;
  }
  botonSalir.hidden = false;
  simular(dt);
  if (tactil) {
    actualizarMandos();
    marcador?.actualizar();
  }
  if (esResultado(partida.modo)) {
    if (!vistaResultado.desde) vistaResultado.desde = ahora;
    canvas.style.cursor =
      sobreDetalles(puntero.x, puntero.y) ||
      (sobreAvance(puntero.x, puntero.y) && (partida.modo !== 'resumen' || puedeAvanzar(sesion)))
        ? 'pointer'
        : 'default';
  }
  ajustarLienzo();
  sincronizar();
  vigilarAudio();
  actualizarSirena();
  aguaSonora();
  musica();
  sonidoPodio(partida.modo, vistaResultado.desde, ahora, !!reducido?.matches);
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
  if (esResultado(partida.modo)) {
    final();
    diagnostico();
    return;
  }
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
