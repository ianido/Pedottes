/** Métricas por conexión y panel de diagnóstico F3. */
import { enlace, partida, historial } from '../interfaz/sesion.ts';
import { enlaces } from './canal.ts';
import { rendimientoFeria } from '../interfaz/resolucion.ts';
import { canvas } from '../base/pantalla.ts';
import { estadoAudio } from '../audio/efectos.ts';
import { intervaloVisual, compensacion } from './latencia.ts';
import { barra, texto } from '../vista/lienzo.ts';
import { CanalPiloto, enPiloto } from './piloto.ts';
import { medidas, red, sondear } from './medidas.ts';

// Tomar muestras solo con F3 visible y acotar el trabajo en pantallas rápidas.
let previo = 0;
let cambioVisibilidad = 0;
if (typeof document !== 'undefined')
  document.addEventListener?.('visibilitychange', () => {
    cambioVisibilidad = performance.now();
  });
let p95 = 0;
let largos = 0;
const intervalos: number[] = [];
export function diagnostico() {
  const ahora = performance.now();
  const lapso = ahora - red.inicio;
  const canales = enlace.invitado ? [enlace.canal] : [...enlaces.keys()];
  sondear(canales, ahora);
  if (enlace.mostrarRed && !document.hidden) {
    if (previo && intervalos.length < 500) intervalos.push(ahora - previo);
    previo = ahora;
  } else {
    previo = 0;
    p95 = largos = intervalos.length = 0;
  }
  red.cuadros++;
  if (lapso >= 1000) {
    if (intervalos.length) {
      intervalos.sort((a, b) => a - b);
      p95 = intervalos[Math.ceil(intervalos.length * 0.95) - 1];
      largos = intervalos.filter((d) => d > 25).length;
      intervalos.length = 0;
    }
    red.fps = Math.round((red.cuadros * 1000) / lapso);
    if (enlace.canal instanceof CanalPiloto && !document.hidden && red.inicio >= cambioVisibilidad)
      enlace.canal.enviar({ op: 'fps', valor: Math.floor((red.cuadros * 1000) / lapso) });
    rendimientoFeria(red.fps, lapso);
    red.sube = red.salida / lapso;
    red.baja = red.entrada / lapso;
    red.entrada = red.salida = red.cuadros = 0;
    red.inicio = ahora;
  }
  if (!enlace.mostrarRed) {
    return;
  }
  const lista = canales.filter((c): c is NonNullable<typeof c> => !!c?.abierto);
  const lineas = [
    'F3   •   ' +
      (enlace.invitado
        ? enPiloto()
          ? 'Servidor'
          : 'Invitado'
        : enlace.codigo
          ? 'Anfitrión'
          : 'Individual') +
      '   •   ' +
      red.fps +
      ' FPS' +
      (partida.sala === 3 ? '   •   ' + canvas.width + '×' + canvas.height : ''),
    'p95   ' + p95.toFixed(1) + ' ms   •   ' + largos + ' cuadros de más de 25 ms',
    'Audio   ' + estadoAudio() + '   •   R para reiniciar',
    (enlace.invitado && enPiloto() ? 'PD1' : 'JSON') +
      '  ↑ ' +
      red.sube.toFixed(1) +
      '   ↓ ' +
      red.baja.toFixed(1) +
      ' kB/s',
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
        (enlace.invitado ? 'Host' : 'J' + enlaces.get(c)?.numero) +
        '   Ping ' +
        (ms == null ? '…' : Math.round(ms) + ' ms') +
        '   •   ' +
        (enlace.invitado
          ? 'Cola ' + c.pendientes + ' B'
          : 'Compensa ' + Math.round(compensacion(c)) + ' ms')
      );
    }),
  ];
  if (enlace.canal instanceof CanalPiloto && enlace.canal.informe.length)
    lineas.push('Sala   •   FPS    Ping    % de muestras ≥ 40 FPS', ...enlace.canal.informe);
  const y = partida.heroe.recuperando && partida.heroe.y >= 450 ? 340 : 119;
  barra(49, y, 460, 25 + lineas.length * 30, '#20152eea', 14);
  lineas.forEach((s, i) => texto(s, 279, y + 28 + i * 30, 18, i ? 'white' : '#ffdf74'));
}
