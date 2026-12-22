import { pilotoLocal } from '../red/piloto.ts';
import type { Jugador } from '../motor/entidades.ts';
import { equipo } from '../juego/equipo.ts';
import { medalla, tareas } from '../juego/eventos.ts';
import { sesion, partida } from '../interfaz/sesion.ts';
import { g, tactil } from '../base/pantalla.ts';
import { barra, tinta, texto } from '../vista/lienzo.ts';
import { faseResumen } from './animacion.ts';
import { esperaResumen, precision, puedeAvanzar } from '../juego/resumen.ts';
import { reducido } from '../audio/efectos.ts';
import { vistaResultado } from '../entrada/zonas.ts';
import { clasificacion } from './clasificacion.ts';
import { fiesta } from './fiesta.ts';
import { podio } from './podio.ts';

export function dibujarResumen() {
  const { modo, sala } = partida;
  const fin = modo === 'victoria' || modo === 'derrota';
  const animar = !reducido?.matches;
  const t = animar ? Math.max(0, (performance.now() - vistaResultado.desde) / 1000) : 0;
  const fase = faseResumen(sesion);
  const cifras = (f: Jugador['ficha']) =>
    Math.floor(f.puntos * fase.base) + Math.floor(f.bono * fase.bonus);
  const puestos = clasificacion(equipo(sesion), fin);
  const titulo =
    modo === 'victoria'
      ? '¡Victoria!'
      : modo === 'derrota'
        ? 'GAME OVER'
        : modo === 'reintento'
          ? '¡Otra oportunidad!'
          : '¡Sala ' + (sala + 1) + ' completada!';
  const empate = puestos[1]?.lugar === 1;
  const detalle =
    modo === 'reintento'
      ? 'Vuelve a probar la sala ' + (sala + 1)
      : fin
        ? (modo === 'victoria'
            ? 'Todas las salas superadas'
            : 'Fin de la partida en la sala ' + (sala + 1)) +
          (empate ? '   ·   Empate final' : '   ·   Puntos totales')
        : empate
          ? '¡Empate en esta sala!'
          : puestos.length === 1
            ? '¡Buen trabajo!'
            : 'Puntos de la sala';

  g.save();
  g.lineJoin = 'round';
  fiesta(t, fin, animar);
  texto(titulo, 780, 105, 69, '#ef5a5c', 16);
  texto(titulo, 780, 97, 69, '#ffe45b', 9);
  if (vistaResultado.detalles) {
    barra(105, 177, 1350, 543, '#ffce49', 36);
    barra(111, 183, 1338, 531, tinta, 32);
    texto(
      'Sala ' + (sala + 1) + '   ·   ' + partida.puntos + ' puntos acumulados en la partida',
      780,
      230,
      30,
      '#adf8ee',
    );
    estadisticas(fase, cifras);
  } else {
    texto(detalle, 780, 182, 30, '#fffbe0', 8);
    if (!fin) for (const puesto of puestos) puesto.puntos = cifras(puesto.jugador.ficha);
    podio(puestos, t, animar, fase.pulso);
  }
  botones(fase);
  g.restore();
}

function estadisticas(
  fase: ReturnType<typeof faseResumen>,
  cifras: (f: Jugador['ficha']) => number,
) {
  const orden = clasificacion(equipo(sesion), false);
  const mejor = orden[0].puntos;
  const lista = orden.map((p) => p.jugador);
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
  ].forEach((v, i) => texto(v, columnas[i], 294, 21, '#ded3fb'));
  lista.forEach((p, i) => {
    const f = p.ficha;
    const total = f.puntos + f.bono;
    const lider = total === mejor && total > 0 && fase.bonus === 1;
    const compacto = lista.length > 4;
    const y = compacto ? 330 + i * 35 : 353 + i * 84;
    barra(
      149,
      y - (compacto ? 16 : 32),
      1262,
      compacto ? 32 : 76,
      lider ? '#705339' : '#483457',
      14,
    );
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
        compacto ? y : y - 6,
        compacto ? Math.min(tam, 18) : tam,
        j === 8 && f.bono ? '#b4fa82' : lider ? '#ffed98' : 'white',
      );
    });
    if (!compacto)
      texto(
        '✦ ' + medalla(p) + '     •     ' + tareas[p.mision] + (p.hecha ? '   ✓ +30' : '   —'),
        780,
        y + 23,
        18,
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
}

function botones(fase: ReturnType<typeof faseResumen>) {
  const { modo } = partida;
  const espera = modo === 'resumen' && !puedeAvanzar(sesion);
  const accion =
    modo === 'resumen'
      ? 'Ir a la sala ' + (partida.sala + 2)
      : modo === 'reintento'
        ? 'Reintentar sala'
        : 'Volver al inicio';
  const mensaje = espera
    ? fase.contando
      ? 'Sumando puntos…'
      : fase.segundos
        ? 'Siguiente sala en ' + fase.segundos + ' s'
        : pilotoLocal()
          ? 'Pasando de sala…'
          : 'Espera al anfitrión'
    : accion + (tactil ? '' : '   ·   Enter');
  barra(383, 729, 794, 80, '#1c143e', 32);
  barra(389, 735, 782, 62, espera ? '#66589b' : '#bdfa67', 26);
  texto(mensaje, 780, 766, 30, espera ? '#fff9df' : tinta);
  if (espera && !fase.contando) {
    barra(423, 787, 714, 6, '#30243d', 3);
    barra(423, 787, 714 * (1 - fase.faltan / esperaResumen), 6, '#ffce49', 3);
  }
  barra(590, 829, 380, 78, '#1c143e', 32);
  barra(595, 834, 370, 64, '#fff6dd', 28);
  texto(vistaResultado.detalles ? 'Volver al podio' : 'Ver detalles', 780, 866, 28, tinta);
}
