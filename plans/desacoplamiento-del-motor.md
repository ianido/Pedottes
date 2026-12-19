# Plan de desacoplamiento de Pedottes

[Índice técnico](../doc/README.md) · [Ejecutar una campaña sin pantalla](../doc/11-motor.md) · [Base anterior](https://github.com/ianido/Pedottes/tree/cc352f5db021b6c5416018235b8a6ff30afb9d9d)

## Objetivo y criterio de éxito

Ejecutar las mismas reglas en navegador y Node, aislar partidas concurrentes y poder añadir una mecánica sin obligarla a conocer Canvas, audio, almacenamiento o PeerJS. Mantener nombres en español en el código nuevo y conservar las claves del protocolo para los clientes existentes.

```mermaid
flowchart TD
    A["1 · Tipos y pruebas"] --> B["2 · Presentación y eventos"]
    B --> C["3 · Sesiones independientes"]
    C --> D["4 · Comandos y estados"]
    C --> E["5 · Configuración"]
    E --> F["6 · Poderes y niveles"]
    D --> F
    D --> G["7 · Transporte sustituible"]
    G --> H["8 · Evaluar servidor"]
    classDef listo fill:#c5f3da,color:#16392b,stroke:#238557
    class A,B,C listo
```

En verde aparecen las fases entregadas en 2.5.0. El resto se evalúa en cambios posteriores.

## Fases realizadas

| Fase | Trabajo | Condición verificable |
|---|---|---|
| 1 · Tipos y regresión | Incorporar TypeScript progresivo en modo estricto, mantener JS, Prettier y esbuild, analizar dependencias durante las pruebas | `npm run tipos`, `npm run arquitectura` y `npm run check` pasan sin instalar herramientas globales |
| 2 · Eventos y presentación | Extraer vistas, animaciones y efectos. Entregar las notificaciones por sesión con suscripción cancelable. Conservar el orden explícito de puntos, daño y botín | El motor se compila sin imágenes ni audio y no importa entrada, interfaz, red o vista. La presentación sigue recibiendo las señales |
| 3 · Estado por partida | Crear `SesionJuego`, pasarla explícitamente a cada regla y separar azar, reloj, historial, rutas y jugadores | Dos mundos intercalados mantienen estado propio. Cuatro participantes completan las once salas sin navegador ni saltos de fase artificiales |

### Medición

| Indicador | Base 2.4.0 | Entrega 2.5.0 | Destino de largo plazo |
|---|---:|---:|---:|
| Parejas con importación recíproca en toda la app | 22 | 0 | 0 |
| Tamaño del mayor grupo conectado circularmente | 37 | Sin grupos circulares | Sin grupos circulares |
| Motor ejecutable sin DOM ni audio simulado | No | Sí | Conservar |
| Campaña de cuatro participantes en Node | No | Sí | Añadir semillas y modalidades |
| Sesiones simultáneas en memoria | No | Sí | Conservar aislamiento |

El análisis anterior cubría 48 módulos JS. El actual incluye 78 módulos JS y TS, con las reexportaciones ejecutables. Las cifras sirven para orientar la revisión. La comprobación rechaza ciclos en toda la aplicación. Los 34 módulos del motor solo pueden acceder al propio motor y al JSON de parámetros. La interfaz monta una sesión por pestaña. Queda código JavaScript pendiente de tipado y hay adaptadores de navegador que comparten referencias a la sesión local.

## Próximas entregas

| Fase | Decisión de diseño | Prueba de aceptación |
|---|---|---|
| 4 · Comandos y estados | Compartir mover, disparar, interactuar, usar especial y responder entre mandos, bots y red. Explicitar estados principales del jugador y mantener escudo, clima y poder como efectos independientes. Retirar progresivamente `conJugador` | Reproducir la misma serie de comandos por dos entradas y comparar el resultado. Rechazar transiciones incompatibles |
| 5 · Configuración | Clasificar balance, participantes, combate, clima, puntuación y red. Validar unidades y rangos antes de compilar. Mantener una fuente por parámetro y el generador gráfico C# | Un cambio de duración se refleja en reloj, ayuda y prueba sin retocar la simulación |
| 6 · Extensiones | Definir un catálogo de habilidades, componentes reutilizables para enemigos y niveles que combinen objetivos, generador y peligros | Añadir un poder y un escenario de prueba sin introducir casos por número de sala en el bucle central |
| 7 · Transporte | Definir el contrato de envío, recepción y cierre. Conservar WebRTC y crear un transporte en memoria para retrasos, desconexión y reanudación | Simular tres invitados con RTT variable y verificar la convergencia con el anfitrión. Revisar compatibilidad de mensajes |
| 8 · Decisión de infraestructura | Medir si se necesita continuidad, autoridad externa o más jugadores y comparar costes de procesos persistentes frente al anfitrión local | Aprobar la migración solo con una necesidad medida, resultados reproducibles y plan de recuperación |

## Política para los siguientes cambios

- Mantener las reglas en el motor, con una sesión explícita. Abrir una dependencia nueva hacia el navegador o un ciclo interno rompe la verificación.
- Añadir primero un caso de regresión, después el cambio y por último la actualización del [catálogo](../doc/05-modulos.md).
- Usar las pruebas simuladas para reglas, la partida en Node para integración y navegadores reales para entrada, dibujo y red.
- Conservar el [procedimiento de publicación y reversión](../doc/09-despliegue.md). Los jugadores siguen accediendo por navegador.
