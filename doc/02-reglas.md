# Reglas y estados

[← Arquitectura y componentes](01-arquitectura.md) · [Índice](README.md) · [Simulación y mundo →](03-simulacion.md)

## Elegir una partida

Cada jugador elige apodo, perfil (Nico, Luna, Leo, Rosa o Policía), disfraz y preguntas. El creador define modalidad y variante Clásico o Fiesta. El invitado introduce el código de cinco cifras. Se admiten hasta cuatro personas y un solo perfil de policía por partida.

| Modalidad | Condición para abrir | Quién cruza |
|---|---|---|
| Individual | Meta base de la sala | El jugador |
| Colaborativo | Meta base × 3, independientemente del número de participantes | Basta uno en el umbral si nadie está recuperándose |
| Competitivo | 90 s de simulación con al menos dos jugadores | Todos simultáneamente en la zona de salida |

En la última sala se pasa directamente a `victoria` al cumplir la condición. En competitivo gana la mayor puntuación acumulada y puede haber empate. Los impactos en vecinos dan 10 puntos y acertar a otro jugador da 30. El reloj decide el avance del duelo. El policía humano captura al contacto, a personas y jefes en individual o equipo y a rivales en duelo. Sin un poder activo no dispara.

## Fase global de la partida

```mermaid
stateDiagram-v2
    [*] --> inicio
    inicio --> juego : iniciar o recibir sala
    juego --> puerta : meta o reloj cumplido
    puerta --> resumen : cruce válido
    resumen --> juego : avanzar en Clásico
    resumen --> mini : intermedio de Fiesta
    mini --> juego : premio y próxima sala
    juego --> reintento : sin vidas en individual
    reintento --> juego : reiniciar sala
    juego --> derrota : equipo sin vidas
    mini --> derrota : lava en multijugador
    mini --> reintento : lava en individual
    juego --> victoria : última sala completada
    victoria --> inicio
    derrota --> inicio
```

El campo es `partida.modo`. [Salas](../src/juego/salas.ts) inicia y completa, [simulación](../src/juego/simulacion.ts) comprueba el cruce y [resumen](../src/juego/resumen.ts) aplica los bonos. Desde cualquier fase activa se puede salir al menú. El diálogo de salida pausa la simulación individual, pero la partida en red sigue. Si sale el anfitrión, termina para todos.

## Recorrido

| Sala visible | Meta base | Unidad y mecánica destacada |
|---|---:|---|
| 1 · Casa | 6 | Impactos. Guía de tiro visible y cobertura |
| 2 · Arcade | 8 | Impactos. Reacción variable, charco y rastros resbaladizos |
| 3 · Taller | 3 | Encuentros de jefe. Cada dos personas derribadas se encola uno. Alternan Calabú y agente si hay un objetivo civil |
| 4 · Feria | 4 | Jefes en parejas, uno puede lanzar nubes |
| 5 · Patinódromo | 12 | Impactos. Patrulla, ataques espontáneos y peleas de mascotas |
| 6 · Parque | 14 | Impactos. Lago, cocodrilos y viento |
| 7 a 11 | 12, 13, 14, 15, 16 | Impactos. Escuela, teatro, bosque, zoo y plaza en orden barajado |

En taller y feria, golpear a un vecino común suma puntos sin completar un encuentro. [`huir`](../src/juego/jefes.ts) es la ruta de retirada del jefe. En esas salas puede contar incluso una retirada sin autor. La explosión y el botín requieren autor. Los valores de la tabla se leen en [niveles.json](../config/niveles.json).

**Fiesta.** Tras las salas 1, 3 y 5 se intercalan pollo, lava y patata durante 20 s. En solitario la patata se sustituye por pollo. Los líderes vivos con resultado positivo reciben una vida al terminar los 2,5 s de celebración. La lava comprueba el círculo cada 3,75 s y resta una vida a quien esté fuera. Aplica su propia lógica de eliminación en [minijuegos.ts](../src/juego/minijuegos.ts).

## Estado de cada jugador durante la sala

```mermaid
stateDiagram-v2
    [*] --> Activo
    Activo --> Caido : impacto válido con vidas restantes
    Caido --> Protegido : reaparecer
    Activo --> Espera : cero vidas en red y partida activa
    Espera --> Protegido : 15 s y 3 vidas
    Espera --> Protegido : rescate con 1 vida
    Activo --> Pregunta : cárcel o cofre
    Pregunta --> Pregunta : fallo sin reiniciar tiempo
    Pregunta --> Protegido : acierto, vencimiento o puerta
    Protegido --> Activo : termina el escudo
```

Son estados conceptuales derivados de `d` (segundos de caída restantes), `recuperando`, `reto`, `vidas` y `escudo`. La fase global puede terminar antes de completar estas transiciones.

- **Vidas.** Se empieza con tres. Cada múltiplo de 50 que cruza `sumar` intenta crear un corazón en un lugar libre. Dura 15 s y permite acumular vidas. La reaparición busca tierra libre lejos de otros jugadores y protege 2 s.
- **Rescate.** El contacto requiere visibilidad, dos vidas o más en el donante y que este no haya causado esa caída. El donante pierde una y el otro vuelve con una. [La comprobación](../src/juego/vidas.ts) permite rescates en ambas modalidades de red, aunque la misión de rescate se ofrece solo en colaborativo.
- **Preguntas.** Cárcel y cofre tienen hasta 30 s. El resto sigue jugando. Al abrirse la puerta se cierran las preguntas. Salir del reto da 3 s de escudo. El cofre solo premia un acierto. [Retos](../src/juego/retos.ts) incluye cuentas con llevada o préstamo y preguntas por dificultad.
- **Comidas.** El primer contacto válido obtiene 10 s de poder. Chile acelera la nube, frijoles disparan tres, refresco expande un eructo, brócoli agranda la nube, helado prolonga la caída y ajo permite tres rebotes.

## Acciones, misiones y eventos

[`ocupar`](../src/juego/eventos.ts) decide qué hace la misma tecla de interacción. Si algo parece no responder, revisa la prioridad, la distancia y la línea de visión.

```mermaid
flowchart TD
    A["E o botón contextual en juego"] --> B{"¿Dentro del baño?"}
    B -->|Sí| C["Salir"]
    B -->|No| D{"¿Ventilador al alcance?"}
    D -->|Sí| E["Intentar conmutar el más cercano"]
    D -->|No| F{"¿Baño visible a menos de 75?"}
    F -->|Sí| G["Entrar si está libre o llamar"]
    F -->|No| H{"¿Cofre visible, próximo y sin usar?"}
    H -->|Sí| I["Abrir pregunta personal"]
    H -->|No| J["Sin interacción disponible"]
```

| Sistema | Regla de juego |
|---|---|
| Baño | Una persona a la vez. Protege y carga 1,4 unidades por segundo. Al agotarse los 5 s se sale resbalando durante 0,7 s |
| Súper | Con cinco cargas un civil puede preparar una onda durante 2 s. Caer o entrar en una pregunta cancela la preparación. Al activarse calma a mascotas perseguidoras visibles a menos de 300 unidades |
| Misión | Se elige por jugador según rol y modalidad. Las metas posibles son tres personas, dos mascotas, 30 s sin caer, tres tiros seguidos acertados, impacto con viento, rescate o dos capturas |
| Evento | Cada 25 a 40 s puede comenzar un efecto de 7 s. Hay apagón, ventiladores a tope, suelo enjabonado, invasión de gatos, gravedad cero y lluvia de corazones. Se excluyen ventiladores en exteriores |
| Vestuario | Dinosaurio, astronauta y ninja están disponibles al inicio. Los puntos locales desbloquean pirata, robot, unicornio, abuelo y pollo gigante según los [umbrales](04-parametros.md) |

**Quién te persigue.** Al segundo impacto sobre una mascota se prepara una persecución al despertar. Otra nube durante la persecución la calma. Si te alcanza, te tumba. El patinódromo añade reacciones por proximidad. Un agente de la computadora encierra a su objetivo en vez de quitarle una vida. En el parque aparece la abuela, que lanza una chancleta y se protege temporalmente con aerosol. Las rutas de persecución y la resolución del contacto están en [jefes.ts](../src/juego/jefes.ts).

## Puntuación y avance

```mermaid
flowchart LR
    A["Tiros y aciertos"] --> B["Precisión"]
    B --> C["Bono de 0 a 80"]
    D["Misión lograda"] --> E["+30"]
    C --> F["Resultado de sala"]
    E --> F
    G["Puntos ganados"] --> F
    F --> H["Conteo 1,85 s y espera 5 s"]
```

Precisión = 100 × aciertos / tiros. Sin tiros el bono es cero. Una nube que toca varios blancos marca un acierto de precisión mediante `n.acerto`. Los contadores por tipo registran los blancos.

| Precisión | ≤ 50 % | > 50 y < 70 % | ≥ 70 y < 80 % | ≥ 80 y < 90 % | ≥ 90 y < 100 % | 100 % |
|---|---:|---:|---:|---:|---:|---:|
| Bono | 0 | 10 | 20 | 30 | 40 | 80 |

Con 8 aciertos en 10 tiros, 80 puntos base y misión cumplida se obtienen **140 puntos**. Los frijoles cuentan tres tiros por pulsación porque se registra cada nube. La animación solo modifica la cifra mostrada. Tras el resumen intermedio avanza el anfitrión o el jugador individual.

## Controles de referencia

| Acción | Computadora | Teléfono horizontal |
|---|---|---|
| Mover y apuntar | Flechas o WASD, ratón y F para avanzar hacia él | Mando izquierdo para andar, derecho para apuntar |
| Disparar | Espacio o clic izquierdo | Mando derecho, centro con Auto o Manual |
| Interactuar y usar súper | E y Q con cinco cargas | Botones contextuales |
| Audio | M silencia, B cambia música, R reinicia audio | Engranaje |
| Información y salida | F3 para diagnóstico, Esc para salir | Tocar marcador para detalles, botón de salida |

---

[← Arquitectura y componentes](01-arquitectura.md) · [Índice](README.md) · [Simulación y mundo →](03-simulacion.md)
