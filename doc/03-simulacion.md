# Simulación y mundo

[← Reglas y estados](02-reglas.md) · [Índice](README.md) · [Parámetros y configuración →](04-parametros.md)

## Un cuadro no equivale a un paso de física

```mermaid
flowchart TD
    A["requestAnimationFrame"] --> B{"¿Portada?"}
    B -->|Sí| C["Ajustar lienzo y probar vestuario"]
    B -->|No| D{"¿Invitado?"}
    D -->|Sí| E["controles · predecir y enviar"]
    D -->|No| F["avanzar · pasos de hasta 10 ms"]
    F --> G["Actualizar mandos y resolución"]
    E --> G
    G --> H["Sincronizar y actualizar audio"]
    H --> I{"¿Intermedio?"}
    I -->|Sí| J["pintarMini"]
    I -->|No| K["dibujarSala · récords, vista y F3"]
    C --> A
    J --> A
    K --> A
```

[`cuadro`](../src/principal.ts) convierte milisegundos a segundos y limita el intervalo a 0,08 s. [El reloj del motor](../src/motor/reloj.ts) subdivide el intervalo. A 60 FPS, 16,7 ms se reparten en 10 y 6,7 ms. Si un cuadro tarda 300 ms, se simulan como máximo 80 ms. Esto limita el trabajo pendiente y puede ralentizar el reloj del juego. La pregunta, en cambio, también comprueba `sesion.ahora()`, que por defecto usa `performance.now()`, en [`revisarReto`](../src/juego/retos.ts).

## Orden de un paso

[`avanzar`](../src/juego/simulacion.ts) incrementa `partida.tiempo` incluso durante el resumen. Sale temprano según el modo.

| Orden | Operación | Por qué importa |
|---|---|---|
| 1 | Delegar `mini` y filtrar fases inactivas | Evita que sigan atacando durante el resumen |
| 2 | Caducar corazones, guardar historial de red, revisar recuperaciones y preguntas | Un jugador puede volver antes de evaluar la puerta |
| 3 | Revisar participantes, reloj o meta | El duelo sin rival detiene la cuenta, aunque el reloj general avance |
| 4 | Aplicar mundo y eventos, mover jugadores, resolver recogidas y puerta | Para un botín se compara el recorrido de cada jugador durante el paso |
| 5 | Procesar patrulla, jefes, vecinos y proyectiles | Los impactos pueden cambiar la fase y cortar el paso |
| 6 | Actualizar rastros, peste y eructos si continúa el juego | Los efectos especiales quedan acotados a su sala |

## Seguir una nube desde el clic

```mermaid
sequenceDiagram
    participant E as Entrada
    participant A as Autoridad
    participant P as Proyectiles
    participant S as Simulación
    participant R as Reglas
    E->>A: disparar o enviar tiro
    A->>P: Validar y lanzar
    loop Mientras quede vuelo
        S->>P: desplazar con viento y obstáculos
        P-->>S: Sigue, rebota o termina
    end
    alt Rival humano en duelo
        S->>R: impactarJugador, tumbarJugador y anotar
    else Vecino o jefe
        S->>R: impactarVecino, premiar o huir
    else Sin contacto
        S->>S: conservar si sigue activa
    end
```

1. [Escritorio](../src/entrada/escritorio.ts) y [táctil](../src/entrada/tactil.ts) comparten la acción de disparar. El origen válido es la posición del tirador en la simulación.
2. [`lanzar`](../src/juego/proyectiles.ts) crea una o tres nubes. `desplazar` modifica la velocidad gradualmente. `libre` comprueba muebles y límites antes de aceptar un impacto.
3. `avanzarNube` prueba al rival humano primero en competitivo y luego a vecinos. Las nubes enemigas tienen su propio tratamiento. Los tiros remotos admiten [compensación](06-red.md).
4. `registrarImpacto` modifica la ficha. `consumirNube` decide si desaparece o puede alcanzar otros objetivos. Si falta un punto, inspecciona `premiar` y `anotar` antes de cambiar el marcador.

## Geometría y movimiento

El espacio lógico mide **1560 × 1000**. El origen está arriba a la izquierda. X aumenta a la derecha e Y hacia abajo. Un rectángulo de mueble usa `[x, y, ancho, alto]`. Un punto de aparición usa `[x, y]`.

```mermaid
flowchart TD
    A["Puntero en pantalla"] --> B["Restar origen CSS y escalar a 1560 × 1000"]
    B --> C["Dirección y distancia"]
    C --> D["mover · probar X y luego Y"]
    D --> E["transitable · agua, sólidos y cuerpos"]
    E --> F["Posición lógica"]
    F --> G["Canvas y marcador móvil"]
```

[Colisiones](../src/mundo/colisiones.ts) distingue espacio libre de obstáculos, bloqueo por otro cuerpo y línea de visión. [BuscadorRutas](../src/mundo/rutas.ts) explora una cuadrícula de 100 × 64 con cuatro vecinos por celda y paso 16. Si se amplía el mundo, revisa también esa cuadrícula. La resolución física de la feria puede bajar hasta el 60 % sin alterar la geometría.

## Construcción de una sala

```mermaid
flowchart TD
    A["iniciar con índice desde cero"] --> B{"Familia"}
    B -->|1 a 3| C["Planos.cs y fondos PNG"]
    B -->|4 y 5| D["Feria y pista en TypeScript"]
    B -->|6 a 11| E["Tema y semilla"]
    E --> F["generarMundo · objetos y riesgos"]
    C --> G["distribuir y colocar"]
    D --> G
    F --> G
    G --> H["Sólidos, vecinos y equipo"]
    H --> I["nuevaAventura"]
```

[Escenarios](../src/mundo/escenarios.ts) fija el parque y baraja los otros cinco temas. Reintentar conserva el plano generado. El invitado reconstruye el decorado a partir de `plano.tema` y `plano.semilla`. El anfitrión envía aparte el clima y los objetos retirados. Cambiar el orden de las llamadas al generador pseudoaleatorio puede producir mapas distintos entre versiones.

| Tema | Aire libre | Lago | Riesgos en orden cíclico |
|---|---|---|---|
| Parque | Sí | Sí | Lluvia, ovni, ciclón |
| Escuela y teatro | No | No | Sismo |
| Bosque | Sí | Sí | Ciclón, lluvia, ovni |
| Zoo | Sí | No | Ovni, ciclón, lluvia, sismo |
| Plaza | Sí | No | Sismo, lluvia, ciclón, ovni |

En interiores [ventiladores](../src/mundo/ventiladores.ts) elige uno y puede añadir otro separado al menos 290 unidades. La corriente termina en el primer sólido. Al aire libre se usa viento global y cambia cada 10 s. [Clima](../src/mundo/clima.ts) evita iniciar un desastre durante un evento de aventura activo. Con agua, la lluvia o el ciclón elevan la crecida en 6 s y esta retrocede en 8 s.

[La geometría de agua](../src/mundo/agua.ts) usa una elipse que se amplía con la crecida. En [la actividad del lago](../src/mundo/lago.ts), tras 3 s consecutivos de nado aparece un cocodrilo por objetivo. Salir del agua cancela la persecución. `tierra` añade 42 unidades de margen al comprobar una reaparición.

---

[← Reglas y estados](02-reglas.md) · [Índice](README.md) · [Parámetros y configuración →](04-parametros.md)
