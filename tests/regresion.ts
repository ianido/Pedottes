import { esMensaje } from '../src/red/protocolo.ts';
import { vecino, nubeDePrueba, exigir, simularEvento } from './dobles.ts';
import type { Jugador, Posicion, Nube } from '../src/motor/entidades.ts';
import { crearJugador } from '../src/motor/estado.ts';
import { EnlaceMemoria } from '../src/red/memoria.ts';
import type { Palanca } from '../src/entrada/palancas.ts';

import verificar from 'node:assert/strict';

// Una comprobación de estado solo vale para el paso actual. El motor puede modificar
// el mismo objeto en la llamada siguiente, aunque TypeScript no observe esa escritura.
const comprobar = (valor: unknown, mensaje?: string): void => verificar(valor, mensaje);
const igual = (valor: unknown, esperado: unknown, mensaje?: string): void =>
  verificar.equal(valor, esperado, mensaje);
import configCoco from '../src/funcionalidades/cocodrilos/configuracion.json';
import '../src/interfaz/portada.ts';
import { clasificacion } from '../src/vista/clasificacion.ts';
import { sobreDetalles } from '../src/entrada/zonas.ts';
import { faseResumen } from '../src/vista/animacion.ts';
/** Pruebas deterministas de mecánicas, red, interfaz y audio. */
import {
  campo,
  formulario,
  portada,
  g,
  canvas,
  botonSalir,
  dialogoSalida,
  elemento,
} from '../src/base/pantalla.ts';
import {
  sesion,
  partida,
  sonidoLocal,
  terreno,
  enlace,
  controlesLocales,
  riesgos,
  interfazLocal,
  premios,
  teclas,
  nubes,
  vecinos,
  extras,
} from '../src/interfaz/sesion.ts';
import { colocar, cerca, tocar } from '../src/mundo/ventiladores.ts';
import { avanzar } from '../src/juego/simulacion.ts';
import {
  puedeAvanzar,
  nuevaFicha,
  bonificacion,
  registrarImpacto,
  cerrarSala,
} from '../src/juego/resumen.ts';
import {
  reducido,
  voz,
  activar,
  sonido,
  eructo,
  aplausos,
  reaccion,
  silencio,
  actualizarSirena,
  vigilarAudio,
} from '../src/audio/efectos.ts';
import { jefes, equipo, crearVecinos } from '../src/juego/equipo.ts';
import { libre, distancia, separacion, transitable } from '../src/mundo/colisiones.ts';
import { inicio, Viento, datos, Paso } from '../src/base/recursos.ts';
import { visitar, apuntar } from '../src/juego/vecinos.ts';
import { iniciar, premiar, meta, tiempo } from '../src/juego/salas.ts';
import { ruta } from '../src/mundo/rutas.ts';
import { abuela, rival, huir, doble } from '../src/juego/jefes.ts';
import { alertas, avisar } from '../src/vista/avisos.ts';
import { puntero, disparar, orientar } from '../src/entrada/escritorio.ts';
import { desplazar, escalaNube, radioNube, puedeAlcanzar } from '../src/juego/proyectiles.ts';
import { musica, canciones, arreglo, compasMusical, pararMusica } from '../src/audio/musica.ts';
import { pedirNombre } from '../src/interfaz/inicio.ts';
import { operacion, resolver, encerrar, solucion } from '../src/juego/retos.ts';
import { orden } from '../src/juego/ordenes.ts';
import { foto, paquete, reconstruir } from '../src/red/mensajes.ts';
import { controles, reconciliar, recibir } from '../src/red/invitado.ts';
import {
  sumar,
  tumbarJugador,
  puedeDonar,
  crearCorazon,
  recogerYReanimar,
  reaparecer,
} from '../src/juego/vidas.ts';
import { interpolar, visual, compensacion } from '../src/red/latencia.ts';
import { medidas } from '../src/red/medidas.ts';
import { actividadParque, objetivoPolicia } from '../src/mundo/patinodromo.ts';
import { dibujarJefe } from '../src/vista/actores.ts';
import { avisarEntrada, entradas } from '../src/vista/marcador.ts';
import { menu, soltarComida, recogerComida, poderDe } from '../src/juego/botines.ts';
import { enLago, tierra, dentroAgua } from '../src/mundo/agua.ts';
import { velocidad, nuevoCoco } from '../src/mundo/lago.ts';
import {
  actividadExtra,
  ocupar,
  legendario,
  empezarEvento,
  activo,
  finEvento,
  avanceMision,
} from '../src/juego/eventos.ts';
import { siguiente, correrPollo } from '../src/juego/minijuegos.ts';
import { precios } from '../src/juego/vestuario.ts';
import { destinos, generarMundo } from '../src/mundo/escenarios.ts';
import { provocar, llueve, actividadMundo } from '../src/mundo/clima.ts';
import { ajustarLienzo, rendimientoFeria } from '../src/interfaz/resolucion.ts';
import { paisaje } from '../src/vista/escena.ts';
import {
  montarPalanca,
  marcha,
  miraMovil,
  procesarDisparo,
  tiroTactil,
} from '../src/entrada/tactil.ts';
let semilla = 77;
Math.random = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const introducir = (nombre: string) => {
  campo.value = nombre;
  simularEvento(formulario, 'submit', {
    preventDefault() {},
  });
};
comprobar(partida.modo === 'inicio' && !partida.jugador);
for (const code of ['KeyM', 'KeyF', 'Space', 'ArrowRight', 'KeyE', 'KeyS', 'Enter']) {
  simularEvento(window, 'keydown', {
    code,
    preventDefault() {
      verificar.fail('Control capturado al escribir');
    },
  });
}
comprobar(!sonidoLocal.mudo && !teclas.size && !nubes.length);
for (const entrada of ['', '     ', '<script>', '123', 'abcdefghijklmnopqrstuvwxyz']) {
  introducir(entrada);
  comprobar(!partida.jugador && partida.modo === 'inicio');
}
introducir(' Cometa ');
igual(partida.jugador, 'Cometa');
comprobar(portada.hidden);
colocar(sesion, [[411, 362, 1]]);
const fan = terreno.ventiladores[0];
const paso = (n: number) => {
  for (let i = 0; i < n; i++) {
    avanzar(sesion, 0.01);
  }
};

// El podio se ordena igual para anfitrión e invitados, incluso en empates.
{
  const jugador = (numero: number, tantos: number, puntos: number, bono: number) => ({
    ...partida.heroe,
    numero,
    tantos,
    ficha: { ...partida.heroe.ficha, puntos, bono },
  });
  const lista = [
    jugador(2, 500, 40, 50),
    jugador(1, 500, 50, 10),
    jugador(3, 300, 70, 0),
    jugador(4, 200, 10, 0),
  ];
  igual(clasificacion(lista, false)[0].jugador.numero, 2);
  const podio = clasificacion(lista, true);
  igual(podio.map((p) => p.lugar).join(), '1,1,3,4');
  igual(podio[0].jugador.numero, 1);
  igual(podio[0].puntos, 500);
  igual(lista[0].numero, 2);
  comprobar(sobreDetalles(780, 864) && !sobreDetalles(780, 765));
}

function comprobarResumen() {
  igual(partida.modo, 'resumen');
  comprobar(partida.tiempo - partida.inicioResumen < 0.3);
  partida.inicioResumen = partida.tiempo;
  const inicial = partida.sala;
  const antes = partida.puntos;
  pulsar('Enter', 1);
  comprobar(!puedeAvanzar(sesion));
  paso(50);
  comprobar(
    faseResumen(sesion).base > 0 && faseResumen(sesion).base < 1 && !faseResumen(sesion).bonus,
  );
  paso(70);
  comprobar(
    faseResumen(sesion).base === 1 &&
      faseResumen(sesion).bonus > 0 &&
      faseResumen(sesion).bonus < 1,
  );
  paso(44);
  comprobar(faseResumen(sesion).pulso > 0);
  Object.assign(reducido, { matches: true });
  igual(faseResumen(sesion).pulso, 0);
  Object.assign(reducido, { matches: false });
  paso(20);
  comprobar(!faseResumen(sesion).contando && faseResumen(sesion).segundos === 5);
  for (let i = 5; i > 0; i--) {
    igual(faseResumen(sesion).segundos, i);
    paso(99);
    pulsar('Enter', 1);
  }
  igual(partida.modo, 'resumen');
  igual(partida.puntos, antes);
  comprobar(puedeAvanzar(sesion));
  enlace.invitado = true;
  pulsar('Enter', 1);
  igual(partida.modo, 'resumen');
  enlace.invitado = false;
  pulsar('Enter', 1);
  igual(partida.sala, inicial + 1);
}

function pulsar(code: string, n: number) {
  simularEvento(window, 'keydown', {
    code,
    preventDefault() {},
  });
  paso(n);
  simularEvento(window, 'keyup', {
    code,
  });
}
for (const k of ['ArrowRight', 'ArrowDown', 'KeyA', 'KeyW']) {
  pulsar(k, 10);
}
comprobar(Math.abs(partida.heroe.x - 245) < 0.01 && Math.abs(partida.heroe.y - 499) < 0.01);
pulsar('KeyM', 1);
comprobar(sonidoLocal.mudo);
pulsar('KeyM', 1);
comprobar(!sonidoLocal.mudo);
const recorridos = vecinos.map(() => [new Set<number>(), new Set<number>()]);
for (let i = 0; i < 3000; i++) {
  avanzar(sesion, 0.01);
  vecinos.forEach((p, j) => {
    comprobar(libre(sesion, p.x, p.y, 18));
    recorridos[j][0].add(p.x);
    recorridos[j][1].add(p.y);
  });
}
comprobar(recorridos.every((r) => r.every((s) => s.size > 1)));
fan.visitante = null;
fan.activo = true;
const p = vecinos[2];
vecinos.splice(0, 6, p);
Object.assign(p, {
  x: 210,
  y: 148,
  rumbo: 0,
  cambio: 3,
});
Object.assign(partida.heroe, {
  x: 210,
  y: 330,
});
pulsar('Space', 1);
igual(nubes.length, 1);
paso(25);
igual(nubes.length, 0);
igual(partida.puntos, 0);
pulsar('ArrowUp', 40);
comprobar(partida.heroe.y >= 290);
Object.assign(partida.heroe, {
  x: 250,
  y: 470,
});
Object.assign(p, {
  x: 250,
  y: 375,
  rumbo: 1,
  cambio: 3,
});
pulsar('Space', 22);
comprobar(p.d > 2.8);
igual(partida.puntos, 10);
const y = p.y;
paso(270);
igual(y, p.y);
paso(40);
igual(p.d, 0);
verificar.notEqual(y, p.y);
vecinos.length = 0;
pulsar('KeyE', 1);
comprobar(fan.activo);
Object.assign(partida.heroe, {
  x: 350,
  y: 393,
});
pulsar('KeyE', 1);
comprobar(!fan.activo);
paso(6000);
comprobar(!fan.activo);
Object.assign(partida.heroe, {
  x: 600,
  y: 450,
});
pulsar('Space', 30);
igual(nubes[0].x, 600);
nubes.length = 0;
for (let i = 0; i < 3; i++) {
  const [x, y] = inicio[i];
  const persona = { ...vecino(), tipo: i, x, y, d: 0, rumbo: 0, cambio: 2 };
  vecinos.push(persona);
  const antes: boolean = fan.activo;
  visitar(sesion, persona);
  comprobar(fan.visitante);
  for (let j = 0; j < 2000 && fan.visitante; j++) {
    igual(fan.activo, antes);
    paso(1);
    comprobar(libre(sesion, persona.x, persona.y, 18));
  }
  comprobar(cerca(sesion, persona));
  verificar.notEqual(fan.activo, antes);
  vecinos.pop();
}
pulsar('Space', 17);
const nube = nubes[0];
comprobar(nube.viento < 10);
paso(5);
const inicial = nube.viento;
comprobar(inicial > 0 && inicial < 100);
paso(9);
comprobar(nube.viento > inicial && nube.viento < Viento);
paso(8);
comprobar(nube.x > 625 && nube.y < 329);
const salida = nube.viento;
paso(5);
comprobar(nube.viento > 0 && nube.viento < salida);
nubes.length = 0;
Object.assign(partida.heroe, {
  x: 245,
  y: 460,
});
Object.assign(p, {
  tipo: 0,
  x: 245,
  y: 320,
  rumbo: 1,
  cambio: 2,
});
vecinos.push(p);
pulsar('Space', 40);
comprobar(p.enojo && p.d);
paso(310);
comprobar(p.objetivo && p.aviso > 0);
igual(nubes.length, 0);
paso(120);
comprobar(nubes[0].rival);
paso(75);
comprobar(partida.heroe.d > 0);
pulsar('KeyA', 10);
igual(partida.heroe.x, 245);
pulsar('Space', 1);
comprobar(!nubes.length);
paso(145);
comprobar(!partida.heroe.d && partida.heroe.escudo);
nubes.push({
  x: partida.heroe.x,
  y: partida.heroe.y,
  u: 1,
  v: 0,
  viento: 0,
  vida: 1,
  rival: true,
});
paso(1);
comprobar(!partida.heroe.d);
comprobar(
  partida.heroe.aparicion &&
    distancia(partida.heroe, {
      x: 245,
      y: 460,
    }) > 300,
);
Object.assign(partida.heroe, {
  x: 245,
  y: 460,
  escudo: 0,
});
Object.assign(p, {
  x: 245,
  y: 320,
  enojo: true,
});
paso(1);
comprobar(p.objetivo);
pulsar('KeyA', 27);
paso(192);
comprobar(!partida.heroe.d);
nubes.length = 0;
Object.assign(partida.heroe, {
  x: 210,
  y: 320,
});
Object.assign(p, {
  x: 210,
  y: 144,
  enojo: true,
});
apuntar(sesion, p);
comprobar(!p.objetivo);
nubes.push({
  x: p.x,
  y: p.y,
  u: 0,
  v: 1,
  viento: 0,
  vida: 2,
  rival: true,
});
paso(45);
comprobar(!nubes.length && !partida.heroe.d);
iniciar(sesion, 0);

function acertar() {
  const v = vecinos[3];
  vecinos.forEach((q) => (q.d = 2));
  Object.assign(v, {
    d: 0,
    x: 207,
    y: 360,
    rumbo: 1,
    cambio: 2,
  });
  Object.assign(partida.heroe, {
    x: 207,
    y: 450,
  });
  partida.recarga = 0;
  controlesLocales.direccionX = 0;
  controlesLocales.direccionY = -1;
  pulsar('Space', 18);
  comprobar(v.d > 0);
}
Object.assign(partida.heroe, {
  x: 940,
  y: 720,
});
paso(2);
igual(partida.sala, 0);
for (let i = 0; i < 6; i++) {
  acertar();
}
igual(partida.modo, 'puerta');
igual(partida.puntos, 60);
pulsar('Space', 5);
igual(nubes.length, 0);
Object.assign(partida.heroe, {
  x: 1450,
  y: 720,
});
pulsar('ArrowRight', 23);
const extraMision = partida.heroe.hecha ? 30 : 0;
comprobarResumen();
igual(partida.sala, 1);
igual(partida.impactos, 0);
igual(partida.caidas, 0);
comprobar(libre(sesion, partida.heroe.x, partida.heroe.y, 18));
for (const v of vecinos) {
  comprobar(libre(sesion, v.x, v.y, 18));
  comprobar(ruta(sesion, v).length);
}
comprobar(!libre(sesion, 510, 666, 10));
comprobar(!libre(sesion, 111, 188, 10));
acertar();
for (let i = 1; i <= 3; i++) {
  nubes.push({
    x: partida.heroe.x,
    y: partida.heroe.y,
    u: 1,
    v: 0,
    viento: 0,
    vida: 1,
    rival: true,
  });
  paso(1);
  igual(partida.caidas, i);
  paso(360);
}
igual(partida.modo, 'reintento');
pulsar('Enter', 1);
igual(partida.sala, 1);
igual(partida.caidas, 0);
igual(partida.puntos, 140 + extraMision);
for (let i = 0; i < 8; i++) {
  acertar();
}
igual(partida.modo, 'puerta');
igual(partida.puntos, 220 + extraMision);
Object.assign(partida.heroe, {
  x: 1453,
  y: 722,
});
pulsar('ArrowRight', 24);
comprobarResumen();
igual(partida.sala, 2);
comprobar(partida.puntos >= 140);
for (const v of [partida.heroe, ...vecinos]) {
  comprobar(libre(sesion, v.x, v.y, 18));
}

function blanco(tipo: number) {
  const v = vecinos[tipo];
  Object.assign(v, {
    x: 316,
    y: 342,
    rumbo: 2,
    cambio: 1,
    d: 0,
  });
  Object.assign(partida.heroe, {
    x: 316,
    y: 431,
  });
  controlesLocales.direccionX = 0;
  controlesLocales.direccionY = -1;
  partida.recarga = 0;
  pulsar('Space', 22);
  comprobar(v.d > 0);
}
blanco(5);
igual(riesgos.personas, 0);
blanco(0);
igual(riesgos.personas, 1);
comprobar(!riesgos.pendientes);
blanco(0);
igual(riesgos.pendientes, 1);
comprobar(riesgos.anuncio && !riesgos.jefe);
paso(180);
verificar(riesgos.jefe);
const primero = riesgos.jefe;
for (let i = 0; i < 4; i++) {
  premiar(sesion, vecinos[0], undefined);
}
igual(riesgos.pendientes, 2);
igual(vecinos.filter((v) => v.tipo === 6).length, 1);
vecinos.splice(0, 6);
Object.assign(partida.heroe, {
  x: 526,
  y: 809,
});
let rodea = false;
for (let i = 0; i < 1400 && !partida.heroe.d; i++) {
  paso(1);
  comprobar(riesgos.jefe === primero);
  comprobar(libre(sesion, riesgos.jefe.x, riesgos.jefe.y, 18));
  comprobar(distancia(partida.heroe, riesgos.jefe) >= separacion);
  if (riesgos.jefe.y > 540 && riesgos.jefe.y < 629 && riesgos.jefe.x > 630) {
    rodea = true;
  }
}
comprobar(rodea && partida.heroe.d && partida.caidas === 1);
paso(161);
comprobar(partida.heroe.escudo && partida.caidas === 1);

function espantar() {
  Object.assign(partida.heroe, {
    x: 500,
    y: 791,
  });
  Object.assign(exigir(riesgos.jefe), {
    x: 500,
    y: 719,
    alerta: 0.5,
  });
  controlesLocales.direccionX = 0;
  controlesLocales.direccionY = -1;
  partida.recarga = 0;
  pulsar('Space', 18);
  comprobar(!riesgos.jefe);
}
espantar();
igual(partida.impactos, 1);
paso(210);
comprobar(riesgos.jefe && riesgos.jefe !== primero);
espantar();
paso(210);
espantar();
igual(partida.modo, 'puerta');
igual(partida.impactos, 3);
comprobar(!riesgos.pendientes && !riesgos.jefe);
Object.assign(partida.heroe, {
  x: 1500,
  y: 721,
});
paso(1);
comprobarResumen();
igual(partida.sala, 3);
for (let ronda = 0; ronda < 2; ronda++) {
  paso(190);
  igual(jefes(sesion).length, 2);
  comprobar(jefes(sesion).some((p) => p.lanza));
  const lanzador = jefes(sesion).find((p) => p.lanza);
  verificar(lanzador);
  Object.assign(lanzador, {
    x: 580,
    y: 680,
    recarga: 0,
  });
  Object.assign(partida.heroe, {
    x: 580,
    y: 803,
    d: 0,
    escudo: 0,
  });
  rival(sesion, lanzador, 0.01);
  comprobar(lanzador.objetivo);
  rival(sesion, lanzador, 2);
  comprobar(exigir(nubes.at(-1)).rival);
  huir(sesion, lanzador);
  huir(sesion, riesgos.jefe);
}
igual(partida.modo, 'puerta');
Object.assign(partida.heroe, {
  x: 1500,
  y: 721,
});
paso(1);
comprobarResumen();
igual(partida.sala, 4);
for (let i = 0; i < meta(sesion); i++) {
  premiar(sesion, vecinos[0], 1);
}
igual(partida.modo, 'puerta');
Object.assign(partida.heroe, {
  x: 1500,
  y: 721,
});
paso(1);
comprobarResumen();
igual(partida.sala, 5);
for (let i = 0; i < meta(sesion); i++) {
  premiar(sesion, vecinos[0], 1);
}
for (let i = 6; i <= 10; i++) {
  igual(partida.modo, 'puerta');
  Object.assign(partida.heroe, {
    x: 1500,
    y: 721,
  });
  paso(1);
  comprobarResumen();
  igual(partida.sala, i);
  for (let j = 0; j < meta(sesion); j++) {
    premiar(sesion, vecinos[0], 1);
  }
}
igual(partida.modo, 'victoria');
igual(partida.jugador, 'Cometa');
pulsar('Enter', 1);
igual(partida.modo, 'inicio');
comprobar(!partida.jugador && !campo.value);
introducir('Rayo Azul');
igual(partida.jugador, 'Rayo Azul');
igual(partida.sala, 0);
igual(partida.puntos, 0);
for (const tipo of [3, 4, 5]) {
  iniciar(sesion, 0);
  const mascota = vecinos[tipo];
  vecinos.splice(0, 6, mascota);
  function impacto() {
    Object.assign(mascota, {
      x: 211,
      y: 360,
      rumbo: 1,
      cambio: 3,
    });
    Object.assign(partida.heroe, {
      x: 211,
      y: 465,
    });
    controlesLocales.direccionX = 0;
    controlesLocales.direccionY = -1;
    pulsar('Space', 19);
    comprobar(mascota.d > 0);
  }
  impacto();
  comprobar(!mascota.caza);
  paso(305);
  impacto();
  if (tipo === 5) {
    comprobar(!mascota.caza);
    continue;
  }
  comprobar(mascota.caza);
  paso(305);
  comprobar(mascota.alerta > 0);
  const antes = mascota.y;
  paso(75);
  igual(mascota.y, antes);
  paso(55);
  comprobar(mascota.y > antes);
  pulsar('Space', 25);
  comprobar(mascota.d && !mascota.caza && !mascota.toques);
  paso(310);
  comprobar(!mascota.d && !mascota.caza);
  impacto();
  paso(310);
  impacto();
  paso(305);
  Object.assign(mascota, {
    x: 210,
    y: 148,
  });
  Object.assign(partida.heroe, {
    x: 210,
    y: 357,
  });
  let rodeo = false;
  for (let i = 0; i < 850 && !partida.heroe.d; i++) {
    paso(1);
    comprobar(libre(sesion, mascota.x, mascota.y, 18));
    if (mascota.x < 79 || mascota.x > 338) {
      rodeo = true;
    }
  }
  comprobar(rodeo && partida.heroe.d && partida.caidas === 1 && !mascota.caza);
  paso(155);
  comprobar(partida.heroe.escudo && partida.caidas === 1);
  mascota.caza = true;
  premiar(sesion, vecino(), undefined);
  igual(partida.modo, 'puerta');
  comprobar(!mascota.caza);
  paso(350);
  igual(partida.caidas, 1);
  iniciar(sesion, 1);
  comprobar(vecinos.every((v) => !v.caza && !v.toques));
  const perseguidor = vecinos[tipo];
  Object.assign(perseguidor, {
    x: 575,
    y: 545,
    caza: true,
  });
  for (let i = 0; i < 700 && !partida.heroe.d; i++) {
    paso(1);
    comprobar(libre(sesion, perseguidor.x, perseguidor.y, 18));
  }
  comprobar(partida.heroe.d && partida.caidas === 1);
}
iniciar(sesion, 0);
let puntosGuia = 0;
let barras = 0;
let avisos = 0;
Object.assign(g, {
  measureText: () => ({
    width: 120,
  }),
  beginPath() {},
  fill() {},
  roundRect() {},
  stroke() {},
  arc() {
    puntosGuia++;
  },
  fillRect() {
    barras++;
  },
  fillText(s: string) {
    if (s === '¡ESQUIVA!') {
      avisos++;
    }
  },
});
for (const nivel of [0, 1]) {
  iniciar(sesion, nivel);
  colocar(sesion, [datos.Sitios[nivel][2]]);
  puntosGuia = barras = avisos = 0;
  const rival = vecinos[0];
  const tiempos = new Set();
  Object.assign(rival, {
    x: 225,
    y: 328,
  });
  Object.assign(partida.heroe, {
    x: 225,
    y: 451,
  });
  for (let i = 0; i < 20; i++) {
    apuntar(sesion, rival);
    comprobar(rival.aviso >= 1 && rival.aviso <= 1.8);
    tiempos.add(rival.aviso);
  }
  alertas();
  igual(avisos, 1);
  if (nivel === 0) {
    comprobar(puntosGuia > 0 && barras === 1);
    verificar.deepEqual([...tiempos], [1.4]);
  } else {
    comprobar(!puntosGuia && !barras);
    comprobar(tiempos.size > 1);
  }
}
iniciar(sesion, 0);
riesgos.proximoCharco = partida.tiempo;
paso(150);
comprobar(!riesgos.charco);

function prepararPeste(r: number) {
  iniciar(sesion, 1);
  comprobar(
    riesgos.proximoCharco >= partida.tiempo + 6 && riesgos.proximoCharco <= partida.tiempo + 9,
  );
  vecinos.length = 1;
  Object.assign(vecinos[0], {
    x: 469,
    y: 470,
    dir: 1,
    rumbo: 2,
    cambio: 3,
  });
  riesgos.proximoCharco = partida.tiempo;
  paso(1);
  verificar(riesgos.charco && riesgos.charco.p.tipo < 3);
  Object.assign(partida.heroe, {
    x: riesgos.charco.x + r,
    y: riesgos.charco.y,
  });
}
for (const r of [0, 44, 84, 85, 115]) {
  prepararPeste(r);
  const { x, y } = exigir(riesgos.charco);
  paso(195);
  verificar(riesgos.charco);
  comprobar(riesgos.charco.x === x && riesgos.charco.y === y && riesgos.charco.p.x !== x - 28);
  igual(partida.caidas, 0);
  paso(62);
  comprobar(!riesgos.charco);
  comprobar(riesgos.proximoCharco > partida.tiempo + 9);
  igual(partida.caidas, r <= 84 ? 1 : 0);
  if (r <= 84) {
    comprobar(partida.heroe.d > 1.3 && partida.heroe.d <= 2);
    paso(202);
    comprobar(partida.heroe.escudo && !partida.heroe.d && partida.caidas === 1);
  }
}
prepararPeste(20);
partida.heroe.escudo = 3;
paso(270);
comprobar(!partida.caidas && !riesgos.charco);
prepararPeste(20);
partida.caidas = 2;
partida.heroe.vidas = 1;
paso(225);
igual(partida.modo, 'reintento');
pulsar('Enter', 1);
comprobar(
  !riesgos.charco &&
    !partida.caidas &&
    partida.sala === 1 &&
    riesgos.proximoCharco > partida.tiempo + 5,
);
prepararPeste(20);
partida.impactos = 7;
premiar(sesion, vecino(), undefined);
paso(310);
comprobar(!riesgos.charco && !partida.caidas && partida.modo === 'puerta');
iniciar(sesion, 0);
partida.impactos = 5;
premiar(sesion, vecino(), undefined);
riesgos.proximoCharco = partida.tiempo;
paso(300);
comprobar(!riesgos.charco && !partida.caidas && partida.modo === 'puerta');
iniciar(sesion, 0);
for (const nivel of [0, 1]) {
  iniciar(sesion, nivel);
  const grupo = [partida.heroe, ...vecinos];
  const recorrido = grupo.map(() => 0);
  function sinCruces() {
    for (let i = 0; i < grupo.length; i++) {
      comprobar(libre(sesion, grupo[i].x, grupo[i].y, 18));
      for (let j = 0; j < i; j++) {
        comprobar(distancia(grupo[i], grupo[j]) >= separacion - 1e-6);
      }
    }
  }
  for (let i = 0; i < 9000; i++) {
    if (i % 58 === 0) {
      teclas.clear();
      teclas.add(['KeyA', 'KeyD', 'KeyW', 'KeyS'][Math.floor(Math.random() * 4)]);
    }
    if (i % 520 === 0) {
      vecinos[(i / 520) % 6].d = 2.2;
    }
    const antes = grupo.map((p) => ({
      x: p.x,
      y: p.y,
    }));
    paso(1);
    sinCruces();
    grupo.forEach((p, j) => (recorrido[j] += distancia(p, antes[j])));
  }
  comprobar(recorrido.every((r) => r > 1400));
  iniciar(sesion, nivel);
  colocar(sesion, [datos.Sitios[nivel][2]]);
  const dormido = vecinos[3];
  vecinos.splice(0, 6, dormido);
  Object.assign(partida.heroe, {
    x: 210,
    y: 435,
  });
  Object.assign(dormido, {
    x: 210,
    y: 370,
    d: 3,
  });
  pulsar('KeyW', 44);
  comprobar(partida.heroe.y >= 413 && partida.heroe.y < 418);
  pulsar('KeyD', 25);
  pulsar('KeyW', 47);
  comprobar(partida.heroe.y < 320);
  Object.assign(partida.heroe, {
    x: 210,
    y: 435,
    d: 1,
  });
  Object.assign(dormido, {
    d: 0,
    rumbo: 1,
    cambio: 2,
  });
  paso(45);
  comprobar(distancia(partida.heroe, dormido) >= separacion && dormido.y < partida.heroe.y);
  iniciar(sesion, nivel);
  colocar(sesion, [datos.Sitios[nivel][2]]);
  const humano = vecinos[0];
  const animal = vecinos[4];
  vecinos.splice(0, 6, humano, animal);
  Object.assign(humano, {
    x: 207,
    y: 372,
    rumbo: 0,
    cambio: 1,
  });
  Object.assign(animal, {
    x: 273,
    y: 372,
    rumbo: 2,
    cambio: 1,
  });
  for (let j = 0; j < 180; j++) {
    paso(1);
    comprobar(distancia(humano, animal) >= separacion);
  }
  comprobar(distancia(humano, animal) > 52);
}
iniciar(sesion, 0);
iniciar(sesion, 0);
vecinos.length = 0;
Object.assign(canvas, {
  style: {},
  getBoundingClientRect: () => ({
    left: 213,
    top: 68,
    width: 975,
    height: 625,
  }),
});
const apuntarRaton = (x: number, y: number) =>
  simularEvento(canvas, 'mousemove', {
    clientX: 213 + 0.625 * x,
    clientY: 68 + 0.625 * y,
  });
apuntarRaton(275, 459);
paso(10);
igual(partida.heroe.x, 245);
igual(partida.heroe.y, 499);
comprobar(
  Math.abs(controlesLocales.direccionX - 0.6) < 1e-8 &&
    Math.abs(controlesLocales.direccionY + 0.8) < 1e-8,
);
pulsar('Space', 1);
igual(nubes[0].u, 0.6);
igual(nubes[0].v, -0.8);
pulsar('KeyF', 5);
const parada = {
  ...partida.heroe,
};
paso(22);
comprobar(distancia(partida.heroe, parada) === 0 && partida.heroe.x > 245 && partida.heroe.y < 499);
pulsar('KeyF', 80);
comprobar(distancia(puntero, partida.heroe) < 5.01);
const llegada = {
  ...partida.heroe,
};
pulsar('KeyF', 150);
comprobar(distancia(llegada, partida.heroe) < 0.001);
simularEvento(window, 'keydown', {
  code: 'KeyD',
  preventDefault() {},
});
apuntarRaton(100, 360);
paso(5);
simularEvento(window, 'keyup', {
  code: 'KeyD',
});
paso(5);
comprobar(
  controlesLocales.direccionX === 1 &&
    controlesLocales.direccionY === 0 &&
    partida.heroe.x > llegada.x,
);
pulsar('Space', 1);
comprobar(exigir(nubes.at(-1)).u === 1);
apuntarRaton(265, 403);
comprobar(controlesLocales.direccionX < 0 && controlesLocales.direccionY < 0);
simularEvento(canvas, 'mouseleave');
const fuera = {
  ...partida.heroe,
};
pulsar('KeyF', 10);
igual(distancia(fuera, partida.heroe), 0);
iniciar(sesion, 0);
iniciar(sesion, 0);
vecinos.length = 0;
const clic = (x: number, y: number, button = 0) =>
  simularEvento(canvas, 'click', {
    button,
    clientX: 213 + 0.625 * x,
    clientY: 68 + 0.625 * y,
  });
for (const estado of ['inicio', 'reintento', 'victoria', 'puerta']) {
  partida.modo = estado;
  clic(350, 421);
  igual(nubes.length, 0);
}
partida.modo = 'juego';
clic(350, 421, 2);
clic(500, 940);
clic(700, 52);
clic(20, 408);
clic(939, 46);
comprobar(sonidoLocal.mudo);
clic(939, 46);
comprobar(!sonidoLocal.mudo && !nubes.length);
partida.heroe.d = 1;
clic(500, 500);
comprobar(!nubes.length);
partida.heroe.d = 0;
clic(275, 459);
igual(nubes.length, 1);
igual(nubes[0].u, 0.6);
igual(nubes[0].v, -0.8);
clic(160, 500);
pulsar('Space', 1);
igual(nubes.length, 1);
paso(35);
nubes.length = 0;
simularEvento(window, 'keydown', {
  code: 'KeyD',
  preventDefault() {},
});
clic(145, 499);
igual(nubes[0].u, -1);
igual(nubes[0].v, 0);
paso(5);
comprobar(partida.heroe.x > 245 && controlesLocales.direccionX === 1);
simularEvento(window, 'keyup', {
  code: 'KeyD',
});
paso(32);
nubes.length = 0;
pulsar('KeyF', 5);
comprobar(!nubes.length);
pulsar('Space', 1);
igual(nubes.length, 1);
clic(360, 480);
igual(nubes.length, 1);
simularEvento(canvas, 'mouseleave');
let combinaciones = 0;
for (let nivel = 0; nivel < 6; nivel++) {
  const sitios = datos.Sitios[nivel];
  for (let i = 0; i < sitios.length; i++) {
    for (let j = i; j < sitios.length; j++) {
      const a = sitios[i];
      const b = sitios[j];
      if (j !== i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 290) {
        continue;
      }
      iniciar(sesion, nivel);
      colocar(sesion, i === j ? [a] : [a, b]);
      combinaciones++;
      const ubicacion = JSON.stringify(terreno.ventiladores.map((f) => [f.x, f.y]));
      for (const v of [partida.heroe, ...vecinos]) {
        comprobar(libre(sesion, v.x, v.y, 18));
      }
      for (const f of terreno.ventiladores) {
        const base = terreno.muebles.slice(0, -terreno.ventiladores.length);
        comprobar(
          !base.some(
            ([x, y, w, h]) => f.x > x - 26 && f.x < x + w + 26 && f.y > y - 26 && f.y < y + h + 26,
          ),
        );
        comprobar(f.largo > 85, 'corriente corta ' + [nivel, i, j, f.x, f.largo]);
        comprobar(ruta(sesion, partida.heroe, f, 75).length);
        comprobar(vecinos.slice(0, 3).some((v) => ruta(sesion, v, f, 75).length));
        const n = {
          x: f.x + f.dir * 40,
          y: f.y,
          viento: 0,
          u: 0,
          v: 0,
          vida: 1,
        };
        desplazar(sesion, n, 0.01);
        comprobar(n.viento * f.dir > 0);
      }
      const destino =
        nivel === 2
          ? {
              x: 717,
              y: 211,
            }
          : {
              x: 1505,
              y: 722,
            };
      comprobar(ruta(sesion, partida.heroe, destino, 23).length, 'puerta ' + [nivel, i, j]);
      const elegida = exigir(terreno.ventiladores.at(-1));
      Object.assign(partida.heroe, ruta(sesion, partida.heroe, elegida, 65)[0]);
      pulsar('KeyE', 1);
      comprobar(!elegida.activo && terreno.ventiladores[0].activo === (i !== j));
      paso(10);
      igual(ubicacion, JSON.stringify(terreno.ventiladores.map((f) => [f.x, f.y])));
    }
  }
}
console.log('Distribuciones verificadas:', combinaciones);
for (const raton of [false, true]) {
  iniciar(sesion, 1);
  vecinos.length = 0;
  Object.assign(partida.heroe, {
    x: 370,
    y: 805,
  });
  riesgos.rastro = {
    tiles: [
      {
        x: 405,
        y: 805,
      },
    ],
    encima: false,
    fin: partida.tiempo + 7,
  };
  if (raton) {
    apuntarRaton(672, 805);
  }
  pulsar(raton ? 'KeyF' : 'KeyD', 12);
  comprobar(riesgos.patin && riesgos.patin.u === 1);
  apuntarRaton(120, 150);
  pulsar('KeyW', 80);
  comprobar(partida.heroe.x > 580 && partida.heroe.y === 805 && riesgos.patin && !partida.caidas);
  paso(25);
  comprobar(!riesgos.patin && !partida.caidas);
  pulsar('KeyA', 6);
  comprobar(controlesLocales.direccionX === -1);
  paso(650);
  comprobar(!riesgos.rastro);
}
iniciar(sesion, 1);
paso(475);
comprobar(riesgos.rastro && riesgos.rastro.tiles.length >= 5);
iniciar(sesion, 1);
comprobar(!riesgos.patin && !riesgos.rastro);
vecinos.length = 0;
Object.assign(partida.heroe, {
  x: 500,
  y: 791,
});
riesgos.rastro = {
  tiles: [
    {
      x: 500,
      y: 750,
    },
  ],
  encima: false,
  fin: partida.tiempo + 7,
};
pulsar('KeyW', 145);
comprobar(partida.heroe.y >= 740 && !riesgos.patin && !partida.caidas);
partida.impactos = 7;
premiar(sesion, vecino(), undefined);
comprobar(!riesgos.rastro && !riesgos.patin);
for (const distanciaInicial of [70, 120, 55]) {
  iniciar(sesion, 2);
  vecinos.length = 1;
  const v = vecinos[0];
  Object.assign(v, {
    x: 500,
    y: 440,
    rumbo: 1,
    cambio: 2,
  });
  Object.assign(partida.heroe, {
    x: 500 + distanciaInicial,
    y: 440,
  });
  riesgos.proximoHipo = partida.tiempo;
  paso(1);
  comprobar(riesgos.hipo && !riesgos.personas && !nubes.length);
  if (distanciaInicial === 55) {
    pulsar('KeyD', 55);
  }
  paso(185);
  igual(partida.caidas, distanciaInicial === 70 ? 1 : 0);
}
iniciar(sesion, 2);
paso(812);
comprobar(riesgos.hipo || riesgos.proximoHipo > partida.tiempo || partida.heroe.d);
riesgos.pendientes = 1;
paso(10);
comprobar(!riesgos.hipo);
iniciar(sesion, 0);
let sonidos = 0;
let desconectado = false;
let cancelada = false;
let habla = '';
const nodo = () => ({
  connect(destino: unknown) {
    return destino;
  },
  disconnect() {
    desconectado = true;
  },
  start() {
    sonidos++;
  },
  stop() {},
  gain: {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  },
  playbackRate: {},
  frequency: {
    setValueCurveAtTime() {},
  },
});
const contextoSimulado = {
  createGain: nodo,
  createOscillator: nodo,
  currentTime: 0,
  sampleRate: 44100,
  createBuffer() {
    return {
      getChannelData: () => new Float32Array(100),
    };
  },
  createBufferSource: nodo,
};
Object.assign(sonidoLocal, { contexto: contextoSimulado });
Object.assign(window, { AudioContext: true });
voz.cancel = () => (cancelada = true);
voz.speak = (f) => (habla = f.text);
activar();
sonido(false);
const a = sonidoLocal.ultimoPedo;
sonido(false);
verificar.notEqual(a, sonidoLocal.ultimoPedo);
eructo();
aplausos();
igual(sonidos, 62);
reaccion(vecinos[0], 2);
igual(habla, vecinos[0].frase);
pulsar('KeyM', 1);
comprobar(sonidoLocal.mudo && desconectado && cancelada);
habla = '';
paso(115);
reaccion(vecinos[0], 0);
comprobar(!habla);
eructo();
aplausos();
sonido(false);
igual(sonidos, 62);
pulsar('KeyM', 1);
sonido(true);
igual(sonidos, 63);
iniciar(sesion, 2);
riesgos.pendientes = 1;
paso(205);
verificar(riesgos.jefe);
partida.caidas = 2;
partida.heroe.vidas = 1;
riesgos.pendientes = 2;
Object.assign(exigir(riesgos.jefe), {
  x: 525,
  y: 764,
  alerta: 0,
});
paso(1);
igual(partida.modo, 'reintento');
pulsar('Enter', 1);
comprobar(
  partida.sala === 2 &&
    partida.puntos === 140 &&
    !riesgos.jefe &&
    !riesgos.anuncio &&
    !riesgos.pendientes &&
    !partida.caidas &&
    !riesgos.personas,
);
const sonidosAntes = sonidos;
avisar(vecinos[3]);
igual(sonidos, sonidosAntes + 2);
const marca = interfazLocal.ultimoDestello;
paso(20);
avisar(vecinos[4]);
igual(sonidos, sonidosAntes + 6);
igual(interfazLocal.ultimoDestello, marca);
paso(201);
avisar(vecinos[0]);
comprobar(interfazLocal.ultimoDestello > marca);
Object.assign(reducido, { matches: true });
paso(205);
const fijo = interfazLocal.ultimoDestello;
avisar(vecinos[0]);
igual(fijo, interfazLocal.ultimoDestello);
Object.assign(reducido, { matches: false });
riesgos.pendientes = 1;
paso(2);
musica();
comprobar(sonidoLocal.pista);
silencio();
const sinAudio = sonidos;
musica();
avisar(vecinos[4]);
comprobar(!sonidoLocal.pista && sonidos === sinAudio);
silencio();
musica();
comprobar(sonidoLocal.pista);
paso(208);
verificar(riesgos.jefe);
huir(sesion);
comprobar(!sonidoLocal.pista);
riesgos.pendientes = 1;
paso(2);
musica();
comprobar(sonidoLocal.pista);
iniciar(sesion, 2);
comprobar(!sonidoLocal.pista);
Object.assign(voz, {
  getVoices: () => [
    {
      localService: true,
      lang: 'en-US',
    },
  ],
});
habla = '';
const antesVoz = sonidos;
reaccion(vecinos[1], 1);
comprobar(!habla && sonidos === antesVoz + 2);
Object.assign(voz, {
  getVoices: () => [
    {
      localService: false,
      lang: 'es-ES',
    },
  ],
});
Object.assign(window, { navigator: { onLine: true } });
paso(120);
reaccion(vecinos[1], 1);
igual(habla, '¡Ay, no!');
pedirNombre();
introducir('Cometa');
const variantes = new Set();
const usadas = new Set();
Object.assign(voz, {
  getVoices: () => [
    {
      localService: false,
      lang: 'es-ES',
    },
    {
      localService: false,
      lang: 'es-US',
    },
  ],
});
voz.speak = (f) => {
  comprobar(!f.text.includes('Cometa'));
  igual(f.pitch, 1);
  igual(f.rate, 1);
  usadas.add(f.lang);
};
for (let i = 0; i < 36; i++) {
  partida.tiempo += 2;
  const v = vecinos[i % 2];
  reaccion(v, 2);
  variantes.add(v.frase);
}
igual(usadas.size, 2);
igual(variantes.size, 3);
Object.assign(voz, {
  getVoices: () => [
    {
      localService: false,
      lang: 'es-US',
    },
    {
      localService: true,
      lang: 'es-MX',
    },
  ],
});
let oyoNombre = false;
voz.speak = (f) => {
  igual(f.lang, 'es-MX');
  if (f.text.includes('Cometa')) {
    oyoNombre = true;
  }
};
for (let i = 0; i < 24; i++) {
  partida.tiempo += 2;
  reaccion(vecinos[0], 2);
}
comprobar(oyoNombre);
const tipos = new Set();
for (let i = 0; i < 2000; i++) {
  const { a, b, suma } = operacion(sesion);
  comprobar(a >= 10 && b >= 10 && a <= 999 && b <= 999 && String(a).length === String(b).length);
  comprobar(suma ? (a % 10) + (b % 10) >= 10 : a > b && a % 10 < b % 10);
  tipos.add(String(suma) + String(a).length);
}
igual(tipos.size, 4);
partida.perfil = 0;
iniciar(sesion, 2);
riesgos.turno = 1;
riesgos.pendientes = 1;
paso(210);
comprobar(riesgos.jefe.agente);
Object.assign(exigir(riesgos.jefe), {
  x: 525,
  y: 764,
  alerta: 0,
});
paso(1);
comprobar(partida.heroe.reto && partida.caidas === 0 && !riesgos.jefe);
const reto = exigir(partida.heroe.reto);
verificar(reto.suma !== undefined);
comprobar(!resolver(sesion, partida.heroe, -1));
comprobar(partida.heroe.reto);
comprobar(resolver(sesion, partida.heroe, reto.suma ? reto.a + reto.b : reto.a - reto.b));
comprobar(partida.heroe.escudo > 0 && !partida.heroe.reto);
enlace.codigo = '12345';
partida.competitivo = true;
iniciar(sesion, 0);
const poli: Jugador = {
  ...crearJugador(2, 'Prueba', 0),
  ficha: nuevaFicha(),
  vidas: 3,
  tantos: 0,
  aciertos: 0,
  perfil: 4,
  numero: 2,
  x: 289,
  y: 499,
  d: 0,
  escudo: 0,
  espera: 0,
};
extras.push(poli);
orden(sesion, poli, {
  tiro: [1, 0],
});
comprobar(!nubes.length);
paso(1);
comprobar(partida.heroe.reto && partida.heroe.x > 1380);
igual(foto(sesion).jugadores[0].nombre, partida.jugador);
comprobar(!foto(sesion).vecinos.some((v) => v.frase));
igual(poli.tantos, 30);
partida.restante = 0.01;
paso(1);
igual(partida.modo, 'puerta');
comprobar(
  !partida.heroe.reto &&
    libre(sesion, partida.heroe.x, partida.heroe.y, 18) &&
    !partida.heroe.ficha.preguntas,
);
enlace.codigo = '';
partida.competitivo = false;
extras.length = 0;
partida.perfil = 4;
iniciar(sesion, 0);
disparar();
comprobar(!nubes.length);
Object.assign(vecinos[0], {
  x: 289,
  y: 499,
});
paso(1);
comprobar(partida.impactos === 1);
partida.perfil = 0;
iniciar(sesion, 0);
enlace.codigo = '12345';
iniciar(sesion, 0);
const azul: Jugador = {
  ...crearJugador(2, 'Prueba', 0),
  ficha: nuevaFicha(),
  vidas: 3,
  perfil: 1,
  numero: 2,
  nombre: 'Azul',
  x: 320,
  y: 499,
  d: 0,
  escudo: 0,
  espera: 0,
};
extras.push(azul);
igual(meta(sesion), 18);
vecinos.length = 0;
disparar(1, 0);
paso(25);
comprobar(!azul.d);
for (let i = 0; i < 18; i++) {
  premiar(
    sesion,
    vecino({
      tipo: 1,
    }),
    1 + (i % 2),
  );
}
igual(partida.modo, 'puerta');
igual(partida.puntos, 180);
for (let i = 1; i <= 3; i++) {
  iniciar(sesion, i);
  igual(meta(sesion), [18, 24, 9, 12][i]);
}
for (let i = 0; i < 6; i++) {
  doble(sesion, 2);
  igual(jefes(sesion).length, 2);
  for (const j of jefes(sesion)) {
    huir(sesion, j, 1);
  }
}
igual(partida.modo, 'puerta');
partida.competitivo = true;
iniciar(sesion, 0);
vecinos.length = 0;
Object.assign(azul, {
  x: 320,
  y: 499,
  escudo: 0,
});
disparar(1, 0);
paso(22);
comprobar(azul.d && partida.heroe.tantos === 30 && partida.heroe.aciertos === 1);
premiar(
  sesion,
  vecino({
    tipo: 0,
  }),
  2,
);
igual(azul.tantos, 10);
igual(azul.aciertos, 0);
paso(160);
comprobar(azul.aparicion && azul.escudo && distancia(azul, partida.heroe) > 500);
Object.assign(azul, {
  x: 320,
  y: 499,
  escudo: 0,
});
orden(sesion, azul, {
  tiro: [-1, 0],
});
paso(25);
comprobar(partida.heroe.d && azul.tantos === 40 && partida.impactos === 2 && !partida.caidas);
paso(Math.round(partida.restante * 100) - 1);
igual(partida.modo, 'juego');
paso(1);
igual(partida.modo, 'puerta');
for (let i = 0; i < 10; i++) {
  igual(partida.sala, i);
  if (i) {
    igual(
      tiempo(sesion),
      Math.floor(datos.SegundosCompetitivo / 60) +
        ':' +
        String(datos.SegundosCompetitivo % 60).padStart(2, '0'),
    );
    partida.restante = 0.01;
    paso(1);
  }
  Object.assign(partida.heroe, {
    x: 1450,
    y: 720,
  });
  paso(1);
  igual(partida.sala, i);
  Object.assign(azul, {
    x: 1450,
    y: 775,
  });
  paso(1);
  comprobarResumen();
}
igual(partida.sala, 10);
partida.restante = 0.01;
paso(1);
igual(partida.modo, 'victoria');
igual(azul.tantos, 120);
iniciar(sesion, 0);
igual(azul.tantos, 0);
extras.pop();
paso(20);
igual(partida.restante, datos.SegundosCompetitivo);
extras.push(azul);
const bytes = (x: unknown) => Buffer.byteLength(JSON.stringify(x));
let bruto = 0;
let comprimido = 0;
let base: ReturnType<typeof foto> | undefined;
let recibida: ReturnType<typeof reconstruir> = null;
for (let i = 0; i < 200; i++) {
  if (i % 17 === 0) {
    partida.recarga = 0;
    disparar(1, 0);
  }
  paso(5);
  const estado = foto(sesion);
  const envio = paquete(base, estado);
  const anterior = {
    sala: partida.sala,
    t: partida.tiempo,
    caidas: partida.caidas,
    impactos: partida.impactos,
    puntos: partida.puntos,
    modo: partida.modo,
    fiesta: partida.inicioConfeti,
    personas: riesgos.personas,
    pendientes: riesgos.pendientes,
    anuncio: riesgos.anuncio,
    ola: riesgos.ola,
    vecinos,
    nubes,
    ventiladores: terreno.ventiladores,
    charco: riesgos.charco,
    hipo: riesgos.hipo,
    rastro: riesgos.rastro,
    jugadores: equipo(sesion),
  };
  bruto += bytes({
    estado: JSON.parse(
      JSON.stringify(anterior, (k, v: unknown) =>
        [
          'padre',
          'pasos',
          'visitante',
          'historia',
          'frase',
          'hasta',
          'mov',
          'nombre',
          'tantos',
          'aciertos',
          'aparicion',
          'autor',
          'patin',
        ].includes(k)
          ? undefined
          : v,
      ),
    ),
    numero: 2,
  });
  comprimido += bytes({
    ...envio,
    numero: 2,
    aplicado: 0,
  });
  const recibido: unknown = JSON.parse(JSON.stringify({ ...envio, numero: 2 }));
  verificar(esMensaje(recibido));
  recibida = reconstruir(recibida, recibido);
  verificar.deepEqual(
    JSON.parse(JSON.stringify(recibida, (_, v: unknown) => (v === null ? undefined : v))),
    JSON.parse(JSON.stringify(estado, (_, v: unknown) => (v === null ? undefined : v))),
  );
  base = estado;
}
comprobar(comprimido < bruto * 0.6);
console.log('200 mensajes JSON en bytes, antes y después', bruto, comprimido);
iniciar(sesion, 0);
teclas.add('KeyD');
const inicioX = partida.heroe.x;
controles(0.02);
comprobar(partida.heroe.x > inicioX);
partida.heroe.x = inicioX;
reconciliar(enlace.secuencia, 0.02);
igual(partida.heroe.x, inicioX);
partida.competitivo = false;
iniciar(sesion, 0);
vecinos.length = 0;
colocar(sesion, [[411, 362, 1]]);
sumar(sesion, 49);
igual(premios.corazones.length, 0);
sumar(sesion, 1);
igual(premios.corazones.length, 1);
comprobar(equipo(sesion).every((q) => distancia(q, premios.corazones[0]) > 250));
comprobar(libre(sesion, premios.corazones[0].x, premios.corazones[0].y, 18));
Object.assign(partida.heroe, premios.corazones[0]);
paso(2);
igual(partida.heroe.vidas, 4);
comprobar(!premios.corazones.length);
Object.assign(partida.heroe, {
  x: 245,
  y: 499,
  vidas: 1,
});
Object.assign(azul, {
  x: 289,
  y: 499,
  vidas: 3,
});
tumbarJugador(sesion, partida.heroe);
igual(partida.heroe.d, 15);
comprobar(partida.heroe.recuperando);
paso(1);
igual(partida.heroe.vidas, 1);
igual(azul.vidas, 2);
comprobar(partida.heroe.escudo && !partida.heroe.d);
Object.assign(azul, {
  vidas: 1,
  escudo: 0,
});
tumbarJugador(sesion, azul);
paso(1499);
comprobar(azul.recuperando && partida.heroe.vidas === 1 && azul.d > 0);
paso(1);
comprobar(
  azul.vidas === 3 && Math.abs(azul.escudo - 2) < 1e-6 && distancia(azul, partida.heroe) > 300,
);
partida.competitivo = true;
iniciar(sesion, 0);
vecinos.length = 0;
colocar(sesion, [[411, 362, 1]]);
Object.assign(azul, {
  x: 289,
  y: 499,
  vidas: 1,
  escudo: 0,
});
tumbarJugador(sesion, azul);
paso(10);
comprobar(!azul.recuperando && partida.heroe.vidas === 2 && azul.vidas === 1);
const remoto = { ...crearJugador(2, 'Remoto', 1), x: 30, y: 60 };
interpolar(remoto, { ...remoto, x: 10, y: 60 }, 100);
igual(visual(remoto, 127.5).x, 20);
igual(visual(remoto, 160).x, 30);
const salto = { ...remoto, x: 310, y: 60 };
interpolar(salto, remoto, 180);
igual(visual(salto, 180).x, 310);
const conexion = new EnlaceMemoria(() => 0).anfitrion;
medidas.set(conexion, { enviado: 0, rtt: 800 });
igual(compensacion(conexion), 150);
medidas.set(conexion, { enviado: 0, rtt: 180 });
igual(compensacion(conexion), 90);

function tiroRetrasado() {
  iniciar(sesion, 0);
  vecinos.length = 0;
  colocar(sesion, [[411, 362, 1]]);
  Object.assign(azul, {
    x: 245,
    y: 499,
    escudo: 0,
  });
  Object.assign(partida.heroe, {
    x: 313,
    y: 499,
  });
  paso(20);
  partida.heroe.y += 42;
  orden(
    sesion,
    azul,
    {
      tiro: [1, 0],
    },
    150,
  );
  paso(1);
}
tiroRetrasado();
comprobar(partida.heroe.d && azul.tantos === 30);
iniciar(sesion, 0);
vecinos.length = 0;
colocar(sesion, [[411, 362, 1]]);
Object.assign(azul, {
  x: 245,
  y: 499,
  escudo: 0,
});
Object.assign(partida.heroe, {
  x: 313,
  y: 499,
  escudo: 2,
});
paso(20);
orden(
  sesion,
  azul,
  {
    tiro: [1, 0],
  },
  150,
);
paso(1);
comprobar(!partida.heroe.d && !azul.tantos);
nubes.length = 0;
azul.espera = 0;
terreno.muebles.push([278, 455, 12, 95]);
partida.heroe.escudo = 0;
paso(20);
orden(
  sesion,
  azul,
  {
    tiro: [1, 0],
  },
  150,
);
paso(1);
comprobar(!partida.heroe.d && !nubes.length);
simularEvento(window, 'keydown', {
  code: 'F3',
  preventDefault() {},
});
comprobar(enlace.mostrarRed);
simularEvento(window, 'keydown', {
  code: 'F3',
  preventDefault() {},
});
comprobar(!enlace.mostrarRed);
for (const [aciertos, bono] of [
  [0, 0],
  [50, 0],
  [51, 10],
  [69, 10],
  [70, 20],
  [80, 30],
  [90, 40],
  [100, 80],
]) {
  igual(
    bonificacion({
      aciertos,
      tiros: 100,
    }),
    bono,
  );
}
igual(bonificacion(nuevaFicha()), 0);
for (const tipo of [0, 3, 4]) {
  registrarImpacto(sesion, nubeDePrueba({ autor: 1 }), vecino({ tipo }));
}
comprobar(
  partida.heroe.ficha.gente === 1 &&
    partida.heroe.ficha.gatos === 1 &&
    partida.heroe.ficha.perros === 1,
);
for (const duelo of [true, false]) {
  partida.competitivo = duelo;
  iniciar(sesion, 0);
  azul.escudo = 0;
  azul.vidas = partida.heroe.vidas = 1;
  tumbarJugador(sesion, partida.heroe);
  igual(partida.heroe.d, 15);
  igual(partida.modo, 'juego');
  tumbarJugador(sesion, azul);
  igual(partida.modo, 'derrota');
  paso(1600);
  comprobar(partida.heroe.vidas === 0 && azul.vidas === 0 && partida.modo === 'derrota');
}
for (let nivel = 0; nivel < 11; nivel++) {
  iniciar(sesion, nivel);
  const antes = sonidos;
  musica();
  comprobar(sonidoLocal.pista && sonidos > antes);
  simularEvento(window, 'keydown', {
    code: 'KeyB',
    preventDefault() {},
  });
  comprobar(!sonidoLocal.conMusica && !sonidoLocal.pista && !sonidoLocal.mudo);
  simularEvento(window, 'keydown', {
    code: 'KeyB',
    preventDefault() {},
  });
  comprobar(sonidoLocal.conMusica);
}
igual(new Set(canciones.map((c) => c.bpm)).size, 11);
for (const [nivel, c] of canciones.entries()) {
  iniciar(sesion, nivel);
  musica();
  comprobar(c.frases.every((f) => f.length === 8 && /^[0-9.-]+$/.test(f)));
  const frases = new Set();
  let duracion = 0;
  for (let i = 0; i < 512; i++) {
    const [armonia, orden] = arreglo[Math.floor(i / 64)];
    const j = Math.floor(i / 8) % 8;
    frases.add(c.acordes[armonia][j] + orden[j]);
    duracion += compasMusical(c, i, 0);
  }
  comprobar(frases.size >= 26 && duracion > 100 && Math.abs(duracion - 15360 / c.bpm) < 0.001);
  const indice = sonidoLocal.nota;
  pararMusica();
  igual(sonidoLocal.nota, indice);
  contextoSimulado.currentTime += 0.35;
  musica();
  comprobar(sonidoLocal.nota > indice);
}
console.log('OK música de 64 compases por sala, sin reinicio al retirarse el jefe');
iniciar(sesion, 4);
Object.assign(partida.heroe, {
  x: 480,
  y: 370,
});
Object.assign(vecinos[0], {
  x: 350,
  y: 370,
});
riesgos.proximoTiro = partida.tiempo;
actividadParque(sesion, 0.01);
comprobar(vecinos[0].objetivo && vecinos[0].objetivo.rival);
const felino = vecinos[3];
Object.assign(felino, {
  x: 550,
  y: 370,
});
actividadParque(sesion, 0.01);
comprobar(felino.mira && !felino.caza);
partida.heroe.x = 180;
actividadParque(sesion, 0.01);
comprobar(!felino.mira && !felino.caza);
partida.heroe.x = 480;
actividadParque(sesion, 1.3);
comprobar(felino.caza);
for (const [a, b, tipo] of [
  [3, 3, 'gatos'],
  [4, 4, 'perros'],
  [3, 4, 'mixta'],
]) {
  iniciar(sesion, 4);
  vecinos.splice(0, 5);
  Object.assign(vecinos[0], {
    x: 200,
    y: 420,
    tipo: a,
  });
  Object.assign(vecinos[1], {
    x: 265,
    y: 420,
    tipo: b,
  });
  const antes = sonidos;
  riesgos.proximaPelea = partida.tiempo;
  actividadParque(sesion, 0.01);
  comprobar(
    vecinos.every((q) => q.pelea > partida.tiempo) &&
      vecinos[0].sonidoPelea === tipo &&
      sonidos > antes,
  );
}
riesgos.proximaPatrulla = partida.tiempo;
paso(1);
comprobar(riesgos.jefe.patines && riesgos.jefe.agente);
const elegidos = new Set();
for (let i = 0; i < 64; i++) {
  riesgos.jefe.busca = null;
  const q = objetivoPolicia(sesion, riesgos.jefe);
  elegidos.add(exigir(q).numero);
  igual(objetivoPolicia(sesion, riesgos.jefe), q);
}
igual(elegidos.size, 2);
const antesAlarma = sonidos;
actualizarSirena();
igual(sonidos, antesAlarma + 8);
comprobar(sonidoLocal.canalSirena);
actualizarSirena();
igual(sonidos, antesAlarma + 8);
musica();
igual(exigir(sonidoLocal.pista).volumen, 0.35);
contextoSimulado.currentTime += 2.26;
const repeticion = sonidos;
actualizarSirena();
igual(sonidos, repeticion + 8);
silencio();
actualizarSirena();
comprobar(!sonidoLocal.canalSirena && !sonidoLocal.pista && sonidos === repeticion + 8);
silencio();
sonidoLocal.conMusica = false;
actualizarSirena();
musica();
comprobar(sonidoLocal.canalSirena && !sonidoLocal.pista);
sonidoLocal.conMusica = true;
const buscado = riesgos.jefe.busca;
riesgos.jefe.busca = null;
actualizarSirena();
musica();
comprobar(!sonidoLocal.canalSirena && exigir(sonidoLocal.pista).volumen === 1);
riesgos.jefe.busca = buscado;
comprobar(!dibujarJefe.toString().includes('hue-rotate'));
console.log('OK sirena, repetición, volumen de música y silencio');
const perseguido = objetivoPolicia(sesion, riesgos.jefe);
verificar(perseguido);
perseguido.escudo = 0;
encerrar(sesion, perseguido);
comprobar(
  objetivoPolicia(sesion, riesgos.jefe) !== perseguido &&
    equipo(sesion).filter((p) => p.reto).length === 1,
);
avisarEntrada({
  nombre: 'Nube',
  perfil: 2,
});
igual(exigir(entradas.at(-1)).nombre, 'Nube');
iniciar(sesion, 0);
cerrarSala(sesion, 'resumen');
clic(780, 760);
igual(partida.modo, 'resumen');
paso(684);
clic(780, 760);
igual(partida.modo, 'resumen');
paso(1);
clic(720, 620);
igual(partida.modo, 'resumen');
clic(780, 760);
igual(partida.sala, 1);
for (const duelo of [true, false]) {
  for (const donaHost of [true, false]) {
    partida.competitivo = duelo;
    enlace.codigo = '12345';
    iniciar(sesion, 0);
    vecinos.length = 0;
    colocar(sesion, [[411, 362, 1]]);
    Object.assign(azul, {
      x: 310,
      y: 499,
      escudo: 0,
      vidas: 1,
    });
    partida.heroe.vidas = 1;
    const donante = donaHost ? partida.heroe : azul;
    const receptor = donaHost ? azul : partida.heroe;
    tumbarJugador(sesion, receptor);
    paso(1);
    comprobar(receptor.recuperando);
    if (donaHost) {
      pulsar('KeyD', 60);
    } else {
      for (let i = 0; i < 6; i++) {
        orden(sesion, azul, {
          mov: [-1, 0, 500],
        });
        paso(10);
      }
    }
    igual(receptor.vidas, 0);
    comprobar(receptor.recuperando && donante.vidas === 1);
    donante.vidas = 2;
    paso(1);
    igual(receptor.vidas, 1);
    comprobar(!receptor.recuperando && donante.vidas === 1);
    verificar.deepEqual(
      foto(sesion)
        .jugadores.map((p) => exigir(p.donacion).deltaVida)
        .sort(),
      [-1, 1],
    );
  }
}
for (const disparaHost of [true, false]) {
  partida.competitivo = true;
  iniciar(sesion, 0);
  vecinos.length = 0;
  colocar(sesion, [[411, 362, 1]]);
  Object.assign(azul, {
    x: 290,
    y: 499,
    escudo: 0,
  });
  const autor = disparaHost ? partida.heroe : azul;
  const victima = disparaHost ? azul : partida.heroe;
  victima.vidas = 1;
  if (disparaHost) {
    disparar(1, 0);
  } else {
    orden(sesion, azul, {
      tiro: [-1, 0],
    });
  }
  paso(50);
  comprobar(victima.recuperando && victima.causante === autor.numero && autor.vidas === 3);
  comprobar(!puedeDonar(autor, victima));
  const tercero: Jugador = {
    ...crearJugador(2, 'Prueba', 0),
    ficha: nuevaFicha(),
    numero: 3,
    x: victima.x,
    y: 545,
    vidas: 2,
    d: 0,
    perfil: 2,
    escudo: 0,
    espera: 0,
  };
  extras.push(tercero);
  paso(1);
  extras.pop();
  comprobar(
    !victima.recuperando && victima.vidas === 1 && tercero.vidas === 1 && !victima.causante,
  );
  victima.escudo = 0;
  tumbarJugador(sesion, victima);
  paso(1);
  comprobar(!victima.recuperando && autor.vidas === 2);
}
iniciar(sesion, 3);
musica();
const pausa = sonidoLocal.nota;
const normal = sonidoLocal.pista;
doble(sesion, 0.1);
musica();
comprobar(
  sonidoLocal.pista !== normal && exigir(sonidoLocal.pista).peligro && sonidoLocal.pasoJefe > 0,
);
contextoSimulado.currentTime += 0.18;
musica();
igual(sonidoLocal.nota, pausa);
doble(sesion, 2);
musica();
comprobar(jefes(sesion).length === 2 && exigir(sonidoLocal.pista).peligro);
huir(sesion, riesgos.jefe);
musica();
comprobar(exigir(sonidoLocal.pista).peligro);
huir(sesion, riesgos.jefe);
musica();
comprobar(!exigir(sonidoLocal.pista).peligro && sonidoLocal.nota > pausa);
console.log(
  'OK rescate por contacto en ambos sentidos protegiendo la última vida, bloqueo del atacante y música de persecución',
);
partida.competitivo = false;
iniciar(sesion, 0);
vecinos.length = 0;
crearCorazon(sesion);
paso(500);
crearCorazon(sesion);
paso(999);
igual(premios.corazones.length, 2);
const antesPop = foto(sesion);
Object.assign(partida.heroe, {
  x: premios.corazones[0].x,
  y: premios.corazones[0].y,
});
paso(1);
igual(partida.heroe.vidas, 3);
igual(premios.corazones.length, 1);
igual(premios.estallidos.length, 1);
const despuesPop = foto(sesion);
const copiaPop = reconstruir(antesPop, paquete(antesPop, despuesPop));
verificar(copiaPop);
verificar.deepEqual(copiaPop.estallidos, despuesPop.estallidos);
verificar.deepEqual(copiaPop.corazones, despuesPop.corazones);
paso(50);
comprobar(!premios.estallidos.length);
cerrarSala(sesion, 'resumen');
paso(800);
iniciar(sesion, 1);
vecinos.length = 0;
comprobar(Math.abs(premios.corazones[0].vence - partida.tiempo - 4.5) < 1e-6);
paso(449);
Object.assign(partida.heroe, {
  x: premios.corazones[0].x,
  y: premios.corazones[0].y,
});
recogerYReanimar(sesion);
paso(2);
comprobar(partida.heroe.vidas === 4 && !premios.corazones.length && !premios.estallidos.length);
console.log(
  'OK corazones individuales de 15 s, recogida, explosión sin daño, sincronización y cambio de sala',
);
for (const rol of ['solo', 'host', 'guest']) {
  enlace.codigo = rol === 'solo' ? '' : '12345';
  enlace.invitado = rol === 'guest';
  iniciar(sesion, 0);
  simularEvento(botonSalir, 'click');
  comprobar(dialogoSalida.open);
  if (rol === 'host') {
    comprobar(elemento('detalleSalida').textContent.includes('para todos'));
  }
  simularEvento(elemento('volver'), 'click');
  comprobar(!dialogoSalida.open && partida.modo === 'juego');
  simularEvento(window, 'keydown', {
    code: 'Escape',
    preventDefault() {},
  });
  comprobar(dialogoSalida.open);
  simularEvento(elemento('confirmarSalida'), 'click');
  comprobar(
    !dialogoSalida.open &&
      botonSalir.hidden &&
      partida.modo === 'inicio' &&
      !enlace.codigo &&
      !enlace.invitado,
  );
}
// Primer contacto en el mismo paso. El invitado entra en el radio antes que el anfitrión.
enlace.codigo = '12345';
extras.push(azul);
partida.competitivo = true;
iniciar(sesion, 3);
doble(sesion, 2);
const [botA, botB] = jefes(sesion);
huir(sesion, botA, 1);
huir(sesion, botB, 2);
huir(sesion, botB, 2);
igual(premios.botines.length, 2);
comprobar(premios.botines.every((c) => menu.includes(c.tipo)));
premios.botines.length = 0;
vecinos.length = 0;
soltarComida(sesion, {
  x: 800,
  y: 460,
});
const tipoComida = premios.botines[0].tipo;
const conPremio = foto(sesion);
Object.assign(partida.heroe, {
  x: 763,
  y: 460,
});
Object.assign(azul, {
  x: 837,
  y: 460,
});
recogerComida(sesion, [
  [
    partida.heroe,
    {
      x: 760,
      y: 460,
    },
  ],
  [
    azul,
    {
      x: 839,
      y: 460,
    },
  ],
]);
comprobar(
  !poderDe(sesion, partida.heroe) &&
    poderDe(sesion, azul) === tipoComida &&
    !premios.botines.length,
);
const ganadorRed = reconstruir(conPremio, paquete(conPremio, foto(sesion)));
verificar(ganadorRed);
comprobar(!ganadorRed.botines.length && ganadorRed.jugadores[1].poder?.tipo === tipoComida);
paso(999);
comprobar(poderDe(sesion, azul));
paso(1);
comprobar(!poderDe(sesion, azul));

function probarComida(tipo: string) {
  iniciar(sesion, 0);
  vecinos.length = 0;
  colocar(sesion, [[411, 362, 1]]);
  Object.assign(azul, {
    x: 760,
    y: 445,
    escudo: 0,
  });
  Object.assign(partida.heroe, {
    x: 240,
    y: 405,
    poder: {
      tipo,
      fin: partida.tiempo + 10,
      id: 200,
    },
  });
  disparar(1, 0);
}
probarComida('chile');
paso(10);
comprobar(nubes[0].x > 290);
probarComida('frijoles');
comprobar(nubes.length === 3 && partida.heroe.ficha.tiros === 3 && nubes[1].v * nubes[2].v < 0);
probarComida('ajo');
terreno.muebles.push([289, 347, 22, 93]);
paso(15);
comprobar(nubes[0].u < 0 && nubes[0].rebotes === 2);
probarComida('refresco');
Object.assign(azul, {
  x: 157,
  y: 405,
});
vecinos.push(
  ...crearVecinos(sesion, [
    [338, 405],
    [242, 310],
  ]),
);
paso(38);
comprobar(
  azul.d &&
    vecinos.every((v) => v.d) &&
    partida.heroe.ficha.aciertos === 1 &&
    partida.heroe.ficha.gente === 2,
);
probarComida('refresco');
Object.assign(azul, {
  x: 335,
  y: 405,
});
terreno.muebles.push([289, 347, 22, 93]);
paso(58);
comprobar(!azul.d && !nubes.length);
probarComida('helado');
Object.assign(azul, {
  x: 301,
  y: 405,
});
paso(12);
comprobar(exigir(azul.hielo) > partida.tiempo && azul.d > 2.8);
probarComida('brocoli');
Object.assign(azul, {
  x: 303,
  y: 441,
});
paso(18);
comprobar(azul.d && nubes.length === 1);
paso(260);
comprobar(nubes.length === 1 && partida.heroe.ficha.aciertos === 1);
iniciar(sesion, 0);
azul.perfil = 4;
azul.poder = { id: 1, tipo: 'frijoles', fin: partida.tiempo + 10 };
orden(sesion, azul, {
  tiro: [1, 0],
});
comprobar(nubes.length === 3 && nubes.every((n) => n.estrella));
azul.perfil = 1;
iniciar(sesion, 0);
comprobar(!poderDe(sesion, azul) && !premios.botines.length);
console.log(
  'OK seis comidas, dos jefes, recogida exclusiva, red, 10 s, escudos, cobertura y precisión',
);
extras.length = 0;
enlace.codigo = '';
partida.competitivo = false;
iniciar(sesion, 3);
activar();
doble(sesion, 2);
const [calabaza, rosa] = jefes(sesion);
const antesJefes = foto(sesion);
huir(sesion, calabaza, 1);
huir(sesion, rosa, 1);
huir(sesion, rosa, 1);
igual(premios.explosiones.length, 2);
comprobar(premios.explosiones[1].rosa && !premios.explosiones[0].rosa);
const doblePum = foto(sesion);
paso(110);
comprobar(!premios.explosiones.length);
enlace.invitado = true;
recibir({
  estado: antesJefes,
  numero: 1,
});
const tonosJefe = sonidos;
recibir({
  ...paquete(antesJefes, doblePum),
  numero: 1,
});
igual(sonidos - tonosJefe, 12);
recibir({
  estado: doblePum,
  numero: 1,
});
igual(sonidos - tonosJefe, 12);
igual(premios.explosiones.length, 2);
enlace.invitado = false;
iniciar(sesion, 2);
riesgos.turno = 1;
riesgos.pendientes = 1;
paso(210);
comprobar(riesgos.jefe.agente);
huir(sesion, riesgos.jefe);
comprobar(!premios.explosiones.length && !premios.botines.length);
console.log('OK explosiones simultáneas, sonido único por jefe, limpieza y retirada sin victoria');
iniciar(sesion, 0);
activar();
enlace.invitado = true;
enlace.codigo = '23456';
const escena = foto(sesion);
escena.vecinos[0].brillo = escena.t + 0.02;
const inicioRed = escena.t;
const sonidosIniciales = sonidos;
let fotoAnterior: ReturnType<typeof foto> | undefined;
for (let cuadro = 1; cuadro <= 40; cuadro++) {
  const actual = structuredClone(escena);
  actual.t = inicioRed + cuadro * 0.05;
  recibir({
    ...paquete(fotoAnterior, actual),
    numero: 1,
  });
  fotoAnterior = actual;
}
console.log('Tonos de una alerta en 40 actualizaciones:', sonidos - sonidosIniciales);
igual(sonidos - sonidosIniciales, 1);
igual(vecinos[0].brillo, escena.vecinos[0].brillo);
escena.t = inicioRed + 2.1;
escena.vecinos[0].brillo = escena.t;
recibir({
  estado: escena,
  numero: 1,
});
igual(sonidos - sonidosIniciales, 2);
enlace.invitado = false;
iniciar(sesion, 0);
enlace.codigo = '23456';
const previoAudio = sonidoLocal.contexto;
let cierres = 0;
let pausas = 0;
class ContextoDePrueba {
  state = 'running';
  currentTime = 0;
  createGain() {
    return nodo();
  }
  close() {
    cierres++;
    this.state = 'closed';
    return Promise.resolve();
  }
  resume() {
    pausas++;
    this.state = 'running';
    return Promise.resolve();
  }
}
Object.assign(window, { AudioContext: ContextoDePrueba });
Object.assign(globalThis, { AudioContext: ContextoDePrueba });
simularEvento(window, 'keydown', {
  code: 'KeyR',
  preventDefault() {},
});
comprobar(sonidoLocal.contexto !== previoAudio && sonidoLocal.bus);
igual(enlace.codigo, '23456');
igual(partida.modo, 'juego');
Object.assign(exigir(sonidoLocal.contexto), { state: 'suspended' });
vigilarAudio();
igual(pausas, 1);
exigir(sonidoLocal.contexto).close();
vigilarAudio();
igual(exigir(sonidoLocal.contexto).state, 'running');
const congelado = sonidoLocal.contexto;
sonidoLocal.ultimoReinicio = -Infinity;
vigilarAudio(sonidoLocal.marcaAudio + 2000);
comprobar(sonidoLocal.contexto !== congelado && cierres === 2);
sonidoLocal.fraseActiva = new SpeechSynthesisUtterance('Prueba');
sonidoLocal.limiteVoz = performance.now() - 1;
cancelada = false;
vigilarAudio();
comprobar(cancelada && !sonidoLocal.fraseActiva);
silencio();
vigilarAudio();
comprobar(!sonidoLocal.bus && sonidoLocal.mudo);
enlace.invitado = false;
enlace.codigo = '';
partida.competitivo = false;
extras.length = 0;
partida.perfil = 0;
iniciar(sesion, 5);
igual(escalaNube, 0.8);
igual(radioNube(nubeDePrueba()), 8);
comprobar(
  !puedeAlcanzar(
    sesion,
    {
      ...nubeDePrueba(),
      x: 778,
      y: 405,
      poder: 'brocoli',
    },
    partida.heroe,
    {
      x: 778,
      y: 450,
    },
    28,
  ),
);
comprobar(
  puedeAlcanzar(
    sesion,
    {
      ...nubeDePrueba(),
      x: 778,
      y: 405,
      poder: 'brocoli',
    },
    partida.heroe,
    {
      x: 778,
      y: 447,
    },
    28,
  ),
);
comprobar(!enLago(sesion, partida.heroe) && vecinos.every((p) => !enLago(sesion, p)));
Object.assign(partida.heroe, {
  x: 778,
  y: 501,
});
igual(velocidad(sesion, partida.heroe), Paso * 0.6);
// Ejercitar el equilibrio original incluso en compilaciones con la amenaza deshabilitada.
const originalesCoco = { ...configCoco };
Object.assign(configCoco, { activo: true, espera: 3, velocidad: 235, alcance: 38, caida: 1.65 });
try {
  paso(299);
  comprobar(!terreno.cocodrilos.length);
  paso(1);
  igual(terreno.cocodrilos.length, 1);
  const reptil = terreno.cocodrilos[0];
  const antesCoco = distancia(reptil, partida.heroe);
  comprobar(enLago(sesion, reptil) && antesCoco > 125);
  paso(1);
  comprobar(antesCoco - distancia(reptil, partida.heroe) > velocidad(sesion, partida.heroe) * 0.01);
  igual(foto(sesion).cocodrilos[0].objetivo, 1);
  partida.heroe.x = 411;
  paso(1);
  comprobar(!terreno.cocodrilos.length && !partida.heroe.nado);
  Object.assign(partida.heroe, {
    x: 778,
    y: 501,
  });
  terreno.cocodrilos.push({
    ...nuevoCoco(sesion, partida.heroe),
    x: 780,
    y: 501,
  });
  paso(1);
  igual(partida.heroe.vidas, 2);
  comprobar(partida.heroe.d);
  paso(168);
  comprobar(!enLago(sesion, partida.heroe));
} finally {
  Object.assign(configCoco, originalesCoco);
}
for (let i = 0; i < 100; i++) {
  reaparecer(sesion, partida.heroe);
  comprobar(
    tierra(sesion, partida.heroe.x, partida.heroe.y) &&
      libre(sesion, partida.heroe.x, partida.heroe.y, 18),
  );
}
partida.aventura.abuela = partida.tiempo;
actividadExtra(sesion, 0.01);
comprobar(riesgos.jefe.abuela);
riesgos.jefe.proxima = partida.tiempo;
abuela(sesion, riesgos.jefe, 0.01);
comprobar(nubes.some((n) => n.chancleta) && exigir(riesgos.jefe.aerosol) > partida.tiempo);
for (let i = 0; i < 6; i++) {
  iniciar(sesion, i);
  comprobar(partida.aventura.wc && partida.aventura.cofre);
  comprobar(tierra(sesion, exigir(partida.aventura.wc).x, exigir(partida.aventura.wc).y));
  vecinos.length = 0;
  Object.assign(partida.heroe, partida.aventura.wc);
  ocupar(sesion, partida.heroe);
  comprobar(partida.heroe.wc);
  paso(390);
  igual(partida.heroe.carga, 5);
  paso(112);
  comprobar(!partida.heroe.wc && riesgos.patin);
  Object.assign(partida.heroe, partida.aventura.cofre);
  ocupar(sesion, partida.heroe);
  comprobar(partida.heroe.reto?.cofre);
  comprobar(resolver(sesion, partida.heroe, solucion(exigir(partida.heroe.reto))));
  comprobar(partida.heroe.cofreListo && poderDe(sesion, partida.heroe));
}
iniciar(sesion, 0);
vecinos.length = 0;
partida.heroe.carga = 5;
legendario(sesion, partida.heroe);
paso(199);
comprobar(!nubes.length);
paso(3);
comprobar(nubes[0].legendario && partida.heroe.carga === 0);
for (let i = 0; i < 6; i++) {
  empezarEvento(sesion, i);
  comprobar(activo(sesion, i));
  if (i === 3) {
    igual(vecinos.length, 3);
  }
  if (i === 5) {
    igual(premios.corazones.length, 4);
  }
  finEvento(sesion);
  comprobar(!vecinos.length && !activo(sesion, i));
}
partida.heroe.mision = 0;
partida.heroe.ficha.gente = 3;
avanceMision(sesion, partida.heroe);
comprobar(partida.heroe.hecha);
cerrarSala(sesion, 'resumen');
igual(partida.heroe.ficha.bono, 30);
for (const nivel of [0, 2, 4]) {
  enlace.codigo = '54321';
  extras.splice(0, extras.length, azul);
  iniciar(sesion, nivel);
  partida.aventura.fiestero = true;
  cerrarSala(sesion, 'resumen');
  paso(690);
  siguiente(sesion);
  igual(partida.modo, 'mini');
  igual(foto(sesion).aventura.mini?.tipo, nivel / 2);
  const vidasPrevias: number = partida.heroe.vidas;
  partida.heroe.tantosMini = 99;
  if (nivel === 2) {
    const m = exigir(partida.aventura.mini);
    for (let i = 0; i < 1999; i++) {
      Object.assign(partida.heroe, {
        x: m.x,
        y: m.y,
      });
      Object.assign(azul, {
        x: 65,
        y: 141,
      });
      paso(1);
    }
    comprobar(
      !azul.vidas && partida.heroe.vidas === vidasPrevias && partida.heroe.tantosMini === 104,
    );
  } else {
    paso(1999);
  }
  igual(partida.modo, 'mini');
  paso(255);
  igual(partida.sala, nivel + 1);
  igual(partida.heroe.vidas, vidasPrevias + 1);
}
Object.assign(partida.heroe, {
  x: 780,
  y: 500,
});
Object.assign(azul, {
  x: 825,
  y: 500,
  d: 15,
  vidas: 0,
  recuperando: true,
});
recogerYReanimar(sesion);
comprobar(!enLago(sesion, azul) && azul.vidas === 1);
console.log(
  'OK parque, 100 reapariciones, rescate en lago, cocodrilo, abuela, tamaño, baño, cofre, misiones, eventos, Q y tres minijuegos',
);
enlace.codigo = '';
extras.length = 0;
partida.competitivo = false;
iniciar(sesion, 0);
iniciar(sesion, 6);
igual(new Set(terreno.itinerario).size, 5);
comprobar(precios.slice(0, 4).every((v) => !v) && precios[4] === 50);
for (const tema of Object.keys(destinos)) {
  for (let r = 0; r < 10; r++) {
    terreno.itinerario = [tema];
    iniciar(sesion, tema === 'parque' ? 5 : 6);
    verificar.deepEqual(terreno.mundo, generarMundo(exigir(foto(sesion).plano)));
    igual(terreno.ventiladores.length === 0, !!terreno.mundo.aire);
    for (const p of [...vecinos, partida.heroe]) {
      comprobar(libre(sesion, p.x, p.y, 18), tema + ' inicio ' + p.x);
    }
    comprobar(partida.aventura.cofre && partida.aventura.wc);
    if (terreno.mundo.agua) {
      comprobar(
        !dentroAgua(sesion, exigir(partida.aventura.wc).x, exigir(partida.aventura.wc).y, 110),
      );
    }
    if (r < 3) {
      for (const z of [
        {
          x: 1502,
          y: 720,
        },
        partida.aventura.wc,
        partida.aventura.cofre,
        ...terreno.ventiladores,
      ]) {
        comprobar(ruta(sesion, partida.heroe, z, 65).length, tema + ' ruta');
      }
    }
    verificar(terreno.clima);
    if (!terreno.mundo.aire) {
      for (const tipo of ['ciclon', 'lluvia', 'ovni']) {
        comprobar(!provocar(sesion, tipo));
      }
      comprobar(!terreno.clima.direccion && !llueve(sesion, partida.heroe));
    } else {
      const anterior = terreno.clima.direccion;
      actividadMundo(sesion, 9.99);
      igual(terreno.clima.direccion, anterior);
      actividadMundo(sesion, 0.01);
      verificar.notEqual(terreno.clima.direccion, anterior);
      igual(exigir(foto(sesion).clima).direccion, terreno.clima.direccion);
      igual(exigir(foto(sesion).clima).proximoGiro, 20);
      const nube: Nube = {
        x: 110,
        y: 800,
        u: 0,
        v: 0,
        vida: 2,
        viento: 0,
      };
      desplazar(sesion, nube, 0.01);
      comprobar(nube.viento * terreno.clima.u + exigir(nube.vertical) * terreno.clima.v > 0);
    }
  }
}
terreno.itinerario = ['escuela', 'bosque', 'zoo'];
iniciar(sesion, 6);
const [sx, sy, sw, sh] = exigir(terreno.mundo).objetos[0];
Object.assign(partida.heroe, {
  x: sx + sw + 25,
  y: sy + sh / 2,
});
provocar(sesion, 'sismo');
actividadMundo(sesion, 1);
comprobar(!partida.heroe.d);
actividadMundo(sesion, 1.21);
comprobar(partida.heroe.d && partida.heroe.vidas === 2);
iniciar(sesion, 7);
provocar(sesion, 'lluvia');
verificar(terreno.clima);
terreno.clima.mitad = -1;
actividadMundo(sesion, 2.21);
comprobar(
  velocidad(sesion, { ...crearJugador(1, 'Prueba', 0), x: 150, y: 400 }) < Paso &&
    velocidad(sesion, { ...crearJugador(1, 'Prueba', 0), x: 1210, y: 400 }) === Paso,
);
comprobar(
  !enLago(sesion, {
    x: 1140,
    y: 501,
  }),
);
actividadMundo(sesion, 6);
comprobar(
  enLago(sesion, {
    x: 1140,
    y: 501,
  }),
);
for (let i = 0; i < 80; i++) {
  reaparecer(sesion, partida.heroe);
  comprobar(!enLago(sesion, partida.heroe));
}
actividadMundo(sesion, 5);
actividadMundo(sesion, 8);
comprobar(
  !terreno.clima.crecida &&
    !enLago(sesion, {
      x: 1140,
      y: 501,
    }),
);
iniciar(sesion, 7);
provocar(sesion, 'ciclon');
const solidos = terreno.muebles.length;
actividadMundo(sesion, 2.21);
igual(terreno.muebles.length, solidos - 1);
comprobar(terreno.clima.rayo && !terreno.clima.rayo.cayo && terreno.clima.volando.length === 1);
const volador = terreno.clima.volando[0];
volador.sale = 0;
Object.assign(partida.heroe, {
  x: volador.x,
  y: volador.y,
});
actividadMundo(sesion, 0.01);
comprobar(partida.heroe.d && partida.heroe.vidas === 2);
actividadMundo(sesion, 1);
comprobar(exigir(terreno.mundo?.carga).includes(terreno.clima.volando[0].tipo));
iniciar(sesion, 7);
provocar(sesion, 'ciclon');
actividadMundo(sesion, 2.21);
terreno.clima.volando = [];
actividadMundo(sesion, 1.56);
comprobar(terreno.clima.rayo?.cayo && partida.heroe.vidas === 2);
iniciar(sesion, 8);
provocar(sesion, 'ovni');
actividadMundo(sesion, 2.21);
comprobar(exigir(partida.heroe.abducido) > partida.tiempo && partida.heroe.vidas === 3);
const origenOvni = {
  x: partida.heroe.x,
  y: partida.heroe.y,
};
paso(170);
comprobar(!partida.heroe.d && distancia(origenOvni, partida.heroe) > 300);
console.log(
  'OK 60 mapas, rutas, disfraces, red, viento, lluvia parcial, crecida, 80 reapariciones, sismo, ciclón, objetos, rayos y OVNI',
);
enlace.codigo = '42424';
extras.splice(0, extras.length, azul);
partida.competitivo = false;
iniciar(sesion, 0);
Object.assign(partida.heroe, {
  x: 600,
  y: 500,
});
Object.assign(azul, {
  x: 960,
  y: 500,
});
const gallina = { tipo: 0, fin: Infinity, portador: 0, cambio: 0, pase: 0, x: 780, y: 500 };
for (let i = 0; i < 30; i++) {
  correrPollo(sesion, gallina, 0.01);
}
comprobar(Math.abs(gallina.y - 500) > 24);
Object.assign(partida.heroe, {
  x: gallina.x,
  y: gallina.y,
  tantosMini: 0,
});
correrPollo(sesion, gallina, 0.01);
comprobar(
  partida.heroe.tantosMini === 1 && equipo(sesion).every((q) => distancia(q, gallina) > 120),
);
iniciar(sesion, 2);
partida.aventura.fiestero = true;
cerrarSala(sesion, 'resumen');
paso(690);
siguiente(sesion);
paso(376);
comprobar(partida.heroe.vidas === 2 && azul.vidas === 2 && partida.heroe.d && azul.d);
paso(80);
comprobar(!partida.heroe.d && !azul.d);
for (const p of equipo(sesion)) {
  Object.assign(p, {
    x: 66,
    y: 133,
    vidas: 1,
  });
}
paso(300);
igual(partida.modo, 'derrota');
console.log('OK pollo huye entre perseguidores, captura, lava, zona segura, caída y derrota');
// El plazo sigue corriendo también cuando no hay más jugadores en la simulación.
enlace.codigo = '';
partida.competitivo = false;
extras.length = 0;
partida.perfil = 0;
iniciar(sesion, 0);
encerrar(sesion, partida.heroe);
const limiteCelda = exigir(partida.heroe.reto).vence;
paso(1500);
comprobar(!resolver(sesion, partida.heroe, -1));
igual(exigir(partida.heroe.reto).vence, limiteCelda);
paso(1499);
comprobar(partida.heroe.reto);
paso(1);
comprobar(
  !partida.heroe.reto &&
    partida.heroe.vidas === 3 &&
    libre(sesion, partida.heroe.x, partida.heroe.y, 18) &&
    !partida.heroe.ficha.preguntas,
);
iniciar(sesion, 0);
Object.assign(partida.heroe, partida.aventura.cofre);
ocupar(sesion, partida.heroe);
const correctaCofre = solucion(exigir(partida.heroe.reto));
paso(2999);
comprobar(partida.heroe.reto && partida.heroe.reto.cofre);
paso(1);
ocupar(sesion, partida.heroe);
comprobar(
  !partida.heroe.reto &&
    partida.heroe.cofreListo &&
    !poderDe(sesion, partida.heroe) &&
    !resolver(sesion, partida.heroe, correctaCofre),
);
iniciar(sesion, 0);
Object.assign(partida.heroe, partida.aventura.cofre);
ocupar(sesion, partida.heroe);
paso(2999);
comprobar(
  resolver(sesion, partida.heroe, solucion(exigir(partida.heroe.reto))) &&
    poderDe(sesion, partida.heroe) &&
    partida.heroe.ficha.preguntas === 1,
);
enlace.codigo = '52416';
extras.push(azul);
iniciar(sesion, 0);
vecinos.length = 0;
partida.aventura.proximo = Infinity;
azul.escudo = 0;
encerrar(sesion, azul);
paso(500);
Object.assign(partida.heroe, partida.aventura.cofre);
ocupar(sesion, partida.heroe);
paso(2500);
comprobar(!azul.reto && partida.heroe.reto);
paso(500);
comprobar(!partida.heroe.reto && !partida.heroe.poder);
for (const duelo of [false, true]) {
  partida.competitivo = duelo;
  iniciar(sesion, 0);
  vecinos.length = 0;
  const preso = duelo ? partida.heroe : azul;
  const cliente = duelo ? azul : partida.heroe;
  preso.escudo = 0;
  encerrar(sesion, preso);
  Object.assign(cliente, partida.aventura.cofre);
  ocupar(sesion, cliente);
  const estadoRetos = foto(sesion);
  comprobar(
    estadoRetos.jugadores.every((q) => Math.abs(exigir(q.reto).vence - estadoRetos.t - 30) < 0.002),
  );
  const tarde = solucion(exigir(cliente.reto));
  if (duelo) {
    partida.restante = 0.01;
    paso(1);
  } else {
    partida.impactos = meta(sesion) - 1;
    premiar(
      sesion,
      vecino({
        tipo: 0,
      }),
      1,
    );
  }
  igual(partida.modo, 'puerta');
  comprobar(!cliente.reto && !preso.reto && libre(sesion, preso.x, preso.y, 18));
  comprobar(
    !resolver(sesion, cliente, tarde) &&
      !cliente.poder &&
      !cliente.ficha.preguntas &&
      !preso.ficha.preguntas,
  );
  comprobar(foto(sesion).jugadores.every((q) => !q.reto));
}
console.log(
  'OK 30 s independientes, acierto antes del límite, error, vencimiento, puerta inmediata en ambos modos y respuesta tardía',
);
// Reproducción con anfitrión y dos invitados. El vecino ya va hacia el
// interruptor cuando el evento obliga a mantener encendido el ventilador.
enlace.codigo = '12345';
partida.competitivo = true;
extras.splice(0, extras.length, azul, poli);
for (const encendido of [false, true]) {
  iniciar(sesion, 0);
  colocar(sesion, [[411, 334, 1]]);
  vecinos.splice(1);
  const vecino = vecinos[0];
  const f = terreno.ventiladores[0];
  Object.assign(vecino, {
    x: 307,
    y: 334,
  });
  f.activo = encendido;
  visitar(sesion, vecino, f);
  igual(exigir(f.visitante).camino.length, 3);
  empezarEvento(sesion, 1);
  comprobar(f.activo);
  paso(80);
  comprobar(!f.visitante && f.activo && activo(sesion, 1));
  igual(foto(sesion).jugadores.length, 3);
  const x = vecino.x;
  paso(10);
  verificar.notEqual(vecino.x, x);
  f.visitante = {
    p: vecino,
    camino: [],
  };
  paso(1);
  comprobar(!f.visitante);
  visitar(sesion, vecino, f);
  comprobar(!f.visitante);
  vecinos.length = 0;
  paso(612);
  comprobar(!activo(sesion, 1));
  igual(f.activo, encendido);
  Object.assign(partida.heroe, {
    x: 350,
    y: 334,
  });
  tocar(sesion, partida.heroe, f);
  igual(f.activo, !encendido);
}
console.log(
  'OK tres jugadores, llegada a un ventilador bloqueado, ruta agotada y restauración del interruptor',
);
{
  iniciar(sesion, 3);
  doble(sesion, 2);
  igual(equipo(sesion).length, 3);
  const [uno, dos] = jefes(sesion);
  const a = ruta(sesion, uno, partida.heroe, 24);
  const copia = JSON.stringify(a);
  comprobar(a.length && ruta(sesion, dos, azul, 24).length);
  igual(JSON.stringify(a), copia);
  for (const jefe of [uno, dos]) {
    let previo: Posicion = jefe;
    for (const paso of ruta(sesion, jefe, partida.heroe, 24).reverse()) {
      igual(distancia(previo, paso), 16);
      comprobar(transitable(sesion, jefe, paso.x, paso.y, partida.heroe));
      comprobar(
        transitable(sesion, jefe, (previo.x + paso.x) / 2, (previo.y + paso.y) / 2, partida.heroe),
      );
      previo = paso;
    }
    comprobar(distancia(previo, partida.heroe) <= 24);
  }
  let fondos = 0;
  let copias = 0;
  let escala: number | undefined;
  Object.assign(document, {
    createElement: () => ({
      getContext: () => ({
        drawImage() {
          fondos++;
        },
      }),
    }),
  });
  Object.assign(g, {
    strokeText() {},
    setTransform(v: number) {
      escala = v;
    },
    drawImage(im: unknown) {
      if (!terreno.fondoFijo && partida.sala < 3) return;
      igual(im, terreno.fondoFijo?.lienzo);
      copias++;
    },
  });
  Object.assign(window, {
    innerWidth: 975,
    innerHeight: 625,
    devicePixelRatio: 1,
  });
  ajustarLienzo();
  paisaje();
  ajustarLienzo();
  paisaje();
  igual(fondos, 1);
  igual(copias, 1);
  igual(escala, 0.7);
  igual(canvas.width, 1092);
  igual(canvas.height, 700);
  apuntarRaton(660, 400);
  igual(puntero.x, 660);
  igual(puntero.y, 400);
  window.devicePixelRatio = 2;
  ajustarLienzo();
  paisaje();
  igual(fondos, 2);
  igual(escala, 1);
  rendimientoFeria(22, 1000);
  rendimientoFeria(1, 8000);
  rendimientoFeria(33, 1000);
  ajustarLienzo();
  igual(escala, 1);
  rendimientoFeria(29, 1000);
  ajustarLienzo();
  igual(escala, 0.8);
  for (let i = 0; i < 8; i++) {
    rendimientoFeria(58, 1000);
  }
  ajustarLienzo();
  igual(escala, 0.9);
  window.devicePixelRatio = 1;
  ajustarLienzo();
  paisaje();
  igual(fondos, 3);
  iniciar(sesion, 4);
  ajustarLienzo();
  igual(canvas.width, 1560);
  igual(canvas.height, 1000);
  igual(terreno.fondoFijo, null);
  igual(escala, 1);
  for (const nivel of [4, 0, 1, 2]) {
    partida.sala = nivel;
    ajustarLienzo();
    const antes = fondos,
      usos = copias;
    paisaje();
    ajustarLienzo();
    paisaje();
    igual(fondos, antes + 1);
    igual(copias, usos + 1);
    igual(terreno.fondoFijo?.sala, nivel);
  }
  partida.sala = 4;
  ajustarLienzo();
  console.log(
    'OK feria con tres jugadores, dos rutas independientes, cinco fondos reutilizados, puntero y resolución al cambiar de sala',
  );
}
{
  partida.perfil = 0;
  iniciar(sesion, 0);
  vecinos.length = 0;
  colocar(sesion, []);
  const simular = (m: Palanca) => {
    Object.assign(m, {
      el: {
        firstElementChild: {
          style: {},
        },
        classList: {
          add() {},
          remove() {},
        },
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 100,
          height: 100,
        }),
        setPointerCapture() {},
      },
    });
    montarPalanca(m);
    return m.el;
  };
  const izq = simular(marcha);
  const der = simular(miraMovil);
  const dedo = (pointerId: number, clientX = 0, clientY = 0) => ({
    pointerId,
    clientX,
    clientY,
    button: 0,
    preventDefault() {},
  });
  Object.assign(partida.heroe, {
    x: 245,
    y: 330,
    escudo: 0,
  });
  extras.splice(0, extras.length, { ...crearJugador(2, 'Azul', 1), numero: 2, x: 120, y: 330 });
  vecinos.push({ ...vecino(), x: 245, y: 404 });
  simularEvento(izq, 'pointerdown', dedo(1, 80, 50));
  simularEvento(der, 'pointerdown', dedo(2, 50, 20));
  igual(orientar(), Infinity);
  igual(controlesLocales.direccionX, 1);
  procesarDisparo();
  igual(exigir(nubes.at(-1)).v, -1);
  simularEvento(der, 'pointercancel', dedo(2));
  igual(miraMovil.dedo, null);
  igual(marcha.dedo, 1);
  simularEvento(izq, 'pointerup', dedo(1));
  igual(orientar(), 0);
  simularEvento(der, 'pointerdown', dedo(3, 50, 50));
  igual(tiroTactil().u, -1);
  partida.competitivo = false;
  igual(tiroTactil().v, 1);
  partida.competitivo = true;
  extras[0].escudo = 1;
  igual(tiroTactil().v, 1);
  extras[0].escudo = 0;
  terreno.muebles.push([185, 300, 14, 60]);
  igual(tiroTactil().v, 1);
  controlesLocales.asistencia = false;
  igual(tiroTactil().u, 1);
  partida.recarga = 0;
  simularEvento(der, 'pointerup', dedo(3));
  igual(exigir(nubes.at(-1)).u, 1);
  igual(miraMovil.dedo, null);
  console.log(
    'OK dos dedos, disparo independiente, cancelación, asistencia, manual, aliados, escudos y cobertura',
  );
}
{
  const previo = sonidoLocal.contexto;
  let disparosDirectos = 0;
  let pausados = 0;
  Object.assign(window, {
    Audio: class {
      constructor(src: string) {
        comprobar(/^data:audio\/wave?;base64,UklGR/.test(src));
      }
      play() {
        disparosDirectos++;
        return Promise.resolve();
      }
      pause() {
        pausados++;
      }
    },
  });
  sonidoLocal.contexto = null;
  sonidoLocal.mudo = false;
  sonido(false);
  eructo();
  igual(disparosDirectos, 2);
  silencio();
  sonido(false);
  igual(disparosDirectos, 2);
  igual(pausados, 2);
  sonidoLocal.contexto = previo;
  Reflect.deleteProperty(window, 'Audio');
  console.log('OK efectos WAV y silencio sin Web Audio');
}
console.log('OK R, audio suspendido, cerrado y congelado, voz bloqueada y silencio');
console.log('OK salir, cancelar y Esc en individual, anfitrión e invitado');
console.log('OK animación, cuenta de cinco segundos, bloqueo de Enter y clic escalado');
console.log(
  'OK Game Over, bonos, música, animales, patrulla, cárcel, bienvenida y 15 s de recuperación',
);
console.log('OK corazones, donación, espera, interpolación, compensación, cobertura, escudo y F3');
console.log(
  'OK equipo, duelo, tiros en ambas direcciones, reaparición, cuenta atrás, puertas, red y predicción',
);
console.log(
  'OK policía, cárcel, operaciones, clic izquierdo, cadencia, menús, nombres, privacidad, ratón escalado, F, teclado, Calabú, música, destellos, voces, controles, viento, rutas, cobertura, esquiva, puertas, once salas, tres caídas, reintento, victoria, reinicio, guías y tiempos por sala, persecución, calma, mordida, salida segura, colisiones mutuas, charco fijo, radio, escudo, limpieza y audio simulado',
);
