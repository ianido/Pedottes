// Códec de una sala. Cada canal fiable y ordenado recuerda SU última foto enviada.
// Las filas son planas. Las claves son IDs estables, no índices que cambian al salir.
import { red } from './ajustes.mjs';
const redondear = (n) => Math.round(n * 1000) / 1000;
const porId = (filas) => Object.fromEntries(filas.map((f) => [f.id, f]));
export function foto(motor) {
  const actores = motor.actores.map(({ id, puesto, x, y, u, v, puntos, dormidoHasta, seq }) => ({
    id,
    puesto,
    x: redondear(x),
    y: redondear(y),
    u: redondear(u),
    v: redondear(v),
    puntos,
    dormidoHasta,
    seq,
  }));
  const nubes = motor.nubes.map(({ id, x, y }) => ({ id, x: redondear(x), y: redondear(y) }));
  return { t: motor.t, actores: porId(actores), nubes: porId(nubes), impacto: motor.impacto };
}
// Una fila nueva viaja entera. En las demás solo incluimos propiedades distintas.
// null significa que la entidad dejó de existir (por ejemplo, una nube que acertó).
function diferencias(antes, ahora) {
  const cambios = {};
  for (const [id, fila] of Object.entries(ahora)) {
    if (!antes[id]) {
      cambios[id] = fila;
      continue;
    }
    for (const [k, v] of Object.entries(fila)) {
      if (antes[id][k] !== v) (cambios[id] ??= {})[k] = v;
    }
  }
  for (const id of Object.keys(antes)) if (!ahora[id]) cambios[id] = null;
  return cambios;
}
export function paquete(base, nueva) {
  if (!base || Math.floor(base.t / red.foto) !== Math.floor(nueva.t / red.foto))
    return { estado: nueva };
  const delta = { t: nueva.t };
  for (const grupo of ['actores', 'nubes']) {
    const d = diferencias(base[grupo], nueva[grupo]);
    if (Object.keys(d).length) delta[grupo] = d;
  }
  if (nueva.impacto?.id !== base.impacto?.id) delta.impacto = nueva.impacto;
  return { delta };
}
export function reconstruir(base, { estado, delta }) {
  if (estado) return estado;
  if (!base || !delta) return null;
  const resultado = { ...base, ...delta };
  for (const grupo of ['actores', 'nubes']) {
    if (!delta[grupo]) continue;
    const filas = { ...base[grupo] };
    for (const [id, cambio] of Object.entries(delta[grupo])) {
      if (!/^\d+$/.test(id)) continue;
      if (cambio === null) delete filas[id];
      else filas[id] = { ...filas[id], ...cambio };
    }
    resultado[grupo] = filas;
  }
  return resultado;
}

// La base solo avanza si el canal acepta el mensaje. Si la cola crece, saltamos una foto.
export function publicar(canal, estado, p) {
  if (canal.cola > red.cola) return;
  const datos = paquete(canal.base, estado);
  const aplicado = Math.min(red.caducar, estado.t - p.desde);
  if (canal.enviar({ ...datos, yo: p.id, aplicado })) canal.base = estado;
}
