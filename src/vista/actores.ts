import type { Jugador, Vecino } from '../motor/entidades.ts';
/** Dibujo de jugadores, vecinos y jefes. Las posiciones interpoladas solo se usan aquí. */

import { sesion, partida, enlace } from '../interfaz/sesion.ts';
import { g, figuras } from '../base/pantalla.ts';
import { circulo, texto, barra, tinta, etiqueta } from './lienzo.ts';
import { Duracion, Premio } from '../base/recursos.ts';
import { dibujarAbuela } from './objetos.ts';
import { baliza } from './pista.ts';
import { vestir } from './disfraces.ts';
import { policia, equipo } from '../juego/equipo.ts';
import { reducido } from '../audio/efectos.ts';
import { visual } from '../red/latencia.ts';
import { puedeDonar } from '../juego/vidas.ts';
export function personaje(
  tipo: number,
  X: number,
  Y: number,
  dir: number,
  d = 0,
  avatarDuracion = 0,
  quieto = false,
) {
  const animal = tipo >= 3;
  const paso = quieto ? 0 : Math.sin(partida.tiempo * 13 + tipo);
  const h = animal ? 39 : 58;
  g.save();
  g.translate(X, Y);
  g.scale(1, 0.19);
  circulo(0, 0, d ? 53 : 38, '#40203c44');
  g.scale(1, 1 / 0.19);
  g.scale(dir, 1);
  if (d) {
    const k = Math.min(1, d * 4, ((avatarDuracion || Duracion) - d) * 6);
    g.translate(0, -h + (h - 32) * k);
    g.rotate((-k * Math.PI) / 2);
    g.translate(0, h);
  } else {
    g.translate(0, -Math.abs(paso) * 4);
  }
  g.drawImage(figuras[tipo + 1][d ? 2 : paso > 0 ? 1 : 0], -55, -138, 110, 140);
  g.restore();
  if (d) {
    for (let i = 0; i < 3; i++) {
      let a = partida.tiempo * 4 + i * 2.094;
      texto('★', X + 42 * Math.cos(a), Y - 84 + 10 * Math.sin(a), 25, '#ffdf27', 4);
    }
    if (!avatarDuracion && tipo !== -1 && Duracion - d < 0.85) {
      texto('+' + Premio, X, Y - 110 - (Duracion - d) * 46, 29, '#dcff55', 6);
    }
  }
}

function gorra() {
  barra(-19, -38, 38, 13, '#204a98');
  barra(-22, -28, 44, 6, tinta);
  texto('★', 0, -32, 14, '#ffdf4c');
}

export function dibujarJefe(jefe: Vecino) {
  g.scale(0.9, 0.9);
  if (jefe.abuela) {
    dibujarAbuela(jefe);
    return;
  }
  if (jefe.agente) {
    g.scale(0.65, 0.65);
    personaje(0, 0, 30, jefe.dir);
    g.scale(1 / 0.65, 1 / 0.65);
    gorra();
    baliza(jefe);
  } else {
    calabu(jefe);
  }
}

export function avatar(
  p: Pick<Jugador, 'perfil' | 'dir' | 'd' | 'traje' | 'duracion'> &
    Partial<Pick<Jugador, 'escudo'>>,
  podio = false,
) {
  if (!podio && p.escudo) {
    circulo(0, -9, 35, '#58eaffaa', 3);
  }
  if (!podio) circulo(0, 0, 22, p === partida.heroe ? '#ffe156' : '#74edfa', 3);
  g.save();
  g.scale(0.585, 0.585);
  personaje(
    [-1, 1, 0, 2, 0][p.perfil],
    0,
    31,
    podio ? 1 : p.dir,
    podio ? 0 : p.d,
    p.duracion || Duracion,
    podio,
  );
  g.restore();
  vestir(p);
  if (policia(p)) {
    gorra();
  } else {
    texto('★', 0, 8, 13, '#ffde30', 2);
  }
}

export function mostrarJugadores() {
  for (const p of equipo(sesion)) {
    const color = p === partida.heroe ? '#ffe35b' : '#94faff';
    if (p.aparicion) {
      const { x, y, inicio } = p.aparicion;
      const edad = partida.tiempo - inicio;
      if (edad >= 0 && edad < 0.8) {
        g.save();
        if (edad < 0.46 && !reducido?.matches) {
          for (const [a, b] of [
            [0, y],
            [1560, y],
            [x, 90],
            [x, 915],
          ]) {
            for (let i = 5; i >= 0; i--) {
              const k = Math.min(1, 1 - edad / 0.46 + i * 0.018);
              g.globalAlpha = 1 - i * 0.16;
              circulo(x + (a - x) * k, y + (b - y) * k, 10 - i, color, 2);
            }
          }
        } else {
          g.globalAlpha = Math.min(1, (0.8 - edad) * 3);
          const radio = reducido?.matches ? 45 : 35 + (edad - 0.46) * 125;
          g.lineWidth = 6;
          g.strokeStyle = color;
          g.beginPath();
          g.arc(x, y, radio, 0, Math.PI * 2);
          g.stroke();
          if (!reducido?.matches) {
            texto('✦', x, y, 105, '#fff8b0', 3);
          }
        }
        g.restore();
      }
    }
    const pos = visual(p);
    if (p.nombre) {
      texto(
        p.nombre + (enlace.codigo ? '  ♥' + p.vidas : ''),
        Math.max(112, Math.min(1448, pos.x)),
        Math.min(903, pos.y + 39),
        18,
        color,
        5,
      );
    }
    const aviso = !p.recuperando && p.donacion && partida.tiempo - p.donacion.inicio < 1.4;
    const x = Math.max(175, Math.min(1385, pos.x));
    const y = Math.max(142, pos.y - 72);
    if (aviso && p.donacion) {
      const gana = p.donacion.deltaVida > 0;
      etiqueta(
        gana ? '♥ +1  ¡Salvado!' : '♥ −1  ¡Vida cedida!',
        x,
        gana ? y : Math.min(882, pos.y + 79),
        190,
        gana ? '#c0fc77' : '#ffb6cc',
      );
    } else if (p.recuperando) {
      const donar = puedeDonar(partida.heroe, p);
      const accion = 'Toca para donar ♥';
      etiqueta(
        (donar ? accion + '   ' : '') + Math.ceil(p.d) + ' s',
        x,
        y,
        donar ? 300 : 80,
        '#ffb6cc',
      );
    }
  }
}

function calabu(p: Vecino) {
  // Colores directos para evitar un filtro de lienzo por cada forma del jefe.
  const rosa = p.lanza;
  g.translate(p.entrada * 105, 0);
  const paso = reducido?.matches ? 0 : Math.sin(partida.tiempo * 14) * 3;
  circulo(0, 14, 21, '#45265e55');
  for (const i of [-1, 1]) {
    barra(i * 10 - 8, 11 + i * paso, 16, 11, tinta);
    g.save();
    g.translate(i * 23, 4);
    g.rotate(i * (0.85 + paso * 0.06));
    barra(-6, -28, 12, 25, tinta);
    barra(-4, -26, 8, 22, '#83eff7');
    barra(-10, -9, 20, 7, '#ffeb4b');
    barra(-4, -2, 8, 14, rosa ? '#f7aa43' : '#ec58a0');
    circulo(0, 4, 6, rosa ? '#4269d3' : '#783fb1', 2);
    g.restore();
  }
  barra(-19, -13, 38, 30, tinta);
  barra(-16, -12, 32, 26, rosa ? '#3068b8' : '#934ce3');
  texto('★', 0, 7, 14, '#fff16d');
  g.translate(0, -22 - Math.abs(paso));
  barra(-4, -30, 9, 15, rosa ? '#399abb' : '#33853d');
  for (const i of [-1, 1, 0]) {
    circulo(12 * i, 0, 17, rosa ? '#e03586' : '#ff892b', 3);
  }
  circulo(0, 0, 17, rosa ? '#ff70ae' : '#ffa233');
  for (const i of [-1, 1]) {
    circulo(i * 11, -1, 6, tinta);
    circulo(i * 11 - 1, -3, 2, 'white');
    g.save();
    g.translate(i * 12, -11);
    g.rotate(-i * 0.38);
    barra(-11, -4, 22, 8, tinta);
    barra(-10, -3, 20, 6, rosa ? '#83f4f3' : '#96ed43');
    g.restore();
  }
  barra(-8, 7, 16, 8, tinta);
  barra(-4, 7, 5, 4, 'white');
}
// La sala se reinicia desde su puntuación de entrada.
