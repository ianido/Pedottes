import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { request } from 'node:http';
import { WebSocket } from 'ws';
import { accesoPrivado } from '../scripts/acceso.ts';
import { crearServidor } from '../scripts/servidor.ts';
import {
  esquema,
  iniciales,
  origen,
  huella,
  permitido,
  type Consulta,
} from '../servicios/datos.ts';
import { autorizar, tieneSesion } from '../servicios/identidad.ts';
import { gestionar, reservar } from '../servicios/nodos.ts';
import { atender } from '../api/admin.ts';
import { empaquetar, desempaquetar } from '../src/red/binario.ts';
import { nuevoApodo } from '../src/interfaz/apodos.ts';
import { nombreValido } from '../src/juego/participantes.ts';
import { solicitar } from '../src/red/directorio.ts';

async function accesos(q: Consulta) {
  const url = origen + '/api/admin';
  const get = (cookie = '') => new Request(url, { headers: { cookie } });
  const post = (cookie = '', origin = origen, op = 'estado') =>
    new Request(url, {
      method: 'POST',
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: JSON.stringify({ op }),
    });
  const api = (r: Request) => atender(r, async () => q);
  assert(!(await (await api(get())).text()).includes('Añadir servidor'));
  assert.equal((await api(post())).status, 403);
  assert.equal(
    (
      await atender(post(), async () => {
        throw Error('Sin conexión');
      })
    ).status,
    403,
  );
  assert.equal((await api(new Request(url + '?state=falso&code=erroneo'))).status, 403);
  assert.equal((await q('select * from pedottes.admins')).rows.length, 2);
  const email = 'prueba@example.invalid',
    sub = randomUUID(),
    claims = { email, email_verified: true, sub };
  assert.equal(await autorizar(q, 'google', claims, ''), false);
  await q('insert into pedottes.admins(proveedor,correo) values ($1,$2),($3,$2)', [
    'google',
    huella(email),
    'microsoft',
  ]);
  assert.equal(await autorizar(q, 'google', { ...claims, email_verified: false }, ''), false);
  const sesion = await autorizar(q, 'google', claims, '');
  assert(sesion && sesion.includes('HttpOnly') && sesion.includes('Secure'));
  assert.equal(await autorizar(q, 'google', { ...claims, sub: randomUUID() }, ''), false);
  const c = sesion.split(';')[0];
  assert((await (await api(get(c))).text()).includes('Añadir servidor'));
  assert.equal((await api(post(c))).status, 200);
  assert.equal((await api(post(c, 'https://otro.invalid'))).status, 403);
  await q('update pedottes.admins set activo=false where identidad=$1', [sub]);
  assert.equal(await tieneSesion(q, get(c)), false);
  await q('update pedottes.admins set activo=true where identidad=$1', [sub]);
  assert.equal((await api(post(c, origen, 'salir'))).status, 204);
  assert.equal(await tieneSesion(q, get(c)), false);
  const oid = randomUUID(),
    tid = '9188040d-6c67-4c5b-b112-36a304b66dad';
  assert.equal(
    await autorizar(q, 'microsoft', { ...claims, tid: randomUUID(), oid }, 'prueba'),
    false,
  );
  globalThis.fetch = async () => Response.json({ mail: email });
  assert(await autorizar(q, 'microsoft', { ...claims, tid, oid }, 'prueba'));
  assert.equal(
    await autorizar(q, 'microsoft', { ...claims, tid, oid: randomUUID() }, 'prueba'),
    false,
  );
  assert(await permitido(q, get(), 'prueba', 1));
  assert(!(await permitido(q, get(), 'prueba', 1)));
}

export async function verificarDirectorio() {
  for (let perfil = 0; perfil < 5; perfil++) {
    let anterior = '';
    for (let i = 0; i < 300; i++) {
      const apodo = nuevoApodo(perfil, anterior, i === 0);
      assert(nombreValido(apodo) && apodo !== anterior && apodo.split('-').length === 2);
      anterior = apodo;
    }
  }
  const modulo = '@electric-sql/pglite';
  const db = new (await import(modulo)).PGlite();
  const q: Consulta = (sql, args) => db.query(sql, args);
  const previo = globalThis.fetch,
    original = process.env.PEDOTTES_CIFRADO;
  process.env.PEDOTTES_CIFRADO = randomBytes(32).toString('hex');
  const nodos = [1, 2].map((id) => {
    const host = 'pruebas' + id + '.onrender.com',
      clave = randomUUID();
    const alta = {
      op: 'guardar',
      id,
      host,
      clave,
      limite: 1,
      nombre: 'Nodo ' + id,
      region: 'local',
      estado: 'activo',
    };
    return { alta, s: crearServidor('<html lang="es">', accesoPrivado(host, clave)), url: '' };
  });
  try {
    await db.exec(esquema + iniciales);
    await accesos(q);
    for (const n of nodos) n.url = await n.s.abrir();
    globalThis.fetch = async (input, init) => {
      if (input === '/api/directorio')
        return reservar(q, init?.body ? JSON.parse(String(init.body)) : undefined);
      const { host, pathname } = new URL(String(input));
      const n = nodos.find((n) => n.alta.host === host)!;
      return new Promise<Response>((resolve, reject) => {
        const req = request(
          n.url + pathname,
          { method: init?.method, headers: { ...(init?.headers as Record<string, string>), host } },
          (res) => {
            let body = '';
            res.on('data', (b) => (body += b));
            res.on('end', () => resolve(new Response(body, { status: res.statusCode })));
          },
        );
        req.on('error', reject);
        req.end();
      });
    };
    const [uno, dos] = nodos;
    assert.equal((await gestionar(q, { ...uno.alta, clave: randomUUID() })).status, 422);
    for (const n of nodos) {
      assert((await gestionar(q, n.alta)).ok);
      const publico = await (await reservar(q)).text();
      assert(!publico.includes('secreto') && !publico.includes(n.alta.clave));
      assert(
        !(await q('select secreto from pedottes.nodos')).rows.some(
          (f) => f.secreto === n.alta.clave,
        ),
      );
    }
    const crear = async () => (await reservar(q, { op: 'crear', orden: [1, 2] })).json();
    const a = await crear(),
      b = await crear();
    assert.match(a.codigo, /^1\d{4}$/);
    assert.match(b.codigo, /^2\d{4}$/);
    assert.equal((await reservar(q, { op: 'crear', orden: [1, 2] })).status, 503);
    async function conectar(op: string, datos: object) {
      const c = new WebSocket(uno.url.replace('http:', 'ws:') + '/sala', {
        origin: origen,
        headers: { host: uno.alta.host },
      });
      await once(c, 'open');
      c.send(empaquetar({ op, ...datos, alta: { nombre: 'Sol', perfil: 0 } }));
      const [bytes] = await once(c, 'message');
      return desempaquetar(bytes) as Record<string, unknown>;
    }
    assert((await conectar('crear', a)).llave);
    assert((await conectar('crear', a)).error);
    assert((await gestionar(q, { ...uno.alta, clave: '', estado: 'pausa' })).ok);
    assert.equal((await (await reservar(q)).json()).length, 1);
    const pase = await solicitar('unir', a.codigo, 'auto', new AbortController().signal);
    assert((await conectar('unir', pase)).llave);
    const lista = await (await gestionar(q, { op: 'estado' })).json();
    assert.equal(lista[0].pulso.jugadores, 2);
    assert.equal(lista[0].pulso.partidas[0].codigo, a.codigo);
    assert(!JSON.stringify(lista).includes(uno.alta.clave));
    assert((await gestionar(q, { ...uno.alta, clave: '', estado: 'apagado' })).ok);
    assert.equal((await reservar(q, { op: 'unir', codigo: a.codigo })).status, 404);
    assert.equal(uno.s.salas.size, 1);
    assert.equal(dos.s.salas.size, 0);
    console.log(
      'OK PostgreSQL temporal, permisos por proveedor, sesiones, dos servidores, cupos, códigos, pases, mantenimiento y apodos.',
    );
  } finally {
    globalThis.fetch = previo;
    if (original === undefined) delete process.env.PEDOTTES_CIFRADO;
    else process.env.PEDOTTES_CIFRADO = original;
    for (const n of nodos) n.s.cerrar();
    await db.close();
  }
}
