// Solo el servidor conoce el token REST. Un conjunto ordenado por modalidad.
// Los dos últimos dígitos codifican la sala y el personaje para el desempate.
const numeroSalas = require('../config/niveles.json').length;
const actualizar = `
local total = redis.call("INCR", KEYS[2])
if total == 1 then redis.call("EXPIRE", KEYS[2], 60) end
if total > 120 then return -1 end
redis.call("ZADD", KEYS[1], "GT", ARGV[1], ARGV[2])
redis.call("ZREMRANGEBYRANK", KEYS[1], 0, -101)
return 1`;
module.exports = async function records(req, res) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  res.setHeader('Cache-Control', 'no-store');
  if (!url || !token) {
    return res.status(503).json({
      estado: 'local',
    });
  }
  const escritura = req.method === 'POST';
  if (!escritura && req.method !== 'GET') {
    return res.status(405).end();
  }
  const modo = escritura ? req.body?.modo : Number(req.query.modo);
  if (![0, 1, 2].includes(modo)) {
    return res.status(400).end();
  }
  const clave = 'pedottes:v1:' + modo;
  let comando = ['ZREVRANGE', clave, 0, 4, 'WITHSCORES'];
  if (escritura) {
    if (
      req.headers.origin !== 'https://' + req.headers.host ||
      !/^application\/json\b/i.test(req.headers['content-type'] || '')
    ) {
      return res.status(403).end();
    }
    const { apodo, pts, sala, perfil } = req.body;
    if (
      typeof apodo !== 'string' ||
      !/^\p{L}[\p{L}\p{M} '’-]{0,15}$/u.test(apodo) ||
      !Number.isInteger(pts) ||
      pts <= 0 ||
      pts > 1000000 ||
      pts % 10 ||
      !Number.isInteger(sala) ||
      sala < 1 ||
      sala > numeroSalas ||
      !Number.isInteger(perfil) ||
      perfil < 0 ||
      perfil > 4
    ) {
      return res.status(400).end();
    }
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
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(comando),
      signal: AbortSignal.timeout(3500),
    });
    if (!respuesta.ok) {
      throw Error();
    }
    const { result, error } = await respuesta.json();
    if (error) {
      throw Error();
    }
    if (escritura) {
      return res.status(result === -1 ? 429 : 204).end();
    }
    const lista = [];
    for (let i = 0; i < result.length; i += 2) {
      const valor = Number(result[i + 1]);
      lista.push({
        apodo: result[i],
        pts: Math.floor(valor / 100),
        sala: Math.floor((valor % 100) / 5),
        perfil: valor % 5,
      });
    }
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15');
    return res.status(200).json(lista);
  } catch {
    return res.status(503).json({
      estado: 'local',
    });
  }
};
