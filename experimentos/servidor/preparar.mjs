import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
mkdirSync('obj', { recursive: true });
await build({
  stdin: {
    contents: `
  export { crearServidor } from '../../scripts/servidor.ts';
  export { crearMesa } from '../../tests/mesa.ts';
  export { foto, reconstruir } from '../../src/red/mensajes.ts';
  export { leerInstantanea } from '../../src/red/replica.ts';
  export { SesionJuego } from '../../src/motor/sesion.ts';
  export { iniciar } from '../../src/juego/salas.ts';
  export { empaquetar, empaquetarEstado, desempaquetar } from '../../src/red/binario.ts';
  `,
    resolveDir: process.cwd(),
  },
  outfile: 'obj/juego.mjs',
  bundle: true,
  external: ['ws'],
  platform: 'node',
  format: 'esm',
});
const { crearMesa, foto, empaquetar } = await import('./obj/juego.mjs');
const planos = [0, 3, 5].map((n) => {
  const m = crearMesa(10, n);
  const estado = foto(m.anfitrion);
  const muebles = m.anfitrion.terreno.muebles.map((r) => r.slice(0, 4));
  m.sala.cerrar();
  return { estado, muebles };
});
// Extraer los índices del códec sin cambiar las exportaciones del juego.
const codigo = readFileSync('../../src/red/binario.ts', 'utf8');
const palabras = codigo.match(/const palabras\s*=\s*\x60([^\x60]+)\x60/)[1].split(/\s+/);
if (palabras.some((p, i) => empaquetar(p)[1] !== 42 + i)) throw Error('Ha cambiado PD1');
writeFileSync(
  'obj/datos.json',
  JSON.stringify({
    planos,
    palabras,
    config: JSON.parse(readFileSync('../../config/juego.json', 'utf8')),
  }),
);
