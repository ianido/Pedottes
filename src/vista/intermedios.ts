import { sesion, partida, enlace, sonidoLocal } from '../interfaz/sesion.ts';
import { g } from '../base/pantalla.ts';
import { equipo } from '../juego/equipo.ts';
import { reducido } from '../audio/efectos.ts';
import { barra, circulo, texto, tinta, oval, etiqueta } from '../vista/lienzo.ts';
import { visual } from '../red/latencia.ts';
import { avatar } from '../vista/actores.ts';

export function pintarMini() {
  const m = partida.aventura.mini;
  if (!m) return;
  g.fillStyle = '#322242';
  g.fillRect(0, 0, 1560, 1000);
  barra(30, 110, 1500, 790, m.tipo === 1 ? '#df5545' : '#347596', 22);
  for (let x = 80; x < 1500; x += 90) {
    for (let y = 155; y < 890; y += 90) {
      circulo(x, y, 7, '#ffffff24');
    }
  }
  circulo(939, 46, 30, sonidoLocal.mudo ? '#b13b5d' : '#367595');
  texto(sonidoLocal.mudo ? '×' : '♫', 939, 46, 34);
  texto(juegosCortos[m.tipo], 310, 52, 39, '#ffdc57');
  texto(Math.max(0, Math.ceil(m.fin - partida.tiempo)) + ' s', 780, 51, 42);
  texto(enlace.codigo, 1180, 54, 24);
  if (m.tipo === 1) {
    const queda = Math.min(m.cambio, m.fin) - partida.tiempo;
    if (m.ultimoCentro && m.ultimoCentro.hasta > partida.tiempo) {
      const { x, y, hasta } = m.ultimoCentro;
      g.save();
      g.globalAlpha = (hasta - partida.tiempo) * 1.2;
      circulo(x, y, 175, '#873848', 5);
      texto('0', x, y, 62, '#ffd96c');
      g.restore();
    }
    circulo(m.x, m.y, 175, '#86efaf', 6);
    g.beginPath();
    g.arc(m.x, m.y, 160, -Math.PI / 2, -Math.PI / 2 + (Math.max(0, queda) * 2 * Math.PI) / 3.75);
    g.strokeStyle = queda < 1 ? '#f54a3b' : '#2e995e';
    g.lineWidth = 10;
    g.stroke();
    texto(m.cambio < m.fin ? Math.max(0, Math.ceil(queda)) : '✓', m.x, m.y, 62, tinta);
  }
  if (!m.tipo) {
    g.save();
    g.translate(m.x, m.y);
    g.scale((m.vx ?? 0) < 0 ? -1 : 1, 1);
    oval(0, 19, 28, 7, '#14264066');
    const brinco = reducido?.matches ? 0 : Math.sin(partida.tiempo * 24) * 4;
    for (const i of [-1, 1]) {
      barra(i * 10 - 5, 14 + i * brinco, 14, 7, '#ff9c31');
    }
    g.translate(0, -Math.abs(brinco));
    circulo(-21, -7, 11, '#ffbd56', 3);
    circulo(8, -25, 12, '#ff6473', 3);
    circulo(0, 0, 23, '#fffbdc', 3);
    oval(-12, 0, 13, 8, '#ffdb7b', 2);
    circulo(10, -7, 4, tinta);
    barra(17, -2, 17, 9, '#ff9a29');
    g.restore();
  }
  for (const p of equipo(sesion)) {
    const pos = visual(p);
    g.save();
    g.translate(pos.x, pos.y);
    avatar(p);
    g.restore();
    if (m.tipo === 2 && p.numero === m.portador) {
      etiqueta('¡Patata!', pos.x, pos.y - 78, 132, '#ffbd6b');
    }
    if (m.tipo === 1 && ((p.quemado ?? 0) > partida.tiempo || !p.vidas)) {
      etiqueta(p.vidas ? '¡Ay!  −1 ♥' : 'Fuera de la prueba', pos.x, pos.y - 72, 200, '#ffcf55');
    }
    texto(
      p.nombre + (m.tipo === 1 ? '  ♥ ' + p.vidas : '') + '  ★ ' + p.tantosMini,
      pos.x,
      pos.y + 44,
      21,
      'white',
      4,
    );
  }
  texto(
    [
      'Toca al pollo tantas veces como puedas',
      '¡Entra al círculo verde antes del cero o pierdes una vida!',
      'Toca a otro para pasarle la patata. Cada 3 s puntúan quienes estén libres.',
    ][m.tipo],
    780,
    950,
    26,
  );
  if (m.ganadores) {
    etiqueta(
      m.ganadores.length
        ? '♥ +1    ' +
            equipo(sesion)
              .filter((p) => m.ganadores?.includes(p.numero))
              .map((p) => p.nombre)
              .join('  •  ')
        : '¡Buen intento!',
      780,
      458,
      1210,
      '#ffde59',
    );
  }
}

const juegosCortos = ['¡Atrapa al pollo!', '¡El suelo es lava!', '¡Pasa la patata!'];
