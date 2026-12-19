/** Sesión Web Audio del dispositivo. No forma parte de las instantáneas de red. */
export class EstadoSonidoLocal {
  mudo = false;
  contexto: AudioContext | null | undefined;
  bus: GainNode | null | undefined;
  ultimoPedo = -1;
  ultimaVoz = -5;
  fraseActiva: SpeechSynthesisUtterance | null = null;
  limiteVoz = 0;
  relojAudio = 0;
  marcaAudio = 0;
  ultimoReinicio = -Infinity;
  avisoAudio = 0;
  proximoIntento = 0;
  variante = 0;
  conMusica = true;
  pista: (GainNode & { peligro?: boolean; portada?: boolean; volumen?: number }) | null = null;
  nota = 0;
  proxima = 0;
  pasoJefe = 0;
  canalSirena: GainNode | null = null;
  siguienteSirena = 0;
  objetivoSirena: number | null = null;
}

/** Avisos que ya se mostraron en esta pantalla y estado de la tabla remota. */
export class EstadoInterfazLocal {
  anunciado = '';
  servidorListo = false;
  ultimoDestello = -10;
}
