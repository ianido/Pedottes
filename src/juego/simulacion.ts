import type { SesionJuego } from '../motor/sesion.ts';
import type { Jugador, Vecino, Posicion, Nube } from '../motor/entidades.ts';
import { modalidad } from '../modalidades/reglas.ts';
/** Paso autoritativo del mundo. Solo lo ejecutan el anfitrión y las partidas individuales. */

import { reaccionarAlImpacto } from './comportamientos.ts';
import { hayPeligro, habilidad } from '../motor/catalogo.ts';
import { pasoMini } from './minijuegos.js';
import { duracionPum, recogerComida } from './botines.js';
import { caducarCorazones, reaparecer, recogerYReanimar, tumbarJugador } from './vidas.js';
import { registrarPosiciones } from './historial.js';
import { equipo } from './equipo.ts';
import { revisarReto } from './retos.js';
import { completar, anotar, premiar } from './salas.js';
import { actividadMundo } from '../mundo/clima.js';
import { actividadExtra, activo, deslizar } from './eventos.js';
import { Paso, datos, Duracion } from '../base/parametros.js';
import { transitable, distancia } from '../mundo/colisiones.js';
import { velocidad, actividadLago } from '../mundo/lago.ts';
import { resbalar, huellas, peste, eructosTaller } from './peligros.js';
import { moverLocal, moverInvitados } from './ordenes.ts';
import { agenteHumano, doble, entrada, huir } from './jefes.js';
import { cerrarSala, registrarImpacto } from './resumen.js';
import { actividadParque } from '../mundo/patinodromo.js';
import { decidir } from './conductas.ts';
import { desplazar, puedeAlcanzar, radioNube, consumirNube } from './proyectiles.js';
/**
 * Ejecuta un paso de hasta 10 ms. Primero actualiza los relojes, después los jugadores
 * y finalmente los enemigos. Resolver el cambio de sala antes de los ataques protege la salida.
 * @param {import('../motor/sesion.ts').SesionJuego} sesion Mundo que se va a avanzar.
 * @param {number} segundos Tiempo simulado, en segundos.
 */
export function avanzar(sesion: SesionJuego, segundos: number) {
  sesion.partida.tiempo += segundos;
  if (sesion.partida.modo === 'mini') {
    pasoMini(sesion, segundos);
    return;
  }
  while (
    sesion.premios.explosiones.length &&
    sesion.partida.tiempo - sesion.premios.explosiones[0].inicio >= duracionPum
  ) {
    sesion.premios.explosiones.shift();
  }
  if (sesion.partida.modo !== 'juego' && sesion.partida.modo !== 'puerta') {
    return;
  }
  caducarCorazones(sesion);
  for (const fan of sesion.terreno.ventiladores) {
    if (fan.activo) {
      fan.angulo += segundos * 6;
    }
  }
  if (sesion.enlace.codigo) {
    registrarPosiciones(sesion);
  }
  for (const p of equipo(sesion)) {
    if (p.recuperando) {
      p.d -= segundos;
      if (p.d <= 1e-8) {
        reaparecer(sesion, p);
        p.escudo += segundos;
      }
    }
  }
  for (const p of equipo(sesion)) {
    if (p.reto) {
      revisarReto(sesion, p);
    }
  }
  const reglas = modalidad(sesion);
  if (reglas.duelo && equipo(sesion).length < 2) return;
  if (sesion.partida.modo === 'juego' && reglas.terminar(sesion, segundos)) {
    completar(sesion);
    if (!reglas.duelo || modoActual(sesion) === 'victoria') return;
  }
  if (sesion.partida.heroe.reto && equipo(sesion).length === 1) {
    return;
  }
  if (sesion.partida.modo === 'juego') {
    actividadMundo(sesion, segundos);
    if (sesion.partida.modo !== 'juego') {
      return;
    }
    actividadExtra(sesion, segundos);
  }
  actualizarJugadores(sesion, segundos);
  if (['derrota', 'reintento', 'resumen'].includes(sesion.partida.modo)) {
    return;
  }
  if (modalidad(sesion).duelo && sesion.partida.modo === 'puerta') {
    return;
  }
  if (hayPeligro(sesion, 'patines') && sesion.partida.modo === 'juego') {
    actividadParque(sesion, segundos);
  }
  doble(sesion, segundos);
  entrada(sesion, segundos);
  actualizarVecinos(sesion, segundos);
  if (modoActual(sesion) === 'derrota') {
    return;
  }
  actualizarProyectiles(sesion, segundos);
  if (sesion.partida.modo !== 'juego') {
    return;
  }
  huellas(sesion);
  peste(sesion, segundos);
  eructosTaller(sesion);
}

// Cada sistema puede cambiar el modo durante el paso.
function modoActual(s: SesionJuego) {
  return s.partida.modo;
}
function actualizarJugadores(sesion: SesionJuego, dt: number) {
  // Conservar el punto de partida para detectar también recogidas entre dos pasos.
  const antesComida = sesion.premios.botines.length
    ? equipo(sesion)
        .filter((p) => !p.d && !p.reto)
        .map((p) => [
          p,
          {
            x: p.x,
            y: p.y,
          },
        ])
    : null;
  moverJugadorLocal(sesion, dt);
  moverInvitados(sesion, dt);
  if (activo(sesion, 2)) {
    deslizar(sesion);
  }
  if (sesion.terreno.mundo?.agua && sesion.partida.modo === 'juego') {
    actividadLago(sesion, dt);
  }
  if (sesion.partida.modo === 'derrota' || sesion.partida.modo === 'reintento') {
    return;
  }
  recogerYReanimar(sesion);
  recogerComida(sesion, antesComida);
  for (const p of equipo(sesion)) {
    agenteHumano(sesion, p);
  }
  if (
    sesion.partida.modo === 'puerta' &&
    modalidad(sesion).salida(equipo(sesion), sesion.terreno.mundo?.salida)
  )
    cerrarSala(sesion, 'resumen');
}

/** Movimiento local con prioridad para el resbalón. Se conserva el vector al entrar en el rastro. */
function moverJugadorLocal(sesion: SesionJuego, dt: number) {
  if (sesion.partida.heroe.d && !sesion.partida.heroe.recuperando) {
    sesion.partida.heroe.d = Math.max(0, sesion.partida.heroe.d - dt);
    if (!sesion.partida.heroe.d) {
      reaparecer(sesion, sesion.partida.heroe);
    }
  } else if (
    !sesion.partida.heroe.wc &&
    !sesion.partida.heroe.reto &&
    !sesion.partida.heroe.recuperando
  ) {
    sesion.partida.heroe.escudo = Math.max(0, sesion.partida.heroe.escudo - dt);
    const x = sesion.partida.heroe.x;
    const y = sesion.partida.heroe.y;
    if (sesion.riesgos.patin && sesion.partida.tiempo >= sesion.riesgos.patin.fin) {
      sesion.riesgos.patin = null;
    }
    if (sesion.riesgos.patin) {
      const u = sesion.riesgos.patin.u * Paso * dt;
      const v = sesion.riesgos.patin.v * Paso * dt;
      if (transitable(sesion, sesion.partida.heroe, x + u, y + v)) {
        sesion.partida.heroe.x += u;
        sesion.partida.heroe.y += v;
      }
      resbalar(sesion, x, y);
    } else {
      moverLocal(sesion, velocidad(sesion, sesion.partida.heroe) * dt);
    }
    sesion.partida.recarga -= dt;
    sesion.entrada.procesarDisparo();
  }
}

/** La lista se copia porque una captura puede quitar un jefe durante el recorrido. */
function actualizarVecinos(sesion: SesionJuego, dt: number) {
  for (const vecino of [...sesion.vecinos]) {
    decidir({ s: sesion, v: vecino, dt });
    if (sesion.partida.modo === 'derrota') return;
  }
}

/** Recorre de atrás hacia delante: consumir una nube elimina su posición en el array. */
function actualizarProyectiles(sesion: SesionJuego, dt: number) {
  for (let indiceNube = sesion.nubes.length - 1; indiceNube >= 0; indiceNube--) {
    const nube = sesion.nubes[indiceNube];
    const { blanco, vecino, bloqueada } = avanzarNube(sesion, nube, dt);
    if (bloqueada) {
      sesion.nubes.splice(indiceNube, 1);
      continue;
    }
    if (nube.rival) {
      const victima = equipo(sesion).find(
        (q) => !q.reto && distancia(q, nube) < 18 + radioNube(nube),
      );
      if (victima) {
        tumbarJugador(sesion, victima);
        if (sesion.partida.modo === 'reintento' || sesion.partida.modo === 'derrota') {
          return;
        }
        sesion.nubes.splice(indiceNube, 1);
      }
      continue;
    }
    if (blanco) {
      impactarJugador(sesion, nube, indiceNube, blanco);
    } else if (vecino) {
      impactarVecino(sesion, nube, indiceNube, vecino);
      if (sesion.partida.modo !== 'juego') return;
    }
  }
}

/** Durante el adelanto por latencia se usan posiciones históricas y obstáculos actuales. */
function avanzarNube(sesion: SesionJuego, nube: Nube, dt: number) {
  let blanco = null;
  let vecino = null;
  let bloqueada = false;
  let vuelo = dt + (nube.adelanto || 0);
  if (nube.adelanto) {
    delete nube.adelanto;
  }
  while (vuelo > 1e-8) {
    const paso = Math.min(0.01, vuelo);
    vuelo -= paso;
    if (!desplazar(sesion, nube, paso)) {
      bloqueada = true;
      break;
    }
    if (nube.rival) {
      break;
    }
    const registro =
      vuelo > 1e-8
        ? sesion.historial.find((r) => r.t >= sesion.partida.tiempo - vuelo - 0.005)
        : null;
    const toca = (q: Posicion, radio: number) => {
      const lugar = registro ? registro.cuerpos.get(q) : q;
      return puedeAlcanzar(sesion, nube, q, lugar, radio);
    };
    if (modalidad(sesion).duelo) {
      blanco = equipo(sesion).find(
        (q) => q.numero !== nube.autor && !q.d && !q.reto && !q.escudo && toca(q, 28),
      );
    }
    if (blanco) {
      break;
    }
    vecino = sesion.vecinos.find((q) => !q.d && !q.entrada && toca(q, 33));
    if (vecino) {
      break;
    }
  }
  return { blanco, vecino, bloqueada };
}

function impactarJugador(sesion: SesionJuego, nube: Nube, indiceNube: number, blanco: Jugador) {
  registrarImpacto(sesion, nube, blanco);
  const hielo = habilidad(sesion, nube.poder)?.segundosHielo ?? 0;
  tumbarJugador(sesion, blanco, datos.CaidaNino + hielo, nube.autor);
  if (hielo && !blanco.recuperando) {
    blanco.hielo = sesion.partida.tiempo + blanco.d;
  }
  anotar(
    sesion,
    equipo(sesion).find((q) => q.numero === nube.autor),
    true,
  );
  consumirNube(sesion, nube, indiceNube, blanco);
}

function impactarVecino(sesion: SesionJuego, nube: Nube, indiceNube: number, vecino: Vecino) {
  if ((vecino.aerosol ?? 0) > sesion.partida.tiempo) {
    consumirNube(sesion, nube, indiceNube, vecino);
    return;
  }
  registrarImpacto(sesion, nube, vecino);
  vecino.mira = 0;
  vecino.pelea = 0;
  if (vecino.jefe) {
    consumirNube(sesion, nube, indiceNube, vecino);
    huir(sesion, vecino, nube.autor);
    return;
  }
  for (const fan of sesion.terreno.ventiladores) {
    if (fan.visitante?.p === vecino) {
      fan.visitante = null;
    }
  }
  const hielo = habilidad(sesion, nube.poder)?.segundosHielo ?? 0;
  vecino.d = Duracion + hielo;
  vecino.hielo = hielo ? sesion.partida.tiempo + vecino.d : 0;
  reaccionarAlImpacto(vecino);
  if (vecino.tipo < 3) {
    sesion.eventos.emitir('reaccion', vecino, sesion.partida.impactos % 2);
  }
  consumirNube(sesion, nube, indiceNube, vecino);
  premiar(sesion, vecino, nube.autor);
}
