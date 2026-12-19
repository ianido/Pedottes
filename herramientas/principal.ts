import { catalogoBase } from '../src/motor/catalogo.ts';
import { versionMotor } from '../src/motor/repeticion.ts';
import { solucion } from '../src/juego/retos.ts';
import { simular, reproducir, intervenciones, type Archivo } from './simulador.ts';
import { ejemplo, medidas, validar, jugadores, type Pieza } from './planos.ts';
import { lienzo, dibujar, dibujarPlano, iconos, colores } from './vista.ts';

const el = (id: string) => document.getElementById(id)!;
const campo = (id: string) => el(id) as HTMLInputElement;
const numero = (id: string) => Number(campo(id).value);
const nota = (texto: string) => (el('nota').textContent = texto);
const seguro = (f: () => void) => {
  try {
    f();
  } catch (error) {
    nota(error instanceof Error ? error.message : 'No se pudo realizar la acción');
  }
};
const boton = (id: string, f: () => void) => (el(id).onclick = () => seguro(f));
function agregar(id: string, nombre: string, f: () => void) {
  const b = document.createElement('button');
  b.textContent = nombre;
  b.onclick = () => seguro(f);
  el(id).append(b);
}
el('version').textContent = 'V ' + versionMotor + ' · LOCAL';
catalogoBase.niveles.forEach((n, i) =>
  el('sala').append(new Option(i + 1 + ' · ' + n.id, String(i))),
);
el('sala').append(new Option('Mi escenario', '-1'));
campo('sala').value = '5';

let plano = structuredClone(ejemplo),
  seleccion: Pieza | undefined,
  herramienta: Pieza['tipo'] | undefined;
let prueba: ReturnType<typeof simular>, repeticion: ReturnType<typeof reproducir> | undefined;
let pausa = false,
  editar = false,
  acumulado = 0;
const teclas = new Set<string>();
const sesion = () => repeticion?.s ?? prueba.s;
const grabacion = () => repeticion?.lector.cinta ?? prueba.grabador.guardar();
function detener(valor: boolean) {
  pausa = valor;
  el('pausa').textContent = pausa ? 'Continuar' : 'Pausar';
  acumulado = 0;
}
function mostrar(diseno: boolean) {
  editar = diseno;
  el('diseno').hidden = !editar;
  for (const id of ['ajustes', 'reloj', 'ayuda', 'equipo']) el(id).hidden = editar;
  el('editor').setAttribute('aria-pressed', String(editar));
  el('juego').setAttribute('aria-pressed', String(!editar));
  nota('');
  teclas.clear();
}
function iniciar() {
  const sala = numero('sala');
  prueba = simular({
    sala: sala === -1 ? 5 : sala,
    cantidad: numero('cantidad'),
    semilla: numero('semilla'),
    rtt: numero('rtt'),
    competitivo: campo('duelo').checked,
    plano: sala === -1 ? structuredClone(plano) : undefined,
  });
  repeticion = undefined;
  mostrar(false);
  detener(false);
  nota('Grabando localmente · Los cambios de ajustes se aplican al reiniciar.');
}
function repetir(archivo: Archivo) {
  repeticion = reproducir(archivo);
  mostrar(false);
  detener(false);
  nota('Reproducción · comprobación de estado cada 5 s');
}
boton('editor', () => mostrar(true));
boton('juego', () => mostrar(false));
boton('iniciar', iniciar);
boton('pausa', () => detener(!pausa));
boton('paso', () => {
  detener(true);
  avanzar();
});
boton('repetir', () => repetir(grabacion()));
const etiquetas = [
  'Jefe',
  'Policía',
  'Perro policía',
  'Cocodrilo',
  'Lluvia',
  'Terremoto',
  'Ciclón',
  'OVNI',
  '+1 vida',
  'Comida',
  'Rapidez',
  '+ Jugador',
  '− Jugador',
  'Siguiente tras resumen',
];
intervenciones.forEach((tipo, i) =>
  agregar('acciones', etiquetas[i], () => {
    if (repeticion) throw Error('Reinicia para intervenir en una partida');
    prueba.grabador.ejecutar({ tipo });
    nota('Orden enviada · ' + etiquetas[i]);
  }),
);

// El archivo permanece en el equipo. Se valida antes de sustituir la prueba o el plano.
function descargar(nombre: string, objeto: unknown) {
  const a = document.createElement('a');
  a.download = nombre + '.json';
  a.href = URL.createObjectURL(new Blob([JSON.stringify(objeto)], { type: 'application/json' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
boton('guardar', () => descargar('escenario', validar(plano)));
boton('exportar', () => descargar('repeticion', grabacion()));
const archivo = campo('archivo');
function abrir(esPlano: boolean) {
  archivo.value = '';
  archivo.onchange = async () => {
    const fichero = archivo.files?.[0];
    if (!fichero) return;
    if (fichero.size > 32e6) {
      nota('Archivo demasiado grande');
      return;
    }
    const texto = await fichero.text();
    seguro(() => {
      const datos = JSON.parse(texto);
      if (esPlano) {
        plano = validar(datos);
        seleccion = undefined;
        herramienta = undefined;
        sincronizar();
        nota('Escenario cargado');
      } else repetir(datos);
    });
  };
  archivo.click();
}
boton('abrir', () => abrir(true));
boton('importar', () => abrir(false));

// El editor trabaja con centros en coordenadas de juego, también en ventanas escaladas.
function sincronizar() {
  campo('exterior').checked = plano.exterior;
  for (const r of ['lluvia', 'sismo', 'ciclon', 'ovni']) {
    campo(r).checked = plano.riesgos.includes(r);
    campo(r).disabled = r !== 'sismo' && !plano.exterior;
  }
}
for (const r of ['lluvia', 'sismo', 'ciclon', 'ovni']) {
  const etiqueta = document.createElement('label'),
    entrada = document.createElement('input');
  etiqueta.className = 'linea';
  entrada.type = 'checkbox';
  entrada.id = r;
  entrada.onchange = () => {
    plano.riesgos = plano.riesgos.filter((v) => v !== r);
    if (entrada.checked) plano.riesgos.push(r);
  };
  etiqueta.append(
    entrada,
    { sismo: 'Sismo', lluvia: 'Lluvia', ciclon: 'Ciclón', ovni: 'OVNI' }[r] ?? r,
  );
  el('riesgos').append(etiqueta);
}
sincronizar();
campo('exterior').onchange = () => {
  plano.exterior = campo('exterior').checked;
  if (!plano.exterior) plano.riesgos = plano.riesgos.filter((r) => r === 'sismo');
  sincronizar();
  nota(plano.exterior ? 'Exterior' : 'Interior · quita el lago si está presente');
};
for (const tipo of Object.keys(iconos) as Pieza['tipo'][]) {
  agregar(
    'piezas',
    iconos[tipo] +
      ' ' +
      (({ arbol: 'árbol', policia: 'policía' } as Record<string, string>)[tipo] ?? tipo),
    () => {
      herramienta = tipo;
      nota('Toca el plano para colocar ' + tipo);
    },
  );
}
function borrar() {
  if (seleccion) plano.piezas = plano.piezas.filter((p) => p !== seleccion);
  seleccion = undefined;
  herramienta = undefined;
}
boton('borrar', borrar);
boton('validar', () => {
  validar(plano);
  nota('Plano válido · rutas por tierra comprobadas');
});
boton('probar', () => {
  validar(plano);
  campo('sala').value = '-1';
  iniciar();
});
function cursor(e: PointerEvent) {
  const r = lienzo.getBoundingClientRect();
  return {
    x: Math.round(((e.clientX - r.left) * 1560) / r.width),
    y: 80 + Math.round(((e.clientY - r.top) * 850) / r.height),
  };
}
let arrastre: { x: number; y: number } | undefined;
lienzo.onpointerdown = (e) => {
  const { x, y } = cursor(e);
  lienzo.focus();
  if (!editar) {
    if (!repeticion && !campo('auto').checked) {
      const p = prueba.s.partida.heroe;
      prueba.enviar(1, { tipo: 'disparar', x: x - p.x, y: y - p.y });
    }
    return;
  }
  if (herramienta) {
    seleccion = { tipo: herramienta, x: herramienta === 'puerta' ? 1500 : x, y };
    plano.piezas.push(seleccion);
    herramienta = undefined;
    nota('Pieza colocada');
  } else
    seleccion = plano.piezas
      .slice()
      .reverse()
      .find(
        (p) =>
          Math.abs(p.x - x) <= medidas[p.tipo][0] / 2 &&
          Math.abs(p.y - y) <= medidas[p.tipo][1] / 2,
      );
  if (seleccion) {
    arrastre = { x: seleccion.x - x, y: seleccion.y - y };
    lienzo.setPointerCapture(e.pointerId);
  }
};
lienzo.onpointermove = (e) => {
  if (!editar || !seleccion || !arrastre) return;
  const p = cursor(e);
  seleccion.x = seleccion.tipo === 'puerta' ? 1500 : p.x + arrastre.x;
  seleccion.y = p.y + arrastre.y;
};
lienzo.onlostpointercapture = () => (arrastre = undefined);
window.onkeydown = (e) => {
  if (document.activeElement !== lienzo) return;
  if (editar && e.key === 'Delete') borrar();
  if (editar || repeticion) return;
  teclas.add(e.code);
  if (e.code.startsWith('Arrow')) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyE') prueba.enviar(1, { tipo: 'interactuar' });
  const reto = prueba.s.partida.heroe.reto;
  if (e.code === 'KeyR' && reto) prueba.enviar(1, { tipo: 'responder', respuesta: solucion(reto) });
};
window.onkeyup = (e) => teclas.delete(e.code);
window.onblur = () => teclas.clear();
function avanzar() {
  if (repeticion) {
    repeticion.lector.avanzar();
    if (repeticion.lector.fin) {
      detener(true);
      nota('Repetición verificada · coincide el estado final');
    }
    return;
  }
  const auto = campo('auto').checked;
  if (!auto && prueba.grabador.cinta.pasos % 5 === 0) {
    const pulso = (a: string, b: string) => Number(teclas.has(a) || teclas.has(b));
    const x = pulso('KeyD', 'ArrowRight') - pulso('KeyA', 'ArrowLeft'),
      y = pulso('KeyS', 'ArrowDown') - pulso('KeyW', 'ArrowUp');
    prueba.enviar(1, { tipo: 'mover', x, y, distancia: x || y ? 25 : 0 });
  }
  prueba.avanzar(auto);
}
let ultimo = performance.now(),
  muestra = ultimo,
  cuadros = 0,
  fps = 0;
function cuadro(t: number) {
  const dt = Math.min(100, t - ultimo);
  ultimo = t;
  cuadros++;
  if (t - muestra >= 500) {
    fps = Math.round((1000 * cuadros) / (t - muestra));
    cuadros = 0;
    muestra = t;
  }
  if (editar) {
    dibujarPlano(plano, seleccion);
    el('titulo').textContent = 'Mi escenario';
    el('estado').textContent = 'EDICIÓN';
    el('metricas').textContent = plano.piezas.length + ' piezas';
  } else {
    if (!pausa) {
      acumulado += dt * numero('ritmo');
      try {
        while (acumulado >= 10 && !pausa) {
          acumulado -= 10;
          avanzar();
        }
      } catch (error) {
        detener(true);
        nota(String(error));
      }
    }
    const s = sesion(),
      p = s.partida;
    dibujar(s);
    el('estado').textContent =
      (repeticion ? 'REPETICIÓN' : 'SIMULACIÓN') + (pausa ? ' · PAUSA' : '');
    el('titulo').textContent =
      s.terreno.mundo?.nombre ?? s.catalogo.niveles[p.sala].id.toUpperCase();
    el('metricas').textContent =
      fps +
      ' FPS · ' +
      (s.vecinos.length + s.nubes.length + s.terreno.cocodrilos.length + 1 + s.extras.length) +
      ' entidades' +
      (repeticion ? '' : ' · RTT ' + prueba.rtt + ' ms');
    el('tiempo').textContent =
      p.tiempo.toFixed(2) +
      ' s · ' +
      p.puntos +
      ' pts' +
      (s.terreno.clima?.tipo ? ' · ' + s.terreno.clima.tipo : '');
    if (!cuadros || !el('equipo').childElementCount || pausa) {
      el('equipo').replaceChildren(
        ...jugadores(s).map((j) => {
          const nodo = document.createElement('span');
          nodo.style.borderColor = colores[j.numero - 1];
          nodo.textContent =
            j.nombre +
            ' · ' +
            j.vidas +
            ' ♥ · ' +
            j.tantos +
            ' pts' +
            (j.poder && j.poder.fin > p.tiempo ? ' · ' + j.poder.tipo : '');
          return nodo;
        }),
      );
    }
  }
  requestAnimationFrame(cuadro);
}
iniciar();
requestAnimationFrame(cuadro);
