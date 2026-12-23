import { datos, entrada, json, permitido } from '../servicios/datos.ts';
import { reservar } from '../servicios/nodos.ts';

export default {
  async fetch(r: Request) {
    try {
      if (r.method === 'GET') return await reservar(await datos());
      const m = await entrada(r);
      if (!m) return json({}, 403);
      const q = await datos();
      if (!(await permitido(q, r, m.op === 'crear' ? 'crear' : 'unir', m.op === 'crear' ? 10 : 30)))
        return json({}, 429);
      return await reservar(q, m);
    } catch (e) {
      // Categorías operativas cerradas. Nunca se devuelven mensajes de pg ni parámetros de conexión.
      return json({ error: fallo(e) }, 503);
    }
  },
};

function fallo(e: unknown) {
  if (!process.env.POSTGRES_URL && !process.env.DATABASE_URL) return 'falta_conexion';
  const codigo = e && typeof e === 'object' && 'code' in e ? String(e.code) : '';
  if (
    [
      'SELF_SIGNED_CERT_IN_CHAIN',
      'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
      'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
      'CERT_HAS_EXPIRED',
      'ERR_TLS_CERT_ALTNAME_INVALID',
    ].includes(codigo)
  )
    return 'certificado_postgres';
  if (['28P01', '28000'].includes(codigo)) return 'acceso_postgres';
  if (
    ['ENETUNREACH', 'EHOSTUNREACH', 'ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(
      codigo,
    )
  )
    return 'red_postgres';
  if (codigo === '42501') return 'permisos_esquema';
  if (codigo === 'ERR_INVALID_URL') return 'formato_conexion';
  if (codigo === 'XX000') return 'pool_postgres';
  return 'directorio_no_disponible';
}
