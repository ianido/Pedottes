# Segundo plan · Evolución del motor de Pedottes

[Índice](../doc/README.md) · [Fases 1 a 8](desacoplamiento-del-motor.md)

Objetivo general. Poder cambiar las reglas, crear salas y reproducir fallos sin depender de una pantalla, de WebRTC ni de servicios de producción. Mantener la campaña, los controles y las partidas de hasta cuatro personas.

```mermaid
flowchart TD
 A[9 Entidades] --> B[10 Funcionalidades]
 B --> C[11 Efectos]
 C --> D[12 Conductas]
 D --> E[13 Modalidades]
 E --> F[14 Sucesos en red]
 F --> G[15 Repeticiones]
 G --> H[16 Editor]
 H --> J[18 Laboratorio]
 I[17 TypeScript progresivo] -.-> A
 I -.-> J
```

| Fase | Entrega y criterio de salida |
|---|---|
|9 · Entidades y componentes|Separar identidad y capacidades. Componer un perseguidor con captura, natación o mordida sin otra jerarquía de clases.|
|10 · Funcionalidades|Extraer cocodrilos con configuración, comportamiento y representación separables. Poder apagar la amenaza conservando natación.|
|11 · Efectos|Componer modificadores, manejar caducidad y conflictos con seis políticas. Conservar poderes entre salas cuando corresponde.|
|12 · Conductas|Usar árboles de decisión para dormir, apuntar, morder, perseguir y deambular. Probar prioridades.|
|13 · Modalidades|Aislar objetivos, puntos, salida, derrota y recuperación en individual, cooperativo y competitivo.|
|14 · Red|Combinar instantáneas y sucesos identificables. Deducir menos efectos de las diferencias y evitar duplicados ante reenvíos.|
|15 · Repetición|Registrar semilla, versión, configuración, participantes y órdenes con tiempo simulado. Comparar controles de estado y reproducir con o sin imagen.|
|16 · Editor|Crear, mover, validar, probar y guardar escenarios JSON. Comprobar colisiones, accesibilidad y peligros según el entorno.|
|17 · Tipos|Migrar progresivamente desde la fase 9 con tipos estrictos, contratos explícitos y pruebas de arquitectura. Mantener compatibles los módulos JavaScript pendientes.|
|18 · Laboratorio|Probar salas y eventos a voluntad, controlar reloj, red y jugadores, medir y ejecutar lotes sin interfaz.|

## Verificación

En cada bloque probar la campaña de cuatro bots, red y regresiones antes de integrar. Al cierre, probar las herramientas visuales y comprobar que su código queda fuera del juego público. Las nuevas herramientas trabajan con archivos locales. Una base de datos, servidor autoritativo y nuevos modos de juego requieren decisiones de producto independientes.

## Entrega 3.0.0

[Guía de las fases 9 a 14 y 17](../doc/14-evolucion.md) · [Guía de las fases 15, 16 y 18](../doc/15-laboratorio.md)

Se integraron los tres bloques. La migración es progresiva. El núcleo tipado convive con las reglas y adaptadores pendientes de migrar. Las grabaciones, el editor y el laboratorio se usan en desarrollo local. El perro policía queda como ejemplo de composición para probar allí.

Se comprobó la victoria de los cuatro bots y su reproducción en once salas, además de cien ensayos cortos de cuatro jugadores con verificación del estado final de cada repetición. Las pruebas WebRTC y del editor son independientes de esos ensayos.

## Entrega 3.1.0

Se completó la fase 17 en todo `src/`. Los 72 módulos restantes pasaron a TypeScript, se unificaron los contratos de estado y red y se añadieron declaraciones de los recursos del navegador. [La guía de cambios](../doc/14-evolucion.md#17--typescript-estricto) muestra cómo ampliar estos contratos.

`npm run tipos` comprueba el juego y el laboratorio en modo estricto. `npm run arquitectura` rechaza módulos JavaScript en `src/` y comprueba que el motor siga aislado. La salida para el jugador sigue siendo HTML con JavaScript y CSS compilados.

### Cierre de la migración de herramientas y servidor

La verificación estricta incluye los seis scripts de construcción y diagnóstico, el ejecutor de regresiones, las pruebas y la función de récords. [Arquitectura](../scripts/arquitectura.mts) comprueba las extensiones de las fuentes. La [guía de ejecución](../doc/09-despliegue.md) y el [contrato de récords](../doc/07-records.md) describen qué se valida. Se conserva `versionMotor` 3.1.0 para las grabaciones de la misma simulación.
