// Cargar la función sin empaquetar para comprobar las importaciones nativas de Node.
import './tests/records.ts';

// Mismo grafo de módulos que la web, con DOM y audio simulados.
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';

const canvas = { getContext: () => ({}) };
class Frase {
  text: string;
  constructor(text: string) {
    this.text = text;
  }
}
const controles = {
  canvas,
  '#salir': { blur() {} },
  '#salida': {
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
  },
  '#detalleSalida': {},
  '#volver': {},
  '#confirmarSalida': {},
  '#inicio': {},
  '#aviso': {},
  '#nombre': { focus() {}, blur() {} },
  form: {},
};

Object.assign(globalThis, {
  SpeechSynthesisUtterance: Frase,
  window: {
    matchMedia: () => ({ matches: false }),
    speechSynthesis: { getVoices: () => [{ localService: true, lang: 'es-ES' }], cancel() {} },
  },
  Image: class {},
  document: {
    querySelector: (s: keyof typeof controles) => controles[s],
    querySelectorAll: () => [],
  },
});

// Cada prueba obtiene su propia copia de los módulos con los recursos incrustados.
for (const prueba of ['regresion', 'podio', 'voces']) {
  const salida = 'obj/' + prueba + '.mjs';
  await build({
    entryPoints: ['tests/' + prueba + '.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: salida,
    loader: { '.png': 'dataurl', '.wav': 'dataurl', '.mp3': 'dataurl' },
  });
  if (prueba === 'voces')
    Object.assign(globalThis, {
      window: { navigator: { maxTouchPoints: 5 } },
      document: { querySelector: () => canvas },
    });
  await import(pathToFileURL(salida).href);
}
