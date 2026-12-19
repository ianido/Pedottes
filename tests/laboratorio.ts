import { simular, reproducir } from '../herramientas/simulador.ts';
import { validar, ejemplo } from '../herramientas/planos.ts';
import { jugar } from './campana.ts';
import { writeFile } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import { foto } from '../src/red/mensajes.ts';
import assert from 'node:assert/strict';

function verificar(cinta: import('../herramientas/simulador.ts').Archivo) {
  const copia = reproducir(JSON.parse(JSON.stringify(cinta)));
  while (!copia.lector.fin) copia.lector.avanzar();
  return foto(copia.s);
}
const archivo = process.argv[2];
if (archivo === '--campana') {
  const { s, grabador } = simular({ sala: 0, semilla: 47, cantidad: 4, rtt: 0, competitivo: true });
  jugar(s, grabador);
  const cinta = grabador.guardar();
  assert.deepEqual(verificar(cinta), foto(s));
  await writeFile('obj/laboratorio/campana.json', JSON.stringify(cinta));
  console.log('Victoria reproducida · obj/laboratorio/campana.json');
} else if (archivo && archivo !== '--lote') {
  const fin = verificar(JSON.parse(await readFile(archivo, 'utf8')));
  console.log('Repetición validada', fin.modo, fin.t, fin.puntos);
} else {
  const caso = { cantidad: 4, semilla: 777, rtt: 120, sala: 5, competitivo: true, plano: ejemplo };
  const sinPuerta = structuredClone(ejemplo);
  sinPuerta.piezas.splice(1, 1);
  assert.throws(() => validar(sinPuerta), /puerta/);
  assert.throws(() => validar({ ...ejemplo, exterior: false }), /Peligro/);
  assert.throws(
    () => validar({ ...ejemplo, piezas: [...ejemplo.piezas, ejemplo.piezas[2]] }),
    /superponen/,
  );
  const aislado = structuredClone(ejemplo);
  for (let x = 140; x < 1550; x += 215) aislado.piezas.push({ tipo: 'muro', x, y: 390 });
  aislado.piezas = aislado.piezas.filter((p) =>
    ['muro', 'inicio', 'puerta', 'persona'].includes(p.tipo),
  );
  aislado.piezas.at(-1)!.x = 1430;
  assert.throws(() => validar(aislado), /ruta/);
  const partida = simular(caso);
  const climaEditor = partida.s.terreno.clima;
  const climaParque = simular({ ...caso, plano: undefined }).s.terreno.clima;
  assert(climaEditor && climaParque);
  assert.deepEqual(Object.keys(climaEditor).sort(), Object.keys(climaParque).sort());
  assert.notEqual(climaEditor.volando, climaParque.volando);
  assert.notEqual(climaEditor.quitados, climaParque.quitados);
  for (const tipo of [
    'jefe',
    'policia',
    'perroPolicia',
    'vida',
    'rapidez',
    'poder',
    'lluvia',
    'cocodrilo',
    'baja',
    'alta',
  ] as const)
    partida.grabador.ejecutar({ tipo });
  for (let k = 0; k < 1200; k++) partida.avanzar();
  assert.equal(partida.rtt, 120);
  const cinta = partida.grabador.guardar();
  assert.deepEqual(verificar(cinta), foto(partida.s));
  cinta.config.semilla++;
  assert.throws(() => verificar(cinta), /Divergencia/);
  console.log(
    'OK plano, bloqueos, altas, bajas, reloj, RTT, intervenciones y detección de divergencias',
  );
  const cantidad = archivo === '--lote' ? 100 : 4;
  for (let i = 0; i < cantidad; i++) {
    const prueba = simular({
      ...caso,
      plano: undefined,
      sala: i % 11,
      semilla: 777 + i,
      rtt: 40 + i * 3,
      competitivo: i % 2 === 0,
    });
    for (let k = 0; k < (cantidad === 100 ? 1200 : 520); k++) prueba.avanzar();
    const fin = verificar(prueba.grabador.guardar());
    assert.deepEqual(fin, foto(prueba.s));
    assert(fin.jugadores.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
  console.log('OK', cantidad, 'simulaciones y repeticiones con cuatro jugadores sin pantalla');
}
