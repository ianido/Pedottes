# Multijugador y sincronización

[← Catálogo de módulos](05-modulos.md) · [Índice](README.md) · [Datos y récords →](07-records.md)

**Actualización 3.3.0.** El servidor del piloto usa [PD1 y admite pruebas por Internet](17-piloto-internet.md). El [piloto local de diez participantes](16-piloto.md) permite comparar el proceso Node y las salas WebRTC. El sitio público sigue usando el navegador anfitrión con un máximo de cuatro participantes.

## Quién tiene la última palabra

La topología es una estrella. Con cuatro jugadores hay tres conexiones del anfitrión a invitados. Cada invitado solo necesita su canal con el creador. El anfitrión conoce todos los jugadores y también simula vecinos, jefes, objetos, efectos y relojes.

```mermaid
flowchart TB
    A["1 · Anfitrión y simulación"]
    B["2 · Teléfono"] <-->|Órdenes y estado| A
    C["3 · Computadora"] <-->|Órdenes y estado| A
    D["4 · Otro navegador"] <-->|Órdenes y estado| A
```

## Cómo entra un invitado

```mermaid
sequenceDiagram
    participant A as Anfitrión
    participant P as Señalización PeerJS
    participant I as Invitado
    A->>P: Registrar pedottes-v11- y cinco cifras
    P-->>A: Identificador disponible
    A->>A: iniciar sala 1
    I->>P: Buscar el identificador
    P-->>I: Negociar conexión
    I->>A: Canal WebRTC JSON fiable y ordenado
    I->>A: Nombre, perfil y preferencias
    alt Fase, cupo y perfil admitidos
        A->>A: Asignar número y posición
        A-->>I: Aviso de entrada e instantánea inicial
    else Sala llena, fase inválida o policía repetido
        A-->>I: Error de admisión
    end
```

[`conectar`](../src/red/conexion.ts) usa PeerJS 1.5.5. El primer intento de registro puede tener hasta cuatro reintentos si el identificador ya está ocupado. El límite de conexión es 18 s. Se aceptan altas en `juego` y `puerta`. Una vez recibida la primera foto, pasar más de 30 s sin estado provoca la salida del invitado. El anfitrión elimina al desconectado y sus nubes. No hay migración del anfitrión ni recuperación persistente de una sala.

[Conexión](../src/red/conexion.ts) crea el adaptador, [SalaRed](../src/red/sala.ts) valida el mensaje de alta y [participantes](../src/juego/participantes.ts) asigna el cupo y la posición. [Canal](../src/red/canal.ts) centraliza envío y cierre. [El códec](../src/motor/comandos.ts) convierte cada mensaje en una intención y rechaza acciones ambiguas. [El ejecutor](../src/juego/ordenes.ts) aplica las mismas reglas que para los bots y el anfitrión. Consulta [los cinco comandos](12-extensiones.md) y [los intervalos de red](04-parametros.md). La foto recibe la sesión explícita y el historial pertenece al mismo mundo.

## El mismo protocolo en navegador y Node

```mermaid
flowchart TD
    A["PeerJS · descubrimiento"] --> B["CanalWebRTC"]
    M["Reloj virtual · pruebas"] --> N["EnlaceMemoria"]
    B --> T["Transporte"]
    N --> T
    T -->|Alta u orden| S["SalaRed · número asociado al canal"]
    S --> J["Motor del anfitrión"]
    J --> F["foto y paquete por canal"]
    F --> T
    T -->|Estado| R["Réplica del invitado"]
    R --> V["Predicción y presentación o aserciones en Node"]
```

[Transporte](../src/red/transporte.ts) define `abierto`, `pendientes` en bytes, `enviar`, `alRecibir`, `alCerrar`, `alReanudar` y `cerrar`. Cada suscripción devuelve una función para retirarla. El retorno de `enviar` indica aceptación local del envío. El destinatario procesa el mensaje posteriormente. El identificador del jugador procede del canal admitido.

[WebRTC](../src/red/webrtc.ts) traduce los eventos de PeerJS. [Los sucesos numerados](14-evolucion.md#14--replicar-hechos) se negocian mediante `versionSucesos` en el alta y viajan junto a la instantánea. Se conserva el prefijo `pedottes-v11-`, la serialización JSON y el formato de altas, órdenes, ping, fotos y diferencias. [La réplica](../src/red/replica.ts) mantiene una base sin predicción y entrega una copia al mundo local. Audio, animaciones y correcciones visuales viven en [invitado.ts](../src/red/invitado.ts).

```mermaid
stateDiagram-v2
    [*] --> pendiente
    pendiente --> activo: alta válida
    activo --> activo: órdenes y diferencias
    activo --> interrumpido: corte simulado
    interrumpido --> activo: reanudar y enviar foto completa
    pendiente --> cerrado: cancelar
    activo --> cerrado: salida o error definitivo
    interrumpido --> cerrado: finalizar
    cerrado --> [*]
```

En [memoria](../src/red/memoria.ts) cada dirección tiene una cola ordenada de mensajes serializados y un retardo configurable. El corte vacía ambas colas. Al reanudar se conserva el participante, se invalida la base de diferencias y la siguiente publicación es completa. **En el navegador, cerrar definitivamente el canal elimina al participante.** Volver a entrar con el código crea un alta nueva. El cierre del anfitrión finaliza la partida.

`npm run prueba:red` usa tres invitados y un anfitrión. [El ensayo](../tests/red.ts) comprueba los comandos v11, el rechazo del quinto participante, el cierre, una cola congestionada y la igualdad de las tres réplicas respecto de la foto autoritativa tras drenar los mensajes. [Ver resultados y costes](13-infraestructura.md).

## Qué viaja realmente

**Se usan órdenes en un sentido y posiciones en el otro.** El invitado no decide dónde terminó su movimiento. El anfitrión comunica el resultado de los jugadores y de la computadora. El contenido de un mensaje ordinario depende de los cambios desde el último envío de ese canal.

| Dirección | Claves | Significado |
|---|---|---|
| Invitado → anfitrión | `mov: [u,v,resto]`, `seq` | Dirección, distancia máxima y número de orden. El anfitrión normaliza y limita la distancia a 1500 |
| Invitado → anfitrión | `tiro: [u,v]`, `tocar`, `especial` o `resultado` | Intención de acción o respuesta entera a la pregunta |
| Anfitrión → invitado | `estado` | Foto completa inicial, al cambiar sala o fase o al cambiar la parte entera de `t` |
| Anfitrión → invitado | `delta`, `filas` | Campos globales modificados y actualizaciones por índice de colección |
| Anfitrión → invitado | `numero`, `aplicado` | Identidad local y segundos de la orden ya aplicados. La secuencia confirmada viaja dentro del jugador |
| Anfitrión → invitados | `entrada` | Aviso de nombre y perfil |
| Ambos sentidos | `ping`, `pong` | Medición del tiempo de ida y vuelta (RTT) |

Ejemplo ilustrativo de una orden y una respuesta incremental. Son **dos mensajes**. La fila 1 es la segunda posición de la lista que comparten emisor y receptor. El número de jugador se determina por separado.

```json
{"mov":[1,0,120],"seq":42}
```

```json
{"delta":{"t":8.55},"filas":[["jugadores",1,{"x":530.25,"seq":42}]],"numero":2,"aplicado":0.03}
```

[`foto`](../src/red/mensajes.ts) redondea la copia a tres decimales y excluye campos de trabajo como rutas y referencias al padre. `paquete` compara jugadores, vecinos, nubes y ventiladores por fila mientras se conserve la longitud. Si cambia, envía la lista completa. Las demás propiedades modificadas viajan enteras. Una clave eliminada en una fila se representa con `null`.

```mermaid
flowchart TD
    A["foto común"] --> B{"¿Nueva base?"}
    B -->|Sí| C["estado completo"]
    B -->|No| D["delta y filas"]
    C --> E["Canal del invitado"]
    D --> E
    E --> F["reconstruir"]
    F --> G["Guardar base recibida"]
    G --> H["structuredClone"]
    H --> I["Aplicar y reconciliar"]
```

Cada canal mantiene su propia base. [`sincronizar`](../src/red/anfitrion.ts) intenta enviar cada 50 ms como máximo, unas 20 veces por segundo. Si la cola supera 8192 bytes omite ese envío y conserva la base anterior. El receptor clona su base antes de tocar la copia para dibujar o predecir. Cambiar a transporte con pérdidas exigiría rediseñar las confirmaciones de base.

## Tres mecanismos distintos para la latencia

| Mecanismo | Dónde | Ejemplo práctico |
|---|---|---|
| Predicción y reconciliación | [invitado.ts](../src/red/invitado.ts) | Caminas de inmediato. Al recibir la posición autorizada, se repite solo la parte pendiente de los movimientos |
| Interpolación | [latencia.ts](../src/red/latencia.ts) | Otros jugadores y vecinos recorren visualmente el salto en 55 ms. Se evita interpolar tras caídas, capturas, reapariciones o saltos mayores de 60 unidades |
| Compensación del disparo | [simulacion.ts](../src/juego/simulacion.ts) | Con RTT de 180 ms, el tiro remoto recupera 90 ms en subpasos, usando posiciones históricas y obstáculos actuales |

El invitado intenta renovar movimiento a los 32 ms, también al empezar, parar o cambiar de dirección de forma apreciable. Guarda hasta diez órdenes. El anfitrión deja de aplicar movimiento ordinario sin renovar tras 0,3 s. Los cambios de fase, captura o reaparición invalidan la predicción pendiente.

[Diagnóstico](../src/red/diagnostico.ts) usa [medidas](../src/red/medidas.ts) y toma muestras de ping aproximadamente cada segundo y suaviza el RTT. La compensación es el menor entre medio RTT y 150 ms. Se conservan unos 220 ms de posiciones válidas. F3 muestra caudal de JSON en WebRTC o de PD1 en el piloto, sin cabeceras ni coste del transporte. [Cómo interpretar una caída de FPS](10-escalabilidad.md).

**Si añades un campo**, sigue [la receta de sincronización](08-cambios.md). Ten en cuenta que ocultar un reto en la interfaz del compañero no impide que sus datos formen parte de la foto compartida.

---

[← Catálogo de módulos](05-modulos.md) · [Índice](README.md) · [Datos y récords →](07-records.md)
