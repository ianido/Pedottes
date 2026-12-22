# Cómo escalar

[← Pruebas y despliegue](09-despliegue.md) · [Índice](README.md) · [Motor sin pantalla →](11-motor.md)

**Actualización 3.2.2.** El [piloto local de diez participantes](16-piloto.md) permite comparar el proceso Node y las salas WebRTC. El sitio público sigue usando el navegador anfitrión con un máximo de cuatro participantes.

## Elegir el problema antes de cambiar la arquitectura

**El coste de simular una partida recae en el dispositivo que la crea.** Diez partidas independientes tienen diez anfitriones. Aumentar las visitas a la web, aumentar los participantes por partida y añadir entidades a una sala son problemas diferentes.

```mermaid
flowchart TD
    Q{"¿Qué ha crecido?"} --> A["Visitas al sitio"]
    Q --> B["Jugadores en una partida"]
    Q --> C["Entidades o efectos"]
    Q --> D["Marcas publicadas"]
    A --> E["Medir descargas, caché y señalización"]
    B --> F["Medir salida, RTT, cola y CPU del anfitrión"]
    C --> G["Perfilar simulación, rutas y dibujo"]
    D --> H["Medir latencia, errores 429 y 503"]
```

## 1 · Diagnosticar una partida lenta

Abre **F3** en el anfitrión y un invitado. Compara la misma sala, la misma duración y carga parecida. Registra dispositivo, número de jugadores, FPS, resolución interna, RTT, subida, bajada y cola cuando se muestre. Cambia una sola variable por prueba.

| Observación | Hipótesis | Experimento |
|---|---|---|
| FPS bajos en el anfitrión y saltos para todos | Un cuadro largo retrasa simultáneamente la física y los envíos | Capturar un perfil de rendimiento y separar `avanzar`, `foto`, `paquete` y `pintar` |
| Solo baja el FPS del teléfono | Coste de dibujo o interfaz local | Comparar resolución, tamaño CSS, cambios de DOM y número de partículas |
| FPS estables, pero estado atrasado | Red o cola de datos | Comparar RTT, antigüedad del estado y bytes pendientes por canal |
| Pico al aparecer clima o un jefe | Rutas, objetos y diferencias grandes | Comparar el mismo escenario antes y después del evento |
| Las marcas no se actualizan | Caché, límite global o servicio opcional | Esperar el intervalo de caché y revisar estado HTTP sin exponer credenciales |

La [feria](../src/interfaz/resolucion.ts) ya usa una defensa local. Dos muestras consecutivas por debajo de 40 FPS reducen el límite de resolución. Ocho muestras a 55 FPS o más permiten recuperarlo por etapas. Esto no reduce el número de entidades simuladas.

### Presupuesto de red ilustrativo

Con `N` participantes hay `N − 1` invitados. Si cada mensaje ocupa en promedio 1500 bytes y se logran 20 envíos por segundo, la subida aproximada del anfitrión sería la siguiente. **Son ejemplos calculados, no mediciones.**

| Participantes | Canales | Subida JSON |
|---|---:|---:|
| 2 | 1 | 30 kB/s |
| 3 | 2 | 60 kB/s |
| 4 | 3 | 90 kB/s |

La fórmula omite transporte y retransmisiones. Además, al crecer la lista de jugadores puede crecer el propio mensaje. [`foto`](../src/red/mensajes.ts) se construye una vez por ronda de publicación y las diferencias se calculan por canal. Mide ambos costes antes de cambiar el protocolo.

## 2 · Evolución incremental propuesta

La versión 3.1.0 mantiene un navegador anfitrión y ya permite [simular mundos independientes](11-motor.md). El [plan](../plans/desacoplamiento-del-motor.md) distingue los cambios realizados de los propuestos.

1. **Establecer una referencia.** Repetir sesiones de 90 s en casa, feria y un exterior con 1, 2 y 4 jugadores. Registrar tiempos de cuadro p50 y p95, bytes y pausas largas. Un p95 de 30 ms significa que el 95 % de los cuadros tardó como máximo 30 ms. F3 muestra promedios, los percentiles requieren instrumentación adicional.
2. **Repetir la prueba de transporte.** `npm run prueba:red` ejercita conexiones, órdenes, interrupción, reanudación en memoria y convergencia. [La decisión de infraestructura](13-infraestructura.md) recoge los costes y los criterios para reconsiderarla.
3. **Optimizar donde se mida coste.** Si domina la búsqueda de vecinos, evaluar una cuadrícula espacial. Si domina JSON, comparar grupos que cambian, medir bytes por campo y considerar identificadores estables. Si domina el dibujo, reutilizar capas estáticas y limitar partículas.
4. **Versionar los contratos.** Antes de introducir mensajes incompatibles, definir una versión explícita y ensayar clientes antiguos y nuevos. Conservar la reconstrucción completa para altas y cambios de sala.

## 3 · Si se necesitan salas mayores o continuidad

Elevar `participantes.maximo` y su límite de validación por sí solo deja sin resolver la asignación de números 2 a 4, la posición inicial en intermedios, las filas del resumen, el espacio del marcador móvil, el área de la puerta y la subida del creador. Primero prueba estos límites con clientes simulados y luego con equipos físicos.

Una simulación independiente del navegador tendría sentido si la partida debe sobrevivir a la salida del creador, si se requieren resultados verificables o si los dispositivos anfitriones son el cuello de botella. Este es un **diseño futuro**.

```mermaid
flowchart TB
    A["Clientes web en Vercel"] -->|Crear o encontrar partida| B["Servicio de asignación"]
    B -->|Identificador y destino| A
    A <-->|Órdenes y estado| C["Proceso persistente · salas 1 a N"]
    A <-->|Órdenes y estado| D["Proceso persistente · otras salas"]
    C -->|Resultado verificado| E["Servicio de récords"]
    D -->|Resultado verificado| E
    E --> R[("Almacenamiento duradero")]
```

Cada sala tendría un único responsable de avanzar su reloj. El servicio de asignación dirigiría a los participantes al mismo proceso. La posición de cada cuadro quedaría en memoria, con puntos de recuperación periódicos solo si se necesita reanudar tras fallos. La API HTTP actual sirve para clasificaciones, no conserva una partida viva entre peticiones.

**Criterio de migración.** Mantén el sistema actual mientras una partida familiar de cuatro participantes funcione dentro de los tiempos medidos y sea aceptable terminar al salir el anfitrión. Si decides centralizar, reutiliza el motor aislado y añade un adaptador al contrato de transporte. Prueba la misma secuencia de entradas contra ambos motores antes de mover partidas reales.

---

[← Pruebas y despliegue](09-despliegue.md) · [Índice](README.md) · [Motor sin pantalla →](11-motor.md)
