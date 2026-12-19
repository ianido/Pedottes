import assert from 'node:assert/strict';
import { SesionJuego } from '../src/motor/sesion.ts';
import { crearCatalogo, catalogoBase } from '../src/motor/catalogo.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { estadoJugador, admiteTransicion } from '../src/motor/estados.ts';
import { codificar, decodificar } from '../src/motor/comandos.ts';
import { ejecutarComando, orden } from '../src/juego/ordenes.ts';
import { iniciar, premiar, meta } from '../src/juego/salas.ts';
import { abrirReto, solucion } from '../src/juego/retos.ts';
import { tumbarJugador } from '../src/juego/vidas.ts';
import { recogerComida, soltarComida } from '../src/juego/botines.ts';
import { admitir } from '../src/juego/participantes.ts';

function escenario() {
  let semilla = 234;
  const s = new SesionJuego({
    azar: () => (semilla = (semilla * 16807) % 2147483647) / 2147483647,
    ahora: () => 0,
  });
  s.enlace.codigo = '12345';
  iniciar(s, 0);
  const p = admitir(s, { nombre: 'Prueba', perfil: 1 });
  assert(p);
  p.escudo = 0;
  p.carga = 5;
  return s;
}

function reproducir(porRed: boolean) {
  const s = escenario();
  const p = s.extras[0];
  function aplicar(comando: import('../src/motor/comandos.ts').Comando) {
    return porRed
      ? orden(s, p, JSON.parse(JSON.stringify(codificar(comando))))
      : ejecutarComando(s, p, comando);
  }
  const x = p.x;
  assert(aplicar({ tipo: 'mover', x: 1, y: 0, distancia: 20, secuencia: 8 }));
  simularIntervalo(s, 0.1);
  assert(p.x > x);
  assert(aplicar({ tipo: 'disparar', x: 3, y: 4 }));
  assert(!aplicar({ tipo: 'disparar', x: 1, y: 0 }));
  assert(aplicar({ tipo: 'especial' }));
  assert(p.superFin > 0);
  Object.assign(p, s.partida.aventura.cofre);
  assert(aplicar({ tipo: 'interactuar' }));
  assert.equal(estadoJugador(p), 'cofre');
  assert(!abrirReto(s, p, false));
  assert(!aplicar({ tipo: 'disparar', x: 1, y: 0 }));
  assert(p.reto);
  assert(aplicar({ tipo: 'responder', respuesta: solucion(p.reto) }));
  assert(p.poder);
  assert.equal(estadoJugador(p), 'activo');
  assert(!aplicar({ tipo: 'responder', respuesta: 0 }));
  assert(!admiteTransicion(p, 'recuperando'));
  const { ultimoToque, ...estado } = p;
  return { xInicial: x, estado, nubes: s.nubes, anfitrion: s.partida.heroe };
}
assert.deepEqual(reproducir(false), reproducir(true));
for (const mensaje of [
  null,
  {},
  { mov: [1, NaN, 0] },
  { tiro: [0, 1], tocar: true },
  { resultado: 2.5 },
  { tiro: [0, 0] },
  { especial: 'si' },
])
  assert.equal(decodificar(mensaje), null);
const s = escenario();
const p = s.extras[0];
p.vidas = 1;
tumbarJugador(s, p);
assert.equal(estadoJugador(p), 'recuperando');
assert(!abrirReto(s, p, true));
assert(!ejecutarComando(s, p, { tipo: 'mover', x: 1, y: 0, distancia: 10 }));
assert.equal(estadoJugador(s.partida.heroe), 'activo');
console.log('OK cinco comandos equivalentes por dos entradas y rechazo de estados incompatibles');

const catalogo = crearCatalogo({
  habilidades: {
    limon: {
      nombre: 'Limón',
      efecto: 'Doble rebote',
      color: '#ffff00',
      angulos: [-0.1, 0.1],
      rebotes: 2,
      segundosRecarga: 0.8,
    },
  },
  destinos: {
    biblioteca: {
      nombre: 'BIBLIOTECA',
      suelo: '#ffeedd',
      acento: '#234123',
      piezas: ['libros'],
      riesgos: ['sismo'],
    },
  },
  niveles: [
    {
      id: 'lectura',
      generador: 'destino',
      tema: 'biblioteca',
      objetivo: 'impactos',
      meta: 1,
      peligros: ['rastros'],
    },
  ],
});
const mundo = new SesionJuego({ catalogo, azar: () => 0.999, ahora: () => 0 });
iniciar(mundo, catalogo.niveles.length - 1);
assert(mundo.terreno.mundo);
assert.equal(mundo.terreno.mundo.nombre, 'BIBLIOTECA');
assert(mundo.terreno.mundo.objetos.every((o) => o[4] === 'libros'));
assert.equal(meta(mundo), 1);
assert(Number.isFinite(mundo.riesgos.siguienteRastro));
const lector = mundo.partida.heroe;
soltarComida(mundo, lector);
recogerComida(mundo, [[lector, { x: lector.x, y: lector.y }]]);
assert.equal(lector.poder?.tipo, 'limon');
ejecutarComando(mundo, lector, { tipo: 'disparar', x: 1, y: 0 });
assert.equal(mundo.partida.recarga, 0.8);
simularIntervalo(mundo, 0.01);
assert.equal(mundo.nubes.length, 2);
assert(mundo.nubes.every((n) => n.rebotes === 2));
premiar(mundo, mundo.vecinos[0], 1);
assert.equal(mundo.partida.modo, 'victoria');
assert(!catalogoBase.menu.includes('limon') && !catalogoBase.destinos.biblioteca);
console.log('OK habilidad Limón y sala Biblioteca aisladas de la campaña pública');
