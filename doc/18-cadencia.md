# Cadencia y PD1 en el piloto Node.js 3.3.1

[Índice](README.md) · [Piloto local](16-piloto.md) · [Prueba privada](17-piloto-internet.md)

## Qué cambia

Se conserva la simulación autoritativa de Node y se mantiene PD1. El [temporizador](../scripts/servidor.ts) calcula los plazos de los ciclos a partir de un origen monotónico a 60 Hz. La física, la caducidad y los pings siguen midiendo tiempo real. [SalaRed](../src/red/sala.ts) programa el siguiente estado a partir del plazo previsto. Con ciclos de 16 ms, contar otros 50 ms desde el último envío real obligaba a esperar cuatro ciclos en lugar de tres. Tras una pausa larga se omiten los estados vencidos para evitar ráfagas. Una conexión congestionada conserva su propia base.

El [codificador](../src/red/binario.ts) guarda los bytes del mundo una vez por paquete compartido. Añade por separado el número de jugador, el tiempo aplicado y la cola de sucesos de cada conexión. Cada envío recibe un búfer independiente. Si dos clientes tienen bases distintas tras un corte, también reciben diferencias distintas. Los transportes sin esta optimización, incluido WebRTC, siguen recibiendo el objeto completo.

Si el cliente negocia `permessage-deflate`, el servidor comprime tramas de al menos 384 bytes a nivel 1. Se descarta el contexto entre tramas. El juego admite clientes con y sin compresión en la misma sala. F3 contabiliza PD1 antes de la compresión. El contador del socket incluye cabeceras WebSocket, sondas y datos comprimidos. Excluye TLS y cabeceras TCP/IP.

## Servidor completo

Medianas de la casa, la feria y el parque en Windows, Intel Core Ultra 9 285H, Node 24.15.0. Una sala o cinco salas simultáneas de diez jugadores en un proceso. Se midió cada escenario durante seis segundos tras tres segundos de calentamiento con clientes locales en otro proceso. La actividad de cada bot fue de 30 movimientos, dos intentos de disparo y cinco sondas por segundo. El orden de recepción y las colisiones pueden cambiar entre pasadas.

| Clientes | Versión | Estados/s por cliente | Intervalo p95 | Ping p95 | CPU de servidor | Memoria residente |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | 3.3.0 | 15,00 | 78,17 ms | 1,41 ms | 6,68 % | 77,43 MiB |
| 10 | 3.3.1 | 20,01 | 62,86 ms | 1,83 ms | 3,62 % | 80,27 MiB |
| 50 | 3.3.0 | 15,06 | 79,04 ms | 4,44 ms | 14,18 % | 104,34 MiB |
| 50 | 3.3.1 | 20,04 | 63,43 ms | 4,30 ms | 24,68 % | 116,88 MiB |

El intervalo p95 indica cuánto tardó en llegar el siguiente estado en el 95 % de los casos. Los intervalos individuales fluctúan aunque el promedio sea de 50 ms. El ping mide otra cosa, el viaje de ida y vuelta de una sonda. CPU se expresa respecto a un núcleo y RSS es el máximo muestreado cada 500 ms. Los contadores son sensibles a la carga del equipo y a la corta duración de estas pruebas.

| Escenario | Jugadores | Estados/s | PD1 sin comprimir (kB/s) | Socket con compresión (kB/s) |
| --- | ---: | ---: | ---: | ---: |
| Casa | 10 | 20,16 | 133,61 | 102,41 |
| Feria | 10 | 20,01 | 161,72 | 119,72 |
| Parque | 10 | 19,87 | 195,65 | 147,91 |
| Casa | 50 | 20,04 | 613,58 | 471,93 |
| Feria | 50 | 20,12 | 754,26 | 573,78 |
| Parque | 50 | 20,04 | 968,26 | 732,21 |

En una segunda pasada con 3.3.0 y el mismo contador de socket, la mediana fue de 120,00 kB/s con diez jugadores y 599,72 kB/s con cincuenta. Con 3.3.1 fueron 119,72 y 573,78 kB/s respectivamente. La compresión compensó el aumento de frecuencia en la mediana. En el parque con cincuenta, la salida pasó de 721,15 a 732,21 kB/s. El trabajo extra de compresión y el mayor número de estados también pueden aumentar el uso de CPU.

Cada fila compara los bytes de los estados PD1 con la salida por los sockets de la misma ejecución. El caudal es el total de todas las conexiones. El parque con 50 clientes presentó más variación, con un intervalo p95 de 66,15 ms y p99 de 88,04 ms.

## Comparación de los prototipos

Se repitió el [ensayo de la rama experimental](https://github.com/ianido/Pedottes/tree/b4ae271/experimentos/servidor) con la nueva codificación compartida en la réplica reducida de Node. En su método `Sala.publicar` la parte común permanece inmutable y se invoca `empaquetarEstado(msg, {numero: i+1, aplicado: 0})` por jugador. Los dos prototipos envían PD1 sin compresión. Comparten un subconjunto de la simulación y ya tenían un reloj a 20 Hz. No se aumentó el límite de cinco salas del servidor de juego.

| Un minuto simulado sin sockets | Física | Órdenes y PD1 | Total |
| --- | ---: | ---: | ---: |
| Node anterior, [informe original](https://github.com/ianido/Pedottes/blob/b4ae271/experimentos/servidor/resultados.md) | 15,63 ms | 211,54 ms | 227,17 ms |
| Node optimizado | 12,59 ms | 25,91 ms | 39,57 ms |
| C# .NET 10, nueva pasada | 6,28 ms | 59,40 ms | 65,61 ms |

Medianas independientes de nueve vueltas tras diez de calentamiento. Se verificaron 12.000 tramas idénticas, 1.022 disparos y 107 impactos. La ventaja refleja la reutilización de bytes en Node. La misma técnica es aplicable a C#.

| Conexiones | Hz Node | Hz C# | Ping p95 Node | Ping p95 C# |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 19,96 | 19,99 | 0,68 ms | 0,64 ms |
| 50 | 19,96 | 20,02 | 2,49 ms | 2,57 ms |
| 100 | 20,00 | 19,97 | 2,97 ms | 3,29 ms |
| 500 | 19,96 | 19,96 | 13,41 ms | 44,97 ms |

Las 30 mediciones completas confirmaron 124.200 respuestas a sondas. Se reanudaron los casos pendientes tras cierres del proceso de carga. Hubo una ronda anómala de la casa con 500 conexiones. Node alcanzó 18,77 Hz y C# 18,83 Hz con pings p95 de 163,81 y 167,93 ms. Los valores de esa ronda están incluidos en las medianas. Dos repeticiones adicionales de la casa dieron 19,98 y 20,04 Hz en Node (p95 de 11,42 y 13,56 ms) y 20,03 y 19,97 Hz en C# (p95 de 11,27 y 11,50 ms). El cliente de carga comparte CPU con el servidor. Una prueba local corta no garantiza 500 usuarios reales, una tasa de dibujo determinada o la misma latencia por Internet.

## Cómo repetir la prueba del servidor completo

Con Node 24 y `npm ci` en la raíz, ejecuta los comandos por separado.

- `npm run medir:cadencia` lanza los seis casos de WebSocket con compresión.
- `npm run medir:cadencia -- --sin-compresion` mide los mismos escenarios omitiendo la extensión.
- `npm run medir:trafico` compara los datos PD1 con JSON en una simulación determinista.
- `npm run prueba:red` y `npm run prueba:piloto` comprueban el reloj, la reconstrucción de mensajes, los clientes mixtos y las reconexiones.

Una pasada adicional con `npm run medir:cadencia` produjo entre 19,98 y 20,03 Hz en los seis casos, con un mínimo por conexión de 19,97 Hz.

Para la comparación histórica se usó el generador de carga de la rama experimental con la versión de sucesos 1 y una semilla de 47. La herramienta de este repositorio reproduce la carga de las salas completas y permite ver el mínimo de estados por cliente. Se recomienda repetir sin otros trabajos intensivos.
