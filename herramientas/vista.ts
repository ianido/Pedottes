import type { SesionJuego } from '../src/motor/sesion.ts';
import { lagoActual } from '../src/mundo/agua.ts';
import { medidas, jugadores, type Plano, type Pieza } from './planos.ts';

export const iconos = {
  arbol: '🌳',
  banco: '🪑',
  muro: '🧱',
  caja: '📦',
  lago: '💧',
  perro: '🐶',
  gato: '🐱',
  persona: '🙂',
  policia: '👮',
  inicio: '🚩',
  puerta: '🚪',
};
export const colores = ['#ff6982', '#53b9ff', '#6ef596', '#ffce54'];
export const lienzo = document.querySelector('canvas')!;
const g = lienzo.getContext('2d')!;
function caja(x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(12, w / 2, h / 2));
  g.fill();
}
function texto(t: string, x: number, y: number, tam = 44, color = '#172342') {
  g.font = 'bold ' + tam + 'px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(t, x, y);
}
function elipse(x: number, y: number, w: number, h: number, color: string) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}
function fondo(exterior: boolean) {
  g.setTransform(1, 0, 0, 1, 0, -80);
  g.fillStyle = exterior ? '#568d68' : '#97694b';
  g.fillRect(0, 80, 1560, 850);
  caja(30, 110, 1500, 790, exterior ? '#aade97' : '#ffdda5');
  for (let y = 130; y < 900; y += 40)
    for (let x = 50; x < 1530; x += 40) caja(x, y, 4, 4, '#18294024');
}
function pieza(p: Pieza, seleccionada = false) {
  const [w, h] = medidas[p.tipo];
  if (p.tipo === 'lago') agua(p.x, p.y, 0);
  else {
    if (['muro', 'banco', 'caja', 'puerta'].includes(p.tipo))
      caja(p.x - w / 2, p.y - h / 2, w, h, '#b88764');
    texto(iconos[p.tipo], p.x, p.y);
  }
  if (seleccionada) {
    g.lineWidth = 5;
    g.strokeStyle = '#6629d4';
    g.strokeRect(p.x - w / 2 - 3, p.y - h / 2 - 3, w + 6, h + 6);
  }
}
function agua(x: number, y: number, n: number) {
  elipse(x, y, 328 + n * 78, 196 + n * 58, '#def7ff');
  elipse(x, y, 322 + n * 78, 190 + n * 58, '#5ac4ee');
  for (let j = 0; j < 8; j++)
    texto('∿', x + Math.sin(j * 9) * 195, y + Math.cos(j * 5) * 130, 48, '#9ce3ff');
}
function carcel() {
  caja(1380, 110, 150, 120, '#58657d');
  texto('🔒', 1455, 170);
}
export function dibujarPlano(plano: Plano, seleccion?: Pieza) {
  fondo(plano.exterior);
  carcel();
  for (const p of plano.piezas) pieza(p, p === seleccion);
}
export function dibujar(s: SesionJuego) {
  const { terreno: t, partida } = s;
  const c = t.clima;
  fondo(!!t.mundo?.aire);
  if (t.mundo?.agua) {
    const lago = lagoActual(s);
    agua(lago.x, lago.y, c?.crecida ?? 0);
  }
  for (const [x, y, w, h] of t.muebles) {
    caja(x, y + 6, w, h, '#734942');
    caja(x, y, w, h, '#bc835e');
    caja(x + 4, y + 4, w - 8, Math.max(3, h - 10), '#eaa976');
  }
  t.mundo?.objetos.forEach(([x, y, w, h, tipo], i) => {
    if (!c?.quitados.includes(i))
      texto(iconos[tipo as Pieza['tipo']] ?? '◆', x + w / 2, y + h / 2, 37);
  });
  carcel();
  for (const f of t.ventiladores) texto(f.activo ? '🌀' : '⚙', f.x, f.y);
  const y = t.mundo?.salida ?? 722;
  caja(1474, y - 60, 55, 120, partida.modo === 'puerta' ? '#12b17b' : '#664439');
  texto(partida.modo === 'puerta' ? '➜' : '🚪', 1500, y, 42, 'white');
  for (const v of s.vecinos) {
    elipse(v.x, v.y + 18, 28, 10, '#25395933');
    texto(
      v.d
        ? '💤'
        : v.agente && v.tipo === 3
          ? '🐕‍🦺'
          : v.agente
            ? '👮'
            : v.jefe
              ? '🎃'
              : v.tipo === 3
                ? '🐶'
                : v.tipo === 4
                  ? '🐱'
                  : '🙂',
      v.x,
      v.y,
    );
    if (v.enojo || v.caza) texto('!', v.x, v.y - 36, 30, '#da2044');
  }
  for (const z of t.cocodrilos) texto('🐊', z.x, z.y, 60);
  for (const z of s.premios.corazones) texto('❤️', z.x, z.y, 36);
  for (const z of s.premios.botines) texto('🍔', z.x, z.y, 36);
  for (const p of jugadores(s)) {
    elipse(p.x, p.y, 29, 29, '#172342');
    elipse(p.x, p.y, 24, 24, colores[p.numero - 1]);
    texto(p.d ? '×' : String(p.numero), p.x, p.y, 30);
    if (p.reto) texto('?', p.x, p.y - 38, 32);
  }
  for (const n of s.nubes) {
    elipse(n.x, n.y, 12, 12, '#235242');
    elipse(n.x, n.y, 9, 9, n.rival ? '#ff9182' : '#d3ff57');
  }
  if (c?.tipo) {
    for (const z of c.volando) texto('📦', z.x, z.y, 32);
    if (c.tipo === 'lluvia' || c.tipo === 'ciclon') {
      const x = c.mitad === 1 ? 780 : 30,
        w = c.mitad ? 750 : 1500;
      caja(x, 110, w, 790, '#364f9944');
      for (let i = 0; i < 190; i++)
        caja(x + ((i * 283) % w), 110 + ((i * 567 + c.reloj * 450) % 770), 3, 19, '#d7edff');
    }
  }
  if (partida.modo !== 'juego') {
    caja(605, 119, 350, 52, '#182441');
    texto(partida.modo.toUpperCase(), 780, 145, 25, '#ffe690');
  }
}
