/** Paso autoritativo del mundo. Solo lo ejecutan el anfitrión y las partidas individuales. */
import {
  partida,
  premios,
  terreno,
  enlace,
  riesgos,
  controlesLocales,
  nubes,
} from '../base/estado.js';
import { pasoMini } from './minijuegos.js';
import { duracionPum, recogerComida } from './botines.js';
import { caducarCorazones, reaparecer, recogerYReanimar, tumbar } from './vidas.js';
import { registrarPosiciones, historial } from '../red/latencia.js';
import { equipo, vecinos, masCercano, conJugador } from './equipo.js';
import { revisarReto } from './retos.js';
import { completar, meta, enSalida, anotar, premiar } from './salas.js';
import { actividadMundo } from '../mundo/clima.js';
import { actividadExtra, activo, deslizar } from './eventos.js';
import { Paso, datos, Duracion } from '../base/recursos.js';
import { transitable, mover, distancia } from '../mundo/colisiones.js';
import { velocidad, actividadLago } from '../mundo/lago.js';
import { orientar } from '../entrada/escritorio.js';
import { resbalar, huellas, peste, eructosTaller } from './peligros.js';
import { procesarDisparo } from '../entrada/tactil.js';
import { moverInvitados } from '../red/anfitrion.js';
import { agenteHumano, doble, entrada, rival, perseguir, huir } from './jefes.js';
import { cerrarSala, registrarImpacto } from './resumen.js';
import { actividadParque, objetivoPolicia } from '../mundo/patinodromo.js';
import { apuntar, caminar, calmar } from './vecinos.js';
import { avisar } from '../vista/avisos.js';
import { sonido, reaccion } from '../audio/efectos.js';
import { desplazar, puedeAlcanzar, radioNube, consumirNube } from './proyectiles.js';

/**
 * Ejecuta un paso de hasta 10 ms. Primero actualiza los relojes, después los jugadores
 * y finalmente los enemigos. Resolver el cambio de sala antes de los ataques protege la salida.
 * @param {number} segundos Tiempo simulado, en segundos.
 */
export function avanzar(segundos) {
  partida.tiempo += segundos;
  if (partida.modo === 'mini') {
    pasoMini(segundos);
    return;
  }
  while (
    premios.explosiones.length &&
    partida.tiempo - premios.explosiones[0].inicio >= duracionPum
  ) {
    premios.explosiones.shift();
  }
  if (partida.modo !== 'juego' && partida.modo !== 'puerta') {
    return;
  }
  caducarCorazones();
  for (const fan of terreno.ventiladores) {
    if (fan.activo) {
      fan.angulo += segundos * 6;
    }
  }
  if (enlace.codigo) {
    registrarPosiciones();
  }
  for (const p of equipo()) {
    if (p.recuperando) {
      p.d -= segundos;
      if (p.d <= 1e-8) {
        reaparecer(p);
        p.escudo += segundos;
      }
    }
  }
  for (const p of equipo()) {
    if (p.reto) {
      revisarReto(p);
    }
  }
  if (partida.competitivo && equipo().length < 2) {
    return;
  }
  if (partida.competitivo && partida.modo === 'juego') {
    partida.restante = Math.max(0, partida.restante - segundos);
    if (partida.restante < 1e-8) {
      partida.restante = 0;
      completar();
      if (partida.modo === 'victoria') {
        return;
      }
    }
  }
  if (!partida.competitivo && partida.modo === 'juego' && partida.impactos >= meta()) {
    completar();
    return;
  }
  if (partida.heroe.reto && equipo().length === 1) {
    return;
  }
  if (partida.modo === 'juego') {
    actividadMundo(segundos);
    if (partida.modo !== 'juego') {
      return;
    }
    actividadExtra(segundos);
  }
  actualizarJugadores(segundos);
  if (['derrota', 'reintento', 'resumen'].includes(partida.modo)) {
    return;
  }
  if (partida.competitivo && partida.modo === 'puerta') {
    return;
  }
  if (partida.sala === 4 && partida.modo === 'juego') {
    actividadParque(segundos);
  }
  doble(segundos);
  entrada(segundos);
  actualizarVecinos(segundos);
  if (partida.modo === 'derrota') {
    return;
  }
  actualizarProyectiles(segundos);
  if (partida.modo !== 'juego') {
    return;
  }
  huellas();
  peste(segundos);
  eructosTaller();
}

function actualizarJugadores(dt) {
  // Conservar el punto de partida para detectar también recogidas entre dos pasos.
  const antesComida = premios.botines.length
    ? equipo()
        .filter((p) => !p.d && !p.reto)
        .map((p) => [
          p,
          {
            x: p.x,
            y: p.y,
          },
        ])
    : null;
  moverJugadorLocal(dt);
  moverInvitados(dt);
  if (activo(2)) {
    deslizar();
  }
  if (terreno.mundo?.agua && partida.modo === 'juego') {
    actividadLago(dt);
  }
  if (partida.modo === 'derrota' || partida.modo === 'reintento') {
    return;
  }
  recogerYReanimar();
  recogerComida(antesComida);
  for (const p of equipo()) {
    agenteHumano(p);
  }
  if (partida.competitivo && partida.modo === 'puerta') {
    if (equipo().every(enSalida)) {
      cerrarSala('resumen');
    }
    return;
  }
  if (
    partida.modo === 'puerta' &&
    !equipo().some((p) => p.recuperando) &&
    equipo().some((p) => !p.d && !p.reto && p.x >= 1498 && Math.abs(p.y - 722) < 58)
  ) {
    cerrarSala('resumen');
    return;
  }
}

/** Movimiento local con prioridad para el resbalón. Se conserva el vector al entrar en el rastro. */
function moverJugadorLocal(dt) {
  if (partida.heroe.d && !partida.heroe.recuperando) {
    partida.heroe.d = Math.max(0, partida.heroe.d - dt);
    if (!partida.heroe.d) {
      reaparecer(partida.heroe);
    }
  } else if (!partida.heroe.wc && !partida.heroe.reto && !partida.heroe.recuperando) {
    partida.heroe.escudo = Math.max(0, partida.heroe.escudo - dt);
    const x = partida.heroe.x;
    const y = partida.heroe.y;
    if (riesgos.patin && partida.tiempo >= riesgos.patin.fin) {
      riesgos.patin = null;
    }
    if (riesgos.patin) {
      const u = riesgos.patin.u * Paso * dt;
      const v = riesgos.patin.v * Paso * dt;
      if (transitable(partida.heroe, x + u, y + v)) {
        partida.heroe.x += u;
        partida.heroe.y += v;
      }
    } else {
      const paso = Math.min(velocidad(partida.heroe) * dt, orientar());
      if (paso > 0) {
        mover(
          partida.heroe,
          controlesLocales.direccionX * paso,
          controlesLocales.direccionY * paso,
        );
      }
    }
    resbalar(x, y);
    partida.recarga -= dt;
    procesarDisparo();
  }
}

/** La lista se copia porque una captura puede quitar un jefe durante el recorrido. */
function actualizarVecinos(dt) {
  for (const vecino of [...vecinos]) {
    if (!vecino.d && partida.modo === 'juego' && (vecino.pelea > partida.tiempo || vecino.mira)) {
      continue;
    }
    if (partida.modo === 'juego' && (vecino.jefe || vecino.caza || vecino.enojo)) {
      const objetivo = vecino.agente ? objetivoPolicia(vecino) : masCercano(vecino);
      if (!objetivo) {
        continue;
      }
      conJugador(objetivo, () => {
        if (vecino.jefe) {
          if (vecino.entrada > 0) {
            vecino.entrada = Math.max(0, vecino.entrada - dt);
          } else {
            rival(vecino, dt);
          }
        } else if (!vecino.d && vecino.caza) {
          perseguir(vecino, dt);
        } else if (
          !vecino.d &&
          vecino.enojo &&
          !vecinos.some((q) => q.objetivo) &&
          !nubes.some((n) => n.rival)
        ) {
          apuntar(vecino);
        }
      });
      if (partida.modo === 'derrota') {
        return;
      }
      if (vecino.jefe || (!vecino.d && vecino.caza) || partida.modo === 'reintento') {
        continue;
      }
    }
    if (vecino.d > 0) {
      vecino.d = Math.max(0, vecino.d - dt);
      if (!vecino.d && (vecino.enojo || vecino.caza)) {
        avisar(vecino);
      }
      continue;
    }
    if (riesgos.hipo?.p === vecino) {
      continue;
    }
    if (riesgos.charco?.p === vecino && riesgos.charco.edad < 0.42) {
      continue;
    }
    if (vecino.caza) {
      continue;
    }
    if (vecino.objetivo) {
      vecino.aviso -= dt;
      if (vecino.aviso <= 0) {
        nubes.push(vecino.objetivo);
        vecino.objetivo = null;
        sonido(false);
      }
    } else {
      caminar(vecino, dt);
    }
  }
}

/** Recorre de atrás hacia delante: consumir una nube elimina su posición en el array. */
function actualizarProyectiles(dt) {
  for (let indiceNube = nubes.length - 1; indiceNube >= 0; indiceNube--) {
    const nube = nubes[indiceNube];
    const { blanco, vecino, bloqueada } = avanzarNube(nube, dt);
    if (bloqueada) {
      nubes.splice(indiceNube, 1);
      continue;
    }
    if (nube.rival) {
      const victima = equipo().find((q) => !q.reto && distancia(q, nube) < 18 + radioNube(nube));
      if (victima) {
        conJugador(victima, () => tumbar());
        if (partida.modo === 'reintento' || partida.modo === 'derrota') {
          return;
        }
        nubes.splice(indiceNube, 1);
      }
      continue;
    }
    if (blanco) {
      impactarJugador(nube, indiceNube, blanco);
    } else if (vecino) {
      impactarVecino(nube, indiceNube, vecino);
      if (partida.modo !== 'juego') return;
    }
  }
}

/** Durante el adelanto por latencia se usan posiciones históricas y obstáculos actuales. */
function avanzarNube(nube, dt) {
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
    if (!desplazar(nube, paso)) {
      bloqueada = true;
      break;
    }
    if (nube.rival) {
      break;
    }
    const registro =
      vuelo > 1e-8 ? historial.find((r) => r.t >= partida.tiempo - vuelo - 0.005) : null;
    const toca = (q, radio) => {
      const lugar = registro ? registro.cuerpos.get(q) : q;
      return puedeAlcanzar(nube, q, lugar, radio);
    };
    if (partida.competitivo) {
      blanco = equipo().find(
        (q) => q.numero !== nube.autor && !q.d && !q.reto && !q.escudo && toca(q, 28),
      );
    }
    if (blanco) {
      break;
    }
    vecino = vecinos.find((q) => !q.d && !q.entrada && toca(q, 33));
    if (vecino) {
      break;
    }
  }
  return { blanco, vecino, bloqueada };
}

function impactarJugador(nube, indiceNube, blanco) {
  registrarImpacto(nube, blanco);
  const hielo = nube.poder === 'helado';
  conJugador(blanco, () => tumbar(datos.CaidaNino + (hielo ? 1.5 : 0), nube.autor));
  if (hielo && !blanco.recuperando) {
    blanco.hielo = partida.tiempo + blanco.d;
  }
  anotar(
    equipo().find((q) => q.numero === nube.autor),
    true,
  );
  consumirNube(nube, indiceNube, blanco);
}

function impactarVecino(nube, indiceNube, vecino) {
  if (vecino.aerosol > partida.tiempo) {
    consumirNube(nube, indiceNube, vecino);
    return;
  }
  registrarImpacto(nube, vecino);
  vecino.mira = 0;
  vecino.pelea = 0;
  if (vecino.jefe) {
    consumirNube(nube, indiceNube, vecino);
    huir(vecino, nube.autor);
    return;
  }
  for (const fan of terreno.ventiladores) {
    if (fan.visitante?.p === vecino) {
      fan.visitante = null;
    }
  }
  vecino.d = Duracion + (nube.poder === 'helado' ? 1.5 : 0);
  vecino.hielo = nube.poder === 'helado' ? partida.tiempo + vecino.d : 0;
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
    reaccion(vecino, partida.impactos % 2);
  }
  consumirNube(nube, indiceNube, vecino);
  premiar(vecino, nube.autor);
}
