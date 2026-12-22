import type { Ventilador } from '../motor/estado.ts';
/** Orden de capas del tablero y orientación del jugador local. */

import { g, fondos, canvas } from '../base/pantalla.ts';
import {
  sesion,
  partida,
  sonidoLocal,
  riesgos,
  terreno,
  nubes,
  vecinos,
} from '../interfaz/sesion.ts';
import { texto, circulo, tinta, barra, etiqueta } from './lienzo.ts';
import { tablero } from './marcador.ts';
import { dibujarPeste, dibujarHipo, halo, salpicar, alertas } from './avisos.ts';
import { dibujarCorazones } from './corazones.ts';
import { decorarExtra, dibujarOnda } from './objetos.ts';
import { dibujarCocodrilos, flotarOvni, ondasNado, sueloNuevo, dibujarParque } from './entorno.ts';
import { equipo } from '../juego/equipo.ts';
import { visual } from '../red/latencia.ts';
import { dibujarJefe, avatar, personaje } from './actores.ts';
import { enLago } from '../mundo/agua.ts';
import { Duracion, Caida } from '../base/recursos.ts';
import { escalaNube } from '../juego/proyectiles.ts';
import { comidas } from '../juego/botines.ts';
import { tintes } from '../juego/vestuario.ts';
import { tactil, tiroTactil } from '../entrada/tactil.ts';
import { pistaPatines } from './pista.ts';
import { parque, feria, ala } from '../mundo/planos.ts';
function ventilador(fan: Ventilador) {
  if (fan.activo) {
    g.save();
    g.translate(fan.x, fan.y);
    g.scale(fan.dir, 1);
    g.beginPath();
    g.rect(23, -33, fan.largo, 66);
    g.clip();
    g.fillStyle = '#eaffff66';
    g.fillRect(23, -33, fan.largo, 66);
    for (let i = 0; i < 9; i++) {
      const x = 12 + ((partida.tiempo * 175 + Math.floor(i / 3) * 135 + (i % 3) * 36) % 360);
      const y = -19 + (i % 3) * 19;
      texto('⟶', x, y, 32, '#fff', 3);
    }
    g.restore();
  }
  g.save();
  g.translate(fan.x, fan.y);
  g.scale(23.4 / 34, 23.4 / 34);
  circulo(0, 0, 34, tinta);
  circulo(0, 0, 30, fan.activo ? '#76f3ff' : '#aaa5af');
  g.rotate(fan.angulo);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    circulo(15, 3, 10, '#3079b5', 2);
  }
  circulo(0, 0, 8, '#ffdf42', 3);
  g.restore();
}

export function pintar() {
  paisaje();
  g.lineJoin = 'round';
  tablero();
  if (!tactil) {
    circulo(939, 46, 30, sonidoLocal.mudo ? '#b13b5d' : '#367595');
    texto(sonidoLocal.mudo ? '×' : '♫', 939, 46, 34);
  }
  if (riesgos.rastro) {
    for (const c of riesgos.rastro.tiles) {
      barra(c.x - 9, c.y - 9, 18, 18, '#9c5a00', 4);
      barra(c.x - 7, c.y - 7, 14, 14, '#ffec14', 3);
      barra(c.x - 5, c.y - 5, 6, 3, '#fffbd7', 1);
    }
  }
  terreno.ventiladores.forEach(ventilador);
  dibujarPeste();
  dibujarHipo();
  dibujarCorazones();
  decorarExtra();
  if (terreno.mundo?.agua) {
    dibujarCocodrilos();
  }
  pintarPersonajes();
  pintarProyectiles();
  if (riesgos.patin) {
    etiqueta(
      '¡UY!',
      partida.heroe.x,
      partida.heroe.y < 180 ? partida.heroe.y + 54 : partida.heroe.y - 64,
      72,
      '#ffe512',
    );
  }
  salpicar();
  alertas();
  pintarMira();
}

function pintarPersonajes() {
  for (const p of [...vecinos, ...equipo(sesion)].sort((a, b) => a.y - b.y)) {
    const pos = visual(p);
    g.save();
    g.translate(pos.x, pos.y);
    if (p.d && (p.hielo ?? 0) > partida.tiempo) {
      barra(-29, -43, 58, 61, '#7cdeffb0', 12);
      texto('❄', 0, -51, 33, '#c2faff', 4);
    }
    if ('jefe' in p && p.jefe) {
      halo(p);
      dibujarJefe(p);
      g.restore();
      continue;
    }
    if ('perfil' in p) {
      if ((p.abducido ?? 0) > partida.tiempo) {
        flotarOvni(p);
      } else if (enLago(sesion, pos) && !p.d) {
        g.save();
        g.beginPath();
        g.rect(-60, -90, 120, 86);
        g.clip();
        g.translate(0, 9);
        avatar(p);
        g.restore();
        ondasNado();
      } else {
        avatar(p);
      }
      g.restore();
      continue;
    }
    halo(p);
    g.scale(0.585, 0.585);
    personaje(
      p.tipo ?? -1,
      0,
      p.tipo >= 3 ? 21 : 31,
      p.dir,
      p.d,
      (p.hielo ?? 0) > partida.tiempo ? Duracion + 1.5 : 0,
    );
    g.restore();
  }
}

function pintarProyectiles() {
  for (const nube of nubes) {
    if (nube.poder === 'refresco') {
      dibujarOnda(nube);
      continue;
    }
    g.save();
    g.translate(nube.x, nube.y);
    if (nube.chancleta) {
      g.rotate(partida.tiempo * 8);
      barra(-10, -22, 20, 44, tinta);
      barra(-8, -20, 16, 40, '#ff799e');
      barra(-9, -11, 18, 12, '#ffdf66');
      g.restore();
      continue;
    }
    const tam = (nube.poder === 'brocoli' ? 1.18 : 0.585) * (nube.estrella ? 1 : escalaNube);
    g.scale(tam, tam);
    const color = (nube.poder && comidas[nube.poder]?.color) || tintes[nube.traje ?? 0];
    if (nube.estrella) {
      texto('★', 0, 0, 67, color, 6);
      g.restore();
      continue;
    }
    for (let i = 1; i < 4; i++) {
      circulo(
        -i * 15 * (nube.u + nube.viento / (nube.rival ? 185 : Caida)),
        -i * 15 * (nube.v + (nube.vertical || 0) / (nube.rival ? 185 : Caida)),
        11 - 2 * i,
        nube.rival ? '#ffa2c0' : color || '#c2ff64',
        2,
      );
    }
    const partes = [
      [-20, 2, 15],
      [17, 2, 17],
      [0, -10, 19],
      [0, 9, 17],
    ];
    for (const b of [6, 0]) {
      for (const [a, y, r] of partes) {
        circulo(a, y, r, nube.rival ? '#ff5483' : color || '#b6f441', b);
      }
    }
    circulo(-8, -2, 3, tinta);
    circulo(8, -2, 3, tinta);
    circulo(0, 6, 4, tinta);
    circulo(-7, -20, 4, 'white');
    g.restore();
  }
}

function pintarMira() {
  if (partida.heroe.d || partida.heroe.reto) {
    return;
  }
  g.save();
  g.translate(partida.heroe.x, partida.heroe.y);
  const mira = tiroTactil();
  g.rotate(Math.atan2(mira.v, mira.u));
  if (mira.v < 0) {
    g.translate(28, 0);
  }
  g.beginPath();
  g.moveTo(51, 0);
  g.lineTo(31, -13);
  g.lineTo(35, 0);
  g.lineTo(31, 13);
  g.closePath();
  g.fillStyle = '#fff039';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = tinta;
  g.stroke();
  g.restore();
}

export function paisaje(n = partida.sala) {
  if (terreno.fondoFijo?.sala === n) {
    g.drawImage(terreno.fondoFijo.lienzo, 0, 0, 1560, 1000);
    return;
  }
  g.fillStyle = '#382947';
  g.fillRect(0, 0, 1560, 1000);
  if (n >= 6) {
    sueloNuevo();
  } else if (n === 5) {
    dibujarParque();
  } else {
    if (n < 3) {
      g.drawImage(fondos[n], 0, 0);
    }
    const x = n >= 3 ? 30 : 970;
    barra(x, 91, 1548 - x, 827, ['#b56254', '#6445ac', '#328b88', '#b74a77', '#354990'][n]);
    barra(x, 110, 1530 - x, 790, ['#f9d5a4', '#454e82', '#a7e5cc', '#ffdf94', '#8ee2ed'][n], 0);
    for (let i = x + 35; i < 1520; i += 67) {
      for (let j = 143; j < 900; j += 65) {
        circulo(i, j, 4, '#ffffff45');
      }
    }
    if (n === 4) {
      pistaPatines();
    }
    if (n === 3) {
      for (let i = 0; i < 18; i++) {
        barra(34 + i * 83, 111, 82, 43, i % 2 ? '#fff1d6' : '#ef6078', 13);
      }
      circulo(750, 519, 174, '#f47a90', 5);
      circulo(750, 519, 154, '#fff2c4', 4);
      texto('★', 750, 523, 145, '#ffb32a', 6);
    }
    if (n < 3) {
      const centro = 1240;
      circulo(centro, 438, 127, ['#ffae88', '#8379db', '#6fc7b6'][n], 3);
      circulo(centro, 438, 113, '#fff1c7');
      circulo(centro, 438, 103, ['#ffae88', '#8379db', '#6fc7b6'][n]);
      texto(['☀', '★', '♫'][n], centro, 438, 86, '#fff5cc', 4);
    }
    for (const [a, b, w, h] of n === 4 ? parque : n === 3 ? feria : ala) {
      barra(a, b + 6, w, h, tinta, 16);
      barra(
        a + 3,
        b + 3,
        w - 6,
        h - 6,
        ['#e7775a', '#7856bd', '#46ada1', '#609ce2', '#e16494'][n],
        13,
      );
      for (let i = 1; i <= 3; i++) {
        texto('★', a + (w * i) / 4, b + h / 2, 25, '#ffdc62', 3);
      }
    }
  }
  barra(1380, 110, 150, 120, tinta);
  barra(1390, 119, 130, 100, '#6c7493');
  for (let i = 0; i < 5; i++) {
    barra(1400 + i * 26, 128, 7, 89, tinta);
  }
  etiqueta('CÁRCEL', 1454, 133, 116, '#fff2a4');
  // Parque y mapas generados ya separan su suelo de las capas de clima y agua.
  if (n < 5) {
    const lienzo = document.createElement('canvas');
    lienzo.width = canvas.width;
    lienzo.height = canvas.height;
    const fondo = lienzo.getContext('2d', { alpha: false });
    if (fondo) {
      fondo.drawImage(canvas, 0, 0);
      terreno.fondoFijo = { sala: n, lienzo };
    }
  }
}
