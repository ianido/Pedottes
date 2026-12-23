/** PeerJS descubre la sala. El transporte gestiona los datos de cada participante. */
import { mostrarEspera } from '../interfaz/espera.ts';
import { invitacionActual } from './privada.ts';
import { solicitar, type Reserva } from './directorio.ts';
import { CanalPiloto, enPiloto, remoto, desdeVercel, elegirDestino } from './piloto.ts';
import { versionSucesos } from './sucesos.ts';
import { salir, enviar, enlaces, salaRed } from './canal.ts';
import { sesion, partida, enlace } from '../interfaz/sesion.ts';
import { avisoNombre, elemento, portada } from '../base/pantalla.ts';
import { medir } from './medidas.ts';
import { CanalWebRTC } from './webrtc.ts';
import { iniciar } from '../juego/salas.ts';
import { preferencias } from '../interfaz/vestuario.ts';
import { recibir } from './invitado.ts';

function conectar(intentos = 0) {
  const unir = elemento('accion').value === 'unir';
  enlace.codigo = unir
    ? elemento('codigo').value
    : String(10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000));
  partida.competitivo = !unir && elemento('reglas').value === 'duelo';
  const id = 'pedottes-v11-' + enlace.codigo;
  const actual = (enlace.peer = new Peer(unir ? undefined : id, {
    secure: true,
  }));
  enlace.ultimoEstado = 0;
  enlace.baseRecibida = null;
  enlace.movimientos = [];
  enlace.andando = false;
  const fallo = () => {
    if (enlace.peer === actual) {
      salir('No se pudo conectar. Verifica la red y el código e inténtalo de nuevo.');
    }
  };
  const limite = setTimeout(() => {
    if (enlace.peer === actual && (!actual.open || (unir && !enlace.ultimoEstado))) {
      fallo();
    }
  }, 18000);
  actual.on('error', (e) => {
    if (enlace.peer !== actual) {
      return;
    }
    if (e.type === 'unavailable-id' && !unir && intentos < 4) {
      enlace.peer = null;
      actual.destroy();
      conectar(intentos + 1);
    } else if (!enlaces.size) {
      fallo();
    }
  });
  actual.on('connection', (c) => {
    if (unir || enlace.peer !== actual) return c.close();
    salaRed.aceptar(new CanalWebRTC(c));
  });
  actual.on('open', () => {
    if (enlace.peer !== actual) {
      return;
    }
    if (!unir) {
      clearTimeout(limite);
      portada.hidden = true;
      avisoNombre.textContent = '';
      iniciar(sesion, 0);
      return;
    }
    enlace.invitado = true;
    const conexion = actual.connect(id, {
      serialization: 'json',
      reliable: true,
    });
    const canal = new CanalWebRTC(conexion);
    enlace.canal = canal;
    conexion.on('open', () => {
      if (enlace.canal !== canal || enlace.peer !== actual) return;
      enviar({
        perfil: partida.perfil,
        versionSucesos,
        nombre: partida.jugador,
        ...preferencias(),
      });
    });
    canal.alRecibir((o) => {
      if (enlace.peer === actual && !medir(canal, o)) {
        recibir(o);
      }
    });
    canal.alCerrar(() => {
      if (enlace.peer === actual) {
        salir(
          enlace.ultimoEstado
            ? 'El anfitrión salió o se perdió la conexión.'
            : 'No se pudo conectar a la partida.',
        );
      }
    });
  });
}

async function buscarSala() {
  const cancelar = new AbortController();
  const actual = { open: false, destroy: () => cancelar.abort() };
  enlace.peer = actual;
  avisoNombre.textContent = 'Buscando sala… Esc para cancelar.';
  try {
    const reserva = await solicitar(
      elemento('accion').value,
      elemento('codigo').value,
      elemento('transporte').value,
      AbortSignal.any([cancelar.signal, AbortSignal.timeout(26000)]),
    );
    if (enlace.peer !== actual) return;
    elegirDestino(reserva.host);
    conectarPiloto(reserva);
  } catch (e) {
    if (enlace.peer === actual)
      salir(
        e instanceof Error && e.message === '429'
          ? 'Demasiados intentos. Espera un minuto.'
          : elemento('accion').value === 'unir'
            ? 'Sala no disponible. Revisa el código o pide un enlace.'
            : 'Sin servidores libres. Reintenta en un minuto o elige Clásico en Opciones avanzadas.',
      );
  }
}
function conectarPiloto(reserva?: Reserva) {
  const unir = elemento('accion').value === 'unir';
  const canal = new CanalPiloto();
  enlace.canal = canal;
  const actual = {
    get open() {
      return canal.abierto;
    },
    destroy: () => canal.cerrar(),
  };
  enlace.peer = actual;
  canal.alRecibir((m) => {
    if (enlace.peer !== actual || medir(canal, m)) return;
    if (m && typeof m === 'object' && 'entrada' in m && !elemento('espera').hidden) return;
    if (m && typeof m === 'object' && 'espera' in m) {
      mostrarEspera(canal, enlace.codigo, m.espera);
      return;
    }
    if (
      m &&
      typeof m === 'object' &&
      'rendimiento' in m &&
      Array.isArray(m.rendimiento) &&
      m.rendimiento.every(
        (p) => p && [p.numero, p.ping, p.fps, p.porcentaje].every(Number.isSafeInteger),
      )
    ) {
      canal.informe = m.rendimiento
        .slice(0, 10)
        .map(
          (p) =>
            'J' +
            p.numero +
            '    ' +
            (p.fps < 0 ? '—' : p.fps) +
            ' FPS    ' +
            (p.ping < 0 ? '—' : p.ping) +
            ' ms    ' +
            (p.porcentaje < 0 ? '—' : p.porcentaje + ' %'),
        );
      return;
    }
    recibir(m);
  });
  canal.alCerrar(() => {
    if (enlace.peer === actual) salir(canal.fallo);
  });
  canal.iniciar(
    {
      op: unir ? 'unir' : 'crear',
      espera: !document.querySelector('meta[name="feria"]'),
      invitacion: invitacionActual()?.invitacion,
      boleto: reserva?.boleto,
      clave: remoto && !reserva ? elemento('claveSala').value.trim() : undefined,
      alta: { nombre: partida.jugador, perfil: partida.perfil, versionSucesos, ...preferencias() },
      codigo: reserva?.codigo ?? (unir ? elemento('codigo').value : ''),
      duelo: elemento('reglas').value === 'duelo',
      fiesta: elemento('fiestero').value === 'si',
    },
    (codigo) => {
      enlace.codigo = codigo;
      enlace.invitado = true;
      enlace.ultimoEstado = 0;
      enlace.baseRecibida = null;
      enlace.movimientos = [];
      enlace.andando = false;
    },
  );
  elemento('claveSala').value = '';
}

export function comenzar() {
  if (elemento('tipo')?.value !== 'multi') {
    iniciar(sesion, 0);
    return;
  }
  portada.hidden = false;
  elemento('fondoMenu').hidden = true;
  elemento('casa').inert = true;
  avisoNombre.textContent = remoto
    ? 'Conectando… Render puede tardar un minuto en despertar. Esc para cancelar.'
    : 'Conectando…';
  if (enlace.peer) {
    return;
  }
  if (enPiloto()) return conectarPiloto();
  if (desdeVercel() && elemento('transporte').value !== 'clasico') {
    void buscarSala();
    return;
  }
  if (window.Peer) {
    return conectar();
  }
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  s.integrity = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
  s.crossOrigin = 'anonymous';
  s.onload = () => {
    if (!enlace.peer && partida.modo === 'inicio' && elemento('tipo').value === 'multi') {
      conectar();
    }
  };
  s.onerror = () => salir('Multijugador sin conexión. Puedes jugar en modo individual.');
  document.head.append(s);
}
