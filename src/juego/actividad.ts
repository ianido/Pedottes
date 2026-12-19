import type { SesionJuego } from '../motor/sesion.ts';
/** Consulta sin efectos del evento vigente, compartida por peligros y controles. */
const eventos = [
  'Apagón',
  'Ventiladores a tope',
  'Suelo enjabonado',
  'Invasión de gatos',
  'Gravedad cero',
  'Lluvia de corazones',
];
const activo = (sesion: SesionJuego, i: number) =>
  sesion.partida.modo === 'juego' &&
  sesion.partida.aventura.evento === i &&
  sesion.partida.tiempo < sesion.partida.aventura.fin;

export { activo, eventos };
