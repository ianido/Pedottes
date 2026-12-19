/** Una campaña sin DOM, transporte ni dispositivos. Los bots solo entregan intenciones. */
import './extensiones.js';
import assert from 'node:assert/strict';
import { SesionJuego } from '../src/motor/sesion.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { iniciar, enSalida } from '../src/juego/salas.js';
import { puedeAvanzar } from '../src/juego/resumen.js';
import { siguiente } from '../src/juego/minijuegos.js';
import { equipo } from '../src/juego/equipo.js';
import { admitir } from '../src/juego/participantes.js';
import { orden, ejecutarComando } from '../src/juego/ordenes.js';

import { ruta } from '../src/mundo/rutas.js';
import { distancia, visible } from '../src/mundo/colisiones.js';
import { datos } from '../src/base/parametros.js';

for (const nombre of ['window', 'document', 'Image', 'AudioContext', 'OffscreenCanvas'])
  assert.equal(typeof globalThis[nombre], 'undefined');

function generador(semilla) {
  return () => (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296;
}
function crear(semilla) {
  const sesion = new SesionJuego({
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

function direccion(p, q) {
  const d = distancia(p, q);
  return d ? [(q.x - p.x) / d, (q.y - p.y) / d, d] : [0, 0, 0];
}

function resolverCuenta(pregunta) {
  return pregunta.suma ? pregunta.a + pregunta.b : pregunta.a - pregunta.b;
}

// Elegir distintas zonas del umbral. Si otro cuerpo bloquea una casilla, buscar una alternativa.
function haciaPuerta(sesion, p, tick) {
  if (enSalida(p)) return [0, 0, 0];
  const destinos = [
    { x: 1465, y: 670 },
    { x: 1465, y: 776 },
    { x: 1395, y: 670 },
    { x: 1395, y: 776 },
  ];
  const meta = destinos[(p.numero + Math.floor(tick / 100)) % destinos.length];
  const paso = ruta(sesion, p, meta, 28).at(-1);
  if (paso) return direccion(p, paso);
  return direccion(p, { x: 1400, y: 722 });
}

function jugar(sesion) {
  const { partida } = sesion;
  const azar = generador(765);
  let movimiento = [0, 0, 0];
  sesion.entrada.orientar = () => {
    const [x, y, d] = movimiento;
    sesion.controlesLocales.direccionX = x;
    sesion.controlesLocales.direccionY = y;
    return d;
  };
  const jugadores = equipo(sesion);
  const recorrido = [];
  let pasosPuerta = 0;
  const acciones = jugadores.map(() => ({ tiros: 0, distancia: 0 }));
  let inicioSala = 0;
  let cruces = 0;
  let anterior = '';
  for (let tick = 0; tick < (datos.SegundosCompetitivo + 45) * 20 * datos.Metas.length; tick++) {
    const modo = partida.modo;
    if (anterior !== modo) {
      if (modo === 'juego') {
        inicioSala = partida.tiempo;
        recorrido.push(partida.sala + 1);
      }
      if (modo === 'puerta' || modo === 'victoria')
        assert(partida.tiempo - inicioSala >= datos.SegundosCompetitivo - 0.001);
      if (modo === 'resumen') {
        assert(jugadores.every(enSalida));
        cruces++;
      }
      anterior = modo;
    }
    if (modo === 'victoria') break;
    assert.notEqual(modo, 'derrota', 'Derrota en sala ' + (partida.sala + 1));
    if (modo === 'resumen') {
      if (puedeAvanzar(sesion)) siguiente(sesion);
      else simularIntervalo(sesion, 0.05);
      continue;
    }
    pasosPuerta = modo === 'puerta' ? pasosPuerta + 1 : 0;
    if (pasosPuerta > 650)
      throw Error(
        'Puerta bloqueada ' +
          JSON.stringify([partida.sala, jugadores.map((p) => [p.x, p.y, p.d, p.reto])]),
      );
    for (const [i, p] of jugadores.entries()) {
      if (p.reto) {
        ejecutarComando(sesion, p, { tipo: 'responder', respuesta: resolverCuenta(p.reto) });
        continue;
      }
      if (p.d) continue;
      if (modo === 'puerta' || tick % 16 === 0) {
        const angulo = azar() * Math.PI * 2;
        const mov =
          modo === 'puerta'
            ? haciaPuerta(sesion, p, tick)
            : [Math.cos(angulo), Math.sin(angulo), 55];
        if (i === 0) movimiento = mov;
        else ejecutarComando(sesion, p, { tipo: 'mover', x: mov[0], y: mov[1], distancia: mov[2] });
      }
      if (modo === 'juego' && tick % 20 === i * 4) {
        const blanco = [...sesion.vecinos, ...jugadores]
          .filter((q) => q !== p && !q.d && !q.reto && visible(sesion, p, q))
          .sort((a, b) => distancia(p, a) - distancia(p, b))[0];
        if (!blanco) continue;
        const [u, v] = direccion(p, blanco);
        const antes = p.ficha.tiros;
        ejecutarComando(sesion, p, { tipo: 'disparar', x: u, y: v });
        acciones[i].tiros += p.ficha.tiros - antes;
      }
    }
    const previos = jugadores.map(({ x, y }) => ({ x, y }));
    simularIntervalo(sesion, 0.05);
    jugadores.forEach((p, i) => {
      const d = distancia(p, previos[i]);
      if (d < 15) acciones[i].distancia += d;
      assert(Number.isFinite(p.x + p.y + p.tantos));
    });
  }
  assert.equal(partida.modo, 'victoria');
  assert.deepEqual(
    recorrido,
    Array.from({ length: datos.Metas.length }, (_, i) => i + 1),
  );
  assert.equal(cruces, datos.Metas.length - 1);
  assert(datos.SegundosCompetitivo > 0);
  assert(jugadores.every((p) => p.tantos > 0));
  assert.equal(equipo(sesion).length, 4);
  assert(acciones.every((a) => a.tiros > 0 && a.distancia > 1000));
  console.log(
    'OK sin pantalla:',
    recorrido.length,
    'salas,',
    cruces,
    'puertas,',
    partida.tiempo.toFixed(1),
    's. Tiros por jugador',
    acciones.map((a) => a.tiros),
    'Puntos',
    jugadores.map((p) => p.tantos),
  );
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
  ]) {
    assert.notStrictEqual(a[campo], b[campo], campo);
  }
  assert.notStrictEqual(a.terreno.muebles[0], b.terreno.muebles[0]);
  let avisos = 0;
  const cancelar = a.eventos.suscribir({ pum: () => avisos++ });
  const estado = (s) =>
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
