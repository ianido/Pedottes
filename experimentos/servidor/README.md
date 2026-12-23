# Duelo de laboratorio en C# y Node.js

Prototipo aislado de Pedottes 3.3.0 para decidir si compensa portar el servidor. [Mediciones](resultados.md). El juego web, el servidor de producción y la configuración de despliegue se mantienen intactos. El proyecto de recursos de Windows excluye los archivos C# de esta carpeta.

## Decisión para la versión 3.3.0

Mantener Node para diez participantes. Ambos prototipos entregaron cerca de 20 estados por segundo y la diferencia de ping p95 fue de 0,16 ms. La mayor parte de los 160 ms ahorrados por C# por minuto simulado correspondió a preparar y codificar mensajes. Conviene medir primero el costo de PD1 y del cálculo de diferencias en el juego completo.

En el piloto original se observaron cerca de 15 estados por segundo. El [reloj](../../scripts/servidor.ts) pide un ciclo cada 1000/60 ms y [SalaRed](../../src/red/sala.ts) espera al menos 50 ms desde la última publicación. Si tres ciclos suman 48 ms se espera al cuarto. Sería útil probar un reloj basado en plazos acumulados, midiendo también el aumento de tráfico al publicar con mayor frecuencia.

Con 500 conexiones distribuidas en 50 salas el ping p95 de C# bajó de 28,79 a 16,40 ms respecto a Node. Su consumo de CPU medido fue unas 2,34 veces mayor. Si la demanda crece, repetir en dos equipos con cuotas iguales de CPU y una sala completa, incluyendo IA y eventos, antes de justificar una migración. No se puede deducir un precio por mil jugadores de estos datos.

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
node informe.mjs
```

Las salidas están en `obj/`. El informe local no sobrescribe el entregado. Para retomar una ejecución interrumpida sin repetir las filas completas se puede usar `node carga.mjs --continuar` si la configuración y el equipo no han cambiado.

### 1. Prueba determinista

`ensayo.mjs` y `Comparar.cs` usan los mismos mensajes PD1 de entrada, diez jugadores durante 20 segundos simulados en cada uno de los tres escenarios. Se compara byte por byte cada salida con la otra implementación y se reconstruye con `leerInstantanea` del cliente real. Diez vueltas de calentamiento (la primera incluye la validación), nueve cronometradas. El total es la mediana de las sumas por vuelta, por lo que puede diferir de sumar las medianas parciales. Se mide física por separado de decodificación, aplicación de órdenes, creación de estados y codificación PD1. Se excluyen tiempos de arranque y sockets. Los cronómetros añaden algo de trabajo, especialmente en tramos muy cortos.

### 2. Prueba con WebSockets

`carga.mjs` ejecuta cada servidor por separado, en un proceso distinto al generador de clientes. Cada bot envía 30 movimientos, dos intentos de disparo y cinco pings por segundo. Todas las salas tienen diez jugadores. Cada ejecución arranca un proceso, conecta a todos los clientes, calienta tres segundos y mide otros seis. Se alterna el orden de los motores entre casos. Se exige recibir todos los pings y un estado de diez jugadores en cada cliente. Las conexiones se cierran y se detiene el proceso al terminar.

- **Node y C#** son pares con el mismo modelo, frecuencias y órdenes. La entrega asíncrona puede cambiar el instante en que entra una orden y las colisiones posteriores. La prueba determinista controla esa variación.
- **Piloto 3.3.0** importa el servidor original sin modificarlo. Es una referencia con más funciones, inteligencia artificial, temporización y cálculo de diferencias propios. Su límite es cinco salas por proceso. La prueba usa el escenario indicado en la primera apertura de cada sala.
- **Ping** mide el viaje de ida y vuelta de una sonda en el proceso cliente, incluido el tiempo en cola. **Intervalo** mide la separación entre estados recibidos. Ninguno mide FPS ni el tiempo hasta dibujar un impacto.
- **CPU** es la diferencia de tiempo de procesador entre muestras, dividida por el tiempo transcurrido. 100 % equivale aproximadamente a un núcleo. **RSS** es el máximo de la memoria residente muestreada cada 500 ms. Se excluye el proceso de los bots de ambos contadores. En Windows los contadores de CPU son poco precisos con cargas pequeñas. Todos los procesos comparten equipo y el cliente puede contribuir a la latencia.
- La ejecución adjunta se reanudó desde la última fila completa tras una interrupción de la herramienta. La prueba larga precede al ajuste de la clave de alta para el navegador. Una vez ajustada se repitieron la prueba corta con diez conexiones, la validación determinista y la prueba de Chrome con nueve bots. La clave viaja al conectarse antes de la ventana de medida.
- Son pruebas cortas de loopback sin TLS ni dibujo. Las diferencias de CPU y memoria dependen de JIT, GC y máquina. Para estimar capacidad comercial y costo hacen falta sesiones largas con las reglas completas, misma cuota de CPU, clientes en otra máquina, Internet y tráfico facturado por el proveedor.
