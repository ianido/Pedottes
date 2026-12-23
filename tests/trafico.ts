/** Mismo estado para los dos formatos. Diez canales de salida, sin cabeceras de transporte. */
import { empaquetar, desempaquetar, empaquetarEstado } from '../src/red/binario.ts';
import assert from 'node:assert/strict';
import { SesionJuego } from '../src/motor/sesion.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { iniciar } from '../src/juego/salas.ts';
import { solucion } from '../src/juego/retos.ts';
import { SalaRed } from '../src/red/sala.ts';
import { Canal } from '../src/red/transporte.ts';
import { versionSucesos } from '../src/red/sucesos.ts';

class Contador {
  json = 0;
  binario = 0;
  paquetes = 0;
  medir(m: unknown, bin = empaquetar(m)) {
    const texto = JSON.stringify(m);
    this.json += Buffer.byteLength(texto);
    this.paquetes++;
    this.binario += bin.length;
    const copia = desempaquetar(bin);
    assert.equal(JSON.stringify(copia), texto);
    return copia;
  }
  resumen() {
    const kb = (bytes: number) => +(bytes / 90 / 1000).toFixed(2);
    return {
      mensajes: this.paquetes,
      jsonKBs: kb(this.json),
      binarioKBs: kb(this.binario),
      ahorroPct: +(100 * (1 - this.binario / this.json)).toFixed(1),
    };
  }
}
function simular(nivel: number) {
  let ms = 0,
    semilla = 47;
  const s = new SesionJuego({
    servidor: true,
    ahora: () => ms,
    azar: () => (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296,
  });
  Object.assign(s.partida, { jugador: 'Rojo', competitivo: true });
  s.enlace.codigo = '12345';
  iniciar(s, nivel);
  const sala = new SalaRed(
    s,
    () => {},
    () => ms,
  );
  const entrada = new Contador(),
    salida = new Contador();
  class Medido extends Canal {
    abierto = true;
    pendientes = 0;
    enviar(m: unknown) {
      salida.medir(m);
      return true;
    }
    enviarEstado(comun: object, personal: object) {
      salida.medir({ ...comun, ...personal }, empaquetarEstado(comun, personal));
      return true;
    }
    mandar(m: unknown) {
      this.recibir(entrada.medir(m));
    }
    cerrar() {
      this.finalizar();
    }
  }
  const lista = ['Rojo', 'Azul', 'Cielo', 'Luz', 'Oro', 'Mar', 'Río', 'Verde', 'Flor', 'Sol'].map(
    (nombre, i) => {
      const c = new Medido();
      sala.aceptar(c, i === 0);
      if (i) c.mandar({ nombre, perfil: i % 4, versionSucesos });
      return c;
    },
  );
  assert.equal(sala.enlaces.size, 10);
  for (let cuadro = 0; cuadro < 90 * 60; cuadro++) {
    if (s.partida.modo !== 'juego') iniciar(s, nivel);
    for (const [i, c] of lista.entries()) {
      const p = sala.enlaces.get(c)!;
      if (p.reto) {
        if (cuadro % 30 === 0) c.mandar({ resultado: solucion(p.reto) });
        continue;
      }
      const a = cuadro / 43 + i * 1.8,
        x = Math.cos(a),
        y = Math.sin(a);
      if (cuadro % 2 === 0) c.mandar({ mov: [x, y, 65], seq: cuadro });
      if (cuadro % 30 === (i * 4) % 30) c.mandar({ tiro: [x, y] });
    }
    ms = ((cuadro + 1) * 1000) / 60;
    simularIntervalo(s, 1 / 60);
    sala.publicar(ms);
  }
  sala.cerrar();
  return [
    { nivel: nivel + 1, desde: 'jugadores', ...entrada.resumen() },
    { nivel: nivel + 1, desde: 'servidor', ...salida.resumen() },
  ];
}
console.table([0, 3, 5].flatMap(simular));
