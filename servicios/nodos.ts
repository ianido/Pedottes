import { randomUUID, timingSafeEqual, createHmac } from 'node:crypto';
import { cifrar, descifrar, type Consulta, json } from './datos.ts';
import { hostRender } from '../src/red/privada.ts';

interface Nodo {
  id: number;
  host: string;
  nombre: string;
  region: string;
  limite: number;
  estado: string;
  secreto: string;
}
type Mensaje = Record<string, unknown>;
async function nodos(q: Consulta) {
  return (
    await q(
      'select id, host, nombre, region, limite, estado, secreto from pedottes.nodos order by id',
    )
  ).rows as unknown as Nodo[];
}
function publicar(n: Nodo) {
  const { id, host, nombre, region, limite, estado } = n;
  return { id, host, nombre, region, limite, estado };
}
const numero = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0);
async function consultar(n: Nodo, op: string, codigo?: string) {
  const host = hostRender(n.host);
  if (!host || host !== n.host) throw Error();
  const clave = descifrar(host, n.secreto);
  const datos = Buffer.from(
    JSON.stringify({ op, id: n.id, limite: n.limite, codigo, t: Date.now(), nonce: randomUUID() }),
  ).toString('base64url');
  const firma = (s: string) =>
    createHmac('sha256', clave)
      .update(host + '.' + s)
      .digest();
  const inicio = performance.now();
  const r = await fetch('https://' + host + '/directorio', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(7000),
    headers: { 'x-pedottes': datos, 'x-firma': firma(datos).toString('hex') },
  });
  if (!r.ok) throw Error();
  const d = await r.json();
  if (
    op === 'estado' &&
    (!/^[a-f0-9]{64}$/.test(d.prueba) ||
      !timingSafeEqual(firma('respuesta.' + datos), Buffer.from(d.prueba, 'hex')))
  )
    throw Error();
  return { d, ms: Math.round(performance.now() - inicio) };
}
async function estado(n: Nodo) {
  try {
    const { d, ms } = await consultar(n, 'estado');
    return {
      ms,
      salas: numero(d.salas),
      jugadores: numero(d.jugadores),
      cpu: numero(d.cpu),
      hz: numero(d.hz),
      memoria: numero(d.memoria),
      kb: numero(d.kb),
      bytes: numero(d.bytes),
      segundos: numero(d.segundos),
      partidas: d.partidas
        .slice(0, 5)
        .map((p: Mensaje) => ({
          codigo: /^\d{5}$/.test(String(p.codigo)) ? String(p.codigo) : '—',
          jugadores: numero(p.jugadores),
          nivel: numero(p.nivel),
          espera: p.espera === true,
          duelo: p.duelo === true,
        })),
    };
  } catch {
    return null;
  }
}
export async function gestionar(q: Consulta, m: Mensaje) {
  const lista = await nodos(q);
  if (m.op === 'estado')
    return json(
      await Promise.all(
        lista.map(async (n) => ({
          ...publicar(n),
          pulso: n.estado === 'apagado' ? null : await estado(n),
        })),
      ),
    );
  const { id, limite, nombre, region, clave } = m,
    estadoNuevo = String(m.estado);
  const host = typeof m.host === 'string' ? hostRender(m.host) : '';
  if (
    m.op !== 'guardar' ||
    !host ||
    !numero(id) ||
    Number(id) > 9 ||
    !numero(limite) ||
    Number(limite) > 5 ||
    typeof nombre !== 'string' ||
    !nombre.trim() ||
    nombre.length > 24 ||
    typeof region !== 'string' ||
    region.length > 24 ||
    typeof clave !== 'string' ||
    (clave && (clave.trim() !== clave || clave.length < 24 || clave.length > 128)) ||
    !['activo', 'pausa', 'apagado'].includes(estadoNuevo)
  )
    return json({ error: 'Revisa los campos y la clave de 24 a 128 caracteres.' }, 400);
  const previo = lista.find((n) => n.id === id);
  if ((previo && previo.host !== host) || lista.some((n) => n.host === host && n.id !== id))
    return json({ error: 'Servidor o número ya registrado.' }, 409);
  if (!previo && !clave) return json({ error: 'Falta la clave del servicio.' }, 400);
  const nodo = {
    id: Number(id),
    host,
    nombre: nombre.trim(),
    region: region.trim(),
    limite: Number(limite),
    estado: estadoNuevo,
    secreto: clave ? cifrar(host, clave) : previo!.secreto,
  };
  if ((clave || estadoNuevo === 'activo') && !(await estado(nodo)))
    return json(
      {
        error:
          'No se pudo verificar el servidor. Revisa la clave y la versión de Render. Si estaba dormido, reintenta en un minuto.',
      },
      422,
    );
  const r = await q(
    `insert into pedottes.nodos as n(id,host,nombre,region,limite,estado,secreto) values($1,$2,$3,$4,$5,$6,$7)
 on conflict(id) do update set nombre=$3,region=$4,limite=$5,estado=$6,secreto=coalesce($8,n.secreto) where n.host=$2 returning id`,
    [
      id,
      host,
      nodo.nombre,
      nodo.region,
      limite,
      estadoNuevo,
      nodo.secreto,
      clave ? nodo.secreto : null,
    ],
  );
  return json({ ok: !!r.rows.length }, r.rows.length ? 200 : 409);
}
export async function reservar(q: Consulta, m?: Mensaje) {
  let lista = (await nodos(q)).filter((n) => n.estado !== 'apagado');
  if (!m) return json(lista.filter((n) => n.estado === 'activo').map(publicar));
  const codigo = typeof m.codigo === 'string' ? m.codigo : '';
  if (m.op === 'unir' && /^[1-9]\d{4}$/.test(codigo))
    lista = lista.filter((n) => n.id === Number(codigo[0]));
  else if (m.op === 'crear' && Array.isArray(m.orden) && m.orden.length <= 9) {
    const orden = [...new Set(m.orden)];
    lista = lista
      .filter((n) => n.estado === 'activo' && orden.includes(n.id))
      .sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
  } else return json({}, 400);
  for (const n of lista.slice(0, 3)) {
    try {
      const { d } = await consultar(n, m.op, codigo);
      if (
        /^[a-f0-9-]{36}$/.test(d.boleto) &&
        /^\d{5}$/.test(d.codigo) &&
        String(d.codigo)[0] === String(n.id) &&
        (m.op !== 'unir' || codigo === d.codigo)
      )
        return json({ host: n.host, boleto: String(d.boleto), codigo: String(d.codigo) });
    } catch {
      continue;
    }
  }
  return json({}, m.op === 'crear' ? 503 : 404);
}
