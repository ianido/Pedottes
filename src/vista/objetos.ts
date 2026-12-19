import type { Vecino, Nube } from '../motor/entidades.ts';
/** Representación de comidas, efectos y elementos interactivos. */

import { g } from '../base/pantalla.ts';
import { circulo, tinta, barra, texto, etiqueta } from './lienzo.ts';
import { comidas, poderDe } from '../juego/botines.ts';
import { sesion, partida, premios, interfazLocal } from '../interfaz/sesion.ts';
import { reducido, reaccion } from '../audio/efectos.ts';
import { equipo, policia } from '../juego/equipo.ts';
import { visual } from '../red/latencia.ts';
import { datos } from '../base/recursos.ts';
import { activo, eventos, tareas } from '../juego/eventos.ts';
import { tactil } from '../base/pantalla.ts';
import { distancia } from '../mundo/colisiones.ts';
function insignia(tipo: string, x: number, y: number, escala: number) {
  g.save();
  g.translate(x, y);
  g.scale(escala, escala);
  circulo(0, 0, 28, comidas[tipo].color, 3);
  circulo(0, 0, 23, '#fff6da');
  function ovalo(x: number, y: number, w: number, h: number, angulo: number, color: string) {
    g.beginPath();
    g.ellipse(x, y, w, h, angulo, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = tinta;
    g.stroke();
  }
  if (tipo === 'chile') {
    ovalo(1, 2, 17, 7, -0.72, '#ff3939');
    ovalo(11, -11, 7, 4, 0.6, '#68c654');
    barra(-5, 1, 6, 3, '#ffcf81');
  } else if (tipo === 'frijoles') {
    for (const [a, b, r] of [
      [-7, -6, -0.4],
      [7, -4, 0.7],
      [0, 9, 1.4],
    ]) {
      ovalo(a, b, 6, 9, r, '#ae403d');
      circulo(a - 2, b - 2, 2, '#ffb783');
    }
  } else if (tipo === 'refresco') {
    barra(2, -19, 4, 14, tinta);
    barra(2, -19, 12, 4, tinta);
    barra(-12, -10, 24, 28, tinta, 5);
    barra(-10, -8, 20, 24, '#fe5858', 4);
    barra(-14, -11, 28, 5, tinta);
    texto('★', 0, 5, 15, '#ffec67');
  } else if (tipo === 'brocoli') {
    barra(-5, -3, 10, 21, '#58b841', 4);
    for (const [a, b] of [
      [-9, -3],
      [9, -3],
      [0, -10],
    ]) {
      circulo(a, b, 9, '#4ec655', 2);
    }
  } else if (tipo === 'helado') {
    g.beginPath();
    g.moveTo(-11, 0);
    g.lineTo(0, 20);
    g.lineTo(11, 0);
    g.closePath();
    g.fillStyle = '#ffba55';
    g.fill();
    g.strokeStyle = tinta;
    g.lineWidth = 2;
    g.stroke();
    circulo(0, -6, 12, '#ff9dcc', 2);
    circulo(1, -17, 4, '#fa4343', 2);
  } else {
    barra(-3, -18, 6, 13, '#689a51');
    for (const i of [-1, 1, 0]) {
      ovalo(i * 8, 4, 8, i ? 10 : 14, -i * 0.45, i ? '#d7bbf8' : 'white');
    }
  }
  g.restore();
}

export function dibujarComidas() {
  if (partida.modo !== 'juego' && partida.modo !== 'puerta') {
    return;
  }
  for (const c of premios.botines) {
    const y =
      c.y -
      (reducido?.matches
        ? 0
        : 4 * Math.sin(5 * partida.tiempo) +
          30 * Math.sin(Math.PI * Math.min(1, (partida.tiempo - c.inicio) * 2)));
    insignia(c.tipo, c.x, y, 1);
    etiqueta(
      comidas[c.tipo].nombre,
      Math.max(95, Math.min(1465, c.x)),
      y < 160 ? y + 48 : y - 47,
      114,
      '#fff398',
    );
  }
  for (const p of equipo(sesion)) {
    const tipo = poderDe(sesion, p);
    if (!tipo || !p.poder) {
      continue;
    }
    const pos = visual(p);
    const x = pos.x > 1470 ? pos.x - 41 : pos.x + 41;
    insignia(tipo, x, pos.y - 32, 0.61);
    texto(Math.ceil(p.poder.fin - partida.tiempo), x, pos.y - 7, 16, '#fff47f', 4);
  }
}

export function indicadorPoder() {
  const poder = partida.heroe.poder;
  if (!poder) return;
  const tipo = poder.tipo;
  insignia(tipo, 1105, 956, 0.8);
  texto(
    comidas[tipo].efecto + '  •  ' + Math.ceil(poder.fin - partida.tiempo) + ' s',
    1263,
    946,
    19,
    comidas[tipo].color,
  );
  barra(1140, 967, 245, 9, '#67517a');
  barra(
    1140,
    967,
    (245 * (poder.fin - partida.tiempo)) / datos.DuracionPoder,
    9,
    comidas[tipo].color,
  );
}

export function dibujarOnda(n: Nube) {
  g.save();
  g.globalAlpha = Math.min(1, n.vida * 5);
  g.beginPath();
  g.arc(n.x, n.y, n.radio ?? 0, 0, 2 * Math.PI);
  g.strokeStyle = '#ffcf3f';
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = '#ffce382b';
  g.fill();
  texto(n.estrella ? '★' : '¡BURP!', n.x, n.y, 25, '#fff39a', 5);
  g.restore();
}

export function dibujarAbuela(p: Vecino) {
  if ((p.aerosol ?? 0) > partida.tiempo) {
    circulo(0, -14, 46, '#88eaffad', 3);
  }
  barra(-23, -7, 46, 32, '#69296f');
  barra(-20, -6, 40, 28, '#ea6aa7');
  for (const x of [-10, 0, 10]) {
    circulo(x, 12, 3, '#fff0b5');
  }
  g.save();
  g.rotate(-0.29);
  barra(25, -47, 6, 61, '#734330');
  barra(18, 7, 21, 18, '#f8aa45');
  g.restore();
  circulo(0, -20, 23, '#ffbd90', 3);
  for (let i = 0; i <= 6; i++) {
    circulo(23 * Math.cos(i * 0.52), -23 - 20 * Math.sin(i * 0.52), 10, '#f8f6ff', 2);
  }
  for (const x of [-11, 11]) {
    circulo(x, -21, 8, '#e5ffff', 2);
    circulo(x + 2 * p.dir, -21, 3, tinta);
  }
  barra(-5, -10, 10, 4, tinta);
  if (p.entrada > 0) {
    texto('!', 0, -68, 39, '#ff7587', 4);
  }
}

export function decorarExtra() {
  if (partida.modo !== 'juego' || !partida.aventura.wc) {
    return;
  }
  const w = partida.aventura.wc;
  const c = partida.aventura.cofre;
  barra(w.x - 32, w.y - 33, 64, 67, tinta, 12);
  barra(w.x - 28, w.y - 29, 56, 59, '#55d3db');
  barra(w.x - 21, w.y - 21, 42, 44, '#fff3d4');
  texto('WC', w.x, w.y, 21, tinta);
  if (c && !partida.heroe.cofreListo) {
    barra(c.x - 30, c.y - 22, 60, 46, tinta, 12);
    barra(c.x - 26, c.y - 18, 52, 38, '#c36642');
    barra(c.x - 26, c.y - 3, 52, 7, '#ffd54a');
    circulo(c.x, c.y, 14, '#ffda4e', 3);
    texto('?', c.x, c.y, 19, tinta);
  }
}

export function avisosExtra() {
  if (partida.modo !== 'juego' || !partida.aventura.wc) {
    return;
  }
  if (activo(sesion, 0)) {
    g.save();
    g.fillStyle = '#120e32b5';
    g.beginPath();
    g.rect(30, 110, 1500, 790);
    g.moveTo(partida.heroe.x + 195, partida.heroe.y);
    g.arc(partida.heroe.x, partida.heroe.y, 195, 0, Math.PI * 2);
    g.fill('evenodd');
    g.restore();
  }
  const { wc, cofre, evento } = partida.aventura;
  if (
    (evento != null && activo(sesion, evento)) ||
    (partida.aventura.aviso ?? 0) > partida.tiempo
  ) {
    const s =
      (partida.aventura.aviso ?? 0) > partida.tiempo
        ? '¡La abuela se quitó la chancleta!'
        : eventos[evento ?? 0];
    if (interfazLocal.anunciado !== s) {
      interfazLocal.anunciado = s;
      reaccion(
        {
          tipo: 0,
        },
        1,
        s,
      );
    }
    etiqueta(s, 780, 132, 410, '#ffcf5e');
  } else {
    interfazLocal.anunciado = '';
  }
  const dentro = equipo(sesion).find((q) => q.wc);
  const uso = tactil ? '' : 'E • ';
  if (dentro || distancia(partida.heroe, wc) < 75) {
    etiqueta(
      (partida.aventura.golpe ?? 0) > partida.tiempo
        ? '¡Toc, toc!'
        : partida.heroe.wc
          ? uso + 'Salir ' + Math.ceil(partida.heroe.wc - partida.tiempo) + ' s'
          : dentro
            ? uso + 'Llamar'
            : uso + 'Baño',
      wc.x,
      wc.y - 58,
      147,
      '#99faff',
    );
  }
  if (cofre && !partida.heroe.cofreListo && distancia(partida.heroe, cofre) < 75) {
    etiqueta(uso + 'Pregunta', cofre.x, cofre.y - 50, 148, '#ffdd60');
  }
  for (const p of equipo(sesion)) {
    if (p.superFin) {
      const radio = 42 + Math.max(0, 2 - p.superFin + partida.tiempo) * 14;
      g.beginPath();
      g.arc(p.x, p.y, radio, 0, Math.PI * 2);
      g.strokeStyle = '#ffd230';
      g.lineWidth = 6;
      g.stroke();
      etiqueta('¡PUM! ' + Math.ceil(p.superFin - partida.tiempo), p.x, p.y - 91, 120, '#ffda43');
    }
  }
  if (tactil) {
    return;
  } // Las misiones se consultan en el lateral sin tapar a los personajes.
  const y = partida.heroe.y < 230 && partida.heroe.x < 450 ? 876 : 137;
  etiqueta(
    (partida.heroe.hecha ? '✓ +30  ' : 'Misión   ') + tareas[partida.heroe.mision],
    190,
    y,
    293,
    partida.heroe.hecha ? '#c4ff87' : '#fff7cf',
  );
  if (!policia(partida.heroe)) {
    etiqueta(
      (tactil ? '★   ' : 'Q   ') +
        (partida.heroe.carga >= 5 ? '¡Legendario!' : Math.floor(partida.heroe.carga) + ' / 5'),
      190,
      y === 137 ? 178 : 835,
      184,
      partida.heroe.carga >= 5 ? '#bfff6b' : '#ffdc59',
    );
  }
}
