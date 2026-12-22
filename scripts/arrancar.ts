import { readFile } from 'node:fs/promises';
import { ensayarFeria } from './feria.ts';
import { crearServidor } from './servidor.ts';
const server = crearServidor(await readFile('index.html', 'utf8'));
try {
  const feria = process.argv.includes('--feria');
  const url = await server.abrir(feria ? 3211 : 3210);
  if (feria) {
    ensayarFeria(server, url);
    console.log(
      'Ensayo de la feria. Crea una partida multijugador, espera a nueve bots y pulsa F3.',
    );
  }
  console.log('Piloto local de Pedottes ·', url, '· Ctrl+C para cerrar');
} catch (error) {
  server.cerrar();
  throw error;
}
process.once('SIGINT', () => server.cerrar());
