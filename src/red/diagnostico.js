/** Métricas por conexión y panel de diagnóstico F3. */
import { enlace, partida, historial } from '../interfaz/sesion.js';
import { enlaces } from './canal.js';
import { rendimientoFeria } from '../interfaz/resolucion.js';
import { canvas } from '../base/pantalla.js';
import { estadoAudio } from '../audio/efectos.js';
import { intervaloVisual, compensacion } from './latencia.js';
import { barra, texto } from '../vista/lienzo.js';
import { medidas, red, transmitir } from './medidas.js';
export function diagnostico() {
  const ahora = performance.now();
  const lapso = ahora - red.inicio;
  const canales = enlace.invitado ? [enlace.canal] : [...enlaces.keys()];
  for (const c of canales) {
    if (!c?.open) {
      continue;
    }
    let m = medidas.get(c);
    if (!m) {
      m = {
        enviado: -Infinity,
      };
      medidas.set(c, m);
    }
    if (ahora - m.enviado >= 1000) {
      m.enviado = ahora;
      m.pendiente = true;
      transmitir(c, {
        ping: ahora,
      });
    }
  }
  red.cuadros++;
  if (lapso >= 1000) {
    red.fps = Math.round((red.cuadros * 1000) / lapso);
    rendimientoFeria(red.fps, lapso);
    red.sube = red.salida / lapso;
    red.baja = red.entrada / lapso;
    red.entrada = red.salida = red.cuadros = 0;
    red.inicio = ahora;
  }
  if (!enlace.mostrarRed) {
    return;
  }
  const lista = canales.filter((c) => c?.open);
  const lineas = [
    'F3   •   ' +
      (enlace.invitado ? 'Invitado' : enlace.codigo ? 'Anfitrión' : 'Individual') +
      '   •   ' +
      red.fps +
      ' FPS' +
      (partida.sala === 3 ? '   •   ' + canvas.width + '×' + canvas.height : ''),
    'Audio   ' + estadoAudio() + '   •   R para reiniciar',
    'JSON  ↑ ' + red.sube.toFixed(1) + '   ↓ ' + red.baja.toFixed(1) + ' kB/s',
    enlace.invitado
      ? 'Última foto hace ' +
        Math.round(ahora - enlace.ultimoEstado) +
        ' ms   •   Suavizado ' +
        intervaloVisual +
        ' ms'
      : 'Historial de posiciones   ' + historial.length + ' muestras',
    ...lista.map((c) => {
      const ms = medidas.get(c)?.rtt;
      return (
        (enlace.invitado ? 'Host' : 'J' + enlaces.get(c).numero) +
        '   Ping ' +
        (ms == null ? '…' : Math.round(ms) + ' ms') +
        '   •   ' +
        (enlace.invitado
          ? 'Cola ' + c.dataChannel.bufferedAmount + ' B'
          : 'Compensa ' + Math.round(compensacion(c)) + ' ms')
      );
    }),
  ];
  const y = partida.heroe.recuperando && partida.heroe.y >= 450 ? 340 : 119;
  barra(49, y, 460, 25 + lineas.length * 30, '#20152eea', 14);
  lineas.forEach((s, i) => texto(s, 279, y + 28 + i * 30, 18, i ? 'white' : '#ffdf74'));
}
