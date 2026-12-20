declare module '*.mp3' {
  const ruta: string;
  export default ruta;
}
declare module '*.wav' {
  const ruta: string;
  export default ruta;
}
declare module '*.png' {
  const ruta: string;
  export default ruta;
}

interface Window {
  webkitAudioContext?: typeof AudioContext;
  Peer?: typeof Peer;
}
interface Navigator {
  standalone?: boolean;
  audioSession?: { type: string };
}
interface MouseEvent {
  readonly sourceCapabilities?: { firesTouchEvents: boolean } | null;
}
declare class Peer {
  constructor(id: string | undefined, opciones: { secure: boolean });
  readonly open: boolean;
  destroy(): void;
  on(evento: 'error', accion: (error: { type: string }) => void): void;
  on(evento: 'connection', accion: (canal: import('./red/webrtc.ts').ConexionPeer) => void): void;
  on(evento: 'open', accion: () => void): void;
  connect(
    id: string,
    opciones: { serialization: 'json'; reliable: boolean },
  ): import('./red/webrtc.ts').ConexionPeer;
}
