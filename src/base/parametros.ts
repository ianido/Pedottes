import planos from '../../recursos/juego.json';
import ajustes from '../../config/juego.json';
import niveles from '../../config/niveles.json';

export { ajustes, niveles };
// Adaptador para los módulos que aún consumen las claves históricas del generador.
const { balance, participantes, combate, clima, puntuacion } = ajustes;
export const datos = {
  ...planos,
  Paso: balance.velocidadJugadorPxS,
  SegundosCompetitivo: balance.segundosCompetitivo,
  Caida: combate.velocidadNubePxS,
  Recarga: combate.segundosRecarga,
  Duracion: combate.segundosSueno,
  Premio: puntuacion.puntosImpacto,
  Viento: clima.velocidadVientoPxS,
  PuntosCorazon: puntuacion.puntosCorazon,
  DuracionCorazon: puntuacion.segundosCorazon,
  DuracionPoder: combate.segundosPoder,
  Recuperacion: participantes.segundosRecuperacion,
  Aviso: combate.segundosAviso,
  CaidaNino: combate.segundosCaida,
  Metas: niveles.map((n) => n.meta),
};
export const { Paso, Caida, Recarga, Duracion, Premio, inicio, Viento } = datos;
