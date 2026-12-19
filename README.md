# Pedottes

Juego de navegador en español para computadora. [Jugar en línea](https://pedottes.cocoapear1024.chatgpt.site/) o descargar el repositorio, extraerlo y abrir **index.html** con doble clic. No hace falta instalar nada ni iniciar un servidor.

Escribe un apodo y pulsa Enter. Consigue 6 impactos en la casa y 8 en el salón arcade. Cruza la puerta verde al terminar cada sala. En el taller, cada dos desmayos de personas aparece Calabú o la policía. Supera tres encuentros para pasar a la feria. Allí hay dos rondas con dos jefes simultáneos. Uno lanza nubes rosas.

El policía no dispara. En solitario atrapa vecinos y jefes por contacto. En grupo atrapa jugadores y los lleva a la cárcel. Para salir, escribe la respuesta a una suma con llevada o una resta con préstamo y pulsa Enter. Puedes volver a intentarlo sin perder vidas.

## Multijugador

Selecciona **Multijugador** y **Crear una partida**. Comparte los cinco dígitos con hasta tres personas de confianza. En otro navegador elige **Unirse a una partida** e introduce el código. Solo se admite un policía. El grupo comparte vidas, puntos y objetivos. El anfitrión decide los reintentos. Esc sale de la partida.

El navegador del anfitrión simula el mundo y distribuye el estado unas 20 veces por segundo. Mantén su pestaña activa. Cerrar o recargar termina la partida. No hay almacenamiento permanente ni migración de anfitrión. Los apodos no se incluyen en el estado enviado. El código sirve para encontrar la partida, no es una contraseña.

Se carga PeerJS 1.5.5 desde jsDelivr con verificación de integridad únicamente en multijugador. [PeerJS Cloud](https://peerjs.com/client/faq) coordina la conexión WebRTC. Una conexión directa puede exponer la dirección IP a los participantes. Algunas redes restringen WebRTC. El modo individual funciona sin estos servicios.

| Control | Acción |
| --- | --- |
| Flechas o WASD | Moverse |
| Ratón | Apuntar |
| Mantener F | Caminar hacia el puntero |
| Clic izquierdo o Espacio | Lanzar una nube |
| E | Encender o apagar el ventilador más cercano |
| M | Silenciar o activar el audio |
| Enter | Empezar, reintentar o volver a jugar |

El apodo se conserva en memoria durante la partida. Solo se pronuncia con una voz española local. El navegador puede usar voces en línea para frases genéricas. El juego funciona también sin conexión.

## Editar

Abre **Pedottes.csproj** en Visual Studio en Windows. El proyecto C# genera la página y sus gráficos. El navegador ejecuta la lógica JavaScript.

| Archivo | Contenido |
| --- | --- |
| Juego.cs | Velocidades, metas, posiciones y muebles |
| Dibujo.cs | Fondos y personajes dibujados con System.Drawing |
| Generar.cs | Generador que integra gráficos, configuración y scripts en el HTML |
| plantilla.html | Pantalla de inicio, controles y dibujo en canvas |
| reglas.js | Movimiento, colisiones, enemigos y mecánicas de cada sala |
| fiesta.js | Audio, avisos, puntuación y progresión |
| partida.js | Perfiles, cárcel, retos, feria y ampliación del tablero |
| red.js | Salas, mensajes, sincronización y controles de invitados |
| audio/ | Grabaciones que el generador incluye en index.html |
| pruebas.cjs | Pruebas de lógica y controles con audio simulado |

## Regenerar y probar

Para regenerar se necesita Windows con el SDK de .NET 10 y las fuentes de Windows que usa el dibujo, entre ellas Arial Black. Desde la carpeta del proyecto ejecuta

```powershell
dotnet run --project Pedottes.csproj
```

El comando reemplaza **index.html**. Edita las fuentes, regenera el archivo y recarga el navegador. Incluye el HTML actualizado junto a los cambios de código.

Para ejecutar las pruebas sobre el HTML generado usa Node.js 24. No se necesitan paquetes de npm.

```powershell
node pruebas.cjs
```

La publicación del sitio es independiente de este repositorio.


## Créditos de grabaciones

- [Fart.ogg de El Charpi](https://commons.wikimedia.org/wiki/File:Fart.ogg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Burp.ogg de ezwa](https://commons.wikimedia.org/wiki/File:Burp.ogg), dominio público.

Archivos originales sin editar. Durante la reproducción se varía la velocidad. Los recursos de terceros mantienen sus propias licencias.
