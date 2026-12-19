/** Verifica el grafo de importaciones ejecutables, incluidas las reexportaciones. */
import { build } from 'esbuild';
import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const entradas = (await readdir('src', { recursive: true }))
  .filter((n) => /\.[jt]s$/.test(n))
  .map((n) => resolve('src', n));
const {
  metafile: { inputs },
} = await build({
  entryPoints: entradas,
  bundle: true,
  write: false,
  outdir: 'obj/grafo',
  metafile: true,
  loader: { '.png': 'file', '.wav': 'file' },
});
const grafo = new Map(
  Object.entries(inputs)
    .filter(([n]) => n.startsWith('src/'))
    .map(([n, f]) => [n, f.imports.map((i) => i.path)]),
);
const motor = (n) => /^src\/(motor\/|mundo\/|juego\/|base\/(estado|parametros)\.js$)/.test(n);
function alcanzables(origen) {
  const vistos = new Set();
  const cola = [origen];
  while (cola.length) {
    const n = cola.pop();
    if (!grafo.has(n) || vistos.has(n)) continue;
    vistos.add(n);
    for (const destino of grafo.get(n)) cola.push(destino);
  }
  return vistos;
}
const caminos = new Map([...grafo.keys()].map((n) => [n, alcanzables(n)]));
let logica = 0;
assert.equal(grafo.size, entradas.length, 'Hay archivos sin analizar');
for (const [n, enlaces] of grafo) {
  const grupo = [...caminos.get(n)].filter((d) => caminos.get(d).has(n));
  assert(grupo.length === 1 && !enlaces.includes(n), 'Ciclo de dependencias: ' + grupo.join(', '));
  if (!motor(n)) continue;
  logica++;
  for (const destino of enlaces)
    assert(
      motor(destino) ||
        [
          'recursos/juego.json',
          'config/juego.json',
          'config/niveles.json',
          'config/destinos.json',
          'config/habilidades.json',
        ].includes(destino),
      n + ' depende de ' + destino,
    );
}
console.log(
  'Arquitectura:',
  grafo.size,
  'módulos sin ciclos,',
  logica,
  'módulos del motor sin dependencias de presentación ni transporte.',
);
