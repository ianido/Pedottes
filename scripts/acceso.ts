import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const formulario = `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pedottes · Partida privada</title>
<style>*{box-sizing:border-box}body{margin:0;background:#251b3b;color:white;display:grid;place-items:center;min-height:100dvh;font:18px system-ui}
main{background:#392953;padding:2rem;border-radius:26px;width:min(92%,420px);box-shadow:0 10px #170e29}
h1{color:#ffde59;letter-spacing:-2px;margin:0}h2{font-size:1.2rem}p{color:#eadfff;font-size:.95rem}
input,button{font:inherit;border:none;border-radius:12px;padding:.9rem;width:100%;margin:.5rem 0}
button{background:#bdfa67;color:#251b3b;cursor:pointer;font-weight:800}strong{color:#ffb9cd}</style>
<main><h1>¡PEDOTTES!</h1><h2>Partida privada</h2>
<form method="post" action="/entrar"><label>Clave de invitación<input name="clave" type="password" maxlength="128" required autocomplete="off"></label>
<!-- ERROR --><button>Entrar al juego</button></form>
<p>Usa la clave que te compartió el organizador. El código de cinco cifras se usa después, dentro del juego.</p></main></html>`;

export function accesoPrivado(host: string, clave: string) {
  if (
    !/^[a-z0-9-]+\.onrender\.com$/.test(host) ||
    clave.length < 24 ||
    clave.length > 128 ||
    clave.trim() !== clave
  )
    throw Error('Revisa RENDER_EXTERNAL_HOSTNAME y PILOTO_CLAVE (24–128 caracteres).');
  const origen = 'https://' + host;
  const secreto = Buffer.from(clave);
  // La cookie dura hasta que se cierra la sesión del navegador o se reinicia el proceso.
  const cookie = '__Host-pedottes=' + randomBytes(32).toString('hex');
  let intentos = 0,
    desde = performance.now();
  function autorizado(req: IncomingMessage) {
    return req.headers.cookie?.split(';').some((c) => c.trim() === cookie) === true;
  }
  function comprobar(dato: unknown) {
    if (performance.now() - desde > 60000) {
      intentos = 0;
      desde = performance.now();
    }
    if (++intentos > 60) return 429;
    if (typeof dato !== 'string') return 403;
    const valor = Buffer.from(dato);
    return valor.length === secreto.length && timingSafeEqual(valor, secreto) ? 200 : 403;
  }
  function entrar(req: IncomingMessage, res: ServerResponse) {
    if (
      req.headers.origin !== origen ||
      req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded'
    ) {
      res.writeHead(403).end();
      return;
    }
    if (!req.headers['content-length'] || Number(req.headers['content-length']) > 2048) {
      res.writeHead(413).end();
      return;
    }
    let cuerpo = '';
    req.setEncoding('utf8');
    req.on('data', (parte) => {
      cuerpo += parte;
    });
    req.on('end', () => {
      const estado = comprobar(new URLSearchParams(cuerpo).get('clave'));
      if (estado === 429) {
        res.writeHead(429, { 'Retry-After': '60' }).end();
        return;
      }
      if (estado !== 200) {
        res
          .writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' })
          .end(formulario.replace('<!-- ERROR -->', '<strong>La clave no coincide.</strong>'));
        return;
      }
      res
        .writeHead(303, {
          'Set-Cookie': cookie + '; Secure; HttpOnly; SameSite=Strict; Path=/',
          Location: '/',
        })
        .end();
    });
  }
  const firmar = (datos: string) =>
    createHmac('sha256', secreto)
      .update(host + '.' + datos)
      .digest();
  return { host, origen, autorizado, comprobar, entrar, formulario, firmar };
}
