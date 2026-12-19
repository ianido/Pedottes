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
    C["Juego.cs y Planos.cs"] --> G["GeneradorRecursos"]
    A["Arte · System.Drawing"] --> G
    G --> R["recursos · JSON y PNG"]
    R --> E["scripts/compilar.mjs · esbuild"]
    J["src y audio"] --> E
    H["plantilla.html"] --> E
    E --> L["index.html local"]
    E --> W["publicacion/web para Vercel"]
    P["api/records.js"] --> F["Función de Vercel"]
```

El proyecto [.NET](../Pedottes.csproj) es una herramienta de autoría en Windows. El juego usa los datos exportados durante la compilación de JavaScript. Una edición de C# que no regenere los recursos no llega al navegador. [Ver las dos compilaciones](09-despliegue.md).

## Dentro de una pestaña

```mermaid
flowchart TB
    I["Portada, teclado, ratón y táctil"] --> P["principal.js · cuadro"]
    P -->|Individual o anfitrión| S["simulacion.js · avanzar"]
    P -->|Invitado| G["invitado.js · controles"]
    G --> N["Canal PeerJS"]
    N --> H["anfitrion.js · orden"]
    S <--> M["Mundo · rutas, clima y colisiones"]
    H --> E["Estado compartido en memoria"]
    S --> E
    N -->|Recibir instantánea| E
    E --> D["Vista, marcador y audio locales"]
    E -->|foto y paquete| N
```

Es un mapa de responsabilidades de varios roles. Una misma pestaña no procesa ambos extremos de una conexión. El punto de entrada es [principal.js](../src/principal.js), que importa la portada y espera a que se decodifiquen las imágenes antes de arrancar el reloj.

## Quién conserva cada dato

[estado.js](../src/base/estado.js) exporta instancias únicas por pestaña. Los módulos comparten sus referencias. El protocolo selecciona explícitamente qué se copia.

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

[Equipo](../src/juego/equipo.js) mantiene aparte `extras` y `vecinos`. `equipo()` reúne al héroe y al resto de jugadores. En el invitado el héroe es quien usa ese dispositivo, aunque su número sea 2, 3 o 4. Para identificarlo usa `numero`, nunca el índice de la lista.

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

## Acoplamientos que importan al editar

```mermaid
flowchart LR
    S["salas.js"] --> R["resumen.js"]
    R --> V["vidas.js"]
    V --> R
    S --> V
    S --> J["jefes.js"]
    J --> S
```

Aquí cada flecha representa una **importación real**. Hay ciclos. Por ejemplo, `cerrarSala` usa `sumar` y `tumbar` puede invocar `cerrarSala`. Evita ejecutar lógica de partida al evaluar un módulo que dependa de otro aún sin inicializar. Prueba primero la carga desde cero.

Otra frontera es `conJugador(jugador, accion)`. Sustituye temporalmente `partida.heroe` y el deslizamiento del jugador, ejecuta una acción y restaura ambos con `finally`. Solo admite acciones síncronas y sin anidar. Para lógica nueva conviene recibir el jugador como parámetro. La [propuesta de evolución](10-escalabilidad.md) explica cómo reducir estos acoplamientos.

---

[Índice](README.md) · [Reglas y estados →](02-reglas.md)
