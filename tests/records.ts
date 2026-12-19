import assert from 'node:assert/strict';
import api from '../api/records.ts';

const origen = 'https://prueba.local';
const ruta = origen + '/api/records';
const marca = { modo: 0, apodo: 'Sol', perfil: 2, sala: 11, pts: 380 };
const consultar = (busqueda = '?modo=0') => api.fetch(new Request(ruta + busqueda));
function enviar(datos: unknown, origin = origen, tipo = 'application/json') {
  return api.fetch(
    new Request(ruta, {
      method: 'POST',
      headers: { origin, 'content-type': tipo },
      body: typeof datos === 'string' ? datos : JSON.stringify(datos),
    }),
  );
}

// Cada prueba usa credenciales de ejemplo y un transporte en memoria.
const entorno = process.env;
const original = globalThis.fetch;
try {
  process.env = { ...entorno };
  for (const clave of [
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'KV_REST_API_URL',
    'KV_REST_API_TOKEN',
  ])
    delete process.env[clave];
  const llamadas: unknown[] = [];
  let respuesta: unknown;
  globalThis.fetch = async (url, opciones) => {
    assert.equal(url, origen);
    assert(typeof opciones?.body === 'string');
    llamadas.push(JSON.parse(opciones.body));
    return Response.json(respuesta);
  };
  assert.equal((await consultar()).status, 503);
  process.env.UPSTASH_REDIS_REST_URL = origen;
  process.env.UPSTASH_REDIS_REST_TOKEN = 'prueba';
  assert.equal((await api.fetch(new Request(ruta, { method: 'DELETE' }))).status, 405);
  for (const busqueda of ['', '?modo=3', '?modo=1&modo=2'])
    assert.equal((await consultar(busqueda)).status, 400);
  for (const cambio of [
    { apodo: '<hola>' },
    { modo: '0' },
    { sala: 0 },
    { perfil: 5 },
    { pts: 381 },
    { pts: 0 },
  ])
    assert.equal((await enviar({ ...marca, ...cambio })).status, 400);
  assert.equal((await enviar('{')).status, 400);
  assert.equal((await enviar(marca, 'https://otro.local')).status, 403);
  assert.equal((await enviar(marca, origen, 'text/plain')).status, 403);
  assert.equal(llamadas.length, 0);
  respuesta = { result: 1 };
  assert.equal((await enviar(marca)).status, 204);
  const comando = llamadas[0];
  assert(Array.isArray(comando));
  assert.equal(comando[0], 'EVAL');
  assert.deepEqual(comando.slice(2), [2, 'pedottes:v1:0', 'pedottes:limite', 38057, 'Sol']);
  respuesta = { result: [comando.at(-1), String(comando.at(-2))] };
  const lectura = await consultar();
  assert.equal(lectura.status, 200);
  assert.match(lectura.headers.get('cache-control') ?? '', /s-maxage=15/);
  assert.deepEqual(await lectura.json(), [{ apodo: 'Sol', perfil: 2, sala: 11, pts: 380 }]);
  assert.deepEqual(llamadas[1], ['ZREVRANGE', 'pedottes:v1:0', 0, 4, 'WITHSCORES']);
  respuesta = { result: -1 };
  assert.equal((await enviar(marca)).status, 429);
  for (const fallo of [{ error: 'sin servicio' }, { result: ['incompleto'] }, { result: null }]) {
    respuesta = fallo;
    const res = await consultar();
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), { estado: 'local' });
  }
  console.log(
    'OK API de récords, lectura y escritura simuladas, validación, caché, límite y modo local',
  );
} finally {
  process.env = entorno;
  globalThis.fetch = original;
}
