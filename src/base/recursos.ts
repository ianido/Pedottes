import { datos as opciones } from './parametros.ts';
import pedo from '../../audio/Fart.wav';
import eructo from '../../audio/Burp.wav';
import casa from '../../recursos/casa.png';
import arcade from '../../recursos/arcade.png';
import taller from '../../recursos/taller.png';
import figura0_izquierda from '../../recursos/figura-0-izquierda.png';
import figura0_derecha from '../../recursos/figura-0-derecha.png';
import figura0_suelo from '../../recursos/figura-0-suelo.png';
import figura1_izquierda from '../../recursos/figura-1-izquierda.png';
import figura1_derecha from '../../recursos/figura-1-derecha.png';
import figura1_suelo from '../../recursos/figura-1-suelo.png';
import figura2_izquierda from '../../recursos/figura-2-izquierda.png';
import figura2_derecha from '../../recursos/figura-2-derecha.png';
import figura2_suelo from '../../recursos/figura-2-suelo.png';
import figura3_izquierda from '../../recursos/figura-3-izquierda.png';
import figura3_derecha from '../../recursos/figura-3-derecha.png';
import figura3_suelo from '../../recursos/figura-3-suelo.png';
import figura4_izquierda from '../../recursos/figura-4-izquierda.png';
import figura4_derecha from '../../recursos/figura-4-derecha.png';
import figura4_suelo from '../../recursos/figura-4-suelo.png';
import figura5_izquierda from '../../recursos/figura-5-izquierda.png';
import figura5_derecha from '../../recursos/figura-5-derecha.png';
import figura5_suelo from '../../recursos/figura-5-suelo.png';
import figura6_izquierda from '../../recursos/figura-6-izquierda.png';
import figura6_derecha from '../../recursos/figura-6-derecha.png';
import figura6_suelo from '../../recursos/figura-6-suelo.png';

/** Las rutas se convierten en datos integrados para el archivo local y en URL con hash para la web. */
export const datos = {
  ...opciones,
  sonidos: [pedo, eructo].map((url) => url.replace('data:audio/wave;', 'data:audio/wav;')),
  fondos: [casa, arcade, taller],
  figuras: [
    [figura0_izquierda, figura0_derecha, figura0_suelo],
    [figura1_izquierda, figura1_derecha, figura1_suelo],
    [figura2_izquierda, figura2_derecha, figura2_suelo],
    [figura3_izquierda, figura3_derecha, figura3_suelo],
    [figura4_izquierda, figura4_derecha, figura4_suelo],
    [figura5_izquierda, figura5_derecha, figura5_suelo],
    [figura6_izquierda, figura6_derecha, figura6_suelo],
  ],
};
export const { Paso, Caida, Recarga, Duracion, Premio, inicio, Viento } = opciones;
