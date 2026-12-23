/** Simular el proxy TLS mediante un puerto efímero de loopback, sin salir a Internet. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { WebSocket } from 'ws';
import { comprobarEspera } from './espera.ts';
import { accesoPrivado } from '../scripts/acceso.ts';
import { crearServidor } from '../scripts/servidor.ts';
import { empaquetar, desempaquetar } from '../src/red/binario.ts';

export async function verificarAcceso() {
  const clave = randomUUID(),
    host = 'prueba.onrender.com',
    origin = 'https://' + host;
  assert.throws(() => accesoPrivado(host, ''));
  assert.throws(() => accesoPrivado('dominio.invalid', clave));
  const sinClave = crearServidor('');
  try {
    await assert.rejects(sinClave.abrir(0, '0.0.0.0'));
  } finally {
    sinClave.cerrar();
  }
  const s = crearServidor('<html lang="es">', accesoPrivado(host, clave));
  try {
    const url = await s.abrir();
    const ws = url.replace('http:', 'ws:') + '/partida';
    const entrar = (ruta: string, cookie = '', dato?: string) =>
      new Promise<{ status?: number; html: string; cabecera?: string }>((resolve, reject) => {
        const body = dato ? new URLSearchParams({ clave: dato }).toString() : '';
        const req = request(
          url + ruta,
          {
            method: dato ? 'POST' : 'GET',
            headers: {
              host,
              origin,
              cookie,
              'Content-Type': 'application/x-www-form-urlencoded',
              'Content-Length': Buffer.byteLength(body),
            },
          },
          (res) => {
            let html = '';
            res.on('data', (d) => (html += d));
            res.on('end', () =>
              resolve({ html, status: res.statusCode, cabecera: res.headers['set-cookie']?.[0] }),
            );
          },
        );
        req.on('error', reject);
        req.end(body);
      });
    assert.equal((await entrar('/salud')).status, 200);
    const inicial = await entrar('/');
    assert(!inicial.html.includes('data-piloto') && !inicial.html.includes(clave));
    assert.equal((await entrar('/entrar', '', randomUUID())).status, 403);
    const autorizado = await entrar('/entrar', '', clave);
    assert.equal(autorizado.status, 303);
    assert(
      autorizado.cabecera &&
        autorizado.cabecera.includes('Secure; HttpOnly; SameSite=Strict') &&
        !autorizado.cabecera.includes(clave),
    );
    const cookie = autorizado.cabecera.split(';')[0];
    const juego = await entrar('/', cookie);
    assert(juego.html.includes('data-piloto="privado"') && !juego.html.includes(clave));
    await once(new WebSocket(ws, { origin, headers: { host } }), 'error');
    await once(
      new WebSocket(ws, { origin: 'https://otro.invalid', headers: { host, cookie } }),
      'error',
    );
    const c = new WebSocket(ws, { origin, headers: { host, cookie } });
    await once(c, 'open');
    c.send(empaquetar({ op: 'crear', alta: { nombre: 'Sol', perfil: 1 } }));
    const [datos, binario] = await once(c, 'message');
    assert(binario && Buffer.isBuffer(datos));
    const respuesta = desempaquetar(datos);
    assert(respuesta && typeof respuesta === 'object' && 'codigo' in respuesta);
    const invitado = await entrar('/invitado');
    assert(invitado.html.includes('data-piloto="invitado"') && !invitado.html.includes(clave));
    await comprobarEspera(s, url, host, clave);
    console.log('OK puerta privada, sesión, origen, salud y WebSocket binario con proxy simulado.');
  } finally {
    s.cerrar();
  }
}
