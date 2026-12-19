/** Detección de pulsaciones del botón de avance en coordenadas lógicas del lienzo. */
export const sobreAvance = (x: number, y: number) => x >= 389 && x <= 1171 && y >= 735 && y <= 797;

export const sobreDetalles = (x: number, y: number) => x >= 595 && x <= 965 && y >= 834 && y <= 898;
export const esResultado = (modo: string) =>
  ['victoria', 'derrota', 'reintento', 'resumen'].includes(modo);
// Preferencia local de esta pantalla. Nunca se envía a los demás jugadores.
export const vistaResultado = { detalles: false, desde: 0 };
