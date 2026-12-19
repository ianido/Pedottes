// Punto de entrada. Aquí solo conectamos los controles, la vista y la sala.
import { red, mundo } from './ajustes.mjs';
import { Sala } from './sala.mjs';
import { direccion } from './motor.mjs';
import { pintar, portada, nombre, colores } from './dibujo.mjs';
const $ = (id) => document.getElementById(id);
const g = $('tablero').getContext('2d', { alpha: false });
const teclas = new Set();
let sala,
  marcador = '',
  inicio = 0,
  frames = 0,
  sube = 0,
  baja = 0;

function menu(mensaje = '') {
  sala?.cerrar();
  sala = null;
  teclas.clear();
  $('inicio').hidden = false;
  $('juego').hidden = true;
  $('espera').hidden = true;
  $('crear').hidden = $('entrar').hidden = false;
  $('aviso').textContent = mensaje;
  $('panel').hidden = true;
  $('diagnostico').setAttribute('aria-pressed', 'false');
  portada($('amigos'));
}

function conectar(codigo) {
  if (sala) return;
  $('aviso').textContent = '';
  $('crear').hidden = $('entrar').hidden = true;
  $('espera').hidden = false;
  $('espera').querySelector('p').textContent = codigo ? 'Buscando sala…' : 'Creando sala…';
  sala = new Sala(
    codigo,
    () => {
      document.activeElement.blur();
      $('inicio').hidden = true;
      $('juego').hidden = false;
      $('copiar').querySelector('b').textContent = sala.codigo;
      inicio = performance.now();
      frames = sube = baja = 0;
      marcador = '';
      $('panel').textContent = 'Midiendo la conexión…';
    },
    menu,
  );
  sala.abrir();
}
$('crear').onclick = () => conectar('');
$('entrar').onsubmit = (e) => {
  e.preventDefault();
  conectar($('codigo').value);
};
$('codigo').oninput = (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5);
};
$('cancelar').onclick = $('salir').onclick = () => menu();
$('copiar').onclick = async () => {
  const icono = $('copiar').querySelector('span');
  try {
    await navigator.clipboard.writeText(sala.codigo);
    icono.textContent = '✓';
  } catch {
    window.getSelection().selectAllChildren($('copiar').querySelector('b'));
  }
  setTimeout(() => (icono.textContent = '⧉'), 1300);
};
$('diagnostico').onclick = () => {
  $('panel').hidden = !$('panel').hidden;
  $('diagnostico').setAttribute('aria-pressed', String(!$('panel').hidden));
};

function rumbo() {
  return direccion([
    Number(teclas.has('ArrowRight')) - Number(teclas.has('ArrowLeft')),
    Number(teclas.has('ArrowDown')) - Number(teclas.has('ArrowUp')),
  ]);
}
function pulsar(e) {
  if (!sala?.activa || e.altKey || e.ctrlKey || e.metaKey) return;
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F3'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'F3') {
    if (e.type === 'keydown') $('diagnostico').click();
    return;
  }
  if (e.type === 'keydown') teclas.add(e.code);
  else teclas.delete(e.code);
  if (e.code === 'Space') {
    if (e.type === 'keydown') sala.disparar();
  } else sala.mover(rumbo(), performance.now(), true);
}
window.addEventListener('keydown', pulsar);
window.addEventListener('keyup', pulsar);
window.addEventListener('blur', () => {
  teclas.clear();
  sala?.mover([0, 0], performance.now(), true);
});
window.addEventListener('pagehide', () => sala?.cerrar());
window.addEventListener('resize', () => {
  if (!sala?.activa) portada($('amigos'));
});

function puntos(escena) {
  const jugadores = Object.values(escena.actores).filter((p) => p.id);
  const clave = jugadores.map((p) => p.id + '-' + p.puntos).join(',');
  if (clave === marcador) return;
  marcador = clave;
  $('tantos').replaceChildren(
    ...jugadores.map((p) => {
      const etiqueta = document.createElement('span');
      etiqueta.style.background = colores[p.puesto];
      etiqueta.textContent = (p.id === sala.id ? 'Tú · ' : '') + nombre(p.puesto) + '  ' + p.puntos;
      return etiqueta;
    }),
  );
}

function panel(ahora) {
  const ms = ahora - inicio;
  if (ms < 1000) return;
  const r = sala.trafico;
  const lineas = [
    (sala.invitado ? 'Invitado' : 'Anfitrión') +
      '  ·  ' +
      Math.round((frames * 1000) / ms) +
      ' FPS',
    'JSON ↑ ' +
      ((r.sube - sube) / ms).toFixed(1) +
      ' ↓ ' +
      ((r.baja - baja) / ms).toFixed(1) +
      ' kB/s',
    'Fotos ' + r.completas + '  ·  Deltas ' + r.deltas,
    sala.invitado
      ? 'Interpolación ' +
        red.interpolar +
        ' ms  ·  Órdenes en cola ' +
        sala.replica.pendientes.length
      : 'Historial ' + sala.motor.historial.length + ' muestras',
  ];
  for (const c of sala.canales) {
    const quien = sala.invitado ? 'Host' : nombre(c.jugador.puesto);
    lineas.push(
      quien +
        ' · RTT ' +
        (c.rtt === null ? '…' : Math.round(c.rtt)) +
        ' ms · Adelanto ' +
        Math.round(c.adelanto) +
        ' ms · ' +
        c.cola +
        ' B',
    );
  }
  if (!sala.canales.size) lineas.push('Esperando invitados');
  const hit = sala.escena.impacto;
  if (hit)
    lineas.push('Impacto #' + hit.id + '  ' + nombre(hit.origen) + ' → ' + nombre(hit.destino));
  $('panel').textContent = lineas.join('\n');
  frames = 0;
  inicio = ahora;
  sube = r.sube;
  baja = r.baja;
}

// Simular en su propio reloj permite que la sala avance incluso si el navegador
// pausa el dibujo de una pestaña oculta. El navegador aún puede limitar temporizadores.
setInterval(() => {
  if (sala?.activa) sala.actualizar(performance.now(), rumbo());
}, mundo.paso);
function cuadro(ahora) {
  if (sala?.activa) {
    frames++;
    pintar(g, sala.escena, sala.id, ahora);
    puntos(sala.escena);
    panel(ahora);
  }
  requestAnimationFrame(cuadro);
}
menu();
requestAnimationFrame(cuadro);
