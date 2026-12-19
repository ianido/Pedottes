import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import {
  ajustes,
  niveles,
  validarConfiguracion,
  validarEntidades,
  completarAyuda,
} from '../scripts/configuracion.mjs';

validarConfiguracion(ajustes, niveles);
assert.throws(() => validarEntidades({ perro: { persecucion: { velocidad: -1 } } }, {}), /Entidad/);
assert.throws(() => validarEntidades({}, { activo: true, espera: 0 }), /cocodrilos/);
for (const cambiar of [
  (c) => (c.red.estadoMs = 0.05),
  (c) => (c.participantes.maximo = 5),
  (c) => (c.red.movimientoMs = c.red.caducidadMovimientoMs),
  (c) => (c.combate.segundosRecarga = NaN),
  (c) => (c.clima.segundosGiro = -1),
  (c) => (c.puntuacion.puntosImpacto = '10'),
  (c) => (c.balance.segundosCompetitivo = 0),
  (c) => (c.balance.segundosCompetitvo = 45),
  (_, n) => (n[0].peligros = ['desconocido']),
  (_, n) => (n[1].objetivo = 'jefes'),
  (_, n) => (n[0].meta = 0),
]) {
  const [c, n] = structuredClone([ajustes, niveles]);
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
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      "import {SesionJuego} from './src/motor/sesion.ts';",
      "import {iniciar,tiempo} from './src/juego/salas.ts';",
      "import {admitir} from './src/juego/participantes.ts';",
      "import {simularIntervalo} from './src/motor/reloj.ts';",
      "const s=new SesionJuego(); s.partida.competitivo=true; s.enlace.codigo='12345'; iniciar(s,0);",
      "admitir(s,{nombre:'Bot',perfil:1}); simularIntervalo(s,1);",
      'export const reloj=tiempo(s);',
    ].join('\n'),
  },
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
const { reloj } = await import(
  'data:text/javascript;base64,' + Buffer.from(resultado.outputFiles[0].contents).toString('base64')
);
assert.equal(reloj, '1:' + String(segundos - 61));
console.log('OK configuración, límites y duración alternativa de', segundos, 's en ayuda y reloj');
