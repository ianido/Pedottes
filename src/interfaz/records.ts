/** Récords locales y publicación opcional de apodos con consentimiento. */
import { nombreValido, elemento } from '../base/pantalla.ts';
import { order, img } from './ilustraciones.ts';
import { interfazLocal, partida, enlace } from './sesion.ts';
const modalidades = ['Individual', 'Colaborativo', 'Competitivo'];
let publicarMarca = false;
let marcaAnterior = '';
let tipoTabla = 0;
let remota = false;
let consulta = 0;
const claveMarcas = 'pedottes.marcas.v1';

interface Marca {
  apodo: string;
  modo: number;
  perfil: number;
  pts: number;
  sala: number;
}
function esMarca(m: unknown): m is Marca {
  if (!m || typeof m !== 'object') return false;
  return (
    'apodo' in m &&
    nombreValido(m.apodo) &&
    'pts' in m &&
    Number.isInteger(m.pts) &&
    'perfil' in m &&
    typeof m.perfil === 'number' &&
    Number.isInteger(m.perfil) &&
    order[m.perfil] != null &&
    'sala' in m &&
    Number.isInteger(m.sala) &&
    'modo' in m &&
    Number.isInteger(m.modo)
  );
}
export function marcasLocales(): Marca[] {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(claveMarcas) ?? '[]');
    if (Array.isArray(datos)) return datos.filter(esMarca);
  } catch {}
  return [];
}

async function leerServidor(tipo: number) {
  const r = await fetch('/api/records?modo=' + tipo, {
    signal: AbortSignal.timeout(4500),
  });
  if (!r.ok) {
    throw Error();
  }
  const a: unknown = await r.json();
  if (!Array.isArray(a)) {
    throw Error();
  }
  return a
    .map((m: unknown) => ({ ...(typeof m === 'object' && m ? m : {}), modo: tipo }))
    .filter(esMarca);
}
if (
  elemento('pantalla') &&
  location.protocol === 'https:' &&
  !document.documentElement?.dataset?.piloto
) {
  leerServidor(0)
    .then(() => {
      interfazLocal.servidorListo = true;
    })
    .catch(() => {});
}

export function iniciarMarca() {
  marcaAnterior = '';
  publicarMarca = interfazLocal.servidorListo && elemento('publicar')?.checked;
}

export function registrarMarca(forzar = false) {
  if (
    !partida.jugador ||
    !partida.heroe.tantos ||
    (!forzar && !['resumen', 'reintento', 'victoria', 'derrota'].includes(partida.modo))
  ) {
    return;
  }
  const id = enlace.codigo ? (partida.competitivo ? 2 : 1) : 0;
  const marca = {
    apodo: partida.jugador,
    modo: id,
    perfil: partida.perfil,
    pts: enlace.codigo ? partida.heroe.tantos : partida.puntos,
    sala: partida.sala + 1,
  };
  const json = JSON.stringify(marca);
  if (marcaAnterior === json) {
    return;
  }
  marcaAnterior = json;
  const lista = marcasLocales();
  const prev = lista.find((m) => m.modo === id && m.apodo === partida.jugador);
  if (!prev || prev.pts < marca.pts) {
    const grupo = lista
      .filter((m) => m.modo === id && m !== prev)
      .concat(marca)
      .sort((a, b) => b.pts - a.pts)
      .slice(0, 10);
    try {
      localStorage.setItem(
        claveMarcas,
        JSON.stringify([...lista.filter((m) => m.modo !== id), ...grupo]),
      );
    } catch {}
  }
  if (publicarMarca) {
    fetch('/api/records', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: json,
      keepalive: true,
    }).catch(() => {});
  }
}

export async function verTabla() {
  const turno = ++consulta;
  const filas = elemento('filasTabla');
  const nota = elemento('notaTabla');
  function tabs(id: string, lista: string[], valor: number, cambio: (i: number) => void) {
    const grupo = elemento(id);
    grupo.replaceChildren();
    lista.forEach((s, i) => {
      const b = document.createElement('button');
      b.textContent = s;
      b.setAttribute('aria-pressed', String(i === valor));
      b.onclick = () => {
        cambio(i);
        verTabla();
      };
      grupo.append(b);
    });
  }
  tabs('modosTabla', modalidades, tipoTabla, (i) => (tipoTabla = i));
  tabs(
    'origenTabla',
    interfazLocal.servidorListo ? ['Este navegador', 'Mundial'] : ['Este navegador'],
    Number(remota),
    (i) => (remota = !!i),
  );
  filas.textContent = 'Cargando…';
  nota.textContent = 'Mejor puntuación de cada apodo · Top 5';
  let lista: Marca[];
  try {
    lista = remota
      ? await leerServidor(tipoTabla)
      : marcasLocales().filter((m) => m.modo === tipoTabla);
  } catch {
    if (turno === consulta) {
      filas.textContent = 'Sin conexión. Consulta tus récords locales.';
    }
    return;
  }
  if (turno !== consulta) {
    return;
  }
  filas.replaceChildren();
  if (!lista.length) {
    filas.textContent = '¡Juega para conseguir el primer récord!';
  }
  lista.slice(0, 5).forEach((m, i) => {
    const row = document.createElement('div');
    row.className = 'line' + (i ? '' : ' first');
    row.innerHTML =
      '<i>0' +
      (i + 1) +
      '</i>' +
      img(order[m.perfil], 46) +
      '<span><b></b><small></small></span><strong></strong>';
    row.querySelector('b')!.textContent = m.apodo;
    row.querySelector('small')!.textContent = 'Sala ' + m.sala;
    row.querySelector('strong')!.textContent = m.pts + ' pts';
    filas.append(row);
  });
}
