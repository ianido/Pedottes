import ajustes from '../config/juego.json' with { type: 'json' };
import niveles from '../config/niveles.json' with { type: 'json' };
import temas from '../config/destinos.json' with { type: 'json' };
import comidas from '../config/habilidades.json' with { type: 'json' };
import entidades from '../config/entidades.json' with { type: 'json' };
import cocodrilos from '../src/funcionalidades/cocodrilos/configuracion.json' with { type: 'json' };
import type { Capacidades } from '../src/motor/entidades.ts';
import type { crearCatalogo } from '../src/motor/catalogo.ts';

export { ajustes, niveles };
type Catalogo = ReturnType<typeof crearCatalogo>;
type Salas = Catalogo['niveles'];
const destinos: Catalogo['destinos'] = temas;
const habilidades: Record<
  string,
  Omit<Catalogo['habilidades'][string], 'area'> & { area?: string }
> = comidas;
const peligros = ['guia', 'charco', 'rastros', 'hipo', 'refuerzos', 'pareja', 'patines', 'abuela'];
const valido = (x: unknown, min: number, max: number) =>
  typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
export function validarEntidades(
  entidades: Record<string, Capacidades>,
  cocodrilos: Partial<typeof import('../src/funcionalidades/cocodrilos/configuracion.json')>,
) {
  for (const [nombre, e] of Object.entries(entidades)) {
    if (
      !e ||
      (e.persecucion && !valido(e.persecucion.velocidad, 1, 1500)) ||
      (e.persecucion?.radioDeteccion !== undefined &&
        !valido(e.persecucion.radioDeteccion, 1, 2000)) ||
      (e.natacion !== undefined && !valido(e.natacion, 0.01, 5)) ||
      (e.captura !== undefined && e.captura !== 'carcel') ||
      (e.mordida && (!Number.isInteger(e.mordida.impactos) || !valido(e.mordida.impactos, 1, 100)))
    )
      throw Error('Entidad inválida ' + nombre);
  }
  if (
    typeof cocodrilos.activo !== 'boolean' ||
    !valido(cocodrilos.espera, 0.1, 60) ||
    !valido(cocodrilos.velocidad, 1, 1500) ||
    !valido(cocodrilos.caida, 0.1, 30) ||
    !valido(cocodrilos.alcance, 1, 200)
  )
    throw Error('Reglas de cocodrilos inválidas');
}
function validarCatalogo(salas: Salas) {
  validarEntidades(entidades, cocodrilos);
  for (const [clave, h] of Object.entries(habilidades)) {
    if (
      !h.nombre ||
      !h.efecto ||
      !/^#[a-f0-9]{6}$/i.test(h.color) ||
      (h.area !== undefined && !['onda', 'gigante'].includes(h.area)) ||
      (h.rebotes !== undefined && (!Number.isInteger(h.rebotes) || !valido(h.rebotes, 1, 20))) ||
      (h.angulos !== undefined &&
        (!Array.isArray(h.angulos) ||
          !valido(h.angulos.length, 1, 12) ||
          !h.angulos.every((a) => valido(a, -Math.PI, Math.PI)))) ||
      (['segundosHielo', 'segundosRecarga', 'segundosVuelo', 'factorVelocidad'] as const).some(
        (k) => h[k] !== undefined && !valido(h[k], 0.01, 20),
      )
    )
      throw Error('Habilidad inválida ' + clave);
  }
  for (const [tema, d] of Object.entries(destinos)) {
    if (
      !d.nombre ||
      !d.riesgos?.length ||
      d.riesgos.some(
        (r) => !['lluvia', 'ciclon', 'sismo', 'ovni'].includes(r) || (!d.aire && r !== 'sismo'),
      ) ||
      (d.aire && !d.carga?.length) ||
      (tema !== 'parque' && !d.piezas?.length)
    )
      throw Error('Destino inválido ' + tema);
  }
  const fijos = new Set(salas.map((n) => n.tema));
  if (
    salas.filter((n) => n.generador === 'sorteo').length >
    Object.keys(destinos).filter((k) => !fijos.has(k)).length
  )
    throw Error('Faltan destinos para el sorteo');
  for (const n of salas) {
    if (
      !['fijo', 'destino', 'sorteo'].includes(n.generador) ||
      (n.generador === 'fijo'
        ? !Number.isInteger(n.plano) || !valido(n.plano, 0, 4)
        : n.plano !== undefined) ||
      (n.generador === 'destino' ? !Object.hasOwn(destinos, n.tema ?? '') : n.tema !== undefined) ||
      !['impactos', 'jefes'].includes(n.objetivo) ||
      !Array.isArray(n.peligros) ||
      n.peligros.some((p) => !peligros.includes(p)) ||
      (n.objetivo === 'jefes' && !n.peligros.some((p) => ['refuerzos', 'pareja'].includes(p))) ||
      (n.intermedio !== undefined && !['pollo', 'lava', 'patata'].includes(n.intermedio))
    )
      throw Error('Composición inválida en ' + n.id);
  }
}

// [mínimo, máximo, admite fracciones]. Los límites del protocolo se expresan en ms.
type Limite = [number, number, boolean?];
type Ajustes = typeof ajustes;
const esquema: { [G in keyof Ajustes]: Record<keyof Ajustes[G], Limite> } = {
  balance: {
    velocidadJugadorPxS: [1, 1000],
    segundosCompetitivo: [10, 600],
    segundosReto: [1, 120],
    factorCooperativo: [1, 10],
  },
  participantes: {
    maximo: [2, 4],
    vidasIniciales: [1, 20],
    segundosRecuperacion: [1, 120],
    segundosEscudo: [0, 30, true],
  },
  combate: {
    velocidadNubePxS: [1, 1500],
    segundosRecarga: [0.05, 10, true],
    segundosAviso: [0.1, 10, true],
    segundosCaida: [0.1, 10, true],
    segundosSueno: [0.1, 30, true],
    segundosPoder: [1, 120],
  },
  clima: { velocidadVientoPxS: [1, 1500], segundosGiro: [1, 120] },
  puntuacion: {
    puntosImpacto: [1, 1000],
    factorDuelo: [1, 10],
    puntosCorazon: [1, 10000],
    segundosCorazon: [1, 120],
  },
  red: {
    estadoMs: [10, 250],
    limiteColaBytes: [1024, 1048576],
    movimientoMs: [10, 250],
    caducidadMovimientoMs: [50, 1000],
    compensacionMaximaMs: [0, 300],
  },
};

function comprobarClaves(
  datos: unknown,
  estructura: object,
  ruta: string,
): asserts datos is Record<string, unknown> {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw Error('Falta ' + ruta);
  for (const clave of Object.keys(datos))
    if (!Object.hasOwn(estructura, clave))
      throw Error('Parámetro desconocido ' + ruta + '.' + clave);
}
export function validarConfiguracion(datos: Ajustes, salas: Salas) {
  comprobarClaves(datos, esquema, 'juego');
  for (const [grupo, reglas] of Object.entries(esquema)) {
    const seccion: unknown = datos[grupo as keyof Ajustes];
    comprobarClaves(seccion, reglas, grupo);
    for (const [clave, [min, max, decimal]] of Object.entries(reglas)) {
      const valor = seccion[clave];
      if (
        typeof valor !== 'number' ||
        !Number.isFinite(valor) ||
        (!decimal && !Number.isInteger(valor)) ||
        valor < min ||
        valor > max
      )
        throw Error(
          grupo +
            '.' +
            clave +
            ' debe estar entre ' +
            min +
            ' y ' +
            max +
            (decimal ? '' : ' (entero)'),
        );
    }
  }
  if (datos.red.movimientoMs >= datos.red.caducidadMovimientoMs)
    throw Error('El movimiento caducaría antes del siguiente envío');
  // El desempate de récords reserva dos cifras para sala * 5 + perfil.
  if (!Array.isArray(salas) || !salas.length || salas.length > 19)
    throw Error('La campaña admite entre 1 y 19 niveles');
  const ids = new Set<string>();
  for (const n of salas) {
    if (!/^[a-z][a-z0-9]*$/.test(n.id ?? '') || ids.has(n.id))
      throw Error('Identificador inválido o repetido ' + n.id);
    ids.add(n.id);
    if (!Number.isInteger(n.meta) || n.meta < 1 || n.meta > 1000)
      throw Error('Meta inválida en ' + n.id);
  }
  validarCatalogo(salas);
}

export function completarAyuda(html: string, datos: Ajustes, salas: Salas) {
  const valores: Record<string, number> = {};
  for (const grupo of Object.values(datos)) Object.assign(valores, grupo);
  valores.puntosDuelo = datos.puntuacion.puntosImpacto * datos.puntuacion.factorDuelo;
  valores.amigos = datos.participantes.maximo - 1;
  valores.salas = salas.length;
  return html.replace(/{{(\w+)}}/g, (_, nombre: string) => {
    if (!Object.hasOwn(valores, nombre)) throw Error('Variable de ayuda desconocida ' + nombre);
    return String(valores[nombre]);
  });
}
