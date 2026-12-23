import { randomBytes, createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import { origen, huella, cabeceras, type Consulta } from './datos.ts';

const callback = origen + '/api/admin';
const google = 'https://accounts.google.com';
const entra = 'https://login.microsoftonline.com';
const personal = '9188040d-6c67-4c5b-b112-36a304b66dad';
const comun = entra + '/common/oauth2/v2.0/';
const proveedores = {
  google: {
    inicio: google + '/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    claves: createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
    issuer: [google, 'accounts.google.com'],
    scope: 'openid email profile',
  },
  microsoft: {
    inicio: comun + 'authorize',
    token: comun + 'token',
    claves: createRemoteJWKSet(new URL(entra + '/consumers/discovery/v2.0/keys')),
    issuer: entra + '/' + personal + '/v2.0',
    scope: 'openid profile email https://graph.microsoft.com/User.Read',
  },
};
type Proveedor = keyof typeof proveedores;
const azar = () => randomBytes(32).toString('base64url');
function cookie(r: Request, nombre: string) {
  const prefijo = '__Host-' + nombre + '=';
  return (
    r.headers
      .get('cookie')
      ?.split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(prefijo))
      ?.slice(prefijo.length) || ''
  );
}
const guardar = (nombre: string, valor: string, edad: number) =>
  '__Host-' + nombre + '=' + valor + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' + edad;
const redirigir = (location: string, ficha: string) =>
  new Response(null, { status: 303, headers: { ...cabeceras, location, 'set-cookie': ficha } });
function config(p: Proveedor) {
  const client_id = process.env[p.toUpperCase() + '_CLIENT_ID'],
    client_secret = process.env[p.toUpperCase() + '_CLIENT_SECRET'];
  if (!client_id || !client_secret) throw Error('Falta configurar el proveedor');
  return { client_id, client_secret };
}
const estado = (p: Proveedor, v: string) => p + '.' + huella('estado.' + p + '.' + v);
export function iniciar(p: Proveedor) {
  const { client_id } = config(p);
  const v = azar(),
    a = proveedores[p];
  const params = new URLSearchParams({
    client_id,
    redirect_uri: callback,
    scope: a.scope,
    response_type: 'code',
    response_mode: 'query',
    prompt: 'select_account',
    state: estado(p, v),
    nonce: huella('nonce.' + v),
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(v).digest('base64url'),
  });
  return redirigir(a.inicio + '?' + params, guardar('pedottes-oidc', v, 300));
}

// El tenant de empresas es abierto para iniciar sesión. El alta Hotmail solo acepta
// cuentas personales de Microsoft y usa el correo principal obtenido de Graph.
export async function autorizar(q: Consulta, p: Proveedor, claims: JWTPayload, token: string) {
  if (!claims.sub) return false;
  let correo: unknown, identidad: string;
  if (p === 'google') {
    if (claims.email_verified !== true) return false;
    correo = claims.email;
    identidad = claims.sub;
  } else {
    if (claims.tid !== personal || typeof claims.oid !== 'string' || !claims.oid || !token)
      return false;
    const res = await fetch('https://graph.microsoft.com/v1.0/me?$select=id,mail', {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return false;
    correo = (await res.json()).mail;
    identidad = personal + ':' + claims.oid;
  }
  if (typeof correo !== 'string' || !correo) return false;
  const { rows } = await q(
    `update pedottes.admins set identidad=$3 where proveedor=$1 and correo=$2 and activo
 and (identidad is null or identidad=$3) returning identidad`,
    [p, huella(correo.trim().toLowerCase()), identidad],
  );
  if (!rows.length) return false;
  const sesion = azar();
  await q('delete from pedottes.sesiones where vence<=now()');
  await q("insert into pedottes.sesiones values($1,$2,$3,now()+interval '30 minutes')", [
    huella(sesion),
    p,
    identidad,
  ]);
  return guardar('pedottes-admin', sesion, 1800);
}
export async function validar(q: Consulta, r: Request, params: URLSearchParams) {
  const v = cookie(r, 'pedottes-oidc'),
    state = params.get('state') || '',
    code = params.get('code');
  const p = state.startsWith('google.') ? 'google' : 'microsoft';
  if (!v || !code || state !== estado(p, v)) return;
  const a = proveedores[p],
    app = config(p);
  const respuesta = await fetch(a.token, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      ...app,
      code,
      grant_type: 'authorization_code',
      redirect_uri: callback,
      code_verifier: v,
    }),
  });
  if (!respuesta.ok) return;
  const datos = await respuesta.json();
  const { payload } = await jwtVerify(datos.id_token, a.claves, {
    issuer: a.issuer,
    audience: app.client_id,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
    maxTokenAge: '10m',
    clockTolerance: 10,
  });
  if (
    payload.nonce !== huella('nonce.' + v) ||
    (payload.azp !== undefined && payload.azp !== app.client_id)
  )
    return;
  const ficha = await autorizar(q, p, payload, datos.access_token);
  if (!ficha) return;
  const res = redirigir('/admin', ficha);
  res.headers.append('set-cookie', guardar('pedottes-oidc', '', 0));
  return res;
}
export async function tieneSesion(q: Consulta, r: Request) {
  const s = cookie(r, 'pedottes-admin');
  return (
    !!s &&
    (
      await q(
        `select 1 from pedottes.sesiones join pedottes.admins using(proveedor,identidad)
 where ficha=$1 and activo and vence>now()`,
        [huella(s)],
      )
    ).rows.length === 1
  );
}
export async function salir(q: Consulta, r: Request) {
  await q('delete from pedottes.sesiones where ficha=$1', [huella(cookie(r, 'pedottes-admin'))]);
  return new Response(null, {
    status: 204,
    headers: { ...cabeceras, 'set-cookie': guardar('pedottes-admin', '', 0) },
  });
}
