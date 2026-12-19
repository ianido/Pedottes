import { componer } from '../src/motor/entidades.ts';
import { SesionJuego } from '../src/motor/sesion.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { aleatorio, Grabador, Reproductor, marca, type Cinta } from '../src/motor/repeticion.ts';
import { type Comando, codificar, decodificar } from '../src/motor/comandos.ts';
import { iniciar } from '../src/juego/salas.ts';
import { siguiente } from '../src/juego/minijuegos.ts';
import { solucion } from '../src/juego/retos.ts';
import { ejecutarComando } from '../src/juego/ordenes.ts';
import { admitir, retirar } from '../src/juego/participantes.ts';
import { crearVecinos } from '../src/juego/equipo.ts';
import { aplicar, otorgarPoder } from '../src/motor/efectos.ts';
import { provocar } from '../src/mundo/clima.ts';
import { lagoActual } from '../src/mundo/agua.ts';
import { transitable } from '../src/mundo/colisiones.ts';
import { nuevoCoco } from '../src/mundo/lago.ts';
import { foto } from '../src/red/mensajes.ts';
import { EnlaceMemoria } from '../src/red/memoria.ts';
import { instalar, jugadores, validar, type Plano } from './planos.ts';
import { catalogoBase } from '../src/motor/catalogo.ts';
import entidades from '../config/entidades.json';
import cocodrilos from '../src/funcionalidades/cocodrilos/configuracion.json';
import { ajustes } from '../src/base/parametros.ts';

export type Configuracion = {
  sala: number;
  cantidad: number;
  semilla: number;
  rtt: number;
  competitivo: boolean;
  plano?: Plano;
};
export const intervenciones = [
  'jefe',
  'policia',
  'perroPolicia',
  'cocodrilo',
  'lluvia',
  'sismo',
  'ciclon',
  'ovni',
  'vida',
  'poder',
  'rapidez',
  'alta',
  'baja',
  'siguiente',
] as const;
type Entrada =
  | { tipo: 'mando'; direccion: [number, number, number] }
  | { tipo: 'orden'; numero: number; comando: Comando; compensar: number }
  | { tipo: (typeof intervenciones)[number] };
export type Archivo = Cinta<Configuracion, Entrada>;
const firma = marca({ catalogoBase, ajustes, entidades, cocodrilos });

function iniciarPrueba(config: Configuracion) {
  const { sala, cantidad, semilla, rtt, plano, competitivo } = config;
  if (
    ![sala, cantidad, semilla, rtt].every(Number.isSafeInteger) ||
    sala < 0 ||
    sala >= catalogoBase.niveles.length ||
    cantidad < 1 ||
    cantidad > 4 ||
    rtt < 0 ||
    rtt > 2000 ||
    typeof competitivo !== 'boolean'
  )
    throw Error('Configuración no válida');
  if (plano) validar(plano);
  let reloj = 0;
  const s = new SesionJuego({ azar: aleatorio(semilla), ahora: () => reloj });
  s.partida.jugador = 'Rojo';
  s.partida.competitivo = cantidad > 1 && competitivo;
  s.enlace.codigo = cantidad > 1 ? '10000' : '';
  iniciar(s, plano ? 5 : sala);
  if (plano) instalar(s, plano);
  const alta = () => {
    const i = [2, 3, 4].find((n) => !s.extras.some((q) => q.numero === n));
    if (!i) return;
    s.enlace.codigo = '10000';
    admitir(s, { nombre: ['Azul', 'Verde', 'Oro'][i - 2], perfil: i - 1 });
  };
  for (let i = 1; i < cantidad; i++) alta();
  const ejecutar = (e: Entrada) => {
    const p = s.partida.heroe;
    if (e.tipo === 'mando') {
      const [x, y, distancia] = e.direccion;
      if (![x, y, distancia].every(Number.isFinite)) throw Error('Mando inválido');
      s.entrada.orientar = () => {
        s.controlesLocales.direccionX = x;
        s.controlesLocales.direccionY = y;
        return distancia;
      };
      return;
    }
    if (e.tipo === 'orden') {
      const actor = jugadores(s).find((j) => j.numero === e.numero);
      const comando = decodificar(codificar(e.comando));
      if (
        !actor ||
        !comando ||
        !Number.isFinite(e.compensar) ||
        e.compensar < 0 ||
        e.compensar > 1000
      )
        throw Error('Orden no válida');
      ejecutarComando(s, actor, comando, e.compensar);
      return;
    }
    switch (e.tipo) {
      case 'alta':
        alta();
        break;
      case 'baja':
        if (s.extras.length) retirar(s, s.extras.at(-1)!);
        break;
      case 'siguiente':
        siguiente(s);
        break;
      case 'vida':
        if (!p.recuperando) p.vidas++;
        break;
      case 'poder':
        otorgarPoder(
          p,
          s.catalogo.menu[Math.floor(s.azar() * s.catalogo.menu.length)],
          ++s.premios.idComida,
          10,
          s.partida.tiempo,
        );
        break;
      case 'rapidez':
        aplicar(
          (p.modificadores ??= []),
          { tipo: 'carrera', factor: 1.5, id: 0 },
          10,
          s.partida.tiempo,
          'renovar',
        );
        break;
      case 'sismo':
      case 'ciclon':
      case 'lluvia':
      case 'ovni':
        if (!provocar(s, e.tipo)) throw Error('Este escenario no admite ese fenómeno');
        break;
      case 'cocodrilo': {
        if (!s.terreno.mundo?.agua) throw Error('Elige una sala con lago');
        const { x, y } = lagoActual(s);
        if (!transitable(s, p, x, y)) throw Error('Centro del lago ocupado');
        Object.assign(p, { x, y, nado: 3 });
        if (!s.terreno.cocodrilos.some((c) => c.objetivo === p.numero))
          s.terreno.cocodrilos.push(nuevoCoco(s, p));
        break;
      }
      case 'jefe':
      case 'perroPolicia':
      case 'policia': {
        const x = [720, 490, 970, 230, 1310].find((x) => transitable(s, { tipo: 6 }, x, 200));
        if (!x) throw Error('Entrada ocupada');
        const [v] = crearVecinos(s, [[x, 200]]);
        Object.assign(v, {
          tipo: 6,
          jefe: true,
          agente: e.tipo !== 'jefe',
          entrada: 0.4,
          alerta: 0.55,
        });
        if (e.tipo === 'perroPolicia')
          Object.assign(v, { tipo: 3, componentes: componer('perroPolicia') });
        s.entidades.identificar(v);
        s.vecinos.push(v);
        break;
      }
      default:
        throw Error('Intervención desconocida');
    }
  };
  return {
    s,
    ejecutar,
    avanzar() {
      reloj += 10;
      simularIntervalo(s, 0.01);
    },
    marca: () => marca([firma, foto(s)]),
  };
}
export function reproducir(archivo: Archivo) {
  const destino = iniciarPrueba(archivo.config);
  return { s: destino.s, lector: new Reproductor(archivo, destino) };
}

export function simular(config: Configuracion) {
  const destino = iniciarPrueba(config),
    s = destino.s;
  const grabador = new Grabador(config, destino);
  const canal = new EnlaceMemoria(() => config.rtt / 2);
  let rtt = 0;
  canal.anfitrion.alRecibir((m) => {
    if (typeof m === 'number') canal.anfitrion.enviar(m);
    else {
      const o = m as Extract<Entrada, { tipo: 'orden' }> & { entidad: number };
      if (s.extras.some((p) => p.idEntidad === o.entidad)) grabador.ejecutar(o);
    }
  });
  canal.invitado.alRecibir((t) => {
    rtt = canal.ahora - Number(t);
  });
  const enviar = (numero: number, comando: Comando) => {
    const accion: Entrada = {
      tipo: 'orden',
      numero,
      comando,
      compensar: numero === 1 ? 0 : Math.min(ajustes.red.compensacionMaximaMs, config.rtt / 2),
    };
    if (numero === 1) grabador.ejecutar(accion);
    else
      canal.invitado.enviar({
        ...accion,
        entidad: s.extras.find((p) => p.numero === numero)?.idEntidad,
      });
  };
  function avanzar(automatico = true) {
    const k = grabador.cinta.pasos;
    if (k % 100 === 0) canal.invitado.enviar(canal.ahora);
    if (k % 10 === 0) {
      for (const p of jugadores(s)) {
        if (!automatico && p.numero === 1) continue;
        if (p.reto) {
          enviar(p.numero, { tipo: 'responder', respuesta: solucion(p.reto) });
          continue;
        }
        const angulo = k * 0.007 + p.numero * 1.7;
        const puerta = s.partida.modo === 'puerta';
        const x = puerta ? 1499 - p.x : Math.cos(angulo),
          y = puerta ? (s.terreno.mundo?.salida ?? 722) - p.y : Math.sin(angulo);
        enviar(p.numero, { tipo: 'mover', x, y, distancia: puerta ? Math.hypot(x, y) : 40 });
        const blanco = s.vecinos.find((v) => !v.d);
        if (blanco && k % 40 === 0)
          enviar(p.numero, { tipo: 'disparar', x: blanco.x - p.x, y: blanco.y - p.y });
      }
    }
    canal.avanzar(10);
    grabador.avanzar();
  }
  return {
    s,
    grabador,
    enviar,
    avanzar,
    get rtt() {
      return rtt;
    },
  };
}
