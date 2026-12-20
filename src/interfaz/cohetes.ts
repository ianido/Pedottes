/** El reloj local del podio marca el mismo estallido para dibujo y sonido. */
export const despegue = 0.28;
export function vuelo(t: number, i: number) {
  const periodo = 2.65 + i * 0.085;
  const ciclo = t / periodo + i * 0.39;
  const ronda = Math.floor(ciclo);
  const fase = ciclo - ronda;
  return { ronda, fase, hastaEstallido: (despegue - fase) * periodo };
}
