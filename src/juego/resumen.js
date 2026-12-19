/** Estadísticas por participante, bonificaciones y cuenta atrás entre salas. */
import { equipo } from './equipo.js';
import { avanceMision, medalla, tareas } from './eventos.js';
import { partida, enlace, teclas } from '../base/estado.js';
import { reducido, tono } from '../audio/efectos.js';
import { g } from '../base/pantalla.js';
import { pararMusica } from '../audio/musica.js';
import { sumar } from './vidas.js';
import { barra, tinta, texto } from '../vista/lienzo.js';
import { tactil } from '../entrada/tactil.js';

// Estadísticas por sala. Solo el anfitrión contabiliza tiros válidos e impactos.
const nuevaFicha = () => ({
  tiros: 0,
  aciertos: 0,
  gente: 0,
  gatos: 0,
  perros: 0,
  capturas: 0,
  puntos: 0,
  bono: 0,
});

export function registrarImpacto(n, blanco) {
  const f = equipo().find((p) => p.numero === n.autor)?.ficha;
  if (!f) {
    return;
  }
  const autor = equipo().find((p) => p.numero === n.autor);
  if (!n.legendario) {
    autor.carga = Math.min(5, (autor.carga || 0) + 1);
  }
  if (!n.acerto) {
    f.aciertos++;
    n.acerto = true;
  }
  if (blanco.tipo < 3) {
    f.gente++;
  }
  if (blanco.tipo === 3) {
    f.gatos++;
  }
  if (blanco.tipo === 4) {
    f.perros++;
  }
  avanceMision(autor, n);
}
const precision = (f) => (f.tiros ? (100 * f.aciertos) / f.tiros : 0);

export function bonificacion(f) {
  const a = precision(f);
  return a === 100 ? 80 : a >= 90 ? 40 : a >= 80 ? 30 : a >= 70 ? 20 : a > 50 ? 10 : 0;
}
// El anfitrión comparte el instante inicial. Solo el dibujo interpola los puntos.
const duracionConteo = 1.85;
const esperaResumen = 5;

export function faseResumen() {
  const edad =
    partida.modo === 'resumen'
      ? Math.max(0, partida.tiempo - partida.inicioResumen)
      : duracionConteo;
  const curva = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 2;
  const base = curva(edad / 1.05);
  const bonus = curva((edad - 1.05) / 0.5);
  const pulso = reducido?.matches
    ? 0
    : Math.sin(Math.PI * Math.min(1, Math.max(0, (edad - 1.55) / 0.3)));
  const faltan = Math.max(0, duracionConteo + esperaResumen - edad - 1e-8);
  return {
    base,
    bonus,
    pulso,
    contando: edad + 1e-8 < duracionConteo,
    segundos: Math.ceil(faltan),
    faltan,
  };
}

export function puedeAvanzar() {
  return partida.modo === 'resumen' && !enlace.invitado && faseResumen().segundos === 0;
}
const sobreAvance = (x, y) => x >= 389 && x <= 1171 && y >= 735 && y <= 797;

export function cerrarSala(fin) {
  if (partida.modo !== 'puerta' && partida.modo !== 'juego') {
    return;
  }
  if (fin === 'resumen') {
    partida.inicioResumen = partida.tiempo;
  }
  partida.modo = fin;
  teclas.clear();
  pararMusica();
  if (fin === 'derrota') {
    partida.inicioConfeti = -10;
    tono([370, 294, 220, 165], 'triangle', 0.16, 0.72);
    return;
  }
  for (const p of equipo()) {
    const f = p.ficha;
    avanceMision(p);
    f.bono = bonificacion(f) + (p.hecha ? 30 : 0);
    p.tantos += f.bono;
    if (fin === 'resumen') {
      sumar(f.bono);
    } else {
      partida.puntos += f.bono;
    }
  }
}

export function dibujarResumen() {
  const fin = partida.modo !== 'resumen';
  const perdio = partida.modo === 'derrota' || partida.modo === 'reintento';
  const lista = equipo()
    .slice()
    .sort((a, b) => b.ficha.puntos + b.ficha.bono - a.ficha.puntos - a.ficha.bono);
  const fase = faseResumen();
  const cifras = (f) => Math.floor(f.puntos * fase.base) + Math.floor(f.bono * fase.bonus);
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
  if (!fin && !puedeAvanzar()) {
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
export { sobreAvance, nuevaFicha, precision };
