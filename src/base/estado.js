/** Estado de la sesión local. Se preservan las claves del protocolo al serializar. */
import { datos } from './parametros.js';

/** Reloj en segundos y progreso. El modo distingue inicio, juego, puerta, mini y los resultados. */
export class EstadoPartida {
  tiempo = 0;
  puntos = 0;
  recarga = 0;
  sala = 0;
  impactos = 0;
  caidas = 0;
  modo = 'juego';
  inicioConfeti = -10;
  competitivo = false;
  restante = 0;
  baseSala = 0;
  inicioResumen = 0;
  aventura = {};
  heroe = {
    x: 245,
    y: 499,
    dir: 1,
    d: 0,
    escudo: 0,
  };
  jugadorOriginal = null;
  perfil = 0;
  jugador = '';
}

/** Geometría del mundo activo. Las imágenes en caché solo existen en el cliente. */
export class EstadoTerreno {
  muebles = datos.muebles.map((rectangulo) => rectangulo.slice());
  ventiladores = [];
  mundo = null;
  plano = null;
  clima = null;
  cocodrilos = [];
  itinerario = [];
  fondoFeria = null;
  decorado = null;
  fondoLago = undefined;
  proximaAgua = 0;
  sonabaAgua = false;
}

/** Peligros y avisos activos en la sala. El anfitrión controla sus plazos. */
export class EstadoRiesgos {
  charco = null;
  proximoCharco = Infinity;
  jefe = null;
  personas = 0;
  pendientes = 0;
  anuncio = 0;
  rastro = null;
  patin = null;
  siguienteRastro = Infinity;
  hipo = null;
  proximoHipo = Infinity;
  turno = 0;
  ola = 0;
  proximaPatrulla = undefined;
  proximoTiro = undefined;
  proximaPelea = undefined;
}

/** Conexión PeerJS y cola local de movimientos aún no confirmados. */
export class EstadoEnlace {
  codigo = '';
  invitado = false;
  peer = null;
  canal = null;
  ultimoEnvio = 0;
  ultimoEstado = 0;
  baseRecibida = null;
  secuencia = 0;
  movimientos = [];
  andando = false;
  mostrarRed = false;
}

/** Sesión Web Audio del dispositivo. No forma parte de las instantáneas de red. */
export class EstadoSonidoLocal {
  mudo = false;
  contexto = undefined;
  bus = undefined;
  ultimoPedo = -1;
  ultimaVoz = -5;
  fraseActiva = null;
  limiteVoz = 0;
  relojAudio = 0;
  marcaAudio = 0;
  ultimoReinicio = -Infinity;
  avisoAudio = 0;
  proximoIntento = 0;
  variante = 0;
  conMusica = true;
  pista = null;
  nota = 0;
  proxima = 0;
  pasoJefe = 0;
  canalSirena = null;
  siguienteSirena = 0;
  objetivoSirena = null;
}

/** Dirección normalizada, respuesta al acertijo y preferencias de asistencia. */
export class EstadoControlesLocales {
  direccionX = 0;
  direccionY = -1;
  respuesta = '';
  errorReto = '';
  asistencia = true;
}

/** Coleccionables y efectos con una vida limitada en segundos. */
export class EstadoPremios {
  explosiones = [];
  secuenciaJefe = 0;
  corazones = [];
  estallidos = [];
  ultimoPop = -1;
  botines = [];
  idComida = 0;
  saldo = 0;
  contado = 0;
}

/** Avisos que ya se mostraron en esta pantalla y estado de la tabla remota. */
export class EstadoInterfazLocal {
  anunciado = '';
  servidorListo = false;
  ultimoDestello = -10;
}
