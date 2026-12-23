import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { Sala } from './sala.mjs';
import { empaquetar, desempaquetar, leerInstantanea, SesionJuego } from './obj/juego.mjs';

export function ordenes(t, i) {
  const a = t / 43 + i * 1.8,
    x = Math.cos(a),
    y = Math.sin(a),
    lista = [];
  if (t % 2 === 0) lista.push({ mov: [x, y, 65], seq: t });
  if (t % 30 === (4 * i) % 30) lista.push({ tiro: [x, y] });
  return lista.map(empaquetar);
}
if (process.argv[1].endsWith('ensayo.mjs')) {
  const serie = Array.from({ length: 1200 }, (_, t) =>
    Array.from({ length: 10 }, (_, i) => ordenes(t, i)),
  );
  writeFileSync(
    'obj/ordenes.json',
    JSON.stringify(serie.map((t) => t.map((p) => p.map((b) => Buffer.from(b).toString('base64'))))),
  );
  const cs = execFileSync('dotnet', ['bin/Release/net10.0/Piloto.dll', '--ensayo'], {
    encoding: 'utf8',
  })
    .trim()
    .split(/\r?\n/)
    .map((s) => JSON.parse(s));
  const plazos = JSON.parse(readFileSync('obj/plazos.json', 'utf8')).map((b) =>
    desempaquetar(Buffer.from(b, 'base64')),
  );
  const pasos = [3, 9, ...Array.from({ length: 16 }, (_, i) => 12 + i * 3), 62, 63];
  assert.deepEqual(
    plazos.map((m) => Math.round((m.estado ?? m.delta).t * 60)),
    pasos,
  );
  assert.deepEqual(
    plazos.filter((m) => m.estado).map((m) => Math.round(m.estado.t * 60)),
    [3, 62],
  );
  const archivo = readFileSync('obj/csharp.bin');
  let pos = 0,
    tramas = 0;
  const js = [];
  for (let vuelta = -10; vuelta < 9; vuelta++) {
    let sim = 0,
      red = 0,
      impactos = 0,
      disparos = 0;
    for (let nivel = 0; nivel < 3; nivel++) {
      const s = new Sala(nivel);
      const replicas = Array.from({ length: 10 }, () => new SesionJuego());
      for (let i = 0; i < 10; i++) s.alta('Peña' + i, i % 4);
      for (const paso of serie) {
        const t = performance.now();
        for (let i = 0; i < 10; i++) for (const m of paso[i]) s.orden(i, desempaquetar(m));
        const u = performance.now();
        s.avanzar();
        const v = performance.now();
        if (s.paso % 3 === 0)
          s.publicar((i, bytes) => {
            if (vuelta !== -10) return;
            const n = archivo.readInt32LE(pos);
            pos += 4;
            const actual = archivo.subarray(pos, pos + n);
            pos += n;
            assert(
              actual.equals(bytes),
              'PD1 distinto en nivel ' + nivel + ' paso ' + s.paso + ' jugador ' + i,
            );
            const replica = leerInstantanea(replicas[i], desempaquetar(actual));
            assert.equal(replica?.jugadorLocal.numero, i + 1);
            tramas++;
          });
        const w = performance.now();
        sim += v - u;
        red += u - t + w - v;
      }
      impactos += s.impactos;
      disparos += s.disparos;
    }
    if (vuelta >= 0) {
      assert(impactos > 0 && disparos > impactos);
      assert.equal(impactos, cs[vuelta].impactos);
      assert.equal(disparos, cs[vuelta].disparos);
      js.push({ sim, red, impactos, disparos });
    }
  }
  assert.equal(pos, archivo.length);
  console.log('Tramas idénticas y leídas por el cliente real:', tramas);
  console.table({
    ...Object.fromEntries(js.map((v, i) => ['node' + i, v])),
    ...Object.fromEntries(cs.map((v, i) => ['csharp' + i, v])),
  });
  writeFileSync('obj/ensayo.json', JSON.stringify({ js, cs, tramas }, null, 2));
}
