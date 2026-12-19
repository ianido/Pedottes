import { ReceptorSucesos, versionSucesos } from '../src/red/sucesos.ts';
import assert from 'node:assert/strict';
import { SesionJuego } from '../src/motor/sesion.ts';
import { iniciar } from '../src/juego/salas.js';
import { SalaRed } from '../src/red/sala.js';
import { EnlaceMemoria } from '../src/red/memoria.ts';
import { medir, sondear } from '../src/red/medidas.js';
import { leerInstantanea, aplicarInstantanea } from '../src/red/replica.js';

// La semilla solo afecta a la simulación. El reloj de cada enlace determina la llegada de mensajes.
export function crearMesa(cantidad, nivel = 0, semilla = 47) {
  let ms = 0;
  const anfitrion = new SesionJuego({
    ahora: () => ms,
    azar: () => (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296,
  });
  anfitrion.partida.jugador = 'Rojo';
  anfitrion.partida.competitivo = cantidad > 1;
  if (cantidad > 1) anfitrion.enlace.codigo = '12345';
  iniciar(anfitrion, nivel);
  const clientes = [];
  const sala = new SalaRed(
    anfitrion,
    () => {},
    (canal) => clientes.find((c) => c.red.anfitrion === canal)?.red.ahora ?? ms,
  );
  for (let i = 0; i < cantidad - 1; i++) {
    const demora = (t) => [20, 65, 130][i] + (Math.floor(t / 750) % 3) * 10;
    const red = new EnlaceMemoria(demora);
    const sesion = new SesionJuego({ ahora: () => red.ahora });
    sesion.enlace.invitado = true;
    const cliente = { red, sesion, completas: 0, deltas: 0, entradas: 0, numero: null };
    const receptor = new ReceptorSucesos();
    clientes.push(cliente);
    sala.aceptar(red.anfitrion);
    red.invitado.alReanudar(() => {
      sesion.enlace.baseRecibida = null;
    });
    red.invitado.alRecibir((m) => {
      if (medir(red.invitado, m, red.ahora)) return;
      if (m.entrada) {
        cliente.entradas++;
        return;
      }
      assert(!m.error, m.error);
      const copia = leerInstantanea(sesion, m);
      assert(copia, 'Se recibió un delta sin base o una identidad incorrecta');
      if (m.estado) cliente.completas++;
      else cliente.deltas++;
      cliente.numero = m.numero;
      aplicarInstantanea(sesion, copia.estado, copia.jugadorLocal);
      if (m.versionSucesos === versionSucesos) {
        receptor.recibir(sesion, m.sucesos);
        receptor.recibir(sesion, m.sucesos);
      }
      sesion.enlace.ultimoEstado = red.ahora;
    });
    red.invitado.enviar({ versionSucesos, nombre: ['Azul', 'Verde', 'Oro'][i], perfil: i + 1 });
  }
  function avanzarRed(dt) {
    ms += dt;
    for (const c of clientes) c.red.avanzar(dt);
  }
  avanzarRed(200);
  assert.equal(sala.enlaces.size, cantidad - 1);
  function publicar() {
    sondear(sala.enlaces.keys(), ms);
    sala.publicar(ms);
  }
  return { clientes, sala, anfitrion, avanzarRed, publicar };
}
