import type { Comando } from '../src/motor/comandos.ts';
import type { Jugador } from '../src/motor/entidades.ts';
/** Comparación local reproducible. Mide trabajo del anfitrión, sin dibujo ni decodificación del invitado. */
import { crearMesa } from './mesa.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { ejecutarComando } from '../src/juego/ordenes.ts';
import { iniciar } from '../src/juego/salas.ts';
import { equipo } from '../src/juego/equipo.ts';
import { codificar } from '../src/motor/comandos.ts';
import { solucion } from '../src/juego/retos.ts';
import { red } from '../src/red/medidas.ts';
import { cpus } from 'node:os';

function medir(nivel: number, cantidad: number, segundos: number) {
  const { sala, clientes, anfitrion, publicar, avanzarRed } = crearMesa(cantidad, nivel);
  const { partida } = anfitrion;
  const muestras: number[] = [];
  let bytes = 0;
  let reinicios = 0;
  const memoria: number[] = [];
  const resistencia = process.argv.includes('--hora') && segundos === 3600;
  for (let cuadro = 0; cuadro < segundos * 60; cuadro++) {
    if (resistencia && cuadro % 5400 === 0) {
      if (cuadro) {
        nivel = (nivel + 1) % anfitrion.catalogo.niveles.length;
        iniciar(anfitrion, nivel);
      }
      global.gc?.();
      memoria.push(process.memoryUsage().heapUsed);
      if (sala.enlaces.size !== cantidad - 1) throw Error('Se perdió un participante');
    }
    if (partida.modo !== 'juego') {
      iniciar(anfitrion, nivel);
      reinicios++;
    }
    const emitir = (i: number, p: Jugador, c: Comando) => {
      if (!i) ejecutarComando(anfitrion, p, c);
      else clientes[i - 1].red.invitado.enviar(codificar(c));
    };
    // Bots con giros, movimiento renovado a 30 Hz y dos intentos de disparo por segundo.
    for (const [i, p] of equipo(anfitrion).entries()) {
      if (p.reto) {
        if (cuadro % 30 === 0) emitir(i, p, { tipo: 'responder', respuesta: solucion(p.reto) });
        continue;
      }
      const angulo = cuadro / 43 + i * 1.8;
      const x = Math.cos(angulo),
        y = Math.sin(angulo);
      if (cuadro % 2 === 0) emitir(i, p, { tipo: 'mover', x, y, distancia: 65, secuencia: cuadro });
      if (cuadro % 30 === (i * 4) % 30) emitir(i, p, { tipo: 'disparar', x, y });
    }
    avanzarRed(1000 / 60);
    const salida = red.salida;
    const inicio = performance.now();
    simularIntervalo(anfitrion, 1 / 60);
    publicar();
    muestras.push(performance.now() - inicio);
    bytes += red.salida - salida;
  }
  if (resistencia) {
    if (
      clientes.some(
        (c) =>
          c.sesion.enlace.baseRecibida?.jugadores.length !== cantidad ||
          c.red.ahora - c.sesion.enlace.ultimoEstado > 1000,
      )
    )
      throw Error('Réplica sin actualizar');
    const mb = (n: number) => (n / 1e6).toFixed(2);
    console.log(
      'Heap en MB al empezar, tras 90 s, último y máximo muestreado',
      mb(memoria[0]),
      mb(memoria[1]),
      mb(memoria.at(-1)!),
      mb(Math.max(...memoria)),
    );
  }
  sala.cerrar();
  muestras.sort((a, b) => a - b);
  const percentil = (p: number) => Number(muestras[Math.ceil(p * muestras.length) - 1].toFixed(3));
  return {
    nivel: resistencia ? 'rotación' : nivel + 1,
    cantidad,
    reinicios,
    p50: percentil(0.5),
    p95: percentil(0.95),
    maximo: percentil(1),
    sobre25ms: muestras.filter((m) => m > 25).length,
    sobre16ms: muestras.filter((m) => m > 1000 / 60).length,
    subidaKBs: Number((bytes / segundos / 1000).toFixed(2)),
  };
}

console.log(
  'Node',
  process.version,
  cpus()[0].model,
  process.argv.includes('--hora')
    ? '· una hora simulada en 40 tandas de 90 s'
    : '· 90 s por combinación, 5400 pasos de cuadro',
);
medir(0, 4, 3);
const resultados: ReturnType<typeof medir>[] = [];
if (process.argv.includes('--hora')) resultados.push(medir(0, 10, 3600));
else
  for (const nivel of [0, 3, 5])
    for (const cantidad of [1, 2, 4, 10]) resultados.push(medir(nivel, cantidad, 90));
console.table(resultados);
