import niveles from '../config/niveles.json' with { type: 'json' };

interface Marca {
  apodo: string;
  pts: number;
  sala: number;
  perfil: number;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return !!valor && typeof valor === 'object' && !Array.isArray(valor);
}
function entero(valor: unknown, minimo: number, maximo: number): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}
function esMarca(valor: unknown): valor is Marca {
  return (
    esObjeto(valor) &&
    typeof valor.apodo === 'string' &&
    /^\p{L}[\p{L}\p{M} '’-]{0,15}$/u.test(valor.apodo) &&
    entero(valor.pts, 1, 1000000) &&
    valor.pts % 10 === 0 &&
    entero(valor.sala, 1, niveles.length) &&
    entero(valor.perfil, 0, 4)
  );
}

// Operación atómica en Redis. Cada modalidad conserva los cien mejores apodos.
const actualizar = `
local total = redis.call("INCR", KEYS[2])
if total == 1 then redis.call("EXPIRE", KEYS[2], 60) end
if total > 120 then return -1 end
redis.call("ZADD", KEYS[1], "GT", ARGV[1], ARGV[2])
redis.call("ZREMRANGEBYRANK", KEYS[1], 0, -101)
return 1`;

// Las dos cifras finales codifican la sala y el personaje para el desempate.
function decodificar(resultado: unknown): Marca[] {
  if (!Array.isArray(resultado) || resultado.length % 2) throw Error('Clasificación incompleta');
  const lista: Marca[] = [];
  for (let i = 0; i < resultado.length; i += 2) {
    const bruto: unknown = resultado[i + 1];
    if (typeof bruto !== 'number' && typeof bruto !== 'string') throw Error('Puntuación inválida');
    const valor = Number(bruto);
    const marca: unknown = {
      apodo: resultado[i],
      pts: Math.floor(valor / 100),
      sala: Math.floor((valor % 100) / 5),
      perfil: valor % 5,
    };
    if (!esMarca(marca)) throw Error('Marca inválida');
    lista.push(marca);
  }
  return lista;
}

const sinCache = { 'Cache-Control': 'no-store' };
const estado = (codigo: number) => new Response(null, { status: codigo, headers: sinCache });
const local = () => Response.json({ estado: 'local' }, { status: 503, headers: sinCache });

/** El navegador envía un apodo. Las credenciales REST solo están en el servidor. */
async function atender(peticion: Request): Promise<Response> {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return local();
  const escritura = peticion.method === 'POST';
  if (!escritura && peticion.method !== 'GET') return estado(405);
  const destino = new URL(peticion.url);
  const modos = destino.searchParams.getAll('modo');
  let modo: unknown = modos.length === 1 ? Number(modos[0]) : undefined;
  let cuerpo: unknown;
  if (escritura) {
    const host = peticion.headers.get('host') ?? destino.host;
    if (
      peticion.headers.get('origin') !== 'https://' + host ||
      !/^application\/json\b/i.test(peticion.headers.get('content-type') ?? '')
    )
      return estado(403);
    try {
      cuerpo = await peticion.json();
    } catch {
      return estado(400);
    }
    modo = esObjeto(cuerpo) ? cuerpo.modo : undefined;
  }
  if (!entero(modo, 0, 2)) return estado(400);
  const clave = 'pedottes:v1:' + modo;
  let comando: (string | number)[] = ['ZREVRANGE', clave, 0, 4, 'WITHSCORES'];
  if (escritura) {
    if (!esMarca(cuerpo)) return estado(400);
    const { apodo, pts, sala, perfil } = cuerpo;
    comando = [
      'EVAL',
      actualizar,
      2,
      clave,
      'pedottes:limite',
      pts * 100 + sala * 5 + perfil,
      apodo.normalize('NFC').trim(),
    ];
  }
  try {
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(comando),
      signal: AbortSignal.timeout(3500),
    });
    if (!respuesta.ok) return local();
    const datos: unknown = await respuesta.json();
    if (!esObjeto(datos) || datos.error) return local();
    if (escritura)
      return datos.result === 1 ? estado(204) : datos.result === -1 ? estado(429) : local();
    return Response.json(decodificar(datos.result), {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=15' },
    });
  } catch {
    return local();
  }
}
export default { fetch: atender };
