# miniPeddo

[Jugar en Vercel](https://pedottes.vercel.app/miniPeddo) · [Guía ilustrada](https://pedottes.vercel.app/miniPeddo/docs)

Una sala WebRTC con hasta cuatro personas y un bot. El navegador que crea la sala ejecuta el mundo. Los invitados mandan órdenes y dibujan el resultado. Sin cuentas, sonidos, niveles ni servicios de almacenamiento.

## Abrir y jugar

Con Node.js 20 o posterior, desde la raíz de Pedottes ejecuta `node miniPeddo/servir.mjs`. Abre [el patio](http://127.0.0.1:4173/) y la [guía ilustrada](http://127.0.0.1:4173/docs/). Para cambiar de puerto añade, por ejemplo, `4174` al comando. Detén el servidor que iniciaste en la terminal con Ctrl+C. No hace falta instalar paquetes ni compilar. Al utilizar módulos del navegador se requiere HTTP, en lugar de abrir HTML con doble clic.

1. En Chrome pulsa **Crear partida**. Haz clic en el código para copiarlo.
2. Abre la misma URL en Edge en la misma computadora, pega las cinco cifras y pulsa **Unirme**. Mantén las ventanas visibles. El navegador puede ralentizar el reloj de una pestaña oculta.
3. Mueve tu ficha con las flechas. Pulsa **Espacio** una vez por nube. El último rumbo se recuerda al detenerse. Cada acierto suma un punto y duerme al objetivo durante 1,05 segundos. La ficha amarilla es un bot que solo camina.
4. Abre **F3** o **Red** en ambos lados. Usa **Salir** para abandonar la sala. Si sale el creador se acaba la sesión.

El servidor solo escucha en la dirección local de esta computadora. PeerJS 1.5.5 usa el servicio público de señalización y los servicios de conectividad configurados por la biblioteca, así que se necesita Internet. No hay servidor de juego dedicado. El código sirve para encontrar la sala, no como contraseña segura. Comparte el código con personas de confianza. Una red restrictiva puede impedir la conexión y no hay un servidor TURN propio.

## Para estudiar el modelo

![Red en estrella](docs/conexiones.svg)

La [guía](docs/index.html) incluye el recorrido de una tecla, el protocolo JSON, una calculadora de compensación y la lectura del panel. El formato usa milisegundos e identificadores estables para facilitar la enseñanza. No es compatible a nivel de mensajes con Pedottes.

| Demo                                          | Referencia en el proyecto principal                                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| [Reloj y teclado](src/app.mjs)                | Interfaz y controles del navegador                                                                                                 |
| [Sala](src/sala.mjs) y [canal](src/canal.mjs) | [Conexión](../src/red/conexion.ts), [admisión](../src/red/sala.ts), [WebRTC](../src/red/webrtc.ts) y [ping](../src/red/medidas.ts) |
| [Motor](src/motor.mjs)                        | [Simulación](../src/juego/simulacion.ts)                                                                                           |
| [Fotos por canal](src/fotos.mjs)              | [Mensajes](../src/red/mensajes.ts)                                                                                                 |
| [Réplica y suavizado](src/replica.mjs)        | [Réplica](../src/red/replica.ts), [invitado](../src/red/invitado.ts) y [latencia](../src/red/latencia.ts)                          |
| [Lienzo y sprites](src/dibujo.mjs)            | Presentación local                                                                                                                 |
| [Parámetros](src/ajustes.mjs)                 | Intervalos y límites de la demo                                                                                                    |

J1 ejecuta pasos de 10 ms. El movimiento de las personas se renueva mientras hay teclas activas. La parada se envía al instante. Las órdenes anteriores se descartan al confirmar una posterior. Los proyectiles y el marcador los decide exclusivamente J1. Se conserva el último impacto numerado para el panel. La demo omite las colas de eventos audiovisuales, el escenario con obstáculos, los minijuegos y las reglas de campaña. Las fichas pueden cruzarse libremente.

## Pruebas

Desde la raíz ejecuta `node --test miniPeddo/tests/red.test.mjs`. No requiere Internet. Cubre controles, tres réplicas con una conexión congestionada, bajas, reconciliación, interpolación, historial y límites. Para probar el transporte real sigue los pasos anteriores y comprueba que los puntos se ven en ambas ventanas.

## Dependencia incluida

[PeerJS 1.5.5](https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js) bajo [licencia MIT](vendor/LICENSE.txt). La copia de `vendor` es el archivo minificado del proveedor y coincide con el SHA-384 usado por el juego principal. El resto de la demo usa módulos JavaScript nativos.

## Publicación

La compilación web de Pedottes copia los archivos públicos de esta carpeta en `publicacion/web/miniPeddo`. Si añades un módulo o recurso, inclúyelo en `publicarMiniPeddo` dentro de [scripts/compilar.mts](../scripts/compilar.mts). El servidor de desarrollo y las pruebas se quedan en el repositorio. La demo local sigue funcionando por separado.
