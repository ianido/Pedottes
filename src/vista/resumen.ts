import type { Jugador } from '../motor/entidades.ts';
import { equipo } from '../juego/equipo.ts';
import { medalla, tareas } from '../juego/eventos.ts';
import { sesion, partida } from '../interfaz/sesion.ts';
import { g } from '../base/pantalla.ts';
import { barra, tinta, texto } from '../vista/lienzo.ts';
import { tactil } from '../base/pantalla.ts';
import { faseResumen } from './animacion.ts';
import { esperaResumen, precision, puedeAvanzar } from '../juego/resumen.ts';

export function dibujarResumen() {
  const fin = partida.modo !== 'resumen';
  const perdio = partida.modo === 'derrota' || partida.modo === 'reintento';
  const lista = equipo(sesion)
    .slice()
    .sort((a, b) => b.ficha.puntos + b.ficha.bono - a.ficha.puntos - a.ficha.bono);
  const fase = faseResumen(sesion);
  const cifras = (f: Jugador['ficha']) =>
    Math.floor(f.puntos * fase.base) + Math.floor(f.bono * fase.bonus);
  const acumulado =
    partida.puntos -
    lista.reduce((resto, p) => resto + p.ficha.puntos + p.ficha.bono - cifras(p.ficha), 0);
  const mejor = lista[0].ficha.puntos + lista[0].ficha.bono;
  g.fillStyle = '#191231bc';
  g.fillRect(0, 0, 1560, 1000);
  barra(105, 154, 1350, 684, '#ffce49', 36);
  barra(112, 161, 1336, 670, tinta, 32);
  texto(
    fin ? 'GAME OVER' : '¡Sala ' + (partida.sala + 1) + ' completada!',
    780,
    225,
    52,
    '#ffdb58',
  );
  const campeones = lista.filter((p) => p.tantos === Math.max(...lista.map((q) => q.tantos)));
  texto(
    perdio
      ? 'Se acabaron las vidas • Sala ' + (partida.sala + 1)
      : fin && partida.competitivo
        ? (campeones.length > 1 ? 'Empate final' : '¡Gana ' + campeones[0].nombre + '!') +
          '   •   ' +
          campeones[0].tantos +
          ' puntos'
        : (fin ? '¡Once salas superadas!   •   ' : '') + acumulado + ' puntos acumulados',
    780,
    287,
    26 + 4 * fase.pulso,
    '#adf8ee',
  );
  const columnas = [273, 447, 555, 648, 749, 852, 953, 1068, 1190, 1320];
  [
    'Jugador',
    'Personas',
    'Perros',
    'Gatos',
    'Capturas',
    'Tiros',
    'Aciertos',
    'Precisión',
    'Bono',
    'Puntos',
  ].forEach((v, i) => texto(v, columnas[i], 357, 20, '#ded3fb'));
  lista.forEach((p, i) => {
    const f = p.ficha;
    const total = f.puntos + f.bono;
    const lider = total === mejor && total > 0 && fase.bonus === 1;
    const y = 405 + i * 67;
    barra(149, y - 26, 1262, 63, lider ? '#705339' : '#483457', 14);
    if (lider) {
      texto('★', 176, y, 24 + 10 * fase.pulso, '#ffdd57');
    }
    const valores = [
      p.nombre,
      f.gente,
      f.perros,
      f.gatos,
      f.capturas,
      f.tiros,
      f.aciertos,
      f.tiros ? Math.floor(precision(f)) + ' %' : '—',
      '+' + Math.floor(f.bono * fase.bonus),
      cifras(f),
    ];
    valores.forEach((v, j) => {
      const tam = j === 0 ? (p.nombre.length > 11 ? 15 : 20) : j === 9 ? 25 + 10 * fase.pulso : 23;
      texto(
        v,
        columnas[j],
        y - 6,
        tam,
        j === 8 && f.bono ? '#b4fa82' : lider ? '#ffed98' : 'white',
      );
    });
    texto(
      '✦ ' + medalla(p) + '     •     ' + tareas[p.mision] + (p.hecha ? '   ✓ +30' : '   —'),
      780,
      y + 21,
      16,
      '#aef6ef',
    );
  });
  texto(
    '★ Mejor puntuación de la sala     •     Más de 50 % da bono     •     100 % duplica el bono máximo',
    780,
    684,
    21,
    '#ffdb75',
  );
  if (!fin && !puedeAvanzar(sesion)) {
    const mensaje = fase.contando
      ? 'Sumando puntos…'
      : fase.segundos
        ? 'Siguiente sala en ' + fase.segundos + ' s'
        : 'Espera al anfitrión';
    barra(389, 735, 782, 62, '#594a70', 22);
    texto(mensaje, 780, 765, 26, '#fff4ce');
    if (!fase.contando) {
      barra(423, 787, 714, 6, '#30243d', 3);
      barra(423, 787, 714 * (1 - fase.faltan / esperaResumen), 6, '#ffce49', 3);
    }
    return;
  }
  barra(389, 735, 782, 62, '#acf473', 22);
  texto(
    tactil
      ? !fin
        ? 'Ir a la sala ' + (partida.sala + 2)
        : partida.modo === 'reintento'
          ? 'Reintentar sala'
          : 'Volver al inicio'
      : !fin
        ? 'Ir a la sala ' + (partida.sala + 2) + '   •   Clic o Enter'
        : partida.modo === 'reintento'
          ? 'ENTER   Reintentar sala'
          : 'ENTER   Volver al inicio',
    780,
    767,
    26,
    tinta,
  );
}
