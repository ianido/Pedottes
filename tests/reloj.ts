/** esbuild sustituye solo config/juego.json para esta prueba del reloj del duelo. */
import { SesionJuego } from '../src/motor/sesion.ts';
import { iniciar, tiempo } from '../src/juego/salas.ts';
import { admitir } from '../src/juego/participantes.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';

const sesion = new SesionJuego();
sesion.partida.competitivo = true;
sesion.enlace.codigo = '12345';
iniciar(sesion, 0);
admitir(sesion, { nombre: 'Bot', perfil: 1 });
simularIntervalo(sesion, 1);
export const reloj = tiempo(sesion);
