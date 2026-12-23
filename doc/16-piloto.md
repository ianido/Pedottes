# Piloto local para diez jugadores

[Índice](README.md) · [Red](06-red.md) · [Decisión anterior](13-infraestructura.md)

## Cómo jugar

En la raíz del repositorio usa Node 24 y ejecuta `npm ci` al preparar el proyecto. Elige un comando y deja la terminal abierta. Pulsa Ctrl+C para apagarlo.

| Comando | Dirección | Qué probar |
| --- | --- | --- |
| `npm run piloto:feria` | http://127.0.0.1:3211/ | Multijugador → Crear partida → Competitivo. Nueve bots entran en la feria, giran, disparan y contestan preguntas. Pulsa F3. |
| `npm run piloto` | http://127.0.0.1:3210/ | Crea una sala. Comparte el enlace local entre pestañas de este equipo o usa las cinco cifras. Los invitados pulsan ¡Listo! y el organizador empieza. También admite colaborativo. |

El ensayo de feria sirve para medir una sala. Los bots no planifican el camino a la puerta. Para la campaña usa el piloto sin bots. En ambos pilotos el servidor pasa automáticamente de sala cuando termina la animación y la espera del resumen. En competitivo los jugadores todavía deben reunirse en la puerta. Al salir el creador de la prueba de feria se retiran los bots.

El archivo autónomo y Vercel mantienen las salas WebRTC para cuatro personas. También se puede entrar desde la opción Sala privada en Vercel o desde la página de Node, localmente o mediante el [servicio privado de Render](17-piloto-internet.md). Los códigos de ambos sistemas son independientes. En los dos comandos locales el servidor escucha únicamente en la dirección de bucle local y solo sirve la página y su WebSocket. No expongas el puerto a Internet.

## Qué se reutilizó

La versión 3.2.1 ya tenía un motor por sesión independiente de la interfaz, simulación sin pantalla, pruebas de cuatro bots, repeticiones, transporte en memoria, instantáneas con diferencias, predicción, compensación y el panel F3. El [laboratorio](15-laboratorio.md) sigue siendo la herramienta para editar salas y reproducir entradas.

El [servidor](../scripts/servidor.ts) crea una sesión y una [SalaRed](../src/red/sala.ts) por código. El reloj avanza unas 60 veces por segundo, en pasos de física de hasta 10 ms. El servidor decide posiciones, colisiones, tiros, premios y transiciones. Todos los navegadores envían órdenes, incluido el creador. El protocolo binario PD1 conserva la actualización incremental y [programa un estado cada 50 ms](18-cadencia.md). Los intervalos reales fluctúan con la carga. Si varias conexiones comparten la misma base se calcula la diferencia una vez. Cada una mantiene su confirmación de movimiento, cola de eventos y base tras el envío.

La capacidad experimental es diez por sala y cinco salas por proceso. Son topes del piloto, no una estimación de capacidad comercial. El [cliente](../src/red/piloto.ts) conserva en memoria una clave aleatoria por plaza. Tras una desconexión inesperada intenta volver durante 12 segundos. El servidor reserva la plaza durante 15 segundos tras detectar el corte. Al volver se entrega un estado completo. El reloj sigue corriendo y el jugador puede recibir impactos. Salir explícitamente libera la plaza. El primer participante conectado puede relevar al creador sin cambiar su propio número. Recargar la página pierde la clave. Detener el proceso pierde todas las salas.

## Pruebas y medidas

- `npm run medir:trafico` compara [JSON con PD1](17-piloto-internet.md) sobre los mismos mensajes con diez clientes.
- `npm run prueba:piloto` abre un puerto efímero, comprueba el origen, diez conexiones WebSocket, el rechazo de la undécima, aislamiento, reconexión, relevo, cárcel, puerta, intermedio, limpieza y bots.
- `npm run medir:infraestructura` compara 1, 2, 4 y 10 jugadores en la casa, la feria y el parque durante 90 segundos simulados por combinación.
- `npm run prueba:hora` recorre 40 tandas de 90 segundos con diez jugadores en una sesión y rota por los once escenarios. Conserva los canales y toma muestras del heap después de solicitar recolección de basura. Las transiciones son forzadas y la simulación va tan rápido como permite Node.
- En la partida, F3 añade el percentil 95 de los intervalos entre cuadros y cuántos superan los 25 ms en la última ventana. El presupuesto de 40 FPS es 25 ms por cuadro.

En Node 24.15.0, Windows, Intel Core Ultra 9 285H, estas fueron las mediciones locales con diez jugadores en la mesa en memoria. El cronómetro abarca la simulación y la publicación a nueve réplicas. No incluye dibujar, recibir los mensajes, la red física ni el tiempo de los bots.

| Escenario | p95 antes de compartir diferencias | p95 después | Subida JSON total |
| --- | ---: | ---: | ---: |
| Casa | 0,707 ms | 0,453 ms | 291,77 kB/s |
| Feria | 1,004 ms | 0,700 ms | 402,42 kB/s |
| Parque | 0,864 ms | 0,700 ms | 527,13 kB/s |

En una hora simulada las nueve réplicas llegaron actualizadas al final. De 216 000 cuadros ninguno superó 25 ms de simulación y publicación. El heap pasó de 10,49 a 14,69 MB entre la primera y la última muestra. Hace falta repetir más tiempo y separar calentamiento y objetos retenidos para evaluar esa subida.

En otro ensayo de 15 segundos, un Chrome sin interfaz ni aceleración gráfica dibujó la feria con nueve bots WebSocket en la misma máquina. Se midieron unos 60 FPS y p95 de 16,7 ms entre llamadas de animación. El navegador reanudó su conexión después de un corte provocado. Falta medir diez clientes gráficos en equipos distintos y con redes reales.

## Próximas decisiones

Validar en equipos modestos y con sesiones largas. Para la prueba privada usa la [guía de Render](17-piloto-internet.md). Antes de abrir al público faltan supervisión, pruebas de capacidad y recuperación tras reinicios. Los perfiles persistentes y los récords verificados por el servidor siguen pendientes.
