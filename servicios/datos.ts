import { Pool } from 'pg';
import { autoridades } from './supabase.ts';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export type Consulta = (
  sql: string,
  valores?: unknown[],
) => Promise<{ rows: Record<string, unknown>[] }>;

// Esquema privado fuera de la API de datos de Supabase. La primera visita prepara las tablas.
export const esquema = `
select pg_advisory_xact_lock(74561342);
create schema if not exists pedottes;
revoke all on schema pedottes from public;
create table if not exists pedottes.admins(
 proveedor text not null, correo text not null, identidad text, activo boolean not null default true,
 primary key(proveedor,correo),unique(proveedor,identidad));
create table if not exists pedottes.sesiones(
 ficha text primary key, proveedor text not null, identidad text not null, vence timestamptz not null,
 foreign key(proveedor,identidad) references pedottes.admins(proveedor,identidad) on delete cascade);
create table if not exists pedottes.nodos(
 id smallint primary key check(id between 1 and 9), host text not null unique,
 nombre text not null, region text not null, limite smallint not null check(limite between 1 and 5),
 estado text not null check(estado in ('activo','pausa','apagado')), secreto text not null);
create table if not exists pedottes.intentos(
 ip text primary key, veces integer not null, vence timestamptz not null);
`;
// Huellas de las dos cuentas aprobadas. Solo se siembran al crear el directorio.
export const iniciales = `insert into pedottes.admins(proveedor,correo) values
 ('google','b537ef63970bbf6b3f58ab85acfc0214aca3cc565f2bf54cb00729a66f84a516'),('microsoft','126f796e4551a00651af5dc265ce27f2878c0e36a08f2dd57588548a71483eb7') on conflict do nothing`;
let listo: Promise<Consulta> | undefined;
async function abrir() {
  const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (!url) throw Error('Falta PostgreSQL');
  const uri = new URL(url);
  // pg aplica validación TLS, sin opciones de desactivación de la cadena de conexión.
  for (const p of [
    'ssl',
    'sslmode',
    'sslrootcert',
    'sslcert',
    'sslkey',
    'pgbouncer',
    'uselibpqcompat',
  ])
    uri.searchParams.delete(p);
  const pool = new Pool({
    connectionString: uri.href,
    max: 2,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
    ssl: { rejectUnauthorized: true, ca: autoridades(uri.hostname) },
  });
  pool.on('error', () => console.error('Se perdió una conexión a PostgreSQL.'));
  try {
    const r = await pool.query("select to_regclass('pedottes.nodos') as existe");
    if (!r.rows[0].existe) await pool.query(esquema + iniciales);
    return (sql: string, valores?: unknown[]) => pool.query(sql, valores);
  } catch (e) {
    await pool.end();
    throw e;
  }
}
export function datos(): Promise<Consulta> {
  return (listo ??= abrir().catch((e) => {
    listo = undefined;
    throw e;
  }));
}
export const huella = (s: string) => createHash('sha256').update(s).digest('hex');
export async function permitido(q: Consulta, r: Request, grupo: string, max: number) {
  const ip = (
    r.headers.get('x-vercel-forwarded-for') ||
    r.headers.get('x-forwarded-for') ||
    'local'
  )
    .split(',')[0]
    .trim();
  const { rows } = await q(
    `insert into pedottes.intentos as i values($1,1,now()+interval '1 minute')
 on conflict(ip) do update set veces=case when i.vence<=now() then 1 else i.veces+1 end,
 vence=case when i.vence<=now() then excluded.vence else i.vence end returning veces`,
    [huella(grupo + ' ' + ip)],
  );
  if (Math.random() < 0.02) await q('delete from pedottes.intentos where vence<now()');
  return Number(rows[0].veces) <= max;
}

function llave() {
  const hex = process.env.PEDOTTES_CIFRADO || '';
  if (!/^[a-f0-9]{64}$/i.test(hex)) throw Error('Falta la llave de almacenamiento');
  return Buffer.from(hex, 'hex');
}
export function cifrar(host: string, clave: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', llave(), iv);
  c.setAAD(Buffer.from(host));
  return Buffer.concat([iv, c.update(clave, 'utf8'), c.final(), c.getAuthTag()]).toString('base64');
}
export function descifrar(host: string, secreto: string) {
  const b = Buffer.from(secreto, 'base64');
  const d = createDecipheriv('aes-256-gcm', llave(), b.subarray(0, 12));
  d.setAAD(Buffer.from(host));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('utf8');
}

export const origen = 'https://pedottes.vercel.app';
export const cabeceras = {
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};
export const json = (obj: unknown, status = 200) =>
  Response.json(obj, { status, headers: cabeceras });
export async function entrada(r: Request) {
  if (
    r.method !== 'POST' ||
    r.headers.get('origin') !== origen ||
    r.headers.get('content-type')?.split(';')[0] !== 'application/json'
  )
    return;
  const texto = await r.text();
  if (texto.length > 2048) return;
  try {
    const m = JSON.parse(texto);
    if (m && typeof m === 'object' && !Array.isArray(m)) return m as Record<string, unknown>;
  } catch {
    return;
  }
}
