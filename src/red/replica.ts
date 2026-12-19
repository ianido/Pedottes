import type { Instantanea, Mensaje } from './protocolo.ts';
import type { Jugador } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { reconstruir } from './mensajes.ts';
import { montarPlano } from '../mundo/escenarios.ts';
import { colocar } from '../mundo/ventiladores.ts';
import { actualizarSolidos } from '../mundo/clima.ts';
import { jefes } from '../juego/equipo.ts';

/** El cliente gráfico y las pruebas reconstruyen la misma copia antes de predecir movimientos. */
export function leerInstantanea(sesion: SesionJuego, mensaje: Mensaje) {
  const { enlace } = sesion;
  const siguiente = reconstruir(enlace.baseRecibida, mensaje);
  if (!siguiente) {
    return;
  }
  // El dibujo añade frases y la predicción mueve al jugador. Aislar la base.
  const estado = structuredClone(siguiente);
  if (
    !estado ||
    !Array.isArray(estado.jugadores) ||
    !Array.isArray(estado.vecinos) ||
    !Array.isArray(estado.nubes) ||
    !Array.isArray(estado.ventiladores) ||
    !['juego', 'puerta', 'reintento', 'victoria', 'mini', 'resumen', 'derrota'].includes(
      estado.modo,
    ) ||
    !Number.isInteger(estado.sala) ||
    estado.sala < 0 ||
    estado.sala >= sesion.catalogo.niveles.length ||
    (sesion.catalogo.niveles[estado.sala].generador !== 'fijo' &&
      (!estado.plano || !Object.hasOwn(sesion.catalogo.destinos, estado.plano.tema)))
  ) {
    return;
  }
  const jugadorLocal = estado.jugadores.find((p) => p.numero === mensaje.numero);
  if (!jugadorLocal) {
    return;
  }
  enlace.baseRecibida = siguiente;
  return { estado, jugadorLocal };
}
/** Traducir las claves estables del protocolo al estado de simulación del cliente. */
export function aplicarInstantanea(
  sesion: SesionJuego,
  estado: Instantanea,
  jugadorLocal: Jugador,
) {
  const { partida, terreno, premios, riesgos, enlace, extras, vecinos, nubes } = sesion;
  if (!enlace.ultimoEstado || estado.sala !== partida.sala || partida.modo !== estado.modo) {
    partida.sala = estado.sala;
    montarPlano(sesion, estado.plano);
    colocar(
      sesion,
      estado.ventiladores.map((f) => [f.x, f.y, f.dir]),
    );
    if (estado.modo === 'mini') {
      terreno.muebles = [];
    }
  }
  if (
    estado.clima &&
    estado.modo !== 'mini' &&
    estado.clima.quitados.length &&
    (!terreno.clima ||
      estado.clima.quitados.length !== terreno.clima.quitados.length ||
      estado.modo !== partida.modo ||
      !enlace.ultimoEstado)
  ) {
    terreno.clima = estado.clima;
    actualizarSolidos(sesion);
  }
  terreno.clima = estado.clima;
  ({
    aventura: partida.aventura,
    inicioResumen: partida.inicioResumen,
    cocodrilos: terreno.cocodrilos = [],
    corazones: premios.corazones,
    botines: premios.botines = [],
    explosiones: premios.explosiones = [],
    estallidos: premios.estallidos = [],
    competitivo: partida.competitivo,
    restante: partida.restante,
    sala: partida.sala,
    t: partida.tiempo,
    caidas: partida.caidas,
    impactos: partida.impactos,
    puntos: partida.puntos,
    modo: partida.modo,
    fiesta: partida.inicioConfeti,
    personas: riesgos.personas,
    pendientes: riesgos.pendientes,
    anuncio: riesgos.anuncio,
    ola: riesgos.ola,
    ventiladores: terreno.ventiladores,
    charco: riesgos.charco,
    hipo: riesgos.hipo,
    rastro: riesgos.rastro,
  } = estado);
  Object.assign(
    partida.heroe,
    {
      aparicion: null,
    },
    jugadorLocal,
    {
      reto: jugadorLocal.reto || null,
    },
  );
  extras.splice(0, extras.length, ...estado.jugadores.filter((p) => p !== jugadorLocal));
  vecinos.splice(0, vecinos.length, ...estado.vecinos);
  nubes.splice(0, nubes.length, ...estado.nubes);
  riesgos.jefe = jefes(sesion)[0] ?? null;
}
