import { datos, entrada, json, permitido, type Consulta } from '../servicios/datos.ts';
import { iniciar, salir, tieneSesion, validar } from '../servicios/identidad.ts';
import { gestionar } from '../servicios/nodos.ts';
import { pagina } from '../servicios/panel.ts';

export async function atender(r: Request, obtener: () => Promise<Consulta> = datos) {
  try {
    if (r.method === 'POST') {
      const m = await entrada(r);
      if (!m || !r.headers.get('cookie')?.includes('__Host-pedottes-admin=')) return json({}, 403);
      const q = await obtener();
      if (!(await tieneSesion(q, r))) return json({}, 403);
      if (m.op === 'salir') return await salir(q, r);
      return await gestionar(q, m);
    }
    if (r.method !== 'GET') return json({}, 405);
    const params = new URL(r.url).searchParams;
    const login = params.get('login');
    if (login === 'google' || login === 'microsoft') return iniciar(login);
    if (params.has('code') || params.has('state') || params.has('error')) {
      const q = await obtener();
      if (!(await permitido(q, r, 'acceso', 20)))
        return pagina(false, 'Espera un minuto para volver a intentarlo.', 429);
      try {
        const res = await validar(q, r, params);
        if (res) return res;
      } catch {
        /* No revelar datos de identidad. */
      }
      return pagina(false, 'No se pudo autorizar esta cuenta.', 403);
    }
    if (!r.headers.get('cookie')?.includes('__Host-pedottes-admin=')) return pagina();
    return pagina(await tieneSesion(await obtener(), r));
  } catch {
    return r.method === 'POST'
      ? json({}, 503)
      : pagina(false, 'Revisa la configuración de acceso y PostgreSQL en Vercel.', 503);
  }
}
export default { fetch: (r: Request) => atender(r) };
