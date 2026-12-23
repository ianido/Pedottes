import { readFileSync, writeFileSync } from 'node:fs';
import { cpus, release, platform } from 'node:os';
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';

const carga = readFileSync('obj/carga.jsonl', 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((l) => JSON.parse(l));
const ensayo = JSON.parse(readFileSync('obj/ensayo.json', 'utf8'));
const mediana = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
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
lines.push(
  '',
  '## WebSockets locales',
  '',
  'Mediana de los tres escenarios para cada métrica. Las columnas p95 y p99 son medianas de los percentiles por escenario. CPU en porcentaje de un núcleo, memoria residente máxima muestreada en MiB, estados por segundo y jugador, salida total en kB/s y tiempos en ms. El intervalo es el tiempo entre estados recibidos.',
  '',
);
const campos = ['cpu', 'rss', 'hz', 'kb', 'p95', 'p99', 'estado95', 'estado99'];
const nombres = { cs: 'C#', node: 'Node', actual: 'Piloto 3.3.0' };
const cabecera = (extra) =>
  lines.push(
    '| ' +
      extra +
      'Motor | Clientes | CPU % | MiB | Hz | kB/s | Ping p95 | Ping p99 | Intervalo p95 | Intervalo p99 |',
    '| ' + (extra ? '--- | ' : '') + '--- |' + ' ---: |'.repeat(9),
  );
cabecera('');
assert.equal(carga.length, 30);
for (const n of [10, 50, 100, 500]) {
  for (const motor of n <= 50 ? ['node', 'cs', 'actual'] : ['node', 'cs']) {
    const a = carga.filter((o) => o.n === n && o.motor === motor);
    assert.equal(new Set(a.map((o) => o.nivel)).size, 3);
    lines.push(
      '| ' +
        [nombres[motor], n, ...campos.map((k) => valor(mediana(a.map((o) => o[k]))))].join(' | ') +
        ' |',
    );
  }
}
lines.push(
  '',
  '## Desglose de las 30 pruebas',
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
writeFileSync('obj/resultados.md', lines.join('\n') + '\n');
console.log(lines.slice(0, 27).join('\n'));
