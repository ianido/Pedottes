import { g } from '../base/pantalla.ts';
import { avatar, personaje } from './actores.ts';
import { barra, circulo, oval, texto, tinta } from './lienzo.ts';
import { brillo } from './fiesta.ts';
import type { clasificacion } from './clasificacion.ts';

const metales = [
  ['#ffcf43', '#f79931', '#fff7a5'],
  ['#bce0fc', '#779ed8', '#f1fcff'],
  ['#ffa579', '#d46149', '#ffdfae'],
];

function medallon(x: number, y: number, lugar: number) {
  const [base, sombra, luz] = metales[lugar - 1];
  for (const lado of [-1, 1]) {
    g.save();
    g.translate(x, y);
    g.rotate(lado * 0.43);
    barra(-12, -47, 24, 46, tinta, 4);
    barra(-8, -43, 16, 39, '#fa4477', 2);
    g.restore();
  }
  circulo(x, y, 39, sombra, 6);
  circulo(x, y - 3, 35, base);
  circulo(x, y - 3, 28, luz);
  circulo(x, y - 2, 24, base);
  texto(lugar, x, y - 1, 34, tinta);
  brillo(x + 23, y - 27, 10, 'white');
}

function mascota(tipo: number, x: number, dir: number, t: number, animar: boolean) {
  g.save();
  g.translate(x, 628 - (animar ? Math.max(0, Math.sin(t * 3 + tipo * 3)) * 44 : 0));
  g.scale(1.24, 1.24);
  personaje(tipo, 0, 0, dir, 0, 0, true);
  g.restore();
}

export function podio(
  puestos: ReturnType<typeof clasificacion>,
  t: number,
  animar: boolean,
  pulso: number,
) {
  const solo = puestos.length === 1;
  const ancho = solo ? 460 : 342;
  const centro = puestos.length === 2 ? 951 : 780;
  oval(780, 636, solo ? 501 : puestos.length === 2 ? 446 : 605, 47, '#1c124895');
  if (solo) {
    mascota(3, 448, 1, t, animar);
    mascota(4, 1112, -1, t, animar);
  }

  puestos.slice(0, 3).forEach(({ jugador, lugar, puntos }, i) => {
    const x = centro + [0, -ancho, ancho][i];
    const izquierda = x - ancho / 2;
    const [base, sombra, luz] = metales[lugar - 1];
    const progreso = animar ? Math.min(1, Math.max(0, (t - 0.09 * i) / 0.56)) : 1;
    const entrada = 1 - progreso;
    const alto = [245, 205, 184][lugar - 1];
    const y = 640 - alto;
    // Animar el escalón entero mantiene separados el nombre, la medalla y el puntaje.
    g.save();
    g.globalAlpha = Math.min(1, progreso * 4);
    g.translate(x, 640);
    g.scale(1, 1 - entrada ** 2 * (0.66 * entrada - 0.29));
    g.translate(-x, -640);
    const salto = animar ? Math.max(0, Math.sin(4.3 * t + i * 1.5)) ** 4 * 18 : 0;

    barra(izquierda - 4, y - 4, ancho + 8, 654 - y, tinta, 24);
    barra(izquierda + 3, y + 3, ancho - 6, 642 - y, sombra, 18);
    barra(izquierda + 4, y + 4, ancho - 8, 625 - y, base, 18);
    barra(izquierda + 4, y + 4, ancho - 8, 26, luz, 17);
    barra(izquierda + 15, y + 7, ancho - 30, 6, '#ffffffa6', 4);
    oval(x, y + 6, 80, 11, '#50345838');

    g.save();
    g.translate(x, y + 8 - salto);
    if (animar) g.rotate(0.045 * Math.sin(t * 4 + i));
    const escala = lugar === 1 ? 2.44 : 2.15;
    g.scale(escala, escala);
    g.translate(0, -18);
    avatar({ ...jugador, d: 0, dir: 1 }, true);
    g.restore();
    if (lugar === 1) {
      for (const lado of [-1, 1]) {
        brillo(x + lado * 105, y - 124 - salto, 19 + 5 * Math.cos(t * 4 + lado));
        brillo(x + lado * 131, y - 82 - salto, 11, '#fff');
      }
    }
    const medio = (y + 640) / 2;
    medallon(x, medio - 27, lugar);
    // El navegador ajusta incluso apodos de 16 letras muy anchas.
    g.font = '900 32px Arial Black, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = tinta;
    g.fillText(jugador.nombre, x, medio + 26, ancho - 36);
    barra(x - 125, 601, 250, 57, tinta, 26);
    texto(puntos + ' pts', x, 630, 31 + 6 * pulso, luz);
    g.restore();
  });
  if (puestos.length > 3) {
    const { jugador, lugar, puntos } = puestos[3];
    barra(458, 668, 644, 50, '#271d4f', 25);
    texto(
      lugar + '.º   ' + jugador.nombre + '    ·    ' + puntos + ' pts',
      780,
      695,
      27,
      '#fff8dc',
    );
  }
}
