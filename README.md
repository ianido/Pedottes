# Pedottes

**[Documentación de arquitectura y reglas](doc/README.md)** · [Mapa de módulos](doc/05-modulos.md) · [Parámetros](doc/04-parametros.md) · [Guía de cambios](doc/08-cambios.md) · [Despliegue](doc/09-despliegue.md)

Juego de navegador en español para computadora y teléfono. [Jugar en línea](https://pedottes.vercel.app/) o descargar el repositorio, extraerlo y abrir **index.html** con doble clic. No hace falta instalar nada ni iniciar un servidor.

Elige **Un jugador** o **Multijugador** y sigue las tarjetas de configuración. Consigue 6 impactos en la casa y 8 en el salón arcade. Cruza la puerta verde al terminar cada sala. En el taller, cada dos desmayos de personas aparece Calabú o la policía. Supera tres encuentros para pasar a la feria. Allí hay dos rondas con dos jefes simultáneos. Uno lanza nubes rosas. En la quinta sala, el patinódromo, consigue 12 impactos. Los vecinos disparan por iniciativa propia, la policía patrulla en patines y las mascotas pueden pelear. Si oyes un gruñido, aléjate antes de que empiece la persecución.

El policía no lanza pedos. En solitario atrapa vecinos y jefes por contacto. En competitivo atrapa jugadores y los lleva a la cárcel. Para salir, escribe la respuesta a una suma con llevada o una resta con préstamo y pulsa Enter. Puedes volver a intentarlo sin perder vidas. Tanto el cofre como la cárcel tienen un límite de 30 segundos por pregunta. Los errores no reinician el reloj. Al vencer el plazo se sale de la cárcel o se consume el cofre sin premio. Al abrirse la salida se cierran las preguntas pendientes de todos los jugadores.

## Versión 3.4.2

**Multijugador → Crear partida o Unirse** usa servidores registrados para grupos de hasta diez. Comparte el código, el enlace o el QR. El dado propone nuevos apodos. En **Opciones avanzadas** se conservan WebRTC clásico y el acceso privado con clave. [Guía del directorio, Supabase y administración](doc/18-directorio.md).

El [piloto Node.js](doc/18-cadencia.md) apunta a 20 estados por segundo. Reutiliza los bytes comunes de PD1 y negocia compresión WebSocket. Para probar la cadencia local usa `npm run medir:cadencia` con Node 24.

**[Prueba por Internet con diez jugadores](doc/17-piloto-internet.md)**. El servidor usa WebSocket binario PD1. Incluye una plantilla de Render con acceso privado. Para comparar el tráfico con JSON usa `npm run medir:trafico`.

**[Piloto local para diez jugadores](doc/16-piloto.md)**. Con Node 24 y las dependencias instaladas, usa `npm run piloto:feria` para jugar contra nueve bots o `npm run piloto` para crear partidas entre pestañas. El archivo autónomo y la opción Clásico en Vercel mantienen cuatro plazas por WebRTC. F3 muestra también el p95 del tiempo entre cuadros y los cuadros de más de 25 ms.

La portada tiene música y animaciones. Si el navegador bloquea el sonido, toca la pantalla para empezar. El botón de música o la tecla B permiten pausarla. El podio de sala suma los puntos y el bono de esa ronda. El podio final usa el total individual de toda la partida. Pulsa **Ver detalles** para consultar las estadísticas de la sala. Las animaciones respetan la preferencia de movimiento reducido del dispositivo.

Los módulos del juego, el laboratorio, los scripts de compilación, las pruebas y la [API de récords](doc/07-records.md) están en TypeScript estricto. [Cómo añadir una regla y comprobar sus tipos](doc/14-evolucion.md#17--typescript-estricto). El navegador ejecuta el JavaScript que genera esbuild.

[Segundo plan · fases 9 a 18](plans/evolucion-del-motor.md) · [Arquitectura del motor](doc/14-evolucion.md) · [Editor y laboratorio](doc/15-laboratorio.md)

Para desarrollar, ejecuta `npm ci` y `npm run laboratorio`. Abre `obj/laboratorio/index.html` para editar salas y probar reglas. `npm run grabar:campana` genera una partida de cuatro bots hasta la victoria que puedes abrir con **Cargar cinta**. Estas herramientas se mantienen fuera del sitio público.

El [transporte de red](doc/06-red.md) comparte el protocolo del navegador y los ensayos sin pantalla. La [decisión de infraestructura](doc/13-infraestructura.md) recoge los resultados para uno, dos y cuatro participantes y el coste estimado de centralizar las partidas.

Los controles táctiles usan doce frases españolas incluidas en el juego. Se reproducen por el canal de efectos y respetan el silencio. En el iPhone el apodo aparece en el bocadillo y la voz dice la parte genérica de la frase. [Pruebas y regeneración de voces](doc/09-despliegue.md#voces-en-dispositivos-táctiles).

[Plan de desacoplamiento](plans/desacoplamiento-del-motor.md) · [Motor sin pantalla](doc/11-motor.md)

Tras ejecutar `npm ci`, usa `npm run prueba:partida` para simular cuatro jugadores en once salas competitivas. La prueba se ejecuta en Node con las reglas del juego y sin abrir el navegador.

En horizontal, toca el marcador de la esquina izquierda para ver la misión y los resultados de todos. El engranaje de la derecha abre los controles de sonido, música y pantalla completa. El tablero aprovecha la altura disponible y conserva sus proporciones.

En Safari para iPhone, girar el dispositivo adapta el tablero al espacio disponible. Para ocultar las barras abre el menú Compartir, elige **Añadir a pantalla de inicio**, activa **Abrir como app web** si aparece y abre el icono de Pedottes antes de empezar. El botón ⛶ muestra las instrucciones si la pantalla completa no está disponible.

Al jugar se solicita audio multimedia en dispositivos táctiles compatibles. Esto puede pausar otras reproducciones. Al silenciar o volver al menú se libera la sesión. Si el navegador no ofrece Web Audio se intenta reproducir directamente el disparo y el eructo.

En teléfono, gira a horizontal y pulsa **¡A jugar!**. Si el navegador lo permite, se abrirá a pantalla completa. El botón ⛶ permite volver a solicitarla. Para jugar con alguien en computadora, creen una partida y usen el mismo código de cinco cifras. Mantengan el juego en primer plano, especialmente en el dispositivo anfitrión.

- Arrastra el mando izquierdo para moverte y el derecho para disparar en otra dirección. Suelta cada uno para detener su acción.
- En **Auto**, toca o mantén el centro del mando derecho. Prioriza rivales visibles en competitivo, luego vecinos y jefes. En **Manual** el centro dispara hacia donde miras. Arrastrar siempre permite apuntar a mano. La elección se guarda en el dispositivo.
- Acércate a un ventilador, al baño o al cofre para usar el botón contextual. Con cinco cargas pulsa **★ Súper**. Responde con el teclado numérico y confirma con ✓.
- Al terminar la sala, toca el botón verde cuando se habilite. En multijugador avanza el anfitrión.


Pulsa **Cómo jugar** en el inicio para consultar las once salas y los controles. En el parque hay que lograr 14 impactos. Nadar reduce un 40 % la velocidad. A los 3 segundos seguidos en el agua un cocodrilo más rápido va a por ti. Sal a la orilla para librarte de él. Las reapariciones son en tierra firme. La abuela lanza chancletas y se protege con un aerosol.

- **Q** activa una onda legendaria tras cinco impactos y dos segundos de aviso. **E** permite protegerte y cargarla en el baño, salir o llamar a la puerta. A los cinco segundos sales resbalando. También sirve para abrir el cofre y ganar comida resolviendo una pregunta. Cada jugador elige entre cuentas, preguntas variadas fáciles o difíciles.
- Las misiones valen 30 puntos. El resumen entrega distinciones y bonos. El navegador conserva el saldo de vestuario para desbloquear cinco disfraces adicionales. Cada 25 a 40 segundos puede ocurrir uno de seis eventos de siete segundos.
- En **Fiesta**, el anfitrión añade pruebas de 20 segundos tras las salas 1, 3 y 5. El mejor resultado positivo gana una vida, incluidos los empates. En **Clásico** se pasa directamente a la sala siguiente.

Usa las flechas del selector de disfraz para ver la ropa sobre los cinco personajes. Dinosaurio, Astronauta y Ninja están disponibles desde el principio. Pirata, Robot, Unicornio, Abuelo y Pollo gigante se desbloquean a los 50, 120, 220, 350 y 500 puntos en el mismo navegador. Los puntos no se gastan.

En **Atrapa al pollo**, el pollo compara 24 rutas y huye de los jugadores, con menos velocidad y más dudas en solitario. En **El suelo es lava**, cada 3,75 segundos hay que estar dentro del círculo o se pierde una vida. Si te quedas sin vidas, quedas fuera de la prueba. En grupo puedes regresar con una vida en la próxima sala si alguien sobrevive. Si todos caen, se acaba la partida. En solitario se reintenta la sala.

## Récords

Cada modalidad muestra los cinco mejores apodos del navegador. El cliente conserva hasta diez marcas por modo, con apodo, personaje, sala y puntuación. Usa apodos ficticios. El saldo de disfraces es independiente.

La clasificación mundial es opcional. Para habilitarla conecta una base Upstash Redis al proyecto de Vercel con las variables de servidor `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` y vuelve a desplegar. También se admite el par `KV_REST_API_URL` y `KV_REST_API_TOKEN`. No incluyas credenciales en el HTML ni en Git. Sin configuración, `/api/records` devuelve 503 y solo se muestra la tabla local.

Cada participante elige si publica su marca en la última pantalla de configuración. La API guarda las 100 mejores marcas por modalidad y devuelve las cinco primeras. No hay cuentas ni verificación de identidad. El servidor valida el formato y limita la frecuencia, pero los puntajes proceden del navegador y no se verifican contra una simulación independiente.

## Mundos y peligros

Después del parque se visitan cinco lugares sin repetir. El anfitrión baraja el orden al empezar el recorrido. Cada sala tiene una semilla que determina la distribución, se comparte entre clientes y se mantiene al reintentar. Las metas individuales son 12, 13, 14, 15 y 16 impactos.

| Lugar | Peligros posibles |
| --- | --- |
| Escuela y teatro | Terremotos que sacuden muebles y muros dentro de las zonas de aviso |
| Parque y bosque | Lluvia, crecida temporal, ciclón y OVNI |
| Zoo y plaza | Terremoto, lluvia, ciclón y OVNI |

En exteriores el molinillo indica la dirección e intensidad del viento que desvía las nubes. Cambia cada 10 segundos. La lluvia de media pantalla reduce un 30 % la velocidad dentro de la zona mojada. Un ciclón moja todo el tablero, arranca objetos y lanza otros desde el borde. Aléjate de las señales de peligro y de los círculos de rayos. Si un OVNI te atrapa, te deja en otro lugar sin quitarte vidas.

En [config/destinos.json](config/destinos.json), el catálogo `destinos` define los objetos, el entorno y los fenómenos compatibles. `generarMundo` crea el plano, `actividadMundo` resuelve el clima y los impactos y `efectosMundo` dibuja los avisos.

## Comidas con superpoderes

Al derrotar a un jefe aparece una comida al azar. El primer jugador que la toca recibe el poder durante 10 segundos de juego. Recoger otra reemplaza el poder y reinicia el contador. Las comidas sin recoger quedan en la sala. El tiempo que te queda al cruzar la puerta se conserva durante el resumen.

Dispara con clic izquierdo o espacio. Con un poder activo el policía dispara estrellas. Cada proyectil de la ráfaga triple cuenta como un tiro. Un proyectil que alcanza varios blancos suma puntos por cada uno y solo un acierto para la precisión.

| Comida | Poder |
| --- | --- |
| Chile | Disparos de fuego un 70 % más rápidos |
| Frijoles | Tres proyectiles en abanico |
| Refresco | Eructo en todas direcciones, bloqueado por muebles |
| Brócoli | Nube gigante que se frena y permanece hasta 4,5 segundos |
| Helado | Congela a los vecinos y rivales durante 1,5 segundos adicionales |
| Ajo | Hasta tres rebotes en paredes y muebles |

## Multijugador

En la sala privada hay de 2 a 10 plazas. Entra con el enlace, elige el personaje y pulsa **¡Listo!**. El organizador ajusta el cupo, comparte el enlace y empieza cuando están todos listos. Al comenzar se cierra la entrada a nuevos jugadores. Quien organiza puede retirar a alguien antes de empezar o en **Esc → Administrar jugadores** y consultar el rendimiento de cada participante con **F3**.

Para el modo clásico selecciona **Multijugador** y **Crear una partida**. Comparte los cinco dígitos con hasta tres personas de confianza. En otro navegador elige **Unirse a una partida** e introduce el código. Solo se admite un policía. Esc sale de la partida. Quien crea la partida elige las reglas.

- **Colaborativo**. Se comparten puntos e impactos. Cada jugador tiene sus propias vidas. Se necesitan 18 y 24 impactos, luego 9 encuentros en el taller y 12 jefes en la feria. El patinódromo pide 36 impactos. El policía ayuda atrapando vecinos y jefes.
- **Competitivo**. Con dos o más jugadores el reloj corre durante 90 segundos de juego por sala. Cambia `Juego.SegundosCompetitivo` y regenera el HTML para ajustar la duración. Cada acierto a un rival o captura policial vale 30 puntos y una estrella. Los personajes de la casa dan 10 puntos sin estrella. Cada caída cuesta una vida. Al llegar a cero en las primeras diez salas se detienen los ataques, se liberan los presos y todos deben estar juntos en la zona verde. La partida acaba al agotarse el reloj de la sala 11. Gana quien suma más puntos.

Cada jugador comienza con tres vidas. Cada 50 puntos acumulados por la partida aparece un corazón lejos del grupo. Tócalo para ganar una vida, incluso por encima de tres. Cada corazón dura 15 segundos de juego. Avisa durante los últimos tres y después explota sin causar daño. Al pasar de sala cambia de sitio y conserva el tiempo restante. La espera del resumen no cuenta.

En multijugador, a cero vidas esperas 15 segundos y reapareces lejos del grupo con tres vidas y dos segundos de escudo. Si todos se quedan sin vidas a la vez, la partida termina de inmediato. En ambos modos multijugador basta con tocar al jugador sin vidas para darle una y levantarlo. Necesitas al menos dos vidas para donar. Si tu disparo dejó a alguien sin vidas, no puedes rescatarlo durante esa caída. Al revivir se borra la restricción. En individual se reintenta la sala. Los parámetros son `puntuacion.puntosCorazon` y `participantes.segundosRecuperacion` en [config/juego.json](config/juego.json).

Tras una caída, el jugador reaparece lejos del grupo con dos segundos de protección. Cuatro luces marcan la posición, o un círculo si está activada la reducción de movimiento.

Al cruzar la puerta, el resumen destaca la puntuación más alta de la sala, incluido el bono. Los puntos y el bono suben durante 1,85 segundos. Después de una cuenta atrás de cinco segundos, el anfitrión puede avanzar con un clic en el botón o pulsando Enter. La precisión divide los disparos que dieron en un blanco por los disparos realizados. Las capturas por contacto se muestran aparte. Sin disparos no hay bono.

| Precisión | Bono en puntos |
| --- | --- |
| Hasta 50 % | 0 |
| Más de 50 % y menos de 70 % | 10 |
| Desde 70 % | 20 |
| Desde 80 % | 30 |
| Desde 90 % | 40 |
| 100 % | 80 |

Cuando llega alguien, los participantes ven su personaje y el nombre elegido. Al anunciarse un jefe suena una pista de persecución. Al aparecer, un destello rojo y un borde pulsante avisan del peligro, salvo con movimiento reducido. La policía de la computadora elige al azar a quién seguir y avisa con sirena y luces. Solo el jugador encerrado ve el acertijo.

En el modo clásico, el navegador del anfitrión simula el mundo y distribuye el estado unas 20 veces por segundo. Mantén su pestaña activa. Cerrar o recargar termina la partida. La sesión en curso no se guarda ni se transfiere a otro anfitrión. Cada participante ve los nombres elegidos por el grupo. Usa un apodo. El código sirve para encontrar la partida, no es una contraseña.

Se carga PeerJS 1.5.5 desde jsDelivr con verificación de integridad únicamente en multijugador clásico. [PeerJS Cloud](https://peerjs.com/client/faq) coordina la conexión WebRTC. Una conexión directa puede exponer la dirección IP a los participantes. Algunas redes restringen WebRTC. El modo individual funciona sin estos servicios.

| Control | Acción |
| --- | --- |
| Flechas o WASD | Moverse |
| Ratón | Apuntar |
| Mantener F | Caminar hacia el puntero |
| Clic izquierdo o Espacio | Lanzar una nube |
| E | Usar el ventilador, abrir el cofre o entrar y salir del baño |
| Q | Preparar el pedo legendario |
| F3 | Mostrar u ocultar diagnóstico de red y FPS |
| Esc o Salir (arriba a la derecha) | Confirmar la salida al menú. Si sale el anfitrión, se cierra la partida para todos. |
| B | Activar o apagar solo la música de fondo |
| R | Reiniciar el audio de este navegador sin salir de la partida |
| M | Silenciar o activar todo el audio |
| Enter | Empezar, reintentar o volver a jugar |

Los récords locales conservan el apodo en el navegador. Solo se pronuncia con una voz española local. El navegador puede usar voces en línea para frases genéricas. El juego funciona también sin conexión.

## Editar el juego

Abre la carpeta del repositorio en tu editor. **index.html es un resultado generado**. Cualquier edición directa se pierde al volver a compilar. El proyecto usa Node.js 24.x para ejecutar los scripts TypeScript (`.mts`). En la raíz ejecuta una vez `npm ci` y repítelo cuando cambie el archivo de dependencias.

| Tarea | Comando |
| --- | --- |
| Regenerar el juego local y luego recargar el navegador | `npm run build` |
| Probar tres invitados con retardo variable, cortes y cierre | `npm run prueba:red` |
| Medir el coste de simulación y envío en nueve escenarios | `npm run medir:infraestructura` |
| Comprobar los tipos del juego, laboratorio, scripts, pruebas y API | `npm run tipos` |
| Detectar ciclos y dependencias del motor | `npm run arquitectura` |
| Ejecutar las pruebas de regresión | `npm test` |
| Aplicar el formato del proyecto | `npm run format` |
| Comprobar formato y comportamiento | `npm run check` |
| Reproducir la compilación de Vercel | `npm run build:vercel` |

### Dónde empezar a leer

1. `plantilla.html` define los controles y el lienzo. `src/principal.ts` coordina cada cuadro. El tiempo se mide en segundos. El anfitrión divide el avance de la física en pasos de hasta 10 ms y limita a 80 ms el tiempo que intenta recuperar tras una pausa.
2. `src/entrada/` traduce teclado, ratón y gestos. `src/motor/sesion.ts` crea el estado de cada mundo. Las clases de estado están en `src/motor/estado.ts`. Los controles del invitado viajan al anfitrión, que decide los impactos, vidas y premios.
3. `src/juego/simulacion.ts` organiza el avance de la partida. Para cambiar una regla ve al módulo correspondiente, por ejemplo `vidas.ts`, `proyectiles.ts` o `minijuegos.ts`. En `src/mundo/` están los obstáculos, la búsqueda de rutas, el clima y el lago.
4. `src/red/` gestiona conexión, mensajes, latencia y diagnóstico. Si agregas un dato que debe ver el invitado, revisa tanto el envío como la restauración del estado y añade un caso en `tests/regresion.ts`.
5. `src/vista/` dibuja el tablero. `src/interfaz/` organiza la portada y el marcador móvil. Para ajustar el teléfono empieza por `marcador-movil.ts`, `resolucion.ts` y `src/estilos/movil.css`. La música y los efectos están en `src/audio/`, las grabaciones en `audio/`.

### Configurar el juego

Para cambiar la duración del duelo, edita `balance.segundosCompetitivo` en [config/juego.json](config/juego.json). Con `npm run build` se actualizan reloj, menú y ayuda. El [mapa de configuración](doc/04-parametros.md) explica las unidades y las validaciones. El capítulo de [comandos, estados y extensiones](doc/12-extensiones.md) muestra cómo ampliar una sesión de prueba sin modificar la campaña.

### Modificar gráficos y planos en C#

Abre `Pedottes.csproj` en Visual Studio para Windows con el SDK de .NET 10. Edita `Planos.cs` para la distribución y `Arte/` para personajes, fondos y primitivas de dibujo. `GeneradorRecursos.cs` convierte estos datos en PNG y JSON portátiles.

Ejecuta `dotnet run --project Pedottes.csproj` después de `npm ci` para regenerar los recursos y el juego local. Para generar únicamente los recursos usa `dotnet run --project Pedottes.csproj -- --solo-recursos`. Incluye en Git los cambios de `recursos/`, el icono si cambió y el `index.html` actualizado.

### Publicar

Vercel sigue `main` y ejecuta `npm run build:vercel`. El script `scripts/compilar.mts` usa las mismas fuentes y recursos que la versión local. En producción minifica JavaScript y CSS, compacta el HTML y separa imágenes y sonidos. Los nombres de los recursos llevan una huella de su contenido para que el navegador pueda reutilizarlos durante un año sin confundir versiones.

Solo `publicacion/web/` se sirve como sitio estático. Vercel publica las [funciones](api/) de récords, directorio y administración por separado. La compilación de Vercel usa los recursos guardados en Git y no requiere Windows. Para jugar sin servidor usa el `index.html` de la raíz, que lleva los recursos integrados.

## Cómo se sincroniza la partida

El invitado envía dirección, distancia máxima y número de orden al cambiar de movimiento y aproximadamente cada 32 ms mientras avanza. Envía la parada al soltar el control. Simula su propio movimiento al instante. Al recibir la posición confirmada, vuelve a aplicar el movimiento pendiente. El anfitrión decide las colisiones, los premios y la cárcel. El invitado interpola los movimientos remotos durante 55 ms, sin interpolar reapariciones. El anfitrión compensa los disparos de invitados simulando hasta 150 ms de vuelo según la mitad del tiempo de ida y vuelta. Usa posiciones históricas de los objetivos y el estado actual del viento y de los obstáculos.

En la feria, cada equipo reutiliza el fondo y adapta el detalle al tamaño de la ventana. Tras dos mediciones consecutivas por debajo de 40 FPS baja la resolución interna hasta un mínimo de 936 × 600. Se recupera por pasos tras ocho segundos a 55 FPS o más. Los controles, las colisiones y la velocidad del juego conservan sus coordenadas originales.

F3 muestra FPS, resolución interna en la feria, tráfico en kB/s (JSON en WebRTC o PD1 en el piloto) y ping por conexión. El anfitrión ve la compensación y las muestras de posición. El invitado ve cuánto tiempo pasó desde la última actualización recibida y los bytes pendientes de envío.

En el canal fiable y ordenado de PeerJS, cada invitado tiene su propia copia de referencia. El anfitrión envía los campos modificados, renueva la foto completa aproximadamente cada segundo y al cambiar de sala o fase, y omite envíos cuando la cola supera 8 KiB. Las coordenadas de red se redondean a tres decimales. Las pruebas comparan 200 mensajes JSON con una aproximación al formato anterior sobre el mismo recorrido. Se excluyen cabeceras y tráfico de transporte. La reducción de bytes no mide el tiempo de ida y vuelta.


## Créditos de grabaciones

- Las dos piezas instrumentales de los podios son composiciones originales para Pedottes, interpretadas con [GeneralUser GS de S. Christian Collins](https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt). [Salto de sala](audio/podio-sala.mp3) acompaña el resumen. [Desfile final](audio/podio-final.mp3) cierra la partida.
- [Aplausos de Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/777709/) y [cohete de Rudmer_Rotteveel](https://freesound.org/people/Rudmer_Rotteveel/sounds/336008/), ambos [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Se recortaron y mezclaron para el juego. B alterna la música y M silencia también los efectos.

- [Fart.ogg de El Charpi](https://commons.wikimedia.org/wiki/File:Fart.ogg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Burp.ogg de ezwa](https://commons.wikimedia.org/wiki/File:Burp.ogg), dominio público.

Se conservan los Ogg originales y el juego integra copias WAV PCM de 16 bits, mono, 24 kHz. Durante la reproducción se varía la velocidad. Los recursos de terceros mantienen sus propias licencias.
