// El motor publica hechos síncronos. El navegador decide cómo representarlos.
import { sesion, interfazLocal, sonidoLocal, teclas } from './sesion.js';
import { preferencias } from './vestuario.js';
import { elemento } from '../base/pantalla.js';
import { orientar, puntero } from '../entrada/escritorio.js';
import { procesarDisparo } from '../entrada/tactil.js';
import { reproducirAviso, destellar } from '../vista/avisos.js';
import {
  tono,
  sonido,
  eructo,
  aplausos,
  pararSirena,
  sonarPelea,
  grunido,
  reaccion,
  cancelarVoz,
  sesionSonora,
} from '../audio/efectos.js';
import { reiniciarMusica, pararMusica } from '../audio/musica.js';
import { avisoRescate, sonidoComida, victoriaJefe } from '../audio/premios.js';

sesion.entrada = {
  orientar,
  procesarDisparo,
  preferencias,
  fiesta: () => (elemento('fiestero') as HTMLInputElement | null)?.value === 'si',
};

sesion.eventos.suscribir({
  limpiarEntrada: () => teclas.clear(),
  salaIniciada() {
    puntero.usar = false;
    interfazLocal.ultimoDestello = -10;
    interfazLocal.anunciado = '';
    cancelarVoz();
    sonidoLocal.ultimaVoz = -5;
    if (sonidoLocal.mudo) sesionSonora('auto');
  },
  alerta: reproducirAviso,
  reaccion,
  grunido,
  pelea: sonarPelea,
  jefeDerrotado: victoriaJefe,
  comida: () => sonidoComida(),
  llamar: () => tono([180, 120], 'square', 0.08, 0.16),
  salidaBano: () => tono([620, 190, 340, 90], 'sine', 0.19, 0.48),
  prepararOnda: () => tono([120, 260, 420], 'triangle', 0.15, 0.7),
  pum: () => sonido(false),
  avisoDoble: () => tono([160, 320, 180], 'triangle', 0.25, 0.6),
  avisoTaller: () => tono([190, 240, 190, 310], 'triangle', 0.2, 0.55),
  retirada: () => tono([600, 900, 1300], 'sine', 0.15, 0.27),
  destello: () => destellar(),
  finMusica: () => pararMusica(),
  avisoPeste: () => tono([150, 350, 80], 'triangle', 0.19, 0.42),
  resbalon: () => tono([420, 740, 185], 'sine', 0.1, 0.31),
  avisoEructo: () => tono([190, 340, 290], 'sine', 0.14, 0.23),
  eructo: () => eructo(),
  estrella: () => tono([550, 950, 390], 'triangle', 0.12, 0.18),
  rebote: () => tono([490, 790], 'triangle', 0.075, 0.11),
  derrota: () => tono([370, 294, 220, 165], 'triangle', 0.16, 0.72),
  cambioLava: () => tono([330, 440, 660], 'triangle', 0.15, 0.26),
  celebracion: () => aplausos(),
  captura: () => tono([400, 240, 155], 'triangle', 0.2, 0.45),
  acierto: () => sonido(true),
  cambioMusica: () => reiniciarMusica(),
  recogerCorazon: () => tono([520, 660, 880], 'sine', 0.22, 0.35),
  rescate: () => avisoRescate(),
  finSirena: () => pararSirena(),
});
