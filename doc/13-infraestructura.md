# ¿Hace falta un servidor de partidas?

[← Extensiones](12-extensiones.md) · [Índice](README.md) · [Protocolo de red](06-red.md) · [Plan](../plans/desacoplamiento-del-motor.md)

**Actualización 3.2.2.** El [piloto local de diez participantes](16-piloto.md) permite comparar el proceso Node y las salas WebRTC. El sitio público sigue usando el navegador anfitrión con un máximo de cuatro participantes.

**Decisión de la versión 2.7.0.** Mantener la simulación en el navegador anfitrión y el intercambio por WebRTC para el uso familiar de hasta cuatro jugadores. La medición local muestra margen de CPU en este equipo. El principal límite funcional sigue siendo la pérdida de la sala cuando se va el creador. El anfitrión controla los resultados, por lo que las marcas actuales sirven para juego informal.

```mermaid
flowchart TD
    A{"¿La partida debe sobrevivir al creador?"} -->|Sí| D["Prototipo con estado recuperable"]
    A -->|No| B{"¿Se exige verificar el resultado fuera del navegador?"}
    B -->|Sí| E["Evaluar autoridad externa"]
    B -->|No| C{"¿Cuatro jugadores caben en el presupuesto medido?"}
    C -->|Sí| F["Mantener WebRTC y medir en los equipos reales"]
    C -->|No| G["Localizar el coste en CPU, dibujo o subida"]
    G --> H["Probar la mejora con la misma carga"]
    D --> I["Comparar coste, latencia y recuperación"]
    E --> I
    H --> I
```

## Cómo reproducir la decisión

Desde la raíz, con las dependencias preparadas mediante `npm ci`, ejecuta los dos ensayos.

```powershell
npm run prueba:red
npm run medir:infraestructura
```

[La prueba de red](../tests/red.ts) introduce mensajes v11, retrasos variables y un corte de 350 ms con descarte de paquetes en vuelo. Los intervalos observados del RTT suavizado fueron 40–63, 130–153 y 260–283 ms. Los tres invitados reconstruyeron la misma foto final que el anfitrión. El cuarto participante conservó su identidad al reanudar el canal en memoria. Se verificó que el quinto participante quedaba fuera y que cerrar el anfitrión terminaba las conexiones. El límite de cuatro es de producto y de interfaz. Estas pruebas no determinan la demanda de grupos mayores.

[El ensayo de coste](../tests/infraestructura.ts) utiliza la [mesa virtual](../tests/mesa.ts), semilla 47 y un calentamiento de tres segundos. Cada fila simula 90 segundos en 5.400 cuadros a 60 Hz. Los bots cambian de rumbo, renuevan movimiento a 30 Hz e intentan disparar dos veces por segundo. En solitario la prueba vuelve a iniciar la sala si termina antes de tiempo. En grupo se usa el modo competitivo.

### Resultados de referencia

Node 24.15.0 en Windows con Intel Core Ultra 9 285H. Los tiempos corresponden a `simularIntervalo` y la publicación de datos del anfitrión. El p95 indica que el 95 % de las muestras tardó ese tiempo o menos. La subida incluye los bytes JSON emitidos durante la publicación, en kB decimales por segundo.

| Sala | Jugadores | Reinicios | p50 ms | p95 ms | Máximo ms | Subida kB/s |
|---|---:|---:|---:|---:|---:|---:|
| Casa | 1 | 1 | 0,008 | 0,025 | 1,287 | 0 |
| Casa | 2 | 0 | 0,013 | 0,089 | 0,802 | 11,08 |
| Casa | 4 | 0 | 0,023 | 0,194 | 1,218 | 53,81 |
| Feria | 1 | 2 | 0,010 | 0,075 | 1,512 | 0 |
| Feria | 2 | 0 | 0,034 | 0,188 | 2,114 | 13,69 |
| Feria | 4 | 0 | 0,038 | 0,248 | 2,735 | 58,91 |
| Parque | 1 | 1 | 0,011 | 0,058 | 2,859 | 0 |
| Parque | 2 | 0 | 0,034 | 0,148 | 1,216 | 21,44 |
| Parque | 4 | 0 | 0,056 | 0,284 | 1,167 | 90,11 |

Ninguno de los 48.600 cuadros medidos superó 16,67 ms para esas dos operaciones. Quedan fuera del cronómetro la preparación y entrega de entradas, reconstrucción de los invitados, dibujo, sonido, inicialización de salas y red física. WebRTC añade cabeceras y posibles retransmisiones. Estas cifras no predicen los FPS en Safari ni la capacidad de una máquina remota. Compara varias ejecuciones en un equipo sin otras cargas. Usa F3 y el perfilador del navegador si aparecen pausas durante una partida real.

## Coste y continuidad

| Opción | Coste incremental de cómputo | Qué sucede si se va el creador |
|---|---|---|
| Navegador anfitrión | Sin una máquina de partidas contratada. El anfitrión aporta CPU y conexión | Termina la partida |
| Proceso persistente en una máquina virtual | Referencia de 6 USD al mes para 1 vCPU, 1 GiB de RAM y 1.000 GiB de transferencia según [DigitalOcean Basic](https://www.digitalocean.com/pricing/droplets) | Podría continuar si los clientes se conectaran directamente a la autoridad y se implementara la reanudación |
| Dos máquinas del mismo tamaño | Referencia de 12 USD al mes solo por las máquinas | Recuperarse de un fallo de máquina requiere además guardar el estado y reasignar la sala |

Una hora de parque a 90,11 kB/s equivale a unos 324 MB de salida para tres invitados. Una autoridad aparte tendría que enviar también al cuarto jugador. Si cada cliente consumiera lo mismo, serían unos 433 MB por hora de sala y 43,3 GB por 100 horas de sala al mes. Es una extrapolación. Los importes excluyen almacenamiento adicional, copias de seguridad, operación, otros servicios e impuestos. La capacidad de la máquina propuesta queda por ensayar. No se contrató infraestructura y se conservan Vercel y la [API de récords](07-records.md).

## Cuándo reabrir y cómo volver atrás

1. Si perder la sala al salir el creador resulta inaceptable, se requieren resultados verificables o se piden más de cuatro participantes, documenta el objetivo y contrasta los [límites actuales](10-escalabilidad.md). Si el síntoma es lentitud, compara primero el tiempo de simulación con el de dibujo y el tráfico real.
2. Ensaya un proceso aislado con la misma semilla y comandos. Mide RTT, tiempo por cuadro, consumo por sala, coste y comportamiento al perder la autoridad. Conserva un único responsable del reloj y los impactos.
3. Para recuperación, guarda estado completo, reloj, estado del generador aleatorio y últimas secuencias aplicadas. La foto de red omite campos internos y redondea posiciones. Prueba que al restaurar una sala no se dupliquen impactos, premios ni marcas.
4. Activa el piloto solo en salas nuevas y mantén la ruta WebRTC. Si empeora la latencia o divergen resultados, vuelve a asignar las nuevas salas al navegador y deja acabar las anteriores. Para un fallo de la versión publicada sigue el [procedimiento de reversión](09-despliegue.md).

[Volver al índice](README.md)
