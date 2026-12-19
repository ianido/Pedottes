import { selector, secuencia, accion } from '../motor/arbol.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import { distancia } from '../mundo/colisiones.ts';
import type { Vecino } from '../motor/entidades.ts';
import { avanzarAtaque } from './comportamientos.ts';
import { rival, perseguir } from './jefes.ts';
import { objetivoPolicia } from '../mundo/patinodromo.ts';
import { masCercano } from './equipo.ts';
import { apuntar, caminar } from './vecinos.ts';

type Paso = { s: SesionJuego; v: Vecino; dt: number };
const enJuego = ({ s }: Paso) => s.partida.modo === 'juego';
const ocupado = ({ s, v }: Paso) => !v.d && (v.pelea > s.partida.tiempo || !!v.mira);
const hostil = ({ v }: Paso) => !!(v.jefe || v.caza || v.enojo);

function atacar({ s, v, dt }: Paso) {
  const blanco = v.agente ? objetivoPolicia(s, v) : masCercano(s, v);
  if (!blanco) return true;
  const radio = v.componentes?.persecucion?.radioDeteccion;
  if (radio && distancia(v, blanco) > radio) return true;
  if (v.jefe) {
    if (v.entrada > 0) v.entrada = Math.max(0, v.entrada - dt);
    else rival(s, v, dt, blanco);
    return true;
  }
  if (v.d) return false;
  if (v.caza) {
    perseguir(s, v, dt, blanco);
    return v.caza || s.partida.modo === 'reintento' || s.partida.modo === 'derrota';
  }
  // Apuntar no consume el turno. El aviso comienza en este mismo paso.
  if (v.enojo && !s.vecinos.some((q) => q.objetivo) && !s.nubes.some((n) => n.rival))
    apuntar(s, v, blanco);
  return false;
}
function dormir({ s, v, dt }: Paso) {
  v.d = Math.max(0, v.d - dt);
  if (!v.d && (v.enojo || v.caza)) {
    v.brillo = s.partida.tiempo;
    s.eventos.emitir('alerta', v);
  }
}
function quieto({ s, v }: Paso) {
  const { hipo, charco } = s.riesgos;
  return v.caza || hipo?.p === v || (charco?.p === v && charco.edad < 0.42);
}
export const decidir = selector<Paso>(
  secuencia(enJuego, ocupado),
  secuencia(enJuego, hostil, atacar),
  secuencia(({ v }) => v.d > 0, accion(dormir)),
  quieto,
  secuencia(
    ({ v }) => !!v.objetivo,
    accion(({ s, v, dt }) => {
      if (avanzarAtaque(s, v, dt)) s.eventos.emitir('pum');
    }),
  ),
  accion(({ s, v, dt }) => caminar(s, v, dt)),
);
