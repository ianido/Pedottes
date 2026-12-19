/** Predicción de movimiento, reconciliación de órdenes y aplicación de instantáneas. */

import { ReceptorSucesos, versionSucesos } from './sucesos.ts';
const receptor = new ReceptorSucesos();
import { ajustes } from '../base/parametros.js';
import { codificar } from '../motor/comandos.ts';
import { velocidad } from '../mundo/lago.ts';
import {
  sesion,
  partida,
  enlace,
  premios,
  controlesLocales,
  teclas,
  vecinos,
  extras,
} from '../interfaz/sesion.js';
import { Paso } from '../base/recursos.js';
import { mover } from '../mundo/colisiones.js';
import { avisarEntrada } from '../vista/marcador.js';
import { salir, enviar } from './canal.js';
import { leerInstantanea, aplicarInstantanea } from './replica.js';

import { sonido, aplausos, sonarPelea, grunido, reaccion } from '../audio/efectos.js';
import { equipo } from '../juego/equipo.ts';
import { reproducirAviso } from '../vista/avisos.js';
import { interpolar } from './latencia.js';
import { reiniciarMusica } from '../audio/musica.js';

import { portada, campo, avisoNombre } from '../base/pantalla.js';
import { sonidoComida, victoriaJefe, avisoRescate } from '../audio/premios.js';

import { orientar } from '../entrada/escritorio.js';
import { procesarDisparo } from '../entrada/tactil.js';
function predecir(movimiento, dt) {
  let pasos = Math.min(movimiento.resto, velocidad(sesion, partida.heroe) * dt);
  while (pasos > 0) {
    const paso = Math.min(pasos, Paso * 0.01);
    mover(sesion, partida.heroe, movimiento.u * paso, movimiento.v * paso);
    pasos -= paso;
  }
}

export function reconciliar(seq, aplicado) {
  enlace.movimientos = enlace.movimientos.filter((m) => m.seq >= seq);
  for (const m of enlace.movimientos) {
    predecir(m, Math.max(0, m.dt - (m.seq === seq ? aplicado : 0)));
  }
}

export function recibir(mensaje) {
  if (!mensaje || typeof mensaje !== 'object') return;
  if (mensaje.entrada) {
    avisarEntrada(mensaje.entrada);
    return;
  }
  if (mensaje.error) {
    return salir('La sala está llena o el policía ya está elegido.');
  }
  const instantanea = leerInstantanea(sesion, mensaje);
  if (!instantanea) return;
  const { estado, jugadorLocal } = instantanea;
  const moderno = mensaje.versionSucesos === versionSucesos;
  if (!enlace.ultimoEstado) receptor.ultimo = 0;
  if (!moderno) reproducirCambios(estado, jugadorLocal);
  else {
    if (
      estado.modo === 'mini' &&
      jugadorLocal.quemado > estado.t &&
      partida.heroe.quemado !== jugadorLocal.quemado
    )
      sonido(false);
    for (const p of estado.vecinos) {
      const previo = vecinos.find((q) => q.idEntidad === p.idEntidad);
      if (previo?.hasta > estado.t) {
        p.frase = previo.frase;
        p.hasta = previo.hasta;
      }
    }
  }
  prepararInterpolacion(estado, jugadorLocal);
  const reinicio = prepararTransicion(estado, jugadorLocal);
  aplicarInstantanea(sesion, estado, jugadorLocal);
  if (moderno) receptor.recibir(sesion, mensaje.sucesos);
  if (!reinicio) {
    reconciliar(jugadorLocal.seq || 0, mensaje.aplicado || 0);
  }
  enlace.ultimoEstado = performance.now();
}

/** Los avisos se deducen del cambio respecto al último estado, incluso si llega una foto completa. */
function reproducirCambios(estado, jugadorLocal) {
  if (
    estado.modo === 'mini' &&
    jugadorLocal.quemado > estado.t &&
    partida.heroe.quemado !== jugadorLocal.quemado
  ) {
    sonido(false);
  }
  if (
    estado.modo === 'mini' &&
    estado.aventura.mini.ganadores &&
    !partida.aventura.mini?.ganadores
  ) {
    aplausos();
  }
  if (
    (enlace.ultimoEstado && estado.modo === 'puerta' && partida.modo !== 'puerta') ||
    (estado.modo === 'victoria' && partida.modo !== 'victoria')
  ) {
    aplausos();
  }
  for (let i = 0; i < estado.vecinos.length; i++) {
    const p = estado.vecinos[i];
    const prev = vecinos[i];
    if (!prev) {
      continue;
    }
    if (p.pelea > estado.t && prev.pelea !== p.pelea && p.sonidoPelea) {
      sonarPelea(p.sonidoPelea);
    }
    if (p.mira && !prev.mira) {
      grunido(p);
    }
    // Conservar el instante enviado por el anfitrión para reconocer el mismo
    // aviso en las siguientes fotos, incluso cuando llegue la foto completa.
    if (p.brillo != null && prev.brillo !== p.brillo && estado.t - p.brillo < 0.85) {
      reproducirAviso(p);
    }
    if (p.tipo < 3 && p.d && !prev.d) {
      reaccion(p, estado.puntos % 20 ? 1 : 0);
    } else if (p.objetivo && !prev.objetivo) {
      reaccion(p, 2);
    } else if (prev.hasta > estado.t) {
      p.frase = prev.frase;
      p.hasta = prev.hasta;
    }
  }
  if (
    enlace.ultimoEstado &&
    estado.jugadores.some(
      (p) =>
        p.poder &&
        p.poder.fin > estado.t &&
        equipo(sesion).find((q) => q.numero === p.numero)?.poder?.id !== p.poder.id,
    )
  ) {
    sonidoComida();
  }
  const nuevos = (estado.explosiones || []).filter(
    (e) => estado.t - e.inicio < 0.5 && !premios.explosiones.some((prev) => prev.id === e.id),
  );
  if (enlace.ultimoEstado) {
    for (const e of nuevos) {
      victoriaJefe(e);
    }
  }
  if (enlace.ultimoEstado && !nuevos.length && estado.puntos > partida.puntos) {
    sonido(true);
  }
  if (
    estado.jugadores.some(
      (p) =>
        p.donacion?.deltaVida === 1 &&
        estado.t - p.donacion.inicio < 0.4 &&
        equipo(sesion).find((q) => q.numero === p.numero)?.donacion?.inicio !== p.donacion.inicio,
    )
  ) {
    avisoRescate();
  }
}

function prepararInterpolacion(estado, jugadorLocal) {
  if (enlace.ultimoEstado && estado.sala === partida.sala && partida.modo === estado.modo) {
    const ms = performance.now();
    for (const p of estado.jugadores) {
      if (p !== jugadorLocal) {
        interpolar(
          p,
          extras.find((q) => q.numero === p.numero),
          ms,
        );
      }
    }
    estado.vecinos.forEach((p, i) =>
      interpolar(
        p,
        p.idEntidad ? vecinos.find((q) => q.idEntidad === p.idEntidad) : vecinos[i],
        ms,
      ),
    );
  }
}

/** Un traslado, captura o cambio de sala invalida las órdenes predichas localmente. */
function prepararTransicion(estado, jugadorLocal) {
  const reinicio =
    !enlace.ultimoEstado ||
    estado.sala !== partida.sala ||
    partida.modo !== estado.modo ||
    jugadorLocal.d ||
    jugadorLocal.reto ||
    partida.heroe.reto ||
    jugadorLocal.patin ||
    jugadorLocal.aparicion?.inicio !== partida.heroe.aparicion?.inicio;
  if (reinicio) {
    enlace.movimientos = [];
    enlace.andando = false;
    partida.recarga = 0;
  }
  if (!enlace.ultimoEstado || estado.sala !== partida.sala || partida.modo !== estado.modo) {
    if (!enlace.ultimoEstado || estado.sala !== partida.sala) {
      reiniciarMusica();
      premios.contado = 0;
    }
  }
  if (!enlace.ultimoEstado) {
    portada.hidden = true;
    campo.blur();
    avisoNombre.textContent = '';
  }
  if (!!jugadorLocal.reto !== !!partida.heroe.reto) {
    teclas.clear();
    controlesLocales.respuesta = controlesLocales.errorReto = '';
  }
  if (!jugadorLocal.reto) {
    controlesLocales.errorReto = '';
  }
  return reinicio;
}

export function controles(dt) {
  partida.recarga -= dt;
  if (partida.modo !== 'juego' && partida.modo !== 'puerta' && partida.modo !== 'mini') {
    return;
  }
  if (
    partida.heroe.wc ||
    partida.heroe.d ||
    partida.heroe.reto ||
    partida.heroe.patin ||
    (partida.competitivo && !extras.length)
  ) {
    return;
  }
  const l = Math.min(1500, orientar());
  procesarDisparo();
  const ahora = performance.now();
  const anterior = enlace.movimientos.at(-1);
  if (
    !!l !== enlace.andando ||
    (l &&
      (!anterior ||
        ahora - enlace.ultimoEnvio >= ajustes.red.movimientoMs ||
        Math.abs(controlesLocales.direccionX - anterior.u) +
          Math.abs(controlesLocales.direccionY - anterior.v) >
          0.25))
  ) {
    enlace.andando = !!l;
    enlace.ultimoEnvio = ahora;
    enlace.movimientos.push({
      seq: ++enlace.secuencia,
      u: controlesLocales.direccionX,
      v: controlesLocales.direccionY,
      resto: l,
      dt: 0,
    });
    enviar(
      codificar({
        tipo: 'mover',
        x: controlesLocales.direccionX,
        y: controlesLocales.direccionY,
        distancia: l,
        secuencia: enlace.secuencia,
      }),
    );
    if (enlace.movimientos.length > 10) {
      enlace.movimientos.shift();
    }
  }
  if (l) {
    const m = enlace.movimientos.at(-1);
    const resto = Math.max(0, m.resto - velocidad(sesion, partida.heroe) * m.dt);
    predecir(
      {
        ...m,
        resto,
      },
      dt,
    );
    m.dt += dt;
  }
}
