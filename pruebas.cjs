// Mismo grafo de módulos que la web, con DOM y audio simulados.
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const canvas = { getContext: () => ({}) };
global.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};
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

globalThis.assert = assert;
globalThis.window = {
  matchMedia: () => ({ matches: false }),
  speechSynthesis: { getVoices: () => [{ localService: true, lang: 'es-ES' }], cancel() {} },
};
globalThis.Image = class {};
globalThis.document = { querySelector: (s) => controles[s], querySelectorAll: () => [] };
buildSync({
  entryPoints: ['tests/regresion.js'],
  bundle: true,
  platform: 'node',
  outfile: 'obj/regresion.cjs',
  loader: { '.png': 'dataurl', '.wav': 'dataurl' },
});
require('./obj/regresion.cjs');
// Contrato de la API sin escribir datos en la tabla pública.
async function probarRecords() {
  const api = require('./api/records.js');
  const req = {
    method: 'GET',
    query: { modo: '0' },
    headers: {
      'content-type': 'application/json',
      host: 'prueba.local',
      origin: 'https://prueba.local',
    },
  };
  const res = {
    setHeader() {},
    status(s) {
      this.s = s;
      return this;
    },
    end() {
      return this.s;
    },
    json(a) {
      this.a = a;
      return this.s;
    },
  };
  const env = { ...process.env },
    original = global.fetch;
  try {
    for (const k of [
      'UPSTASH_REDIS_REST_URL',
      'UPSTASH_REDIS_REST_TOKEN',
      'KV_REST_API_URL',
      'KV_REST_API_TOKEN',
    ])
      delete process.env[k];
    assert.equal(await api(req, res), 503);
    process.env.UPSTASH_REDIS_REST_URL = 'https://prueba.local';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'prueba';
    let registro;
    global.fetch = async (url, o) => {
      const comando = JSON.parse(o.body);
      if (comando[0] === 'EVAL') registro = [comando.at(-1), comando.at(-2)];
      return { ok: true, json: async () => ({ result: comando[0] === 'EVAL' ? 1 : registro }) };
    };
    const post = {
      ...req,
      method: 'POST',
      body: { modo: 0, apodo: 'Sol', perfil: 2, sala: 11, pts: 380 },
    };
    assert.equal(await api({ ...post, body: { ...post.body, apodo: '<hola>' } }, res), 400);
    assert.equal(await api(post, res), 204);
    assert.equal(await api(req, res), 200);
    assert.deepEqual(res.a, [{ apodo: 'Sol', perfil: 2, sala: 11, pts: 380 }]);
    console.log('OK API de récords con almacenamiento simulado y sin credenciales');
  } finally {
    process.env = env;
    global.fetch = original;
  }
}
probarRecords().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
