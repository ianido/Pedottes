import { esResultado } from '../entrada/zonas.ts';
import { reducido } from '../audio/efectos.ts';
import type { Jugador } from '../motor/entidades.ts';
/** Objetivos, puerta, vidas, información de red y avisos de fin de sala. */

import { texto, barra, etiqueta, tinta, circulo } from './lienzo.ts';
import {
  sesion,
  partida,
  terreno,
  riesgos,
  controlesLocales,
  enlace,
  sonidoLocal,
  extras,
} from '../interfaz/sesion.ts';
import { equipo, perfiles, policia } from '../juego/equipo.ts';
import { meta, enSalida, tiempo } from '../juego/salas.ts';
import { tactil } from '../base/pantalla.ts';
import { puertaJefe } from './avisos.ts';
import { ultimaSala } from '../mundo/escenarios.ts';
import { g, nombreValido } from '../base/pantalla.ts';
import { dibujarResumen } from './resumen.ts';
import { mostrarJugadores, avatar } from './actores.ts';
import { puedeDonar } from '../juego/vidas.ts';
import { segundosReto } from '../juego/retos.ts';
import { poderDe, comidas } from '../juego/botines.ts';
import { indicadorPoder } from './objetos.ts';
import { avisoLago } from './entorno.ts';
function cabeceraEscritorio(abierta: boolean) {
  texto('PEDOTTES!', 120, 31, 33, '#ffda43');
  texto(
    partida.sala >= 6
      ? partida.sala + 1 + ' • ' + (terreno.mundo?.nombre ?? '')
      : [
          '1 • LA CASA',
          '2 • SALÓN ARCADE',
          '3 • EL TALLER',
          '4 • LA FERIA',
          '5 • PATINÓDROMO',
          '6 • EL PARQUE',
        ][partida.sala],
    120,
    68,
    19,
  );
  if (partida.competitivo) {
    const lista = equipo(sesion).sort((a, b) => a.numero - b.numero);
    lista.forEach((p, i) => {
      if (lista.length > 4) {
        const nombre = p.nombre.length > 7 ? p.nombre.slice(0, 6) + '…' : p.nombre;
        texto(
          nombre + ' ' + p.vidas + '♥ ' + p.tantos,
          310 + 133 * (i % 5),
          26 + 38 * Math.floor(i / 5),
          14,
          p === partida.heroe ? '#ffe372' : '#bcfaff',
        );
        return;
      }
      const x = 411 + 344 * (i % 2);
      const y = 27 + 37 * Math.floor(i / 2);
      texto(
        p.nombre + '  ' + p.vidas + '♥  ' + p.tantos + ' pts  ' + p.aciertos + '★',
        x,
        y,
        16,
        p === partida.heroe ? '#ffe372' : '#bcfaff',
      );
    });
  } else {
    if (partida.sala === 2 || partida.sala === 3) {
      texto(
        (partida.sala === 2 ? 'Encuentros   ' : 'Espanta a los jefes   ') +
          partida.impactos +
          ' / ' +
          meta(sesion),
        430,
        23,
        21,
        '#ffe372',
      );
      texto(
        partida.sala === 3
          ? '¡Cuidado con las nubes rosas!'
          : 'Personas  ' + (riesgos.personas % 2) + ' / 2   •   En espera  ' + riesgos.pendientes,
        430,
        49,
        16,
      );
    } else {
      texto(
        abierta
          ? '¡Cruza la puerta verde!'
          : 'Travesuras  ' + partida.impactos + ' / ' + meta(sesion) + ' impactos',
        430,
        28,
        21,
        abierta ? '#99ffae' : 'white',
      );
    }
    for (let i = 0; i < meta(sesion); i++) {
      const a = 344 / meta(sesion);
      barra(
        258 + a * i,
        partida.sala >= 2 ? 67 : 51,
        a - 5,
        partida.sala >= 2 ? 11 : 22,
        i < partida.impactos ? '#b2f553' : '#69577c',
        6,
      );
    }
    texto('VIDAS', 681, 24, 17, '#ffd868');
    texto('♥ × ' + partida.heroe.vidas, 681, 58, 28, '#ff7997');
    texto(partida.puntos, 822, 33, 32);
    texto('PUNTOS', 822, 68, 15, '#ffdf78');
  }
  if (!tactil) {
    for (const [x, tecla, accion] of [
      [114, 'WASD / ↑↓←→', 'Mover'],
      [335, 'RATÓN + F', 'Apuntar / avanzar'],
      [558, 'CLIC / ESPACIO', 'Lanzar'],
      [747, 'E', 'Usar'],
      [869, 'M', 'Sonido'],
      [993, 'R', 'Reiniciar audio'],
    ] as const) {
      texto(tecla, x, 943, 21, '#ffda43');
      texto(accion, x, 975, x === 993 ? 15 : 18);
    }
  }
}

export function tablero() {
  const abierta = partida.modo === 'puerta';
  if (!tactil) {
    cabeceraEscritorio(abierta);
  }
  if (partida.sala === 2) {
    puertaJefe();
  }
  if (partida.sala < ultimaSala || partida.competitivo) {
    if (partida.competitivo && abierta) {
      barra(1360, 640, 170, 164, '#64ff9977', 14);
      etiqueta(
        equipo(sesion).filter(enSalida).length + ' / ' + equipo(sesion).length,
        1446,
        818,
        105,
        '#abffab',
      );
    }
    g.save();
    g.translate(560, 0);
    barra(912, 656, 76, 132, tinta);
    barra(919, 663, 69, 118, abierta ? '#6df994' : '#b88164');
    if (abierta) {
      texto('➜', 950 + 5 * Math.sin(partida.tiempo * 6), 721, 45, tinta);
      etiqueta(
        partida.sala === ultimaSala ? 'META' : 'SALA ' + (partida.sala + 2),
        909,
        636,
        102,
        '#baffae',
      );
    } else {
      if (partida.competitivo) {
        etiqueta(tiempo(sesion), 909, 636, 105, '#ffdc56');
      }
      barra(936, 699, 29, 34, tinta, 14);
      barra(941, 705, 19, 22, '#b88164');
      barra(931, 716, 39, 28, '#ffdc4c', 5);
      circulo(950, 728, 4, tinta);
    }
    g.restore();
  }
}

export function final() {
  if (esResultado(partida.modo)) {
    return dibujarResumen();
  }
  const edad = partida.tiempo - partida.inicioConfeti;
  if (edad < 3 && !reducido?.matches) {
    for (let i = 0; i < 155; i++) {
      const y = edad * (405 + (i % 8) * 26) - (i % 17) * 37;
      g.save();
      g.translate(((i * 151) % 1560) + 22 * Math.sin(i + edad * 5), y);
      g.rotate(edad * 6 + i);
      g.fillStyle = ['#fc6d97', '#ffda30', '#62f8cd', '#afa0ff'][i % 4];
      g.fillRect(-5, -9, 10, 18);
      g.restore();
    }
  }
}

export function panel() {
  if (partida.modo === 'juego' || partida.modo === 'puerta') {
    mostrarJugadores();
  }
  if (partida.heroe.recuperando && (partida.modo === 'juego' || partida.modo === 'puerta')) {
    const segundos = Math.ceil(partida.heroe.d);
    const y = partida.heroe.y < 450 ? 760 : 214;
    barra(464, y - 48, 632, 98, '#30213ef5', 22);
    texto(
      'Espera ' + segundos + (segundos === 1 ? ' segundo' : ' segundos') + ' para recuperarte',
      780,
      y - 12,
      28,
      '#ffdf68',
    );
    texto(
      equipo(sesion).some((p) => puedeDonar(p, partida.heroe))
        ? 'Volverás con 3 vidas o pueden donarte una ahora'
        : 'Volverás con 3 vidas y 2 s de escudo',
      780,
      y + 21,
      19,
    );
  }
  if (
    partida.competitivo &&
    (partida.modo === 'puerta' || partida.modo === 'juego') &&
    equipo(sesion).length < 2
  ) {
    etiqueta('Esperando a otro jugador…', 780, 175, 320, '#ffdf77');
  }
  if (partida.heroe.reto && (partida.modo === 'juego' || partida.modo === 'puerta')) {
    const q = partida.heroe.reto;
    g.fillStyle = '#22183299';
    g.fillRect(0, 90, 1560, 826);
    barra(392, 254, 776, 480, '#ffd34f', 36);
    barra(400, 262, 760, 464, tinta, 30);
    const queda = Math.max(0, Math.min(segundosReto, q.vence - partida.tiempo));
    const color = queda <= 5 ? '#ff9990' : '#9bf4e5';
    texto(q.cofre ? '¡Cofre sorpresa!' : '¡Estás en la cárcel!', 780, 315, 43, '#ffdc56');
    texto(Math.ceil(queda) + ' s', 508, 361, 25, color);
    barra(568, 353, 520, 16, '#62457a', 8);
    if (queda > 0) {
      barra(568, 353, (520 * queda) / segundosReto, 16, color, 8);
    }
    texto(
      q.cofre
        ? 'Acierta y gana una comida'
        : q.titulo
          ? 'Para salir, responde la pregunta'
          : 'Para salir, resuelve esta operación',
      780,
      406,
      28,
    );
    if (q.titulo) {
      texto(q.titulo, 780, 475, 29, '#b2fa78');
      texto(q.opciones.map((s, i) => i + 1 + '. ' + s).join('     '), 780, 524, 24);
      texto(controlesLocales.respuesta || '?', 780, 567, 31, '#ffda43');
    } else {
      texto(
        q.a + (q.suma ? ' + ' : ' − ') + q.b + ' = ' + (controlesLocales.respuesta || '?'),
        780,
        514,
        62,
        '#b2fa78',
      );
    }
    texto(controlesLocales.errorReto, 780, 608, 25, '#ffb994');
    texto(
      tactil
        ? 'Toca tu respuesta y pulsa ✓'
        : q.titulo
          ? 'Escribe 1, 2 o 3 y pulsa Enter'
          : 'Escribe el resultado y pulsa Enter',
      780,
      655,
      24,
    );
    texto(
      q.cofre
        ? 'Al llegar a cero, el cofre se cierra sin premio.'
        : 'Al llegar a cero, sales sin perder vidas.',
      780,
      697,
      18,
      '#ffdc84',
    );
  }
  if (!tactil || !['juego', 'puerta'].includes(partida.modo)) {
    texto(enlace.codigo ? 'PARTIDA  ' + enlace.codigo : 'INDIVIDUAL', 1183, 33, 29, '#ffda43');
    texto(
      enlace.codigo
        ? (partida.competitivo ? 'COMPETITIVO' : 'COLABORATIVO') +
            '  •  ' +
            equipo(sesion).length +
            (extras.length ? ' jugadores' : ' jugador')
        : perfiles[partida.perfil],
      1183,
      69,
      18,
    );
  }
  if (!tactil) {
    texto(
      'B  ♫  ' + (sonidoLocal.conMusica && !sonidoLocal.mudo ? 'ON' : 'OFF'),
      1480,
      955,
      17,
      '#ffda43',
    );
  }
  if ((tactil || terreno.mundo?.aire) && partida.modo === 'juego') {
    if (partida.heroe.poder && poderDe(sesion, partida.heroe)) {
      etiqueta(
        comidas[partida.heroe.poder.tipo].nombre +
          ' ' +
          Math.ceil(partida.heroe.poder.fin - partida.tiempo) +
          ' s',
        1195,
        139,
        185,
        '#ffe564',
      );
    }
  } else if (poderDe(sesion, partida.heroe) && partida.modo === 'juego') {
    indicadorPoder();
  } else if (!tactil) {
    texto(
      partida.competitivo
        ? partida.modo === 'puerta'
          ? '¡Todos a la zona verde!'
          : tiempo(sesion) + '   •   Rival +30   /   Vecino +10'
        : enlace.codigo
          ? 'Esc • Salir de la partida'
          : policia(partida.heroe)
            ? 'Atrapa por contacto'
            : partida.sala === 3
              ? '¡Dos jefes por ronda!'
              : partida.sala === 5
                ? 'Nada menos de 3 s'
                : 'E • Baño, cofre o ventilador',
      1240,
      954,
      15,
    );
  }
  if (terreno.mundo?.agua && partida.modo === 'juego') {
    avisoLago();
  }
  if (partida.sala === 3 && riesgos.anuncio) {
    etiqueta('¡Llegan dos jefes!', 780, 200, 230, '#ffdc62');
  }
}
const entradas: (Pick<Jugador, 'nombre' | 'perfil'> & { inicio?: number })[] = [];

export function avisarEntrada(p: Pick<Jugador, 'nombre' | 'perfil'>) {
  if (nombreValido(p.nombre) && Number.isInteger(p.perfil) && p.perfil >= 0 && p.perfil < 5) {
    entradas.push({
      nombre: p.nombre,
      perfil: p.perfil,
    });
  }
}

export function bienvenida() {
  const p = entradas[0];
  if (!p) {
    return;
  }
  p.inicio ??= performance.now();
  if (performance.now() - p.inicio > 2600) {
    entradas.shift();
    return;
  }
  barra(499, 115, 562, 104, '#ffce49', 25);
  barra(505, 121, 550, 92, tinta, 20);
  g.save();
  g.translate(570, 177);
  avatar({
    ...p,
    traje: 0,
    dir: 1,
    d: 0,
  });
  g.restore();
  texto('Se unió ' + p.nombre, 820, 167, 28, '#fff4a7');
}
export { entradas };
