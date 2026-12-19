# Cómo extender el motor

[Índice](README.md) · [Segundo plan](../plans/evolucion-del-motor.md) · [Laboratorio y editor](15-laboratorio.md)

## Del ingrediente a la partida

```mermaid
flowchart TD
    A["config/entidades.json"] --> B["Componentes del actor"]
    D["Comando de jugador"] --> E["Simulación · hasta 10 ms"]
    B --> C["Árbol de conducta"]
    C --> E
    F["Efectos y entorno"] --> E
    G["Modalidad de la sesión"] --> E
    E --> H["Estado de la sesión"]
    E --> I["Notificaciones"]
    H --> J["Foto y diferencias"]
    I --> K["Sucesos numerados"]
    I --> L["Presentación local"]
    J --> M["Réplica del invitado"]
    K --> N["Receptor después de aplicar la foto"]
    M --> N
```

### 9 · Componer un actor

[Entidades](../src/motor/entidades.ts) combina tipos pequeños de posición, cuerpo, movimiento, salud e inventario. Las colecciones de la sesión conservan el orden de las colisiones. Cada mundo asigna `idEntidad` con su propio contador. El dorsal `numero` puede reutilizarse después de una baja. La identidad del actor permite distinguir al nuevo ocupante. Las nubes y los cocodrilos usan sus propios datos de vuelo o blanco.

El [catálogo](../config/entidades.json) declara capacidades. `capacidades` traduce los indicadores históricos y da prioridad a los componentes explícitos. `componer` copia las definiciones, la última prevalece para una capacidad repetida. `sesion.entidades.con` recorre solo los vecinos que la poseen. El modelo permite migrar un comportamiento a la vez.

**Ejercicio.** En el laboratorio pulsa **Perro policía**. El prototipo usa `componer('perroPolicia')`. Busca a un jugador en un radio de 300 px, persigue a 210 px/s, admite agua con un multiplicador de 1,2 y usa la captura de cárcel. La intervención solo se ofrece en desarrollo. Para crear una variante revisa [la fábrica](../src/juego/equipo.ts), [el simulador](../herramientas/simulador.ts) y [la persecución](../src/juego/jefes.ts).

### 10 · Extraer una funcionalidad

[Cocodrilos](../src/funcionalidades/cocodrilos/) contiene configuración, comportamiento y vista. Cambia `activo` a `false` en [configuracion.json](../src/funcionalidades/cocodrilos/configuracion.json) y recompila. El jugador nada, se ralentiza y sale del agua. Desaparecen el enemigo y su aviso. La natación y sus sonidos siguen perteneciendo al ambiente del lago. [La prueba](../tests/evolucion.ts) ejercita las dos variantes.

Al crear otra funcionalidad coloca las reglas en un archivo independiente de la vista. Conecta el paso de la regla en [simulacion.ts](../src/juego/simulacion.ts) y la presentación desde la vista. Declara los datos en el comprobador de [arquitectura](../scripts/arquitectura.mts) y valida sus límites al [compilar](../scripts/configuracion.mts). El motor no puede importar una vista, audio, DOM, red o el laboratorio.

### 11 · Combinar efectos

[aplicar](../src/motor/efectos.ts) recibe lista, efecto, duración en segundos, tiempo simulado y política. Agrupa por `grupo` o por `tipo`. Antes de resolver conflictos descarta elementos vencidos.

| Política | Resultado |
|---|---|
| `reemplazar` | Sustituye los efectos del grupo. Es la regla de las comidas. |
| `acumular` | Mantiene varias instancias con su propio vencimiento. |
| `renovar` | Reinicia la duración del efecto vigente. |
| `extender` | Añade segundos al final del efecto vigente. |
| `mayor` | Prefiere el factor más alejado de 1. |
| `incompatible` | Ignora el nuevo mientras siga activo el anterior. |

En el laboratorio activa **Rapidez**. Al nadar bajo la lluvia, 245 × 0,6 × 0,7 × 1,5 da 154,35 px/s. La lista de modificadores se limpia al cambiar de sala. Los poderes de comida conservan su pausa durante el resumen. El escudo, la recuperación y los retos conservan sus relojes particulares.

### 12 · Decidir el turno

```mermaid
flowchart TD
 A["Vecino"] --> B{"¿Ocupado?"}
 B -->|Sí| F["Fin del turno"]
 B -->|No| C{"¿Ataca?"}
 C -->|Perseguir o capturar| F
 C -->|Sigue| D{"¿Duerme?"}
 D -->|Sí| G["Reducir sueño y avisar al despertar"]
 D -->|No| H{"¿Inmovilizado?"}
 H -->|Sí| F
 H -->|No| I["Completar disparo o caminar"]
```

[Selector](../src/motor/arbol.ts) se detiene en el primer hijo que devuelve verdadero. Una secuencia requiere que todos sus hijos lo hagan. [Decidir](../src/juego/conductas.ts) preserva una excepción importante. Preparar la puntería permite procesar el aviso durante el mismo paso. Una captura puede quitar un enemigo de la lista, por eso la simulación recorre una copia.

### 13 · Separar modalidades

[ModalidadJuego](../src/modalidades/reglas.ts) concentra la selección de objetivo, salida, política al perder vidas y puntos de duelo. Los módulos de salas y vidas ejecutan las consecuencias. Las vistas aún consultan el indicador competitivo para dibujar.

| Regla | Individual | Cooperativo | Competitivo |
|---|---|---|---|
| Meta | La del nivel | Meta × 3 | Reloj |
| Puerta | Una persona | Una persona y nadie recuperándose | Todos en el umbral |
| Sin vidas | Reintentar | Recuperación o derrota colectiva | Recuperación o derrota colectiva |
| Donación | Desactivada | Regla de contacto | Regla de contacto |

### 14 · Replicar hechos

El alta puede declarar `versionSucesos: 1`. Se conserva la compatibilidad con salas v11. Cada conexión que lo pide recibe hasta 32 avisos pendientes junto con la foto o diferencia. Los paquetes de juego siguen usando transporte fiable y ordenado. El receptor descarta identificadores ya vistos, avisos de otra sala y avisos con más de un segundo de desfase. Una desconexión larga puede hacer que se pierda un sonido. La foto sigue siendo la autoridad para vidas, puntos y posiciones.

[Sucesos](../src/red/sucesos.ts) enumera los tipos admitidos. Para añadir uno, define sus argumentos en [Eventos](../src/motor/eventos.ts), asigna el identificador del actor si procede, conecta el receptor y prueba que el reenvío no repita el sonido. [El invitado](../src/red/invitado.ts) conserva la inferencia anterior para anfitriones antiguos. [Pruebas de red](../tests/red.ts).

### 17 · TypeScript estricto

En la versión 3.1.0 se completó la migración de los 72 módulos JavaScript restantes. Los 100 módulos del juego y las herramientas del laboratorio pasan por [TypeScript](../tsconfig.json) con `strict` activo y `allowJs` desactivado. La misma comprobación cubre los 19 archivos migrados de compilación, pruebas y [API de récords](../api/records.ts). [La guía de ejecución](09-despliegue.md#cómo-se-ejecuta-typescript) distingue las entradas `.mts` que ejecuta Node y los módulos `.ts` que se empaquetan.

```mermaid
flowchart LR
    E["entidades.ts · Jugador y Vecino"] --> S["estado.ts · sesión e Instantanea"]
    S --> M["simulacion.ts · reglas"]
    S --> P["protocolo.ts · Mensaje"]
    M --> F["mensajes.ts · foto y diferencias"]
    P --> F
    F --> R["replica.ts · validar y aplicar"]
    R --> V["vista · dibujo"]
    D["recursos.d.ts · imágenes, audio y PeerJS"] -.-> V
```

Las flechas indican cómo se usan los datos. En el navegador desaparecen las anotaciones de tipos. Un mensaje externo entra como `unknown`. [El protocolo](../src/red/protocolo.ts) comprueba la estructura inicial, [mensajes](../src/red/mensajes.ts) reconstruye la foto y [la réplica](../src/red/replica.ts) comprueba la sala y el jugador antes de cambiar la base. [La prueba de red](../tests/red.ts) incluye diferencias inválidas y verifica que se conserve la foto anterior.

#### Añadir una propiedad a un jugador

1. Define su tipo en [Jugador](../src/motor/entidades.ts). Si siempre existe, dale un valor inicial en [crearJugador](../src/motor/estado.ts). Si es temporal, declara cuándo puede faltar.
2. Actualízala en la regla correspondiente y decide si se reinicia al [entrar en una sala](../src/juego/salas.ts). Importa los tipos con `import type` y escribe la extensión `.ts` en las rutas.
3. La foto incluye a los jugadores salvo las claves filtradas por `omitir`. Para datos exclusivos del anfitrión revisa ese filtro. Añade una prueba que compare la copia de un invitado con lo que debe ver.
4. Ejecuta `npm run tipos` mientras editas. `npm run check` verifica formato, tipos, dependencias y comportamiento. Regenera el HTML con `npm run build`.

Al cambiar el contrato de las grabaciones actualiza `versionMotor` en [repeticion.ts](../src/motor/repeticion.ts). Ese valor también se muestra en la portada. La versión del protocolo v11 se gestiona por separado.
