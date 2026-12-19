import { salir, enviar, enlaces } from './canal.js';
/** Crea la sala PeerJS, admite invitados y libera canales al salir. */
import { sesion, partida, enlace, nubes, extras } from '../interfaz/sesion.js';

import { avisarEntrada } from '../vista/marcador.js';
import { admitir } from '../juego/participantes.js';
import { equipo } from '../juego/equipo.js';

import { avisoNombre, nombreValido, elemento, portada } from '../base/pantalla.js';
import { transmitir, medir } from './medidas.js';
import { orden } from '../juego/ordenes.js';
import { compensacion } from './latencia.js';
import { iniciar } from '../juego/salas.js';
import { preferencias } from '../interfaz/vestuario.js';
import { recibir } from './invitado.js';
function aceptar(c) {
  let p = null;
  c.on('data', (o) => {
    if (p) {
      if (!medir(c, o)) {
        orden(sesion, p, o, compensacion(c));
      }
      return;
    }
    if (!nombreValido(o?.nombre) || !Number.isInteger(o?.perfil) || o.perfil < 0 || o.perfil > 4) {
      return;
    }
    p = admitir(sesion, o);
    if (!p) {
      c.send({ error: 'La partida está llena o ya tiene policía.' });
      return;
    }
    enlaces.set(c, p);
    avisarEntrada(p);
    for (const otro of enlaces.keys()) {
      if (otro.open) {
        transmitir(otro, {
          entrada: {
            nombre: p.nombre,
            perfil: p.perfil,
          },
        });
      }
    }
  });
  function quitar() {
    if (enlaces.delete(c)) {
      for (const q of equipo(sesion)) {
        if (q.causante === p.numero) {
          q.causante = null;
        }
      }
      extras.splice(extras.indexOf(p), 1);
      for (let i = nubes.length - 1; i >= 0; i--) {
        if (nubes[i].autor === p.numero) {
          nubes.splice(i, 1);
        }
      }
    }
  }
  c.on('close', quitar);
  c.on('error', quitar);
}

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
  actual.on('connection', (c) => (unir ? c.close() : aceptar(c)));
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
    enlace.canal = actual.connect(id, {
      serialization: 'json',
      reliable: true,
    });
    enlace.canal.on('open', () =>
      enviar({
        perfil: partida.perfil,
        nombre: partida.jugador,
        ...preferencias(),
      }),
    );
    enlace.canal.on('data', (o) => {
      if (enlace.peer === actual && !medir(enlace.canal, o)) {
        recibir(o);
      }
    });
    enlace.canal.on('close', () => {
      if (enlace.peer === actual) {
        salir(
          enlace.ultimoEstado
            ? 'El anfitrión salió o se perdió la conexión.'
            : 'No se pudo conectar a la partida.',
        );
      }
    });
    enlace.canal.on('error', fallo);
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
