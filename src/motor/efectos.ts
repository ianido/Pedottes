/** Plazos absolutos en segundos del reloj de simulación. El estado viaja como datos. */
export type Efecto = { tipo: string; id: number; fin: number; factor?: number; grupo?: string };
export type Politica =
  'reemplazar' | 'acumular' | 'renovar' | 'extender' | 'mayor' | 'incompatible';
export function vigente(efecto: Efecto | null, ahora: number) {
  return efecto && efecto.fin > ahora + 1e-8 ? efecto : null;
}
export function depurar(lista: Efecto[], ahora: number) {
  for (let i = lista.length - 1; i >= 0; i--) if (!vigente(lista[i], ahora)) lista.splice(i, 1);
}
export function aplicar(
  lista: Efecto[],
  nuevo: Omit<Efecto, 'fin'>,
  duracion: number,
  ahora: number,
  politica: Politica = 'reemplazar',
) {
  if (!Number.isFinite(duracion) || duracion <= 0) throw new RangeError('Duración inválida');
  if (
    !Number.isFinite(ahora) ||
    (nuevo.factor !== undefined && (!Number.isFinite(nuevo.factor) || nuevo.factor < 0))
  )
    throw new RangeError('Efecto inválido');
  depurar(lista, ahora);
  const misma = (e: Efecto) => (e.grupo ?? e.tipo) === (nuevo.grupo ?? nuevo.tipo);
  const intensidad = (e: Efecto) => Math.abs((e.factor ?? 1) - 1);
  const previo =
    politica === 'mayor'
      ? lista.filter(misma).sort((a, b) => intensidad(b) - intensidad(a))[0]
      : lista.find(misma);
  const efecto = { ...nuevo, fin: ahora + duracion };
  if (previo && politica !== 'acumular') {
    switch (politica) {
      case 'incompatible':
        return previo;
      case 'renovar':
        previo.fin = efecto.fin;
        return previo;
      case 'extender':
        previo.fin += duracion;
        return previo;
      case 'mayor':
        if (intensidad(previo) > intensidad(efecto)) return previo;
    }
    for (let i = lista.length - 1; i >= 0; i--) if (misma(lista[i])) lista.splice(i, 1);
  }
  lista.push(efecto);
  return efecto;
}
export function velocidadModificada(
  base: number,
  agua: boolean,
  lluvia: boolean,
  lista: Efecto[] | undefined,
  ahora: number,
) {
  let valor = base * (agua ? 0.6 : 1) * (lluvia ? 0.7 : 1);
  if (lista) {
    depurar(lista, ahora);
    for (const efecto of lista) valor *= efecto.factor ?? 1;
  }
  return valor;
}
export function otorgarPoder(
  jugador: { poder: Efecto | null },
  tipo: string,
  id: number,
  duracion: number,
  ahora: number,
) {
  jugador.poder = aplicar(
    jugador.poder ? [jugador.poder] : [],
    { tipo, id, grupo: 'comida' },
    duracion,
    ahora,
  );
}
