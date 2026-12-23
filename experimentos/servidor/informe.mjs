import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, release, platform } from 'node:os';
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';

const leer = (archivo) =>
  readFileSync(archivo, 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((l) => JSON.parse(l));
const ensayo = JSON.parse(readFileSync('obj/ensayo.json', 'utf8'));
const mediana = (a) => {
  const ordenados = a.slice().sort((x, y) => x - y);
  const mitad = Math.floor(a.length / 2);
  return a.length % 2 ? ordenados[mitad] : (ordenados[mitad - 1] + ordenados[mitad]) / 2;
};
const valor = (n) => n.toFixed(2).replace('.', ',');
const runtimes = execFileSync('dotnet', ['--list-runtimes'], { encoding: 'utf8' });
const dotnet = runtimes.match(/Microsoft.NETCore.App (10\.0\.\d+)/)?.[1];
const lines = [
  '# Resultados de la prueba local',
  '',
  'Equipo con ' +
    cpus()[0].model.trim() +
    ', ' +
    platform() +
    ' ' +
    release() +
    ', Node ' +
    process.version +
    ' y .NET ' +
    dotnet +
    ' en Release. [Método y limitaciones](README.md).',
  '',
  '## Repetición sin sockets',
  '',
  'Un minuto de juego simulado por vuelta. Tiempos en ms. Cada una de las ' +
    ensayo.tramas +
    ' tramas de la primera vuelta se comparó byte por byte con la del otro motor.',
  '',
  '| Motor | Física | Órdenes y PD1 | Total | Disparos | Impactos |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
];
for (const [nombre, a] of [
  ['Node', ensayo.js],
  ['C#', ensayo.cs],
]) {
  const m = (f) => valor(mediana(a.map(f)));
  lines.push(
    '| ' +
      [
        nombre,
        m((o) => o.sim),
        m((o) => o.red),
        m((o) => o.red + o.sim),
        a[0].disparos,
        a[0].impactos,
      ].join(' | ') +
      ' |',
  );
}
const campos = ['cpu', 'rss', 'hz', 'kb', 'wire', 'p95', 'p99', 'estado95', 'estado99'];
const nombres = { cs: 'C#', node: 'Node', actual: 'Piloto 3.3.1' };
const cabecera = (extra) =>
  lines.push(
    '| ' +
      extra +
      'Motor | Clientes | CPU % | MiB | Hz | PD1 kB/s | Socket kB/s | Ping p95 | Ping p99 | Intervalo p95 | Intervalo p99 |',
    '| ' + (extra ? '--- | ' : '') + '--- |' + ' ---: |'.repeat(1 + campos.length),
  );
lines.push(
  '',
  '## WebSockets locales',
  '',
  'Medianas de la casa, la feria y el parque, incluidos los percentiles de cada escenario. CPU en porcentaje de un núcleo, memoria residente máxima muestreada en MiB, estados por segundo y jugador, salida total en kB/s y tiempos en ms. PD1 cuenta los estados originales. Socket mide los bytes recibidos con cabeceras WebSocket y sondas. El intervalo mide la separación entre estados.',
);
const pruebas = [
  ['Con compresión', leer('obj/carga-opt.jsonl'), true],
  ['Sin compresión', leer('obj/control-opt.jsonl'), false],
];
const ahorro = (motor) =>
  valor(
    mediana(pruebas[0][1].filter((o) => o.motor === motor).map((o) => 100 * (1 - o.wire / o.kb))),
  );
lines.push(
  '',
  'En las pruebas con compresión, la mediana de la reducción del tráfico recibido respecto a los bytes PD1 de cada ejecución fue del ' +
    ahorro('node') +
    ' % en Node y del ' +
    ahorro('cs') +
    ' % en C#. Las colas entre la lectura y la decodificación pueden desplazar bytes entre ventanas de medida.',
);
for (const [titulo, carga, comprimir] of pruebas) {
  lines.push('', '### ' + titulo, '');
  cabecera('');
  assert(
    carga.every((o) => o.comprimir === comprimir && campos.every((k) => Number.isFinite(o[k]))),
  );
  const actual = carga.some((o) => o.motor === 'actual');
  assert.equal(carga.length, actual ? 30 : 24);
  for (const n of [10, 50, 100, 500]) {
    for (const motor of actual && n <= 50 ? ['node', 'cs', 'actual'] : ['node', 'cs']) {
      const a = carga.filter((o) => o.n === n && o.motor === motor);
      assert.deepEqual(a.map((o) => o.nivel).sort(), ['casa', 'feria', 'parque']);
      assert(a.every((o) => o.pings === n * 30));
      lines.push(
        '| ' +
          [nombres[motor], n, ...campos.map((k) => valor(mediana(a.map((o) => o[k]))))].join(
            ' | ',
          ) +
          ' |',
      );
    }
  }
}
for (const [titulo, carga] of pruebas) {
  lines.push(
    '',
    '## ' + titulo + ' por escenario',
    '',
    carga.reduce((s, o) => s + o.pings, 0) +
      ' respuestas a pings confirmadas. Cada prueba incluye tres segundos de calentamiento y seis de medición.',
    '',
  );
  cabecera('Mapa | ');
  for (const o of carga)
    lines.push(
      '| ' + [o.nivel, nombres[o.motor], o.n, ...campos.map((k) => valor(o[k]))].join(' | ') + ' |',
    );
}
if (existsSync('obj/repeticiones.jsonl')) {
  const repeticiones = leer('obj/repeticiones.jsonl');
  assert.equal(repeticiones.length, 4);
  lines.push(
    '',
    '## Repeticiones del parque con compresión',
    '',
    'Dos rondas adicionales con 500 conexiones, separadas de las medianas anteriores. Se invierte el orden en la segunda ronda.',
    '',
  );
  cabecera('Ronda | ');
  for (const o of repeticiones) {
    assert(o.n === 500 && o.nivel === 'parque' && o.comprimir && o.pings === 15000);
    lines.push(
      '| ' +
        [o.vuelta + 1, nombres[o.motor], o.n, ...campos.map((k) => valor(o[k]))].join(' | ') +
        ' |',
    );
  }
}
writeFileSync('obj/resultados.md', lines.join('\n') + '\n');
console.log(lines.slice(0, 41).join('\n'));
