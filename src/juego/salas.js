/** Inicio de sala, objetivos y transición a la puerta. El tiempo se mide en segundos. */
import { datos, Premio, inicio } from '../base/recursos.js';
import {
  partida,
  enlace,
  premios,
  terreno,
  interfazLocal,
  riesgos,
  controlesLocales,
  sonidoLocal,
  teclas,
  nubes,
} from '../base/estado.js';
import { sumar, crearCorazon } from './vidas.js';
import { sonido, cancelarVoz, sesionSonora, aplausos } from '../audio/efectos.js';
import { historial } from '../red/latencia.js';
import { equipo, vecinos, crearVecinos, finalistas, prepararEquipo } from './equipo.js';
import { reiniciarParque, patinadores } from '../mundo/patinodromo.js';
import { nuevaFicha, cerrarSala } from './resumen.js';
import { reiniciarMusica } from '../audio/musica.js';
import { reiniciarJefe } from './jefes.js';
import { prepararMundo, campistas, ultimaSala } from '../mundo/escenarios.js';
import { limpiarRastro } from './peligros.js';
import { puntero } from '../entrada/escritorio.js';
import { distribuir } from '../mundo/ventiladores.js';
import { excursionistas } from '../mundo/lago.js';
import { nuevaAventura, finEvento } from './eventos.js';
import { cerrarReto } from './retos.js';
import { calmar } from './vecinos.js';
const meta = () => datos.Metas[partida.sala] * (enlace.codigo && !partida.competitivo ? 3 : 1);
const enSalida = (p) => !p.d && !p.reto && p.x >= 1360 && Math.abs(p.y - 722) <= 82;
const tiempo = () =>
  Math.floor(Math.ceil(partida.restante) / 60) +
  ':' +
  String(Math.ceil(partida.restante) % 60).padStart(2, '0');

export function anotar(p, duelo) {
  if (!p) {
    return;
  }
  const valor = Premio * (duelo ? 3 : 1);
  p.tantos += valor;
  p.ficha.puntos += valor;
  sumar(valor);
  if (duelo) {
    p.aciertos++;
    partida.impactos++;
  }
  sonido(true);
}
// Una señal por jefe. Cada navegador construye las partículas localmente.

export function iniciar(indiceSala) {
  historial.length = 0;
  const avanzarSala = indiceSala === partida.sala + 1 && partida.modo === 'resumen';
  premios.botines = [];
  terreno.cocodrilos = [];
  for (const p of equipo()) {
    p.abducido = 0;
    p.hielo = 0;
    p.esperaJabon = 0;
    p.nado = 0;
    p.mordisco = 0;
    if (avanzarSala && p.poder && p.poder.fin > partida.inicioResumen) {
      p.poder.fin += partida.tiempo - partida.inicioResumen;
    } else {
      p.poder = null;
    }
  }
  reiniciarParque();
  const pendientesVida = avanzarSala
    ? premios.corazones.map((c) => c.vence - partida.inicioResumen)
    : [];
  premios.estallidos = [];
  premios.ultimoPop = -1;
  premios.corazones = [];
  for (const p of equipo()) {
    p.vidas = avanzarSala ? (enlace.codigo ? Math.max(1, p.vidas) : Math.max(3, p.vidas)) : 3;
    p.recuperando = false;
    p.ficha = nuevaFicha();
  }
  if (!indiceSala && partida.modo !== 'reintento') {
    partida.baseSala = 0;
  } else if (avanzarSala) {
    partida.baseSala = partida.puntos;
  } else if (indiceSala !== partida.sala) {
    partida.baseSala = datos.Metas.slice(0, indiceSala).reduce((s, m) => s + m * Premio, 0);
  }
  partida.restante = datos.SegundosCompetitivo;
  reiniciarMusica();
  interfazLocal.ultimoDestello = -10;
  reiniciarJefe();
  riesgos.hipo = null;
  riesgos.proximoHipo = indiceSala === 2 ? partida.tiempo + 5 + Math.random() * 3 : Infinity;
  riesgos.charco = null;
  riesgos.proximoCharco = indiceSala === 1 ? partida.tiempo + 6 + Math.random() * 3 : Infinity;
  prepararMundo(indiceSala, indiceSala === partida.sala && partida.modo === 'reintento');
  partida.sala = indiceSala;
  limpiarRastro();
  partida.impactos = 0;
  partida.caidas = 0;
  partida.inicioConfeti = -10;
  partida.modo = 'juego';
  partida.puntos = partida.baseSala;
  puntero.usar = false;
  teclas.clear();
  nubes.length = 0;
  partida.recarga = 0;
  controlesLocales.direccionX = 0;
  controlesLocales.direccionY = -1;
  Object.assign(partida.heroe, {
    x: indiceSala ? 525 : 245,
    y: indiceSala ? 808 : 499,
    d: 0,
    escudo: 0,
    dir: 1,
  });
  distribuir();
  vecinos.splice(
    0,
    vecinos.length,
    ...crearVecinos(
      indiceSala >= 6
        ? campistas
        : [inicio, datos.Invitados, datos.Artesanos, finalistas, patinadores, excursionistas][
            indiceSala
          ],
    ),
  );
  if (indiceSala === 4) {
    vecinos[5].tipo = 3;
    vecinos[6].tipo = 4;
  }
  prepararEquipo();
  nuevaAventura();
  for (const resto of pendientesVida) {
    crearCorazon(resto);
  }
  cancelarVoz();
  sonidoLocal.ultimaVoz = -5;
  if (sonidoLocal.mudo || partida.modo === 'inicio') {
    sesionSonora('auto');
  }
}

export function premiar(p, autor) {
  if (partida.competitivo) {
    if (partida.sala === 2 && p.tipo < 3 && ++riesgos.personas % 2 === 0) {
      riesgos.pendientes++;
    }
    anotar(
      equipo().find((q) => q.numero === autor),
      false,
    );
    return;
  }
  if (partida.impactos >= meta()) {
    return;
  }
  const autorReal = equipo().find((q) => q.numero === autor);
  if (autorReal) {
    autorReal.ficha.puntos += Premio;
    autorReal.tantos += Premio;
  }
  if ((partida.sala === 2 || partida.sala === 3) && !p?.jefe) {
    sumar(Premio);
    if (partida.sala === 2 && p.tipo < 3 && ++riesgos.personas % 2 === 0) {
      riesgos.pendientes++;
    }
    sonido(true);
    return;
  }
  partida.impactos++;
  sumar(Premio);
  if (partida.impactos < meta()) {
    sonido(true);
    return;
  }
  completar();
}

export function completar() {
  for (const p of equipo()) {
    if (p.reto) {
      cerrarReto(p);
    }
  }
  limpiarRastro();
  riesgos.hipo = null;
  riesgos.charco = null;
  finEvento();
  for (const p of equipo()) {
    p.wc = p.superFin = 0;
  }
  partida.modo = 'puerta';
  partida.inicioConfeti = partida.tiempo;
  aplausos();
  terreno.cocodrilos = [];
  if (partida.sala === ultimaSala) {
    cerrarSala('victoria');
  }
  nubes.length = 0;
  for (const p of vecinos) {
    p.objetivo = null;
    p.enojo = false;
    calmar(p);
    p.mordida = 0;
  }
}
export { meta, enSalida, tiempo };
