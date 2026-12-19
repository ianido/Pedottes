import { jugar } from './campana.ts';
/** Una campaña sin DOM, transporte ni dispositivos. Los bots solo entregan intenciones. */
import './extensiones.ts';
import './evolucion.ts';
import assert from 'node:assert/strict';
import { SesionJuego } from '../src/motor/sesion.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { iniciar } from '../src/juego/salas.ts';
import { admitir } from '../src/juego/participantes.ts';
import { orden } from '../src/juego/ordenes.ts';

for (const nombre of ['window', 'document', 'Image', 'AudioContext', 'OffscreenCanvas'])
  assert.equal(typeof Reflect.get(globalThis, nombre), 'undefined');

function generador(semilla: number) {
  return () => (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296;
}
function crear(semilla: number) {
  const sesion: SesionJuego = new SesionJuego({
    azar: generador(semilla),
    ahora: () => sesion.partida.tiempo * 1000,
  });
  sesion.partida.jugador = 'Rojo';
  sesion.enlace.codigo = '12345';
  sesion.partida.competitivo = true;
  iniciar(sesion, 0);
  for (const [i, nombre] of ['Azul', 'Verde', 'Oro'].entries())
    assert(admitir(sesion, { nombre, perfil: i + 1 }));
  assert.equal(admitir(sesion, { nombre: 'Quinto', perfil: 2 }), null);
  return sesion;
}

// Intercalar mundos en el mismo proceso detecta referencias compartidas y relojes globales.
function probarAislamiento() {
  const a = crear(83),
    b = crear(83);
  for (const campo of [
    'partida',
    'terreno',
    'extras',
    'vecinos',
    'nubes',
    'eventos',
    'historial',
    'buscador',
    'premios',
    'riesgos',
    'limitesReto',
    'alcanzados',
  ] as const) {
    assert.notStrictEqual(a[campo], b[campo], campo);
  }
  assert.notStrictEqual(a.terreno.muebles[0], b.terreno.muebles[0]);
  let avisos = 0;
  const cancelar = a.eventos.suscribir({ pum: () => avisos++ });
  const estado = (s: SesionJuego) =>
    JSON.stringify([s.partida, s.terreno, s.extras, s.vecinos, s.premios, s.nubes, s.riesgos]);
  const original = estado(b);
  orden(a, a.extras[0], { tiro: [1, 0] });
  assert.equal(avisos, 1);
  simularIntervalo(a, 0.1);
  assert.equal(estado(b), original);
  assert.equal(b.historial.length, 0);
  const antes = avisos;
  orden(b, b.extras[0], { tiro: [1, 0] });
  simularIntervalo(b, 0.1);
  assert.equal(avisos, antes);
  assert.equal(estado(a), estado(b), 'La misma semilla y órdenes deben reproducir el estado');
  cancelar();
  simularIntervalo(a, 0.5);
  orden(a, a.extras[0], { tiro: [-1, 0] });
  assert.equal(avisos, antes);
  assert.notEqual(a.partida.tiempo, b.partida.tiempo);
  console.log(
    'OK sesiones intercaladas, estado reproducible, cancelación y aislamiento de eventos',
  );
}
probarAislamiento();
jugar(crear(47));
