/** Inicio de sala, objetivos y transición a la puerta. El tiempo se mide en segundos. */

import { nivelActual, hayPeligro } from '../motor/catalogo.ts';
import { ajustes, datos, Premio, inicio } from '../base/parametros.js';
import { sumar, crearCorazon } from './vidas.js';
import { equipo, crearVecinos, finalistas, prepararEquipo } from './equipo.js';
import { reiniciarParque, patinadores } from '../mundo/patinodromo.js';
import { nuevaFicha, cerrarSala } from './resumen.js';

import { prepararMundo, campistas } from '../mundo/escenarios.js';
import { limpiarRastro } from './peligros.js';
import { distribuir } from '../mundo/ventiladores.js';
import { excursionistas } from '../mundo/lago.js';
import { nuevaAventura, finEvento } from './eventos.js';
import { cerrarReto } from './retos.js';
import { calmar } from './vecinos.js';

const meta = (sesion) =>
  nivelActual(sesion).meta *
  (sesion.enlace.codigo && !sesion.partida.competitivo ? ajustes.balance.factorCooperativo : 1);
const enSalida = (p) => !p.d && !p.reto && p.x >= 1360 && Math.abs(p.y - 722) <= 82;
const tiempo = (sesion) =>
  Math.floor(Math.ceil(sesion.partida.restante) / 60) +
  ':' +
  String(Math.ceil(sesion.partida.restante) % 60).padStart(2, '0');

export function anotar(sesion, p, duelo) {
  if (!p) {
    return;
  }
  const valor = Premio * (duelo ? ajustes.puntuacion.factorDuelo : 1);
  p.tantos += valor;
  p.ficha.puntos += valor;
  sumar(sesion, valor);
  if (duelo) {
    p.aciertos++;
    sesion.partida.impactos++;
  }
  sesion.eventos.emitir('acierto');
}
// El jefe y su cola de apariciones solo existen durante una sala.

function reiniciarJefe(sesion) {
  sesion.premios.explosiones = [];
  sesion.riesgos.jefe = null;
  sesion.riesgos.personas = sesion.riesgos.pendientes = sesion.riesgos.anuncio = 0;
}

export function iniciar(sesion, indiceSala) {
  const nivel = sesion.catalogo.niveles[indiceSala];
  if (!nivel) throw new RangeError('Nivel inexistente ' + indiceSala);
  sesion.historial.length = 0;
  const avanzarSala = indiceSala === sesion.partida.sala + 1 && sesion.partida.modo === 'resumen';
  sesion.premios.botines = [];
  sesion.terreno.cocodrilos = [];
  for (const p of equipo(sesion)) {
    p.abducido = 0;
    p.hielo = 0;
    p.esperaJabon = 0;
    p.nado = 0;
    p.mordisco = 0;
    if (avanzarSala && p.poder && p.poder.fin > sesion.partida.inicioResumen) {
      p.poder.fin += sesion.partida.tiempo - sesion.partida.inicioResumen;
    } else {
      p.poder = null;
    }
  }
  reiniciarParque(sesion);
  const pendientesVida = avanzarSala
    ? sesion.premios.corazones.map((c) => c.vence - sesion.partida.inicioResumen)
    : [];
  sesion.premios.estallidos = [];
  sesion.premios.ultimoPop = -1;
  sesion.premios.corazones = [];
  for (const p of equipo(sesion)) {
    p.vidas = avanzarSala
      ? sesion.enlace.codigo
        ? Math.max(1, p.vidas)
        : Math.max(ajustes.participantes.vidasIniciales, p.vidas)
      : ajustes.participantes.vidasIniciales;
    p.recuperando = false;
    p.ficha = nuevaFicha();
  }
  if (!indiceSala && sesion.partida.modo !== 'reintento') {
    sesion.partida.baseSala = 0;
  } else if (avanzarSala) {
    sesion.partida.baseSala = sesion.partida.puntos;
  } else if (indiceSala !== sesion.partida.sala) {
    sesion.partida.baseSala = sesion.catalogo.niveles
      .slice(0, indiceSala)
      .reduce((s, n) => s + n.meta * Premio, 0);
  }
  sesion.partida.restante = datos.SegundosCompetitivo;
  sesion.eventos.emitir('cambioMusica');
  sesion.eventos.emitir('salaIniciada');
  reiniciarJefe(sesion);
  sesion.riesgos.hipo = null;
  sesion.riesgos.proximoHipo = nivel.peligros.includes('hipo')
    ? sesion.partida.tiempo + 5 + sesion.azar() * 3
    : Infinity;
  sesion.riesgos.charco = null;
  sesion.riesgos.proximoCharco = nivel.peligros.includes('charco')
    ? sesion.partida.tiempo + 6 + sesion.azar() * 3
    : Infinity;
  prepararMundo(
    sesion,
    indiceSala,
    indiceSala === sesion.partida.sala && sesion.partida.modo === 'reintento',
  );
  sesion.partida.sala = indiceSala;
  limpiarRastro(sesion);
  sesion.partida.impactos = 0;
  sesion.partida.caidas = 0;
  sesion.partida.inicioConfeti = -10;
  sesion.partida.modo = 'juego';
  sesion.partida.puntos = sesion.partida.baseSala;

  sesion.eventos.emitir('limpiarEntrada');
  sesion.nubes.length = 0;
  sesion.partida.recarga = 0;
  sesion.controlesLocales.direccionX = 0;
  sesion.controlesLocales.direccionY = -1;
  Object.assign(sesion.partida.heroe, {
    x: indiceSala ? 525 : 245,
    y: indiceSala ? 808 : 499,
    d: 0,
    escudo: 0,
    dir: 1,
  });
  distribuir(sesion);
  sesion.vecinos.splice(
    0,
    sesion.vecinos.length,
    ...crearVecinos(
      sesion,
      nivel.generador === 'sorteo' || (nivel.generador === 'destino' && nivel.tema !== 'parque')
        ? campistas
        : [inicio, datos.Invitados, datos.Artesanos, finalistas, patinadores, excursionistas][
            nivel.plano ?? 5
          ],
    ),
  );
  if (nivel.plano === 4) {
    sesion.vecinos[5].tipo = 3;
    sesion.vecinos[6].tipo = 4;
  }
  prepararEquipo(sesion);
  nuevaAventura(sesion);
  for (const resto of pendientesVida) {
    crearCorazon(sesion, resto);
  }
}

export function premiar(sesion, p, autor) {
  if (sesion.partida.competitivo) {
    if (hayPeligro(sesion, 'refuerzos') && p.tipo < 3 && ++sesion.riesgos.personas % 2 === 0) {
      sesion.riesgos.pendientes++;
    }
    anotar(
      sesion,
      equipo(sesion).find((q) => q.numero === autor),
      false,
    );
    return;
  }
  if (sesion.partida.impactos >= meta(sesion)) {
    return;
  }
  const autorReal = equipo(sesion).find((q) => q.numero === autor);
  if (autorReal) {
    autorReal.ficha.puntos += Premio;
    autorReal.tantos += Premio;
  }
  if (nivelActual(sesion).objetivo === 'jefes' && !p?.jefe) {
    sumar(sesion, Premio);
    if (hayPeligro(sesion, 'refuerzos') && p.tipo < 3 && ++sesion.riesgos.personas % 2 === 0) {
      sesion.riesgos.pendientes++;
    }
    sesion.eventos.emitir('acierto');
    return;
  }
  sesion.partida.impactos++;
  sumar(sesion, Premio);
  if (sesion.partida.impactos < meta(sesion)) {
    sesion.eventos.emitir('acierto');
    return;
  }
  completar(sesion);
}

export function completar(sesion) {
  for (const p of equipo(sesion)) {
    if (p.reto) {
      cerrarReto(sesion, p);
    }
  }
  limpiarRastro(sesion);
  sesion.riesgos.hipo = null;
  sesion.riesgos.charco = null;
  finEvento(sesion);
  for (const p of equipo(sesion)) {
    p.wc = p.superFin = 0;
  }
  sesion.partida.modo = 'puerta';
  sesion.partida.inicioConfeti = sesion.partida.tiempo;
  sesion.eventos.emitir('celebracion');
  sesion.terreno.cocodrilos = [];
  if (sesion.partida.sala === sesion.catalogo.niveles.length - 1) {
    cerrarSala(sesion, 'victoria');
  }
  sesion.nubes.length = 0;
  for (const p of sesion.vecinos) {
    p.objetivo = null;
    p.enojo = false;
    calmar(p);
    p.mordida = 0;
  }
}
export { meta, enSalida, tiempo };
