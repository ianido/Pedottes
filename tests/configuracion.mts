import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import {
  ajustes,
  niveles,
  validarConfiguracion,
  validarEntidades,
  completarAyuda,
} from '../scripts/configuracion.mts';

validarConfiguracion(ajustes, niveles);
assert.throws(() => validarEntidades({ perro: { persecucion: { velocidad: -1 } } }, {}), /Entidad/);
assert.throws(() => validarEntidades({}, { activo: true, espera: 0 }), /cocodrilos/);
const cambios: ((c: typeof ajustes, n: typeof niveles) => void)[] = [
  (c) => (c.red.estadoMs = 0.05),
  (c) => (c.participantes.maximo = 5),
  (c) => (c.red.movimientoMs = c.red.caducidadMovimientoMs),
  (c) => (c.combate.segundosRecarga = NaN),
  (c) => (c.clima.segundosGiro = -1),
  (c) => Object.assign(c.puntuacion, { puntosImpacto: '10' }),
  (c) => (c.balance.segundosCompetitivo = 0),
  (c) => Object.assign(c.balance, { segundosCompetitvo: 45 }),
  (_, n) => (n[0].peligros = ['desconocido']),
  (_, n) => (n[1].objetivo = 'jefes'),
  (_, n) => (n[0].meta = 0),
];
for (const cambiar of cambios) {
  const c = structuredClone(ajustes),
    n = structuredClone(niveles);
  cambiar(c, n);
  assert.throws(() => validarConfiguracion(c, n));
}

// El JSON alternativo existe solo en memoria. Se compila el mismo reloj que usa el navegador.
const alterno = structuredClone(ajustes);
const segundos = alterno.balance.segundosCompetitivo === 73 ? 74 : 73;
alterno.balance.segundosCompetitivo = segundos;
validarConfiguracion(alterno, niveles);
const ayuda = completarAyuda(await readFile('plantilla.html', 'utf8'), alterno, niveles);
assert(ayuda.includes('Tienes ' + segundos + ' s por sala') && !ayuda.includes('{{'));
const resultado = await build({
  entryPoints: ['tests/reloj.ts'],
  write: false,
  format: 'esm',
  bundle: true,
  platform: 'node',
  plugins: [
    {
      name: 'duracion-de-prueba',
      setup(build) {
        build.onLoad({ filter: /config[\\/]juego\.json$/ }, () => ({
          contents: JSON.stringify(alterno),
          loader: 'json',
        }));
      },
    },
  ],
});
const { reloj }: typeof import('./reloj.ts') = await import(
  'data:text/javascript;base64,' + Buffer.from(resultado.outputFiles[0].contents).toString('base64')
);
assert.equal(reloj, '1:' + String(segundos - 61));
console.log('OK configuración, límites y duración alternativa de', segundos, 's en ayuda y reloj');
