import { readFile } from 'node:fs/promises';
import { ensayarFeria } from './feria.ts';
import { crearServidor } from './servidor.ts';
import { accesoPrivado } from './acceso.ts';
const privado = process.argv.includes('--internet')
  ? accesoPrivado(process.env.RENDER_EXTERNAL_HOSTNAME ?? '', process.env.PILOTO_CLAVE ?? '')
  : undefined;
const pagina = await readFile('index.html', 'utf8');
const server = crearServidor(
  process.argv.includes('--feria')
    ? pagina.replace('<title>', '<meta name="feria" content="bots"><title>')
    : pagina,
  privado,
);
try {
  const feria = process.argv.includes('--feria');
  const puerto = privado ? Number(process.env.PORT) : feria ? 3211 : 3210;
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535 || (privado && feria))
    throw Error('Configuración de arranque inválida');
  const url = await server.abrir(puerto, privado ? '0.0.0.0' : '127.0.0.1');
  if (feria) {
    ensayarFeria(server, url);
    console.log(
      'Ensayo de la feria. Crea una partida multijugador, espera a nueve bots y pulsa F3.',
    );
  }
  console.log('Piloto de Pedottes ·', privado?.origen ?? url, '· Ctrl+C para cerrar');
} catch (error) {
  server.cerrar();
  throw error;
}
process.once('SIGINT', () => server.cerrar());
process.once('SIGTERM', () => server.cerrar());
