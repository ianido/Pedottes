import { hostRender } from './privada.ts';

interface Opcion {
  id: number;
  host: string;
  nombre: string;
  region: string;
  limite: number;
}
export interface Reserva {
  host: string;
  codigo: string;
  boleto: string;
}

export async function disponibles(signal?: AbortSignal): Promise<Opcion[]> {
  const r = await fetch('/api/directorio', { signal, cache: 'no-store' });
  if (!r.ok) throw Error();
  return (await r.json()).filter((n: Opcion) => hostRender(n.host) === n.host && n.host);
}

async function costo(n: Opcion, signal: AbortSignal) {
  const inicio = performance.now();
  try {
    const r = await fetch('https://' + n.host + '/pulso', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(2200)]),
    });
    if (!r.ok) throw Error();
    const p = await r.json();
    return (
      performance.now() -
      inicio +
      (p.salas / n.limite) * 200 +
      p.jugadores * 4 +
      p.cpu +
      Math.max(0, 58 - p.hz) * 12 +
      (p.salas >= n.limite ? 10000 : 0)
    );
  } catch {
    return 5000;
  }
}
export async function solicitar(
  op: string,
  codigo: string,
  modo: string,
  signal: AbortSignal,
): Promise<Reserva> {
  let orden: number[] = [];
  if (op === 'crear') {
    if (modo === 'auto') {
      const nodos = await disponibles(signal);
      const opciones = await Promise.all(
        nodos.map(async (n) => ({ id: n.id, costo: await costo(n, signal) })),
      );
      orden = opciones.sort((a, b) => a.costo - b.costo).map((n) => n.id);
    } else orden = [Number(modo)];
  }
  const r = await fetch('/api/directorio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({ op, codigo, orden }),
  });
  if (!r.ok) throw Error(String(r.status));
  const d = await r.json();
  if (!d.host || hostRender(d.host) !== d.host || !/^\d{5}$/.test(d.codigo) || !d.boleto)
    throw Error();
  return d;
}
