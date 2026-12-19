// Cada sesión entrega notificaciones en orden. La física no espera a la interfaz.
type Actor = { tipo: number; idEntidad?: number };
export interface Notificaciones {
  salaIniciada: [];
  limpiarEntrada: [];
  alerta: [Actor];
  reaccion: [Actor, number];
  grunido: [Actor];
  pelea: ['gatos' | 'perros' | 'mixta'];
  jefeDerrotado: [
    { id: number; x: number; y: number; inicio: number; rosa: boolean; agente: boolean },
  ];
  comida: [];
  llamar: [];
  salidaBano: [];
  prepararOnda: [];
  pum: [];
  avisoDoble: [];
  avisoTaller: [];
  retirada: [];
  destello: [];
  finMusica: [];
  avisoPeste: [];
  resbalon: [];
  avisoEructo: [];
  eructo: [];
  estrella: [];
  rebote: [];
  derrota: [];
  cambioLava: [];
  celebracion: [];
  captura: [];
  acierto: [];
  cambioMusica: [];
  recogerCorazon: [];
  rescate: [];
  finSirena: [];
}
type Receptores = { [K in keyof Notificaciones]?: (...argumentos: Notificaciones[K]) => void };

export class Eventos {
  private readonly receptores = new Set<Receptores>();
  suscribir(receptor: Receptores) {
    this.receptores.add(receptor);
    return () => this.receptores.delete(receptor);
  }
  emitir<K extends keyof Notificaciones>(tipo: K, ...argumentos: Notificaciones[K]) {
    for (const receptor of this.receptores) receptor[tipo]?.(...argumentos);
  }
}
