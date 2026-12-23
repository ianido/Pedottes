/** PD1. Índices estables en ambos extremos. Cambiar el orden exige otra versión.
 * Las etiquetas del diccionario también representan valores como el grupo de una fila.
 */
const palabras =
  `x y u v t d idEntidad numero tipo jugadores vecinos nubes ventiladores delta filas estado
aplicado sucesos versionSucesos mov seq tiro tocar especial resultado ping pong sala tiempo
restante modo juego puerta mini resumen inicioResumen impactos puntos caidas competitivo fiesta
personas pendientes anuncio ola aventura wc cofre fin fiestero proximo abuela evento proximoHipo
esparcir estallidos explosiones corazones botines plano intocableDesde viento vida autor
vientoUsado turno traje vertical aciertos escudo preguntas capturas rescates aciertoPrevio
perros ficha tiros gente gatos angulo inicio recuperando tantosMini cofreListo poder aparicion
bono causante mordisco superFin duracion proximoRayo proximoGiro dir tantos objetivo nombre
perfil alerta mision atrapados sacudidas direccion aviso nado entrada vidas rebotes arranque
quitados carga racha mordida hecha curso patin volando crecida brillo vence reto fuerza lanzar
enojo hielo pelea clima reloj mitad ciclo caza donacion mira esperaJabon deltaVida foco rayo
rival id cocodrilos recarga sale activo abducido grupo largo chancleta charco rastro actor giro
hipo indice jefe radio acerto semilla lanza proxima cae aerosol cayo tema agente rosa intruso
explosion previo op error codigo llave alta crear unir volver salir duelo estrella cambio titulo
correcta suma opciones portador pase ganadores ultimoCentro accion rol patines efecto refresco
modificadores sonoro`.split(/\s+/);
const version = 0xd1;
const primero = 42;
const codigos = new Map(palabras.map((p, i) => [p, i + primero]));
if (palabras.length + primero > 256 || codigos.size !== palabras.length)
  throw Error('Diccionario PD1 incorrecto');
const utf8 = new TextEncoder();
const texto = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const maximo = 512 * 1024;
const invalido = () => new RangeError('Paquete PD1 inválido');
const nulo = 0,
  no = 1,
  si = 2,
  real = 3,
  entero = 4,
  milesimas = 5,
  cadena = 6,
  lista = 7,
  objeto = 8;
const corta = 9; // enteros de -1 a 31

export function empaquetar(m: unknown) {
  return codificar(m);
}

function codificar(m: unknown, prefijo?: Uint8Array) {
  // Un prefijo PD1 es un objeto ya codificado, sin el terminador. La copia
  // pertenece al envío: ws puede retenerla después de volver de send().
  let bytes = new Uint8Array(prefijo ? Math.min(maximo, prefijo.length + 32) : 256),
    pos = 0;
  function reservar(n: number) {
    if (pos + n > maximo) throw invalido();
    if (pos + n <= bytes.length) return;
    const otro = new Uint8Array(Math.min(maximo, Math.max(bytes.length * 2, pos + n)));
    otro.set(bytes);
    bytes = otro;
  }
  function byte(n: number) {
    reservar(1);
    bytes[pos++] = n;
  }
  function natural(n: number) {
    while (n >= 128) {
      byte((n & 127) | 128);
      n >>>= 7;
    }
    byte(n);
  }
  function escribirTexto(s: string) {
    const codigo = codigos.get(s);
    if (codigo !== undefined) {
      byte(codigo);
      return;
    }
    const b = utf8.encode(s);
    byte(cadena);
    natural(b.length);
    reservar(b.length);
    bytes.set(b, pos);
    pos += b.length;
  }
  function escribir(v: unknown, nivel: number) {
    if (nivel > 32) throw invalido();
    if (v == null) return byte(nulo);
    if (typeof v === 'boolean') return byte(v ? si : no);
    if (typeof v === 'string') return escribirTexto(v);
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return byte(nulo);
      if (Number.isInteger(v) && v >= -1 && v <= 31) return byte(corta + v + 1);
      // Usar punto fijo solo si la conversión de ida y vuelta es exacta.
      const integral = Number.isInteger(v);
      const n = integral ? v : Math.round(v * 1000);
      if (n >= -2147483648 && n <= 2147483647 && (integral || n / 1000 === v)) {
        byte(integral ? entero : milesimas);
        natural(((n << 1) ^ (n >> 31)) >>> 0);
        return;
      }
      byte(real);
      reservar(8);
      new DataView(bytes.buffer).setFloat64(pos, v, true);
      pos += 8;
      return;
    }
    if (Array.isArray(v)) {
      byte(lista);
      natural(v.length);
      for (const item of v) escribir(item, nivel + 1);
      return;
    }
    if (typeof v !== 'object') throw invalido();
    byte(objeto);
    campos(v, nivel);
    byte(nulo);
  }
  function campos(v: object, nivel: number) {
    for (const k in v) {
      if (!Object.hasOwn(v, k)) continue;
      const dato = (v as Record<string, unknown>)[k];
      if (dato === undefined) continue;
      escribirTexto(k);
      escribir(dato, nivel + 1);
    }
  }
  if (prefijo) {
    if (
      prefijo[0] !== version ||
      prefijo[1] !== objeto ||
      !m ||
      typeof m !== 'object' ||
      Array.isArray(m)
    )
      throw invalido();
    bytes.set(prefijo);
    pos = prefijo.length;
    campos(m, 0);
    byte(nulo);
  } else {
    byte(version);
    escribir(m, 0);
  }
  return bytes.subarray(0, pos);
}

// Cada publicación crea un objeto común inmutable por base. Las claves
// personales no forman parte de esa caché. No se conserva un historial.
const prefijos = new WeakMap<object, Uint8Array>();
export function empaquetarEstado(comun: object, personal: object) {
  let prefijo = prefijos.get(comun);
  if (!prefijo) {
    prefijo = empaquetar(comun).subarray(0, -1);
    prefijos.set(comun, prefijo);
  }
  return codificar(personal, prefijo);
}

/** No reserva a partir de longitudes sin comprobar. Los comandos entrantes
 * tienen además el límite de 1024 bytes del servidor WebSocket. */
export function desempaquetar(bytes: Uint8Array): unknown {
  if (bytes.length > maximo) throw invalido();
  let pos = 0;
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  function byte() {
    if (pos >= bytes.length) throw invalido();
    return bytes[pos++];
  }
  function natural() {
    let n = 0;
    for (let shift = 0; shift <= 28; shift += 7) {
      const b = byte();
      if (shift === 28 && b > 15) throw invalido();
      n |= (b & 127) << shift;
      if (b < 128) return n >>> 0;
    }
    throw invalido();
  }
  function leerTexto(tag: number) {
    if (tag >= primero && tag < primero + palabras.length) return palabras[tag - primero];
    if (tag !== cadena) throw invalido();
    const n = natural();
    if (n > bytes.length - pos) throw invalido();
    pos += n;
    return texto.decode(bytes.subarray(pos - n, pos));
  }
  function leer(nivel: number): unknown {
    if (nivel > 32) throw invalido();
    const tag = byte();
    if (tag >= primero || tag === cadena) return leerTexto(tag);
    if (tag >= corta) return tag - corta - 1;
    if (tag === nulo) return null;
    if (tag === si || tag === no) return tag === si;
    if (tag === real) {
      const n = vista.getFloat64(pos, true);
      pos += 8;
      if (!Number.isFinite(n)) throw invalido();
      return n;
    }
    if (tag === entero || tag === milesimas) {
      const u = natural(),
        n = (u >>> 1) ^ -(u & 1);
      return tag === entero ? n : n / 1000;
    }
    if (tag === lista) {
      const n = natural();
      if (n > bytes.length - pos) throw invalido();
      const a: unknown[] = [];
      for (let i = 0; i < n; i++) a.push(leer(nivel + 1));
      return a;
    }
    if (tag !== objeto) throw invalido();
    const o: Record<string, unknown> = {};
    for (let k = byte(); k !== nulo; k = byte()) {
      const clave = leerTexto(k);
      if (
        clave === '__proto__' ||
        clave === 'prototype' ||
        clave === 'constructor' ||
        Object.hasOwn(o, clave)
      )
        throw invalido();
      o[clave] = leer(nivel + 1);
    }
    return o;
  }
  if (byte() !== version) throw invalido();
  const m = leer(0);
  if (pos !== bytes.length) throw invalido();
  return m;
}
