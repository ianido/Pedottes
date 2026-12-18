# Pedottes

Juego de navegador en español para computadora. [Jugar en línea](https://pedottes.cocoapear1024.chatgpt.site/) o descargar el repositorio, extraerlo y abrir **index.html** con doble clic. No hace falta instalar nada ni iniciar un servidor.

Escribe un apodo y pulsa Enter. Consigue 6 impactos en la casa y 8 en el salón arcade. Cruza la puerta verde al terminar cada sala. En el taller, cada dos desmayos de personas aparece Calabú. Espántalo tres veces con una nube para ganar.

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
