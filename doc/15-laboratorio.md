# Laboratorio, editor y repeticiones

[Índice](README.md) · [Arquitectura](14-evolucion.md) · [Plan](../plans/evolucion-del-motor.md)

## Abrir una prueba local

Con Node y las dependencias de desarrollo preparadas mediante `npm ci`, ejecuta estos comandos en PowerShell desde la raíz del proyecto.

```powershell
npm run laboratorio
Start-Process .\obj\laboratorio\index.html
```

El archivo contiene el motor de juego, un dibujo simplificado y las herramientas. Funciona sin servidor. Puedes conservarlo y volver a abrirlo. Vuelve a generarlo después de cambiar las fuentes. Vercel publica `publicacion/web` y estos archivos se quedan en `obj/laboratorio`.

```mermaid
flowchart TD
    A[Editor] --> B[Validar plano]
    B --> C[Sesión local]
    D[Teclado o intervención] --> E[Grabador]
    F[Bots] --> G[Enlace en memoria]
    G --> E
    E --> C
    C --> H[Vista y métricas]
    E --> I[Archivo JSON]
    I --> J[Reproductor]
    J --> K[Nueva sesión]
    K --> L[Comprobar estado]
```

## 18 · Simular un fallo

1. Elige sala, semilla, uno a cuatro jugadores, modalidad y RTT. Pulsa **Aplicar y reiniciar**. Con un jugador se usa el modo individual.
2. Deja activo el bot rojo o toma su lugar. Para jugar desmárcalo y pulsa el tablero. Usa WASD, flechas, clic para disparar, E para interactuar y R para resolver la pregunta de prueba.
3. Usa **Pausar** y **+10 ms** para aislar un contacto. Cambia la velocidad entre ¼ y 4 veces. El contador FPS mide el dibujo del laboratorio. El RTT es el recorrido de una sonda por un [canal en memoria](../src/red/memoria.ts). Los bots invitados envían sus órdenes por ese canal. Para verificar réplicas y pérdidas de conexión usa `npm run prueba:red`.
4. Prueba **Cocodrilo** en el parque. Traslada al rojo al centro del lago y activa la amenaza. Para un terremoto usa un escenario que admita sismos. **Comida**, **Rapidez** y **+1 vida** afectan al rojo. **Siguiente tras resumen** respeta la espera de la campaña.
5. **Descargar** guarda la cinta. **Repetir** empieza desde cero. Usa **Cargar cinta** para reproducir otro archivo. Si falla una comprobación, el mensaje indica en qué paso se detectó la diferencia.

Los bots libres sirven para generar movimiento y tráfico. La prueba de campaña usa [otros bots con búsqueda de rutas](../tests/campana.js) para poder llegar a las diez puertas.

## 16 · Crear una sala

**Editor de salas** parte de un ejemplo. Selecciona una pieza y toca el plano, arrástrala o usa Supr. Conserva un inicio, una puerta en la pared derecha y al menos una persona o mascota. La cárcel ocupa la esquina superior derecha. Para probar un interior, quita el lago y desmarca **Al aire libre**. Un interior admite sismos. Lluvia, ciclón y OVNI se reservan para exteriores.

**Validar** comprueba límites y superposiciones. Una búsqueda en anchura con celdas de 20 px y margen de 24 px exige caminos por tierra desde el inicio hasta los personajes y la puerta. Es una prueba conservadora del trazado inicial. Con varios jugadores o eventos móviles comprueba también el movimiento mediante **Probar escenario**. **Guardar JSON** y **Abrir JSON** trabajan con el plano editable.

El plano de prueba aprovecha las reglas del parque y sustituye la geometría. No se añade a la campaña pública al guardarlo. La [guía de extensiones](12-extensiones.md) explica cómo incorporar un destino al catálogo.

## 15 · Reproducir sin pantalla

| Comando | Resultado |
|---|---|
| `npm run prueba:laboratorio` | Pruebas de editor, cinta alterada, interacciones y simulaciones cortas. |
| `npm run simular:lote` | 100 simulaciones de 12 segundos con cuatro jugadores, semillas, salas y RTT variados. Reproduce y compara cada una. |
| `npm run grabar:campana` | Juega las once salas con cuatro bots, reproduce la victoria y escribe `obj/laboratorio/campana.json`. |
| `npm run reproducir -- obj/laboratorio/campana.json` | Verifica el archivo guardado sin abrir el navegador. Sustituye la ruta por la de otra cinta. |

```mermaid
sequenceDiagram
    participant G as Grabador
    participant M as Motor
    participant A as Archivo local
    participant R as Reproductor
    G->>M: Configuración y semilla
    loop Cada 10 ms
        G->>M: Órdenes entregadas y compensación
        M-->>G: Marca de estado cada 500 pasos
    end
    G->>A: Versión, configuración, entradas y controles
    A->>R: Abrir con la misma versión
    R->>M: Recrear y ejecutar en orden
    M-->>R: Comparar marcas y estado final
```

El [grabador](../src/motor/repeticion.ts) anota el paso de cada entrada, incluidas altas, bajas e intervenciones. El reloj de preguntas también avanza en tiempo simulado. Las marcas verifican la foto de red redondeada y la configuración del motor. Las pruebas comparan además la foto final completa. Con cambios de reglas o diferencias de cálculo entre motores JavaScript puede haber divergencias. El formato admite hasta una hora por cinta y el importador visual acepta archivos de hasta 32 MB.

La versión 3.1.0 comprueba la versión exacta del motor. Para revisar una cinta 3.0.0 usa el laboratorio de esa versión. Para generar una campaña nueva ejecuta `npm run grabar:campana`.

Las grabaciones son locales y usan nombres de prueba. Las partidas públicas de las familias no se graban. Los controles de desarrollo están en [principal.ts](../herramientas/principal.ts), la simulación en [simulador.ts](../herramientas/simulador.ts), el editor y las validaciones en [planos.ts](../herramientas/planos.ts), y el dibujo en [vista.ts](../herramientas/vista.ts).
