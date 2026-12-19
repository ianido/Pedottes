/** PeerJS descubre la sala. El transporte gestiona los datos de cada participante. */
import { versionSucesos } from './sucesos.ts';
import { salir, enviar, enlaces, salaRed } from './canal.js';
import { sesion, partida, enlace } from '../interfaz/sesion.js';
import { avisoNombre, elemento, portada } from '../base/pantalla.js';
import { medir } from './medidas.js';
import { CanalWebRTC } from './webrtc.ts';
import { iniciar } from '../juego/salas.js';
import { preferencias } from '../interfaz/vestuario.js';
import { recibir } from './invitado.js';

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

export function comenzar() {
  if (elemento('tipo')?.value !== 'multi') {
    iniciar(sesion, 0);
    return;
  }
  portada.hidden = false;
  elemento('fondoMenu').hidden = true;
  elemento('casa').inert = true;
  avisoNombre.textContent = 'Conectando…';
  if (enlace.peer) {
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
