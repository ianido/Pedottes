// La intención es independiente del dispositivo. Solo el códec conoce las claves de la red.
export type Comando =
  | { tipo: 'mover'; x: number; y: number; distancia: number; secuencia?: number }
  | { tipo: 'disparar'; x: number; y: number }
  | { tipo: 'interactuar' | 'especial' }
  | { tipo: 'responder'; respuesta: number };

export function codificar(c: Comando) {
  switch (c.tipo) {
    case 'mover':
      return {
        mov: [c.x, c.y, c.distancia],
        ...(c.secuencia === undefined ? {} : { seq: c.secuencia }),
      };
    case 'disparar':
      return { tiro: [c.x, c.y] };
    case 'interactuar':
      return { tocar: true };
    case 'especial':
      return { especial: true };
    case 'responder':
      return { resultado: c.respuesta };
  }
}

export function decodificar(mensaje: unknown): Comando | null {
  if (!mensaje || typeof mensaje !== 'object') return null;
  const m = mensaje as Record<string, unknown>;
  const claves = ['mov', 'tiro', 'tocar', 'especial', 'resultado'].filter((k) =>
    Object.hasOwn(m, k),
  );
  if (claves.length !== 1) return null;
  const clave = claves[0];
  const valor = m[clave];
  if (clave === 'resultado')
    return typeof valor === 'number' && Number.isSafeInteger(valor)
      ? { tipo: 'responder', respuesta: valor }
      : null;
  if (clave === 'tocar' || clave === 'especial')
    return valor === true ? { tipo: clave === 'tocar' ? 'interactuar' : 'especial' } : null;
  if (
    !Array.isArray(valor) ||
    valor.length !== (clave === 'mov' ? 3 : 2) ||
    !valor.every(Number.isFinite)
  )
    return null;
  const [x, y, distancia] = valor;
  if (clave === 'tiro') return x === 0 && y === 0 ? null : { tipo: 'disparar', x, y };
  if (m.seq !== undefined && !Number.isSafeInteger(m.seq)) return null;
  return { tipo: 'mover', x, y, distancia, secuencia: m.seq as number | undefined };
}
