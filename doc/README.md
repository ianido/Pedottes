# Atlas de Pedottes

**Versión 3.4.0** · [Jugar](https://pedottes.vercel.app/) · [Código documentado](../src/)

**[Segundo plan · fases 9 a 18](../plans/evolucion-del-motor.md)** · [Arquitectura del motor](14-evolucion.md) · [Editor y laboratorio](15-laboratorio.md)

**[Plan de refactorización](../plans/desacoplamiento-del-motor.md)** · [Partida con cuatro bots en Node](11-motor.md)

Si solo tienes cinco minutos, empieza por [el mapa de componentes](01-arquitectura.md) y sigue [un disparo desde el clic](03-simulacion.md#seguir-una-nube-desde-el-clic). Si quieres cambiar una regla, salta directamente a la tabla.

```mermaid
flowchart TD
    A["¿Qué quieres entender?"] --> B["Cómo funciona"]
    A --> C["Dónde cambiar algo"]
    A --> D["Cómo operarlo"]
    B --> E["01 Componentes → 02 Reglas → 03 Simulación"]
    C --> F["04 Parámetros → 05 Módulos → 08 Recetas"]
    D --> G["06 Red → 07 Datos → 09 Despliegue → 10 Escala"]
```

| Pregunta | Capítulo | Qué encontrarás |
|---|---|---|
| ¿Qué hace C# y qué hace el navegador? | [01 · Arquitectura](01-arquitectura.md) | Contexto, responsabilidades y dependencias cruzadas |
| ¿Cuándo se abre la puerta o termina la partida? | [02 · Reglas](02-reglas.md) | Modalidades, salas, vidas y estados |
| ¿Cómo se decide si acerté? | [03 · Simulación](03-simulacion.md) | Un cuadro, un disparo y la generación del mundo |
| ¿Dónde cambio los 90 segundos? | [04 · Parámetros](04-parametros.md) | Valores, unidades, origen y consumidores |
| ¿Qué implementa cada archivo? | [05 · Módulos](05-modulos.md) | Inventario con enlaces al código y funciones clave |
| ¿Cómo se ponen de acuerdo dos equipos? | [06 · Red](06-red.md) | Conexión, mensajes, predicción y compensación |
| ¿Dónde se guardan mis datos? | [07 · Récords](07-records.md) | Memoria, navegador, API y Redis |
| ¿Cómo añado una sala o un poder? | [08 · Recetas](08-cambios.md) | Pasos y criterios de aceptación |
| ¿Cómo pruebo y publico en Vercel? | [09 · Despliegue](09-despliegue.md) | Compilaciones, automatización y recuperación |
| ¿Cómo pruebo diez jugadores? | [16 · Piloto local](16-piloto.md) | WebSocket, nueve bots, reconexión y pruebas de rendimiento |
| ¿Cómo medimos los 20 Hz? | [18 · Cadencia y PD1](18-cadencia.md) | Piloto Node.js y comparativa con C# |
| ¿Cómo jugamos desde diez equipos? | [17 · Piloto por Internet](17-piloto-internet.md) | Acceso privado en Render, protocolo binario y tráfico |
| ¿Cómo registro un servidor? | [18 · Directorio y administración](18-directorio.md) | Supabase, Google, Entra y servidores automáticos |
| ¿Necesitamos un servidor de partidas? | [13 · Decisión de infraestructura](13-infraestructura.md) | Nueve mediciones, costes, límites y recuperación |
| ¿Qué se rompería si crecemos? | [10 · Escalabilidad](10-escalabilidad.md) | Límites actuales, medición y evolución propuesta |
| ¿Cómo añado comandos, poderes o niveles? | [12 · Extensiones](12-extensiones.md) | Estados compatibles, catálogos y un ejemplo ejecutable |
| ¿Cómo ejecuto la campaña sin navegador? | [11 · Motor](11-motor.md) | Sesiones, eventos y pruebas de aislamiento |
| ¿Cómo agrego una conducta o un efecto? | [14 · Evolución](14-evolucion.md) | Entidades, modalidades, sucesos y contratos TypeScript |
| ¿Cómo edito una sala o reproduzco una partida? | [15 · Laboratorio](15-laboratorio.md) | Escenarios, simulador y grabaciones |

**Lectura de los dibujos.** GitHub muestra los bloques Mermaid en la vista de Markdown. Las flechas de los mapas indican flujo de información o ejecución según el título. Los diagramas de estados usan nombres del código. Los enlaces a archivos siguen la rama que estás leyendo. El plan enlaza con la revisión anterior al cambio.

**Convenciones.** Sala 1 en pantalla equivale a `partida.sala === 0`. Los tiempos de simulación se expresan en segundos. El renderizado y la red también usan milisegundos. «Anfitrión» es el navegador que crea la partida. «Servidor» se reserva para los servicios externos.

Al cambiar una regla, actualiza el capítulo afectado, los textos de ayuda y las pruebas en el mismo cambio. Si mueves un módulo, corrige su enlace en el catálogo.

[Volver al proyecto](../README.md)
