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

/** Avisos que ya se mostraron en esta pantalla y estado de la tabla remota. */
export class EstadoInterfazLocal {
  anunciado = '';
  servidorListo = false;
  ultimoDestello = -10;
}
