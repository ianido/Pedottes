import type { Vecino } from '../motor/entidades.ts';
/** Bocadillos, áreas de peligro y señales de ataque. */

import { hayPeligro } from '../motor/catalogo.ts';
import { g } from '../base/pantalla.ts';
import { etiqueta, texto, circulo, barra, tinta } from './lienzo.ts';
import { sesion, terreno, partida, riesgos, interfazLocal, vecinos } from '../interfaz/sesion.ts';
import { cercano, cerca } from '../mundo/ventiladores.ts';
import { activo } from '../juego/eventos.ts';
import { tactil } from '../base/pantalla.ts';
import { desplazar } from '../juego/proyectiles.ts';
import { datos } from '../base/recursos.ts';
import { avisoPeste, radioPeste, alcanceHipo } from '../juego/peligros.ts';
import { reducido, tono } from '../audio/efectos.ts';
function bocadillo(p: Vecino, y: number) {
  if (!p.frase) return;
  g.font = '900 17px Arial Black, sans-serif';
  const ancho = Math.min(520, Math.ceil(g.measureText(p.frase).width) + 30);
  const x = Math.max(ancho / 2 + 18, Math.min(1542 - ancho / 2, p.x));
  etiqueta(p.frase, x, y, ancho, '#fff492');
}

export function alertas() {
  for (const f of terreno.ventiladores) {
    const cercaNino =
      f === cercano(sesion, partida.heroe) && cerca(sesion, partida.heroe) && !partida.heroe.d;
    const abajo = partida.heroe.y > f.y + 22 && Math.abs(partida.heroe.x - f.x) < 100;
    const y = abajo ? f.y - 62 : f.y + 58;
    etiqueta(
      activo(sesion, 1)
        ? 'A TOPE'
        : cercaNino
          ? (tactil ? '' : 'E   ') + (f.activo ? 'APAGAR' : 'ENCENDER')
          : f.activo
            ? 'ENCENDIDO'
            : 'APAGADO',
      f.x,
      y,
      142,
      cercaNino ? '#ffec5a' : f.activo ? '#81fff3' : '#ffcd9b',
    );
  }
  for (const p of vecinos) {
    if (p.pelea > partida.tiempo || p.mira) {
      etiqueta(p.pelea > partida.tiempo ? '¡ZAS!' : 'GRRR…', p.x, p.y - 62, 94, '#ffbd66');
      if (p.pelea > partida.tiempo) {
        texto('✶', p.x + 24 * Math.sin(partida.tiempo * 12), p.y - 30, 37, '#ffe460', 4);
      }
    }
    if (!p.jefe && (p.caza || p.mordida > partida.tiempo)) {
      const mensaje =
        p.mordida > partida.tiempo
          ? '¡ÑAM!'
          : p.d
            ? '¡GRRR!'
            : p.alerta
              ? '¡VOY A POR TI!'
              : '¡CORRE!';
      etiqueta(
        mensaje,
        Math.max(128, Math.min(1432, p.x)),
        p.y < 177 ? p.y + 52 : p.y - 62,
        p.alerta && !p.d ? 178 : 112,
        '#ff9da2',
      );
      if (!p.d && p.caza) {
        g.strokeStyle = '#ff475c';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(p.x, p.y, 33 + 3 * Math.sin(partida.tiempo * 12), 0, 2 * Math.PI);
        g.stroke();
      }
    }
    if ((p.hasta ?? 0) > partida.tiempo && !p.objetivo) {
      bocadillo(p, p.y < 202 ? p.y + 60 : p.y - 84);
    }
    if (p.objetivo) {
      if (hayPeligro(sesion, 'guia')) {
        const n = {
          ...p.objetivo,
        };
        for (let i = 0; i < 270; i++) {
          if (!desplazar(sesion, n, 0.01)) {
            break;
          }
          if (i > 19 && i % 10 === 0) {
            circulo(n.x, n.y, 5, '#ff6095', 2);
          }
        }
      }
      const x = Math.max(104, Math.min(1456, p.x));
      const y = p.y < 178 ? p.y + 59 : p.y - 64;
      etiqueta('¡ESQUIVA!', x, y, 134, '#ffbad1');
      if ((p.hasta ?? 0) > partida.tiempo) {
        bocadillo(p, p.y < 178 ? y + 34 : y - 34);
      }
      if (hayPeligro(sesion, 'guia')) {
        g.fillStyle = '#ff4174';
        g.fillRect(x - 57, y + 12, (114 * p.aviso) / datos.Aviso, 5);
      }
    } else if (p.enojo && !p.d) {
      texto('!', p.x, p.y - 57, 30, '#ff537a', 5);
    }
  }
}

export function dibujarPeste() {
  const c = riesgos.charco;
  if (!c) {
    return;
  }
  g.save();
  g.beginPath();
  g.rect(30, 110, 1500, 790);
  g.clip();
  g.translate(c.x, c.y);
  const aviso = c.edad < avisoPeste;
  if (aviso) {
    g.setLineDash([10, 7]);
  }
  g.strokeStyle = aviso ? '#e4ff72' : '#baff22';
  g.lineWidth = aviso ? 3 : 8;
  g.beginPath();
  g.arc(0, 0, aviso ? radioPeste : c.radio, 0, Math.PI * 2);
  g.fillStyle = aviso ? '#b6ff3226' : '#b6ff3255';
  g.fill();
  g.stroke();
  g.setLineDash([]);
  g.save();
  g.scale(Math.min(1, c.edad * 4), Math.min(1, c.edad * 4) * 0.6);
  for (const b of [5, 0]) {
    for (const [x, y, r] of [
      [-16, 1, 15],
      [0, -7, 21],
      [18, 3, 16],
      [-2, 10, 17],
    ]) {
      circulo(x, y, r, '#8dcc23', b);
    }
  }
  circulo(4, 4, 11, '#caff47');
  g.restore();
  for (let i = 0; i < 5; i++) {
    const k = (c.edad * 1.6 + i * 0.37) % 1;
    circulo(10 * i - 20, -k * 32, 2 + 5 * k, '#ddff78', 1.5);
  }
  g.restore();
}

export function salpicar() {
  const c = riesgos.charco;
  if (!c) {
    return;
  }
  const p = c.p;
  if (c.edad < 0.42 && !p.d) {
    for (let i = 0; i < 7; i++) {
      const k = (c.edad * 3 + i / 7) % 1;
      circulo(p.x + p.dir * (4 + 24 * k), p.y - 8 + 25 * k * k, 5 + 2 * k, '#b7eb32');
    }
  }
  if (c.edad < avisoPeste) {
    etiqueta(
      c.edad < 0.5 ? '¡BUAAAJ!' : '¡PESTE!',
      Math.max(100, Math.min(1460, c.x)),
      c.y < 221 ? c.y + 82 : c.y - 82,
      128,
      '#dcff52',
    );
  }
}

export function dibujarHipo() {
  if (!riesgos.hipo) {
    return;
  }
  const { x, y } = riesgos.hipo.p;
  g.save();
  g.beginPath();
  g.rect(30, 110, 1500, 790);
  g.clip();
  g.strokeStyle = riesgos.hipo.sono ? '#e095ff' : '#a03891';
  g.lineWidth = 5;
  if (!riesgos.hipo.sono) {
    g.setLineDash([10, 7]);
  }
  g.beginPath();
  g.arc(x, y, alcanceHipo, 0, Math.PI * 2);
  g.fillStyle = riesgos.hipo.sono ? '#be45db60' : '#b941ce28';
  g.fill();
  g.stroke();
  g.restore();
  etiqueta(
    riesgos.hipo.sono ? '¡BUUURP!' : '¡ERUCTO!',
    Math.max(115, Math.min(1445, x)),
    y < 182 ? y + 64 : y - 68,
    141,
    '#ffd6fa',
  );
}

export function destellar() {
  if (!reducido?.matches && partida.tiempo - interfazLocal.ultimoDestello >= 2) {
    interfazLocal.ultimoDestello = partida.tiempo;
  }
}

export function velo() {
  if (reducido?.matches || partida.modo !== 'juego') {
    return;
  }
  const edad = partida.tiempo - interfazLocal.ultimoDestello;
  const entrada = riesgos.jefe ? partida.tiempo - riesgos.jefe.brillo : Infinity;
  const pulso = entrada >= 0 && entrada < 0.62;
  g.save();
  if (pulso || (edad >= 0 && edad < 0.32)) {
    g.globalAlpha = pulso
      ? 0.21 * Math.sin((Math.PI * entrada) / 0.62)
      : 0.14 * Math.sin((Math.PI * edad) / 0.32);
    g.fillStyle = pulso ? '#ff365b' : '#ff8657';
    g.fillRect(0, 0, 1560, 1000);
  }
  if (riesgos.jefe || riesgos.anuncio) {
    g.globalAlpha = 0.26 + 0.38 * (0.5 + 0.5 * Math.cos(partida.tiempo * 3.5));
    g.lineWidth = 15;
    g.strokeStyle = '#ff345f';
    g.strokeRect(27, 103, 1506, 805);
  }
  g.restore();
}

export function avisar(p: Vecino) {
  p.brillo = partida.tiempo;
  reproducirAviso(p);
}

export function reproducirAviso(p: Vecino) {
  destellar();
  if (p.tipo === 3) {
    tono([470, 672, 780, 730, 635, 490, 390, 325], 'triangle', 0.21, 0.69);
    tono([940, 1344, 1560, 1460, 1270, 980, 780, 650], 'sine', 0.057, 0.66);
  } else if (p.tipo === 4) {
    for (const r of [0, 0.22]) {
      tono([190, 350, 299, 234, 136, 97], 'sawtooth', 0.068, 0.17, r);
      tono([386, 695, 572, 402, 265, 205], 'triangle', 0.14, 0.19, r);
    }
  } else {
    tono([530, 340, 620], 'triangle', 0.17, 0.24);
  }
}

export function halo(p: Vecino) {
  const edad = partida.tiempo - p.brillo;
  if (!(edad >= 0 && edad < 0.85)) {
    return;
  }
  g.save();
  g.globalAlpha = reducido?.matches ? 0.72 : Math.sin((Math.PI * edad) / 0.85);
  g.strokeStyle = '#ff9c34';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, -7, reducido?.matches ? 39 : 36 + edad * 13, 0, 2 * Math.PI);
  g.stroke();
  texto('!', 30, -38, 31, '#ffdc46', 5);
  g.restore();
}

export function puertaJefe() {
  const abierto = riesgos.anuncio > 0 || riesgos.jefe?.entrada;
  barra(731, 128, 36, 166, tinta);
  barra(737, 134, 24, 154, abierto ? '#ffba46' : '#aa6e44');
  if (riesgos.anuncio) {
    etiqueta('¡VIENE CALABÚ!', 812, 332, 211, '#ffe66c');
  }
  if (riesgos.jefe) {
    etiqueta(
      riesgos.jefe.agente ? '¡Cuidado, policía!' : '¡Lánzale una nube!',
      832,
      332,
      222,
      '#caff6c',
    );
  }
}
