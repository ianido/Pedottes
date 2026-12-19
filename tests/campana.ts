import type { SesionJuego } from '../src/motor/sesion.ts';
import type { Posicion, Pregunta } from '../src/motor/entidades.ts';
import type { simular } from '../herramientas/simulador.ts';
type Direccion = [number, number, number];

import type { Comando } from '../src/motor/comandos.ts';
import type { Jugador } from '../src/motor/entidades.ts';
import assert from 'node:assert/strict';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { enSalida } from '../src/juego/salas.ts';
import { puedeAvanzar } from '../src/juego/resumen.ts';
import { siguiente } from '../src/juego/minijuegos.ts';
import { equipo } from '../src/juego/equipo.ts';
import { ejecutarComando } from '../src/juego/ordenes.ts';
import { ruta } from '../src/mundo/rutas.ts';
import { distancia, visible } from '../src/mundo/colisiones.ts';
import { datos } from '../src/base/parametros.ts';
import { aleatorio } from '../src/motor/repeticion.ts';
function direccion(p: Posicion, q: Posicion): Direccion {
  const d = distancia(p, q);
  return d ? [(q.x - p.x) / d, (q.y - p.y) / d, d] : [0, 0, 0];
}

function resolverCuenta(pregunta: Pregunta) {
  if (pregunta.correcta !== undefined) return pregunta.correcta;
  return pregunta.suma ? pregunta.a + pregunta.b : pregunta.a - pregunta.b;
}

// Elegir distintas zonas del umbral. Si otro cuerpo bloquea una casilla, buscar una alternativa.
function haciaPuerta(sesion: SesionJuego, p: Jugador, tick: number): Direccion {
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

export function jugar(sesion: SesionJuego, grabador?: ReturnType<typeof simular>['grabador']) {
  const { partida } = sesion;
  const azar = aleatorio(765);
  function paso() {
    if (grabador) {
      for (let i = 0; i < 5; i++) grabador.avanzar();
    } else simularIntervalo(sesion, 0.05);
  }
  function ordenar(p: Jugador, comando: Comando) {
    if (grabador) grabador.ejecutar({ tipo: 'orden', numero: p.numero, comando, compensar: 0 });
    else ejecutarComando(sesion, p, comando);
  }
  function mando(direccion: Direccion) {
    if (grabador) {
      grabador.ejecutar({ tipo: 'mando', direccion });
      return;
    }
    sesion.entrada.orientar = () => {
      const [x, y, d] = direccion;
      sesion.controlesLocales.direccionX = x;
      sesion.controlesLocales.direccionY = y;
      return d;
    };
  }
  mando([0, 0, 0]);
  const jugadores = equipo(sesion);
  const recorrido: number[] = [];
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
      if (puedeAvanzar(sesion)) {
        if (grabador) grabador.ejecutar({ tipo: 'siguiente' });
        else siguiente(sesion);
      } else paso();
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
        ordenar(p, { tipo: 'responder', respuesta: resolverCuenta(p.reto) });
        continue;
      }
      if (p.d) continue;
      if (modo === 'puerta' || tick % 16 === 0) {
        const angulo = azar() * Math.PI * 2;
        const mov: Direccion =
          modo === 'puerta'
            ? haciaPuerta(sesion, p, tick)
            : [Math.cos(angulo), Math.sin(angulo), 55];
        if (i === 0) mando(mov);
        else ordenar(p, { tipo: 'mover', x: mov[0], y: mov[1], distancia: mov[2] });
      }
      if (modo === 'juego' && tick % 20 === i * 4) {
        const blanco = [...sesion.vecinos, ...jugadores]
          .filter((q) => q !== p && !q.d && !('reto' in q && q.reto) && visible(sesion, p, q))
          .sort((a, b) => distancia(p, a) - distancia(p, b))[0];
        if (!blanco) continue;
        const [u, v] = direccion(p, blanco);
        const antes = p.ficha.tiros;
        ordenar(p, { tipo: 'disparar', x: u, y: v });
        acciones[i].tiros += p.ficha.tiros - antes;
      }
    }
    const previos = jugadores.map(({ x, y }) => ({ x, y }));
    paso();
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
