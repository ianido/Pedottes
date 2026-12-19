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
  for (let cuadro = 0; cuadro < segundos * 60; cuadro++) {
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
      if (cuadro % 30 === i * 4) emitir(i, p, { tipo: 'disparar', x, y });
    }
    avanzarRed(1000 / 60);
    const salida = red.salida;
    const inicio = performance.now();
    simularIntervalo(anfitrion, 1 / 60);
    publicar();
    muestras.push(performance.now() - inicio);
    bytes += red.salida - salida;
  }
  sala.cerrar();
  muestras.sort((a, b) => a - b);
  const percentil = (p: number) => Number(muestras[Math.ceil(p * muestras.length) - 1].toFixed(3));
  return {
    nivel: nivel + 1,
    cantidad,
    reinicios,
    p50: percentil(0.5),
    p95: percentil(0.95),
    maximo: percentil(1),
    sobre16ms: muestras.filter((m) => m > 1000 / 60).length,
    subidaKBs: Number((bytes / segundos / 1000).toFixed(2)),
  };
}

console.log(
  'Node',
  process.version,
  cpus()[0].model,
  '· 90 s por combinación, 5400 pasos de cuadro',
);
medir(0, 4, 3);
const resultados: ReturnType<typeof medir>[] = [];
for (const nivel of [0, 3, 5])
  for (const cantidad of [1, 2, 4]) resultados.push(medir(nivel, cantidad, 90));
console.table(resultados);
