import qrcode from 'qrcode-generator';
import { avisoNombre, elemento, formulario } from '../base/pantalla.ts';
import { nombreValido } from '../juego/participantes.ts';
import { enlaceSala } from '../red/privada.ts';
import { remoto, type CanalPiloto } from '../red/piloto.ts';
import { dibujarRetrato } from './vestuario.ts';
import { trajes } from '../juego/vestuario.ts';

type Ficha = {
  numero: number;
  nombre: string;
  perfil: number;
  traje: number;
  listo: boolean;
  conectado: boolean;
};
type Espera = {
  jugadores: Ficha[];
  cupo: number;
  numero: number;
  preparados: boolean;
  duelo: boolean;
  fiesta: boolean;
  invitacion: string;
};
function retrato(p: Ficha) {
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 220;
  dibujarRetrato(canvas, p.perfil, p.traje);
  return canvas;
}
function valida(o: unknown): o is Espera {
  if (
    !o ||
    typeof o !== 'object' ||
    !('jugadores' in o) ||
    !Array.isArray(o.jugadores) ||
    !('cupo' in o) ||
    typeof o.cupo !== 'number' ||
    !Number.isInteger(o.cupo) ||
    o.cupo < 2 ||
    o.cupo > 10 ||
    !('preparados' in o && typeof o.preparados === 'boolean') ||
    !('duelo' in o && typeof o.duelo === 'boolean') ||
    !('fiesta' in o && typeof o.fiesta === 'boolean') ||
    !('numero' in o) ||
    !('invitacion' in o) ||
    typeof o.invitacion !== 'string' ||
    (o.invitacion && !/^[a-f0-9-]{36}$/.test(o.invitacion))
  )
    return false;
  return (
    o.jugadores.length > 0 &&
    o.jugadores.length <= o.cupo &&
    o.jugadores.every(
      (p) =>
        p &&
        nombreValido(p.nombre) &&
        Number.isInteger(p.perfil) &&
        p.perfil >= 0 &&
        p.perfil <= 4 &&
        Number.isInteger(p.traje) &&
        p.traje >= 0 &&
        p.traje < trajes.length &&
        Number.isInteger(p.numero) &&
        p.numero >= 1 &&
        p.numero <= 10 &&
        typeof p.listo === 'boolean' &&
        typeof p.conectado === 'boolean',
    ) &&
    o.jugadores.some((p) => p.numero === o.numero)
  );
}

function invitar(codigo: string, pase: string) {
  const enlace = enlaceSala(codigo, pase, remoto);
  const campo = elemento<HTMLInputElement>('urlSala');
  if (campo.value === enlace) return;
  const nota = elemento('notaEnlace');
  nota.textContent = campo.value
    ? 'Enlace renovado. Comparte el nuevo.'
    : location.protocol === 'http:'
      ? 'Solo para este equipo.'
      : 'Compártelo solo con tus amigos.';
  campo.value = enlace;
  campo.hidden = true;
  const qr = qrcode(0, 'M');
  qr.addData(enlace);
  qr.make();
  elemento<HTMLImageElement>('qrSala').src = qr.createDataURL(6, 24);
  elemento('copiarSala').onclick = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      if (campo.value === enlace) nota.textContent = '¡Enlace copiado!';
    } catch {
      campo.hidden = false;
      campo.select();
      nota.textContent = 'Selecciona y copia el enlace.';
    }
  };
}

export function mostrarEspera(canal: CanalPiloto, codigo: string, datos: unknown) {
  if (!valida(datos)) return canal.cerrar();
  const { jugadores, cupo, numero, preparados, duelo, fiesta, invitacion } = datos;
  const yo = jugadores.find((p) => p.numero === numero)!;
  const organizo = jugadores[0] === yo;
  const total = jugadores.length;
  const listos = jugadores.filter((j) => j.listo).length;
  avisoNombre.textContent = '';
  elemento('fondoMenu').hidden = false;
  formulario.hidden = true;
  elemento('espera').hidden = false;
  elemento('codigoSala').textContent = codigo;
  elemento('tipoSala').textContent =
    (duelo ? 'Competitivo' : 'Colaborativo') +
    '  ·  ' +
    (fiesta ? 'Fiesta' : 'Clásico') +
    '  ·  ' +
    total +
    ' de ' +
    cupo +
    ' jugadores';
  elemento('contadorSala').textContent = listos + ' de ' + total + ' listos';
  elemento('limiteSala').hidden = !organizo;
  elemento('cupoSala').textContent = 'Cupo ' + cupo;
  for (const [id, delta] of [
    ['restarCupo', -1],
    ['sumarCupo', 1],
  ] as const) {
    const b = elemento<HTMLButtonElement>(id);
    b.disabled = cupo + delta < Math.max(2, total) || cupo + delta > 10;
    b.onclick = () => canal.enviar({ op: 'cupo', valor: cupo + delta });
  }
  const plantel = elemento('plantel');
  plantel.replaceChildren();
  for (let i = 0; i < cupo; i++) {
    const p = jugadores[i];
    const fila = document.createElement('div');
    plantel.append(fila);
    if (!p) {
      fila.className = 'fichaSala vacia';
      fila.textContent = '＋  Plaza libre';
      continue;
    }
    fila.className = 'fichaSala' + (p.listo ? ' lista' : '') + (p === yo ? ' yo' : '');
    fila.append(retrato(p));
    const texto = document.createElement('div'),
      nombre = document.createElement('b'),
      estado = document.createElement('small');
    nombre.textContent = p.nombre + (p === yo ? ' (tú)' : '');
    nombre.title = nombre.textContent;
    estado.textContent =
      'J' +
      p.numero +
      ' · ' +
      (!p.conectado
        ? 'Reconectando…'
        : i === 0
          ? '★ Organiza'
          : p.listo
            ? '✓ Listo'
            : 'Sin confirmar');
    texto.append(nombre, estado);
    fila.append(texto);
    if (organizo && i > 0) {
      const quitar = document.createElement('button');
      quitar.textContent = '×';
      quitar.title = 'Retirar a ' + p.nombre;
      quitar.setAttribute('aria-label', quitar.title);
      quitar.onclick = () => {
        if (window.confirm('¿Retirar a ' + p.nombre + '? Se renovará el enlace de invitación.'))
          canal.enviar({ op: 'expulsar', numero: p.numero });
      };
      fila.append(quitar);
    }
  }
  elemento('invitaciones').hidden = !organizo;
  const guia = elemento('guiaSala');
  guia.hidden = organizo;
  if (organizo) invitar(codigo, invitacion);
  else {
    guia.innerHTML = '<h3>' + (yo.listo ? '¡Todo listo!' : '¿Nos vamos?') + '</h3><small></small>';
    guia.prepend(retrato(yo));
    guia.querySelector('small')!.textContent = yo.listo
      ? 'Cuando empiece la partida entrarás automáticamente.'
      : 'Pulsa ¡Listo! para avisar a ' + jugadores[0].nombre + '.';
  }
  const b = elemento<HTMLButtonElement>('accionSala');
  b.textContent = organizo ? '¡Empezar!' : yo.listo ? 'Aún no' : '¡Listo!';
  b.disabled = organizo && !preparados;
  b.onclick = () => canal.enviar(organizo ? { op: 'iniciar' } : { op: 'listo', valor: !yo.listo });
  elemento('estadoSala').textContent =
    total === 1
      ? 'Invita al menos a un amigo.'
      : preparados
        ? organizo
          ? '¡Todos listos!'
          : 'Esperando al organizador…'
        : 'Faltan ' + (total - listos) + ' por confirmar.';
  elemento('dejarSala').onclick = () => {
    canal.fallo = '';
    canal.cerrar();
  };
}
