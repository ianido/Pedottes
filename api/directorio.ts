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
    } catch {
      return json(
        {
          error:
            process.env.POSTGRES_URL || process.env.DATABASE_URL
              ? 'directorio_no_disponible'
              : 'falta_conexion',
        },
        503,
      );
    }
  },
};
