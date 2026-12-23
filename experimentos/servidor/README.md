# Duelo de laboratorio en C# y Node.js

Prototipo aislado de Pedottes 3.3.1 para decidir si compensa portar el servidor. [Mediciones](resultados.md). El juego web, el servidor de producción y la configuración de despliegue se mantienen intactos. El proyecto de recursos de Windows excluye los archivos C# de esta carpeta.

## Decisión para diez jugadores

Mantener Node por ahora. Con compresión y una sala de diez jugadores, las medianas fueron 20,02 estados/s y 0,95 ms de ping p95 en Node y 20,00 estados/s y 0,89 ms en C#. Las diferencias son pequeñas frente a la variabilidad de la máquina. El intervalo p95 de ambos rondó 63 ms, así que la cadencia media de 50 ms admite fluctuaciones.

Con 500 conexiones en 50 salas y compresión, C# usó menos memoria residente (108 frente a 245 MiB) y Node consumió menos CPU (116 frente a 160 % de un núcleo). Sin compresión, la diferencia de memoria cambió de signo. Hay que considerar el transporte y las restricciones del alojamiento al valorar una migración.

El parque tuvo una medición atípica de C# con 500 conexiones y compresión. El ping p95 llegó a 1623,56 ms, con 20,99 estados recibidos por segundo. El cliente puede recibir mensajes acumulados durante el calentamiento. Un promedio superior a 20 en una ventana corta no indica que el servidor genere estados más rápido. El valor original se incluye en las medianas. En dos repeticiones adicionales, el p95 de C# fue de 13,64 y 14,81 ms y el de Node fue de 12,83 y 15,42 ms. El origen del retraso sigue sin determinarse.

En la prueba sin sockets de un minuto simulado, C# pasó de 70,69 ms antes del cambio a 17,15 ms y Node de 146,76 a 41,08 ms. La referencia inicial usó las mismas entradas del juego 3.3.1 con ambos codificadores de laboratorio sin reutilización de bytes. La primera ejecución optimizada marcó 22,75 ms en C# y 59,61 en Node. El informe recoge la última ejecución con la comprobación de plazos. La variación entre pasadas afecta también a la física. La ventaja del cálculo aislado no equivale a una reducción proporcional de la latencia.

## Qué se está comparando

- Los dos prototipos preparan una sola vez los bytes del estado común de cada publicación y agregan a cada envío su número de jugador y el tiempo aplicado. Cada envío conserva su propio búfer. Node usa directamente el [codificador del juego](../../src/red/binario.ts).
- Ambos calculan los plazos de 60 Hz desde un origen monotónico, simulan hasta seis pasos de recuperación y envían solo el estado más reciente al cruzar uno o más plazos de 50 ms. Una publicación que cruce el cambio de segundo renueva la base aunque no coincida con el paso 60 exacto. La simulación reducida usa pasos fijos. El [servidor completo](../../scripts/servidor.ts) mide el tiempo real transcurrido.
- Ambos negocian `permessage-deflate` para mensajes de al menos 384 bytes y descartan el contexto del servidor entre mensajes. Los bots solicitan también descartar el contexto del cliente. El nivel 1 y `memLevel` 5 de Node son los del juego. La API WebSocket de ASP.NET Core 10 usa los ajustes de compresión de .NET y no permite fijar esos dos valores. Se repite toda la serie sin compresión para aislar ese efecto.

## Ejecutarlo

Se necesitan Node 24, las dependencias de la raíz (`npm ci`) y .NET 10 con ASP.NET Core. Los comandos siguientes se ejecutan desde la raíz del repositorio.

```sh
cd experimentos/servidor
node preparar.mjs
dotnet build -c Release
node pruebas.mjs
dotnet bin/Release/net10.0/Piloto.dll feria
```

Abre la URL local que imprime Kestrel. El puerto se asigna automáticamente. Elige **Multijugador → Crear partida → Competitivo**, selecciona un personaje normal y escribe un apodo. Las otras pestañas entran con el código de cinco cifras. Se puede iniciar con `casa`, `feria` o `parque`. Pulsa F3 para comprobar PD1. Ctrl+C detiene el servidor.

El navegador usa una copia en memoria de `index.html` con la misma marca de piloto local que el servidor Node. El cliente sigue en JavaScript y Canvas. C# se ejecuta en el proceso .NET del servidor. No se descarga WebAssembly.

### Alcance

- Se cargan los planos, obstáculos, entidades de inicio, parámetros y diccionario PD1 desde el juego al ejecutar `preparar.mjs`. Tras modificar el juego hay que regenerar las muestras.
- El servidor decide la identidad por conexión. Admite crear y unirse, diez plazas por sala, movimiento, bloqueos, disparos, recarga, impactos, caída temporal, puntos y salida. Los actores de la casa patrullan con una rutina simple. Dos subpasos de física por cuadro de simulación, 60 cuadros por segundo y hasta 20 envíos por segundo. Las actualizaciones periódicas completas permiten recuperar la base del cliente.
- Se simula un duelo continuo. El reloj de 90 s vuelve a empezar. No incluye avance de sala, vidas, jefes, policía, acertijos, agua, clima, poderes, minijuegos, reconexión ni todas las interacciones. Las posiciones y puntuaciones son del ensayo. Algunas indicaciones del cliente aún describen las reglas completas.
- Solo para pruebas locales. Escucha en 127.0.0.1 y comprueba origen, tamaño y frecuencia. Los códigos identifican salas temporales. No expongas este proceso a Internet. Sin persistencia ni despliegues.
- La comparación usa una instancia por proceso. Los dos prototipos actualizan las salas secuencialmente. ASP.NET Core puede procesar E/S en varios hilos. Se usa GC de estación de trabajo para esta prueba. No se ha optimizado la asignación de salas a varios núcleos.

## Reproducir las medidas

Ejecutar con el servidor manual detenido y el equipo sin otras cargas intensivas.

```sh
node ensayo.mjs
node carga.mjs --corto
node carga.mjs
node carga.mjs --sin-compresion
node carga.mjs --repetir-parque
node informe.mjs
```

La opción `--repetir-parque` mide dos veces más el caso de 500 clientes con compresión, en orden alterno, y guarda el resultado aparte. Las salidas están en `obj/`. El informe local no sobrescribe el entregado. Para retomar una ejecución interrumpida sin repetir las filas completas se puede usar `node carga.mjs --continuar` si la configuración y el equipo no han cambiado. Usa también `--sin-compresion` para retomar la serie de control.

### 1. Prueba determinista

`ensayo.mjs` y `Comparar.cs` usan los mismos mensajes PD1 de entrada, diez jugadores durante 20 segundos simulados en cada uno de los tres escenarios. Se compara byte por byte cada salida con la otra implementación y se reconstruye con `leerInstantanea` del cliente real. Diez vueltas de calentamiento (la primera incluye la validación), nueve cronometradas. El total es la mediana de las sumas por vuelta, por lo que puede diferir de sumar las medianas parciales. Se mide física por separado de decodificación, aplicación de órdenes, creación de estados y codificación PD1. Se excluyen tiempos de arranque y sockets. Los cronómetros añaden algo de trabajo, especialmente en tramos muy cortos.

Además, una secuencia de retrasos simulados en C# comprueba que se omita el paso 6 al avanzar del 3 al 9 y se renueve la base en el 62 al pasar del 57 al 62. El lector PD1 de JavaScript verifica todos los tiempos y tipos de mensaje.

### 2. Prueba con WebSockets

`carga.mjs` ejecuta cada servidor por separado, en un proceso distinto al generador de clientes. Cada bot envía 30 movimientos, dos intentos de disparo y cinco pings por segundo. Todas las salas tienen diez jugadores. Cada ejecución arranca un proceso, conecta a todos los clientes, calienta tres segundos y mide otros seis. Se alterna el orden de los motores entre casos. Se exige recibir todos los pings y un estado de diez jugadores en cada cliente. Las conexiones se cierran y se detiene el proceso al terminar.

- **Node y C#** son pares con el mismo modelo, frecuencias y órdenes. La entrega asíncrona puede cambiar el instante en que entra una orden y las colisiones posteriores. La prueba determinista controla esa variación.
- **Piloto 3.3.1** es opcional. Añade `--actual` para incluirlo. Importa el servidor original sin modificarlo. Es una referencia con más funciones, inteligencia artificial, temporización y cálculo de diferencias propios. Su límite es cinco salas por proceso. La prueba usa el escenario indicado en la primera apertura de cada sala.
- **Ping** mide el viaje de ida y vuelta de una sonda en el proceso cliente, incluido el tiempo en cola. **Intervalo** mide la separación entre estados recibidos. Ninguno mide FPS ni el tiempo hasta dibujar un impacto.
- **CPU** es la diferencia de tiempo de procesador entre muestras, dividida por el tiempo transcurrido. 100 % equivale aproximadamente a un núcleo. **RSS** es el máximo de la memoria residente muestreada cada 500 ms. Se excluye el proceso de los bots de ambos contadores. En Windows los contadores de CPU son poco precisos con cargas pequeñas. Todos los procesos comparten equipo y el cliente puede contribuir a la latencia.
- **PD1** suma el tamaño original de los estados. **Socket** usa el cambio de `bytesRead` en las conexiones de los clientes. Incluye cabeceras WebSocket y sondas de vuelta. Excluye el tráfico de subida de los jugadores, TLS y las cabeceras TCP/IP. Conviene comparar ambas columnas en la misma ejecución porque pueden variar los impactos y el tamaño de los estados.
- Son pruebas cortas de loopback sin TLS ni dibujo. Las diferencias de CPU y memoria dependen de JIT, GC y máquina. Para estimar capacidad comercial y costo hacen falta sesiones largas con las reglas completas, misma cuota de CPU, clientes en otra máquina, Internet y tráfico facturado por el proveedor.
