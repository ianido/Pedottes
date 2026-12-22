import { pilotoLocal } from '../red/piloto.ts';
/** Navegación por las tarjetas de configuración y validación del perfil. */

import { ajustes, niveles } from '../base/parametros.ts';
import { elemento, formulario, avisoNombre, campo, nombreValido } from '../base/pantalla.ts';
import { park, img, icon, art } from './ilustraciones.ts';
import { verTabla, marcasLocales } from './records.ts';
import { interfazLocal, partida } from './sesion.ts';
import { tactil } from '../base/pantalla.ts';
import { perfiles } from '../juego/equipo.ts';

const keys = ['solo', 'multi', 'cup', 'book'];
const labels = ['Un jugador', 'Multijugador', 'Récords', 'Cómo jugar'];
const descs = [
  'A tu ritmo, en ' + niveles.length + ' salas',
  'Crea una partida o únete',
  'Los mejores puntajes',
  'Controles y poderes',
];
const colors = ['#bef767', '#68dff6', '#ffcc56', '#ff99c1'];
type PasoMenu = [
  titulo: string,
  pregunta: string,
  detalle: string,
  tarjetas?: [string, string, string, string][],
];
const pasosMenu: Record<string, PasoMenu> = {
  accion: [
    'Amigos',
    'Multijugador',
    pilotoLocal()
      ? 'Piloto local · Hasta diez jugadores por partida.'
      : 'Hasta cuatro jugadores por partida.',
    [
      ['crear', 'flag', 'Crear partida', 'Recibe un código y compártelo con tus amigos.'],
      ['unir', 'multi', 'Unirse', 'Entra con el código de cinco cifras.'],
    ],
  ],
  reglas: [
    'Modo',
    '¿Equipo o rivales?',
    'El anfitrión elige para todos.',
    [
      ['equipo', 'multi', 'Colaborativo', 'Sumen impactos y ayúdense a superar cada sala.'],
      [
        'duelo',
        'cup',
        'Competitivo',
        `${ajustes.balance.segundosCompetitivo} segundos por sala. Gana quien consiga más puntos.`,
      ],
    ],
  ],
  fiestero: [
    'Partida',
    'Elige tu aventura',
    'Recorre las ' + niveles.length + ' salas de Pedottes.',
    [
      ['no', 'flag', 'Clásico', 'Pasa de una sala a la siguiente sin minijuegos.'],
      ['si', 'party', 'Fiesta', 'Juega 3 minijuegos entre salas y gana vidas extra.'],
    ],
  ],
  codigo: ['Código', '¿Cuál es el código?', 'Escribe las cinco cifras que comparte el anfitrión.'],
  personajes: ['Personaje', '¿Quién vas a ser?', 'Elige un apodo. Evita poner tu nombre real.'],
  curso: [
    'Preguntas',
    '¿Qué preguntas quieres?',
    `Tienes ${ajustes.balance.segundosReto} segundos para responder en el cofre o en la cárcel.`,
    [
      ['cuentas', 'math', 'Cuentas', 'Sumas y restas con dos y tres cifras.'],
      ['mixto', 'earth', 'Variadas', 'Cuentas, animales y cultura general.'],
      ['reto', 'bulb', 'Difíciles', 'Lógica, inglés y retos de cultura.'],
    ],
  ],
};
let etapaMenu = 0;

function rutaMenu() {
  const varios = elemento('tipo').value === 'multi';
  return [
    ...(varios
      ? elemento('accion').value === 'crear'
        ? ['accion', 'reglas', 'fiestero']
        : ['accion', 'codigo']
      : ['fiestero']),
    'personajes',
    'curso',
  ];
}

export function montarInicio() {
  if (pilotoLocal())
    elemento('ayudaGrupo').textContent =
      'Piloto local para diez. Abre otra pestaña en este equipo y comparte las cinco cifras. La sala sigue si sale el creador. Tras el resumen pasarán juntos automáticamente.';
  formulario.addEventListener('keydown', (e) => {
    if (
      e.key === 'Enter' &&
      e.target instanceof Element &&
      e.target.classList.contains('pick') &&
      e.target.getAttribute('aria-pressed') === 'true'
    ) {
      e.preventDefault();
      formulario.requestSubmit();
    }
  });
  const ajustar = () =>
    (elemento('pantalla').style.transform =
      'scale(' + Math.min(innerWidth / 1280, innerHeight / 768) + ')');
  ajustar();
  window.addEventListener('resize', ajustar);
  elemento('casa').innerHTML =
    park() +
    '<div class="bHome"><button type="button" id="musicaInicio" aria-pressed="false"><span aria-hidden="true">♫</span><b>Activar música</b><i aria-hidden="true"></i></button><h1>PEDOTTES!</h1><div class="group">' +
    img(5, 119) +
    img(2, 220) +
    img(0, 254) +
    img(1, 213) +
    img(4, 126) +
    '</div><button class="ribbon" id="marcaPortada">' +
    icon('cup', 38) +
    '<span></span></button><div class="sign"><h2>¿Cómo quieres jugar?</h2>' +
    keys
      .map(
        (k, i) =>
          '<button class="road" id="' +
          (i === 3 ? 'abrirManual' : k) +
          '" style="--c:' +
          colors[i] +
          '">' +
          art(k, 69) +
          '<span><b>' +
          labels[i] +
          '</b><small>' +
          descs[i] +
          '</small></span><i>›</i></button>',
      )
      .join('') +
    '</div>' +
    '<footer id="version">por Israel G. <a href="https://github.com/ianido/Pedottes" target="_blank" rel="noopener noreferrer">GitHub ↗</a><span>Pedottes · 3.2.2</span></footer></div>';
  for (const id of ['solo', 'multi']) {
    elemento(id).onclick = () => {
      elemento('tipo').value = id;
      etapaMenu = 0;
      opciones();
      abrirMenu(false);
      mostrarPaso();
    };
  }
  elemento('cup').onclick = elemento('marcaPortada').onclick = () => {
    abrirMenu(true);
    verTabla();
  };
  for (const b of document.querySelectorAll<HTMLElement>('#inicio .close')) {
    b.onclick = inicioMenu;
  }
  elemento('retroceso').onclick = () => {
    if (!etapaMenu) {
      return inicioMenu();
    }
    etapaMenu--;
    mostrarPaso();
  };
  elemento('codigo').oninput = () => {
    elemento('codigo').value = elemento('codigo').value.replace(/\D/g, '');
    avisoNombre.textContent = '';
  };
}

function abrirMenu(tabla: boolean) {
  elemento('casa').inert = true;
  elemento('fondoMenu').hidden = false;
  formulario.hidden = tabla;
  elemento('tabla').hidden = !tabla;
  avisoNombre.textContent = '';
  if (tabla) {
    elemento('tabla').querySelector<HTMLElement>('.close')?.focus();
  }
}

export function inicioMenu() {
  elemento('casa').inert = false;
  elemento('fondoMenu').hidden = true;
  avisoNombre.textContent = '';
  elemento('publicar').checked = false;
  elemento('codigo').value = '';
  const top = marcasLocales().sort((a, b) => b.pts - a.pts)[0];
  elemento('marcaPortada').querySelector('span')!.textContent = top
    ? 'Récord local · ' + top.apodo + ' · ' + top.pts + ' pts'
    : '¿Quién logrará el primer récord?';
}

function mostrarPaso() {
  const ruta = rutaMenu();
  const id = ruta[etapaMenu];
  const [, pregunta, detalle, lista] = pasosMenu[id];
  avisoNombre.textContent = '';
  elemento('pasos').innerHTML = ruta
    .map(
      (k, i) =>
        '<span class="' +
        (i === etapaMenu ? 'current' : '') +
        '">' +
        (i + 1) +
        '　' +
        pasosMenu[k][0] +
        '</span>',
    )
    .join('');
  elemento('tituloPaso').textContent = pregunta;
  elemento('explica').textContent = detalle;
  elemento('personajes').hidden = id !== 'personajes';
  elemento('codigo').hidden = id !== 'codigo';
  elemento('consentir').hidden = id !== 'curso' || !interfazLocal.servidorListo;
  elemento('siguientePaso').textContent = id === 'curso' ? '¡A jugar!' : 'Siguiente　›';
  const grupo = elemento('tarjetas');
  grupo.hidden = !lista;
  grupo.replaceChildren();
  if (lista) {
    for (const [valor, dibujo, etiqueta, info] of lista) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick';
      b.setAttribute('aria-pressed', String(elemento<HTMLInputElement>(id).value === valor));
      b.innerHTML = art(dibujo, 114) + '<b>' + etiqueta + '</b><small>' + info + '</small>';
      b.onclick = () => {
        elemento<HTMLInputElement>(id).value = valor;
        mostrarPaso();
      };
      grupo.append(b);
    }
  }
  if (tactil) {
    campo.blur();
    elemento('codigo').blur();
  } else if (id === 'codigo') {
    elemento('codigo').focus();
  } else if (id === 'personajes') {
    campo.focus();
  } else {
    grupo.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({
      preventScroll: true,
    });
  }
}

export function continuarMenu() {
  const id = rutaMenu()[etapaMenu];
  if (id === 'codigo' && !validarModo()) {
    return false;
  }
  if (
    id === 'personajes' &&
    !nombreValido(campo.value.normalize('NFC').trim().replace(/\s+/gu, ' '))
  ) {
    avisoNombre.textContent = 'Escribe un apodo de hasta 16 letras.';
    campo.focus();
    return false;
  }
  if (id === 'curso') {
    return true;
  }
  etapaMenu++;
  mostrarPaso();
  return false;
}

export function opciones() {
  const multi = elemento('tipo').value === 'multi';
  elemento('ayuda').textContent =
    partida.perfil === 4
      ? 'Toca para capturar. Solo disparas con comida.'
      : multi
        ? 'Comparte el código solo con amigos. Verán tu apodo.'
        : 'Elige un personaje y prueba sus disfraces con las flechas.';
}

export function validarModo() {
  if (
    elemento('tipo')?.value === 'multi' &&
    elemento('accion').value === 'unir' &&
    !/^\d{5}$/.test(elemento('codigo').value)
  ) {
    avisoNombre.textContent = 'Escribe los cinco dígitos de la partida.';
    return false;
  }
  return true;
}

export function elegirPerfil() {
  const grupo = document.querySelector('#equipo');
  if (!grupo?.append) {
    return;
  }
  perfiles.forEach((nombre, i) => {
    const b = document.createElement('button');
    const im = document.createElement('canvas');
    b.type = 'button';
    b.className = 'pick';
    im.width = 200;
    im.height = 220;
    im.setAttribute('aria-hidden', 'true');
    b.append(im, nombre);
    grupo.append(b);
    b.onclick = () => {
      partida.perfil = i;
      Array.from(grupo.children).forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
      opciones();
    };
  });
  (grupo.children[0] as HTMLButtonElement).click();
}
