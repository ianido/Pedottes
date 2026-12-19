// Estadísticas por sala. Solo el anfitrión contabiliza tiros válidos e impactos.
const nuevaFicha = () => ({
  tiros: 0,
  aciertos: 0,
  gente: 0,
  gatos: 0,
  perros: 0,
  capturas: 0,
  puntos: 0,
  bono: 0,
  preguntas: 0,
  rescates: 0,
  viento: false,
});

type Punteria = Pick<ReturnType<typeof nuevaFicha>, 'tiros' | 'aciertos'>;
const precision = (f: Punteria) => (f.tiros ? (100 * f.aciertos) / f.tiros : 0);

export function bonificacion(f: Punteria) {
  const a = precision(f);
  return a === 100 ? 80 : a >= 90 ? 40 : a >= 80 ? 30 : a >= 70 ? 20 : a > 50 ? 10 : 0;
}
export { precision, nuevaFicha };
