/** Instantáneas y diferencias sobre un canal fiable y ordenado. No transmite objetos gráficos. */

import { equipo } from '../juego/equipo.js';
// Cada canal fiable y ordenado conserva su propia última foto enviada.
// Se redondea únicamente la copia de red, nunca las coordenadas de la simulación.
const omitir = new Set([
  'padre',
  'pasos',
  'visitante',
  'historia',
  'frase',
  'hasta',
  'mov',
  'rumbo',
  'cambio',
  'recalcular',
  'toques',
  'orden',
  'ultimoToque',
  'espera',
  'pisadas',
]);

export function foto(sesion) {
  const { terreno, partida, premios, riesgos, nubes, vecinos } = sesion;
  const filtrar = (k, v) =>
    omitir.has(k) ? undefined : typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
  return JSON.parse(
    JSON.stringify(
      {
        plano: terreno.plano,
        clima: terreno.clima,
        aventura: partida.aventura,
        inicioResumen: partida.inicioResumen,
        cocodrilos: terreno.cocodrilos,
        corazones: premios.corazones,
        botines: premios.botines,
        explosiones: premios.explosiones,
        estallidos: premios.estallidos,
        competitivo: partida.competitivo,
        restante: partida.restante,
        sala: partida.sala,
        t: partida.tiempo,
        caidas: partida.caidas,
        impactos: partida.impactos,
        puntos: partida.puntos,
        modo: partida.modo,
        fiesta: partida.inicioConfeti,
        personas: riesgos.personas,
        pendientes: riesgos.pendientes,
        anuncio: riesgos.anuncio,
        ola: riesgos.ola,
        vecinos,
        nubes,
        ventiladores: terreno.ventiladores,
        charco: riesgos.charco,
        hipo: riesgos.hipo,
        rastro: riesgos.rastro,
        jugadores: equipo(sesion),
      },
      filtrar,
    ),
  );
}

const listas = ['jugadores', 'vecinos', 'nubes', 'ventiladores'];

function cambios(previo, actual) {
  const delta = {};
  for (const k of Object.keys(actual)) {
    const v = actual[k];
    if (
      v !== previo[k] &&
      (typeof v !== 'object' || JSON.stringify(v) !== JSON.stringify(previo[k]))
    ) {
      delta[k] = v;
    }
  }
  for (const k of Object.keys(previo)) {
    if (!Object.hasOwn(actual, k)) {
      delta[k] = null;
    }
  }
  return delta;
}

export function paquete(base, estado) {
  if (
    !base ||
    base.sala !== estado.sala ||
    base.modo !== estado.modo ||
    Math.floor(base.t) !== Math.floor(estado.t)
  ) {
    return {
      estado,
    };
  }
  const delta = {};
  const filas = [];
  for (const grupo of listas) {
    const a = base[grupo];
    const b = estado[grupo];
    if (a.length !== b.length) {
      delta[grupo] = b;
      continue;
    }
    b.forEach((p, i) => {
      const d = cambios(a[i], p);
      if (Object.keys(d).length) {
        filas.push([grupo, i, d]);
      }
    });
  }
  for (const k of Object.keys(estado)) {
    if (!listas.includes(k) && JSON.stringify(base[k]) !== JSON.stringify(estado[k])) {
      delta[k] = estado[k];
    }
  }
  return {
    delta,
    filas,
  };
}

export function reconstruir(base, mensaje) {
  if (mensaje.estado) {
    return mensaje.estado;
  }
  if (!base || !mensaje.delta || !Array.isArray(mensaje.filas)) {
    return null;
  }
  const estado = {
    ...base,
    ...mensaje.delta,
  };
  for (const k of listas) {
    if (!mensaje.delta[k]) {
      estado[k] = base[k].slice();
    }
  }
  for (const fila of mensaje.filas) {
    if (!Array.isArray(fila) || fila.length !== 3) return null;
    const [k, i, d] = fila;
    if (
      !listas.includes(k) ||
      !Number.isInteger(i) ||
      !estado[k]?.[i] ||
      !d ||
      typeof d !== 'object'
    ) {
      return null;
    }
    estado[k][i] = {
      ...estado[k][i],
      ...d,
    };
  }
  return estado;
}
