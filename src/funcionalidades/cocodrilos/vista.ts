import { sesion, terreno, partida } from '../../interfaz/sesion.ts';
import { circulo, oval, tinta, etiqueta } from '../../vista/lienzo.ts';
import { g } from '../../base/pantalla.ts';
import { reducido } from '../../audio/efectos.ts';
import { enLago } from '../../mundo/agua.ts';
import { equipo } from '../../juego/equipo.ts';
import reglas from './configuracion.json';
export function dibujarCocodrilos() {
  for (const c of terreno.cocodrilos) {
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.angulo);
    const k = reducido?.matches ? 0 : Math.sin(partida.tiempo * 13);
    oval(-14, 0, 49, 19, '#b2f5f799');
    for (let i = 4; i > 0; i--) {
      circulo(-17 - i * 8, k * i * 2, 14 - i * 2, '#3f9050', 2);
    }
    oval(-9, 0, 25, 16, '#589f40', 3);
    for (const x of [-23, -12, -1]) {
      circulo(x, 0, 5, '#c8ec63', 1);
    }
    oval(22, 0, 21, 13, '#275134', 2);
    for (const i of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        circulo(14 + j * 7, i * 11, 3, 'white');
      }
    }
    oval(22, 0, 20, 9 + k * 1.6, '#91ce49', 2);
    for (const i of [-1, 1]) {
      circulo(8, i * 9, 8, '#ffffcd', 2);
      circulo(11, i * 9, 3, tinta);
      circulo(35, i * 4, 2, tinta);
    }
    g.restore();
  }
  for (const p of equipo(sesion)) {
    if (p.mordisco > partida.tiempo) {
      etiqueta('¡ÑAM!', p.x, p.y - 62, 94, '#ffdd6f');
    }
  }
}

export function avisoLago() {
  if (!reglas.activo || !enLago(sesion, partida.heroe) || partida.heroe.d) {
    return;
  }
  const n = Math.max(0, Math.ceil(reglas.espera - (partida.heroe.nado || 0)));
  etiqueta(
    n ? 'Cocodrilo en ' + n + ' s' : '¡A la orilla!',
    780,
    177,
    222,
    n ? '#ffe473' : '#ff95a1',
  );
}
