import type { SesionJuego } from '../motor/sesion.ts';
import type { Notificaciones } from '../motor/eventos.ts';
export const versionSucesos = 1;
type Simple =
  | 'comida'
  | 'rescate'
  | 'celebracion'
  | 'acierto'
  | 'recogerCorazon'
  | 'avisoPeste'
  | 'eructo'
  | 'avisoEructo'
  | 'resbalon'
  | 'captura'
  | 'estrella';
type Hecho =
  | { tipo: Simple }
  | { tipo: 'alerta' | 'reaccion' | 'grunido'; actor?: number; indice?: number }
  | { tipo: 'pelea'; sonido: Notificaciones['pelea'][0] }
  | { tipo: 'jefeDerrotado'; explosion: Notificaciones['jefeDerrotado'][0] };
export type Suceso = Hecho & { id: number; sala: number; tiempo: number };
export function observar(s: SesionJuego, entregar: (e: Suceso) => void) {
  let id = 0;
  const enviar = (hecho: Hecho) =>
    entregar({ ...hecho, id: ++id, sala: s.partida.sala, tiempo: s.partida.tiempo });
  return s.eventos.suscribir({
    alerta: (p) => enviar({ tipo: 'alerta', actor: p.idEntidad }),
    reaccion: (p, indice) => enviar({ tipo: 'reaccion', actor: p.idEntidad, indice }),
    grunido: (p) => enviar({ tipo: 'grunido', actor: p.idEntidad }),
    pelea: (sonido) => enviar({ tipo: 'pelea', sonido }),
    jefeDerrotado: (explosion) => enviar({ tipo: 'jefeDerrotado', explosion }),
    comida: () => enviar({ tipo: 'comida' }),
    rescate: () => enviar({ tipo: 'rescate' }),
    celebracion: () => enviar({ tipo: 'celebracion' }),
    acierto: () => enviar({ tipo: 'acierto' }),
    recogerCorazon: () => enviar({ tipo: 'recogerCorazon' }),
    avisoPeste: () => enviar({ tipo: 'avisoPeste' }),
    eructo: () => enviar({ tipo: 'eructo' }),
    avisoEructo: () => enviar({ tipo: 'avisoEructo' }),
    resbalon: () => enviar({ tipo: 'resbalon' }),
    captura: () => enviar({ tipo: 'captura' }),
    estrella: () => enviar({ tipo: 'estrella' }),
  });
}
// El transporte garantiza orden. Se descartan avisos obsoletos al recuperar la conexión.
export class ReceptorSucesos {
  ultimo = 0;
  recibir(s: SesionJuego, lote: Suceso[]) {
    if (!Array.isArray(lote)) return;
    for (const e of lote.slice(-32)) {
      if (!e || !Number.isSafeInteger(e.id) || e.id <= this.ultimo) continue;
      this.ultimo = e.id;
      if (e.sala !== s.partida.sala || Math.abs(s.partida.tiempo - e.tiempo) > 1) continue;
      switch (e.tipo) {
        case 'reaccion':
        case 'grunido':
        case 'alerta': {
          const p = s.vecinos.find((v) => v.idEntidad === e.actor);
          if (!p) break;
          if (e.tipo === 'reaccion') s.eventos.emitir(e.tipo, p, e.indice ?? 0);
          else s.eventos.emitir(e.tipo, p);
          break;
        }
        case 'pelea':
          s.eventos.emitir('pelea', e.sonido);
          break;
        case 'jefeDerrotado':
          if (e.explosion) s.eventos.emitir('jefeDerrotado', e.explosion);
          break;
        case 'comida':
        case 'rescate':
        case 'celebracion':
        case 'acierto':
        case 'recogerCorazon':
        case 'avisoPeste':
        case 'eructo':
        case 'avisoEructo':
        case 'resbalon':
        case 'captura':
        case 'estrella':
          s.eventos.emitir(e.tipo);
          break;
      }
    }
  }
}
