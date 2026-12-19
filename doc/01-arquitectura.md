# Arquitectura y componentes

[Índice](README.md) · [Reglas y estados →](02-reglas.md)

**La partida vive en el navegador.** En solitario el mismo proceso lee la entrada, calcula el resultado y dibuja. En multijugador el navegador anfitrión calcula el mundo común. El invitado anticipa su movimiento mientras espera confirmación.

## Contexto de ejecución

```mermaid
flowchart TB
    V["Vercel · archivos estáticos"] -->|HTML, JS, CSS, imágenes y sonido| A
    V --> B
    subgraph Sala
      A["Navegador anfitrión · jugador 1"]
      B["Navegador invitado · hasta 3 conexiones"]
      B -->|Órdenes| A
      A -->|Estado y diferencias| B
    end
    S["PeerJS · señalización"] -.- A
    S -.- B
    A -->|Récord opcional| API["Vercel · /api/records"]
    B -->|Récord opcional| API
    API -->|REST| R[("Redis")]
```

Al elegir multijugador se carga PeerJS desde jsDelivr y se negocia un canal WebRTC por invitado. La señalización permite encontrarse. Las órdenes y las posiciones se intercambian por los canales. Ni Redis ni la API participan en la física. Con el HTML autónomo, una partida individual funciona sin conexión.

## Del código al jugador

```mermaid
flowchart TD
    C["Planos.cs"] --> G["GeneradorRecursos"]
    A["Arte · System.Drawing"] --> G
    G --> R["recursos · JSON y PNG"]
    R --> E["scripts/compilar.mts · esbuild"]
    CFG["config · balance y catálogos"] --> V["Validar parámetros y generar la ayuda"] --> E
    J["src · TypeScript, CSS y audio"] --> E
    H["plantilla.html"] --> E
    E --> L["index.html local"]
    E --> W["publicacion/web para Vercel"]
    P["api/records.ts"] --> F["Función de Vercel"]
```

El proyecto [.NET](../Pedottes.csproj) es una herramienta de autoría en Windows. El juego usa los datos exportados durante la compilación de TypeScript a JavaScript. Una edición de C# que no regenere los recursos no llega al navegador. [Ver las dos compilaciones](09-despliegue.md).

## Dentro de una pestaña

```mermaid
flowchart TB
    I["Portada, teclado, ratón y táctil"] --> P["principal.ts · cuadro"]
    P -->|Individual o anfitrión| S["simulacion.ts · avanzar"]
    P -->|Invitado| G["invitado.ts · controles"]
    G --> N["Transporte · WebRTC o memoria"]
    N --> R["SalaRed"] --> H["ordenes.ts · orden"]
    S <--> M["Mundo · rutas, clima y colisiones"]
    H --> E["Estado de SesionJuego"]
    S --> E
    N -->|Recibir instantánea| T["replica.ts"] --> E
    E --> D["Vista, marcador y audio locales"]
    E -->|foto y paquete| N
```

Es un mapa de responsabilidades de varios roles. Una misma pestaña no procesa ambos extremos de una conexión. El punto de entrada es [principal.ts](../src/principal.ts), que importa la portada y espera a que se decodifiquen las imágenes antes de arrancar el reloj.

## Quién conserva cada dato

[estado.ts](../src/motor/estado.ts) define las clases de estado. [SesionJuego](../src/motor/sesion.ts) construye una instancia de cada clase de simulación por mundo. [El cliente](../src/interfaz/sesion.ts) crea la sesión de la pestaña y mantiene el teclado, interfaz y sonido aparte. Las reglas reciben la sesión como primer argumento cuando la necesitan. El protocolo selecciona explícitamente qué se copia.

| Instancia | Guarda | Quién cambia el dato |
|---|---|---|
| `partida` | Sala, fase, reloj, héroe, puntos, aventura | Simulación o recepción de una instantánea |
| `terreno` | Plano, muebles, clima, ventiladores y fondos en caché | Generador, clima y vista local |
| `riesgos` | Encuentros pendientes, jefe, charco, rastro | Reglas de sala y peligros |
| `premios` | Corazones, botines, explosiones y saldo local | Vidas, botines y vestuario |
| `enlace` | Canal, código, secuencia y movimientos pendientes | Conexión y sincronización |
| `controlesLocales` y `teclas` | Dirección, respuesta en curso y asistencia | Entrada del dispositivo |
| `sonidoLocal` e `interfazLocal` | Contexto de audio, avisos y disponibilidad de récords | Audio e interfaz del dispositivo |
| `nubes` | Proyectiles activos | Lanzamiento, simulación o réplica |

[Equipo](../src/juego/equipo.ts) mantiene aparte `extras` y `vecinos`. `equipo()` reúne al héroe y al resto de jugadores. En el invitado el héroe es quien usa ese dispositivo, aunque su número sea 2, 3 o 4. Para identificarlo usa `numero`, nunca el índice de la lista.

## Relaciones entre entidades en memoria

```mermaid
erDiagram
    PARTIDA ||--|{ JUGADOR : incluye
    PARTIDA ||--o{ VECINO : simula
    PARTIDA ||--o{ NUBE : mantiene
    JUGADOR ||--|| FICHA : acumula
    JUGADOR ||--o| RETO : responde
    JUGADOR ||--o| PODER : activa
    JUGADOR |o--o{ NUBE : dispara
    JUGADOR {
        int numero
        int perfil
        int vidas
        int tantos
    }
    FICHA {
        int tiros
        int aciertos
        int puntos
        int bono
    }
    NUBE {
        int autor
        float x
        float y
        float vida
    }
```

Este diagrama representa una partida en curso. Una persona puede tener varias nubes en vuelo y como máximo un poder activo y una pregunta abierta. Las nubes enemigas no requieren autor humano. El vínculo de un tiro humano es `nube.autor === jugador.numero`. La ficha se renueva por sala y `tantos` representa la puntuación del participante. Los jefes forman parte de la lista de vecinos. Estas relaciones se resuelven en memoria, sin tablas de base de datos.

## Dependencias del motor

```mermaid
flowchart TD
    A["principal.ts"] --> B["motor/reloj.ts"]
    B --> C["juego/simulacion.ts"]
    C --> S["salas.ts"]
    C --> J["jefes.ts"]
    J --> S
    S --> R["resumen.ts"]
    R --> V["vidas.ts"]
    R --> T["transiciones.ts"]
    V --> T
```

Las flechas representan importaciones ejecutables seleccionadas. La transición de derrota y el cierre normal comparten una función en [transiciones.ts](../src/juego/transiciones.ts). Esto permite que vidas y resumen cooperen sin importarse mutuamente. El mismo criterio separa la geometría de agua de la actividad de cocodrilos.

El grafo de 3.1.0 no tiene ciclos de importación. [La comprobación](../scripts/arquitectura.mts) examina incluso los archivos que no cargue una partida concreta. Los adaptadores todavía pueden compartir referencias a la misma sesión de la pestaña.

Las reglas reciben al participante de forma explícita. Por ejemplo, `tumbarJugador(sesion, jugador, duracion, causante)` aplica el daño a su destinatario y mantiene la identidad del anfitrión. [Ver comandos, transiciones y extensiones](12-extensiones.md).

---

[Índice](README.md) · [Reglas y estados →](02-reglas.md)
