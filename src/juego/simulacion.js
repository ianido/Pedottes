/** Paso autoritativo del mundo. Solo lo ejecutan el anfitrión y las partidas individuales. */

import { pasoMini } from './minijuegos.js';
import { duracionPum, recogerComida } from './botines.js';
import { caducarCorazones, reaparecer, recogerYReanimar, tumbar } from './vidas.js';
import { registrarPosiciones } from './historial.js';
import { equipo, masCercano, conJugador } from './equipo.js';
import { revisarReto } from './retos.js';
import { completar, meta, enSalida, anotar, premiar } from './salas.js';
import { actividadMundo } from '../mundo/clima.js';
import { actividadExtra, activo, deslizar } from './eventos.js';
import { Paso, datos, Duracion } from '../base/parametros.js';
import { transitable, mover, distancia } from '../mundo/colisiones.js';
import { velocidad, actividadLago } from '../mundo/lago.js';
import { resbalar, huellas, peste, eructosTaller } from './peligros.js';
import { moverInvitados } from './ordenes.js';
import { agenteHumano, doble, entrada, rival, perseguir, huir } from './jefes.js';
import { cerrarSala, registrarImpacto } from './resumen.js';
import { actividadParque, objetivoPolicia } from '../mundo/patinodromo.js';
import { apuntar, caminar, calmar } from './vecinos.js';
import { desplazar, puedeAlcanzar, radioNube, consumirNube } from './proyectiles.js';
/**
 * Ejecuta un paso de hasta 10 ms. Primero actualiza los relojes, después los jugadores
 * y finalmente los enemigos. Resolver el cambio de sala antes de los ataques protege la salida.
 * @param {import('../motor/sesion.ts').SesionJuego} sesion Mundo que se va a avanzar.
 * @param {number} segundos Tiempo simulado, en segundos.
 */
export function avanzar(sesion, segundos) {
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
  if (sesion.partida.competitivo && equipo(sesion).length < 2) {
    return;
  }
  if (sesion.partida.competitivo && sesion.partida.modo === 'juego') {
    sesion.partida.restante = Math.max(0, sesion.partida.restante - segundos);
    if (sesion.partida.restante < 1e-8) {
      sesion.partida.restante = 0;
      completar(sesion);
      if (sesion.partida.modo === 'victoria') {
        return;
      }
    }
  }
  if (
    !sesion.partida.competitivo &&
    sesion.partida.modo === 'juego' &&
    sesion.partida.impactos >= meta(sesion)
  ) {
    completar(sesion);
    return;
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
  if (sesion.partida.competitivo && sesion.partida.modo === 'puerta') {
    return;
  }
  if (sesion.partida.sala === 4 && sesion.partida.modo === 'juego') {
    actividadParque(sesion, segundos);
  }
  doble(sesion, segundos);
  entrada(sesion, segundos);
  actualizarVecinos(sesion, segundos);
  if (sesion.partida.modo === 'derrota') {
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

function actualizarJugadores(sesion, dt) {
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
  if (sesion.partida.competitivo && sesion.partida.modo === 'puerta') {
    if (equipo(sesion).every(enSalida)) {
      cerrarSala(sesion, 'resumen');
    }
    return;
  }
  if (
    sesion.partida.modo === 'puerta' &&
    !equipo(sesion).some((p) => p.recuperando) &&
    equipo(sesion).some((p) => !p.d && !p.reto && p.x >= 1498 && Math.abs(p.y - 722) < 58)
  ) {
    cerrarSala(sesion, 'resumen');
    return;
  }
}

/** Movimiento local con prioridad para el resbalón. Se conserva el vector al entrar en el rastro. */
function moverJugadorLocal(sesion, dt) {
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
    } else {
      const paso = Math.min(
        velocidad(sesion, sesion.partida.heroe) * dt,
        sesion.entrada.orientar(),
      );
      if (paso > 0) {
        mover(
          sesion,
          sesion.partida.heroe,
          sesion.controlesLocales.direccionX * paso,
          sesion.controlesLocales.direccionY * paso,
        );
      }
    }
    resbalar(sesion, x, y);
    sesion.partida.recarga -= dt;
    sesion.entrada.procesarDisparo();
  }
}

/** La lista se copia porque una captura puede quitar un jefe durante el recorrido. */
function actualizarVecinos(sesion, dt) {
  for (const vecino of [...sesion.vecinos]) {
    if (
      !vecino.d &&
      sesion.partida.modo === 'juego' &&
      (vecino.pelea > sesion.partida.tiempo || vecino.mira)
    ) {
      continue;
    }
    if (sesion.partida.modo === 'juego' && (vecino.jefe || vecino.caza || vecino.enojo)) {
      const objetivo = vecino.agente ? objetivoPolicia(sesion, vecino) : masCercano(sesion, vecino);
      if (!objetivo) {
        continue;
      }
      conJugador(sesion, objetivo, () => {
        if (vecino.jefe) {
          if (vecino.entrada > 0) {
            vecino.entrada = Math.max(0, vecino.entrada - dt);
          } else {
            rival(sesion, vecino, dt);
          }
        } else if (!vecino.d && vecino.caza) {
          perseguir(sesion, vecino, dt);
        } else if (
          !vecino.d &&
          vecino.enojo &&
          !sesion.vecinos.some((q) => q.objetivo) &&
          !sesion.nubes.some((n) => n.rival)
        ) {
          apuntar(sesion, vecino);
        }
      });
      if (sesion.partida.modo === 'derrota') {
        return;
      }
      if (vecino.jefe || (!vecino.d && vecino.caza) || sesion.partida.modo === 'reintento') {
        continue;
      }
    }
    if (vecino.d > 0) {
      vecino.d = Math.max(0, vecino.d - dt);
      if (!vecino.d && (vecino.enojo || vecino.caza)) {
        vecino.brillo = sesion.partida.tiempo;
        sesion.eventos.emitir('alerta', vecino);
      }
      continue;
    }
    if (sesion.riesgos.hipo?.p === vecino) {
      continue;
    }
    if (sesion.riesgos.charco?.p === vecino && sesion.riesgos.charco.edad < 0.42) {
      continue;
    }
    if (vecino.caza) {
      continue;
    }
    if (vecino.objetivo) {
      vecino.aviso -= dt;
      if (vecino.aviso <= 0) {
        sesion.nubes.push(vecino.objetivo);
        vecino.objetivo = null;
        sesion.eventos.emitir('pum');
      }
    } else {
      caminar(sesion, vecino, dt);
    }
  }
}

/** Recorre de atrás hacia delante: consumir una nube elimina su posición en el array. */
function actualizarProyectiles(sesion, dt) {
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
        conJugador(sesion, victima, () => tumbar(sesion));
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
function avanzarNube(sesion, nube, dt) {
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
    const toca = (q, radio) => {
      const lugar = registro ? registro.cuerpos.get(q) : q;
      return puedeAlcanzar(sesion, nube, q, lugar, radio);
    };
    if (sesion.partida.competitivo) {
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

function impactarJugador(sesion, nube, indiceNube, blanco) {
  registrarImpacto(sesion, nube, blanco);
  const hielo = nube.poder === 'helado';
  conJugador(sesion, blanco, () => tumbar(sesion, datos.CaidaNino + (hielo ? 1.5 : 0), nube.autor));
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

function impactarVecino(sesion, nube, indiceNube, vecino) {
  if (vecino.aerosol > sesion.partida.tiempo) {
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
  vecino.d = Duracion + (nube.poder === 'helado' ? 1.5 : 0);
  vecino.hielo = nube.poder === 'helado' ? sesion.partida.tiempo + vecino.d : 0;
  vecino.objetivo = null;
  vecino.enojo = vecino.tipo < 2;
  if (vecino.tipo === 3 || vecino.tipo === 4) {
    vecino.mordida = 0;
    if (vecino.caza) {
      calmar(vecino);
    } else if (++vecino.toques >= 2) {
      vecino.caza = true;
      vecino.alerta = 1.2;
    }
  }
  if (vecino.tipo < 3) {
    sesion.eventos.emitir('reaccion', vecino, sesion.partida.impactos % 2);
  }
  consumirNube(sesion, nube, indiceNube, vecino);
  premiar(sesion, vecino, nube.autor);
}
