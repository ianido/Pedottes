/** Crea la sala PeerJS, admite invitados y libera canales al salir. */
import { partida, enlace, nubes } from '../base/estado.js';
import { registrarMarca } from '../interfaz/records.js';
import { entradas, avisarEntrada } from '../vista/marcador.js';
import { extras, equipo, policia, posicion } from '../juego/equipo.js';
import { pedirNombre } from '../interfaz/portada.js';
import { avisoNombre, nombreValido, elemento, portada } from '../base/pantalla.js';
import { transmitir, medir } from './diagnostico.js';
import { orden } from './anfitrion.js';
import { compensacion } from './latencia.js';
import { nuevaFicha } from '../juego/resumen.js';
import { prepararMision } from '../juego/eventos.js';
import { reaparecer } from '../juego/vidas.js';
import { iniciar } from '../juego/salas.js';
import { preferencias } from '../juego/vestuario.js';
import { recibir } from './invitado.js';
const enlaces = new Map();

export function salir(mensaje = '') {
  if (partida.modo !== 'inicio') {
    registrarMarca(true);
  }
  const previo = enlace.peer;
  enlace.peer = null;
  previo?.destroy();
  enlace.canal = null;
  enlaces.clear();
  entradas.length = 0;
  partida.competitivo = false;
  enlace.codigo = '';
  enlace.invitado = false;
  extras.length = 0;
  pedirNombre();
  avisoNombre.textContent = mensaje;
}

export function enviar(datos) {
  if (enlace.canal?.open) {
    transmitir(enlace.canal, datos);
  }
}

function aceptar(c) {
  let p = null;
  c.on('data', (o) => {
    if (p) {
      if (!medir(c, o)) {
        orden(p, o, compensacion(c));
      }
      return;
    }
    if (!nombreValido(o?.nombre) || !Number.isInteger(o?.perfil) || o.perfil < 0 || o.perfil > 4) {
      return;
    }
    if (
      !['juego', 'puerta'].includes(partida.modo) ||
      extras.length >= 3 ||
      equipo().some((q) => policia(q) && o.perfil === 4)
    ) {
      c.send({
        error: 'La partida está llena o ya tiene policía.',
      });
      return;
    }
    p = {
      ficha: nuevaFicha(),
      vidas: 3,
      recuperando: false,
      nombre: o.nombre,
      tantos: 0,
      aciertos: 0,
      perfil: o.perfil,
      numero: [2, 3, 4].find((i) => !extras.some((q) => q.numero === i)),
      d: 0,
      escudo: 2,
      dir: 1,
      espera: 0,
    };
    prepararMision(p, o);
    posicion(p);
    extras.push(p);
    if (partida.competitivo) {
      reaparecer(p);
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
      for (const q of equipo()) {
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
      iniciar(0);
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
    iniciar(0);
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
export { enlaces };
