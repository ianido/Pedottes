# Parámetros y configuración

[← Simulación y mundo](03-simulacion.md) · [Índice](README.md) · [Catálogo de módulos →](05-modulos.md)

## Qué archivo tocar

```mermaid
flowchart TD
    Q{"¿Qué cambia?"} -->|Balance común| C["Juego.cs"]
    Q -->|Plano o arte base| P["Planos.cs y Arte"]
    Q -->|Regla específica| J["Módulo JS propietario"]
    Q -->|Distribución visual| H["plantilla.html y src/estilos"]
    C --> G["GeneradorRecursos.cs"]
    P --> G
    G --> R["recursos/juego.json y PNG"]
    R --> B["src/base/parametros.js"]
    B --> K["Compilar y probar"]
    J --> K
    H --> K
```

**Configuración** es lo que se carga como base para todas las partidas. **Estado** es lo que varía mientras se juega. Por ejemplo, `datos.SegundosCompetitivo` inicializa `partida.restante` en cada sala. Cambiar solo `restante` modifica la partida actual hasta la próxima inicialización.

## Diccionario de Juego.cs

[Definición](../Juego.cs) → [exportación explícita](../GeneradorRecursos.cs) → [JSON generado](../recursos/juego.json) → [importaciones](../src/base/parametros.js). Conserva las mayúsculas. Valores de 2.5.0, en segundos y unidades lógicas por segundo salvo indicación.

| Parámetro | Valor | Efecto y consumidor principal |
|---|---:|---|
| `Paso` | 245 | Velocidad base del jugador en [lago](../src/mundo/lago.js), predicción y minijuegos |
| `Caida` | 335 | Velocidad de la nube común en [proyectiles](../src/juego/proyectiles.js). El nombre puede confundirse con una caída del jugador |
| `Viento` | 395 | Velocidad lateral objetivo del ventilador |
| `Recarga` | 0,34 | Intervalo entre tiros normales en [botines](../src/juego/botines.js) |
| `Duracion` | 3 | Desmayo normal de un vecino en [simulación](../src/juego/simulacion.js) |
| `CaidaNino` | 1,5 | Caída base en [vidas](../src/juego/vidas.js). Algunos ataques la sustituyen |
| `Aviso` | 1,4 | Anticipación de [vecinos](../src/juego/vecinos.js) en la primera sala |
| `Premio` | 10 | Puntos normales en [salas](../src/juego/salas.js). En duelo contra jugador se triplica |
| `SegundosCompetitivo` | 90 | Duración por sala competitiva |
| `PuntosCorazon` | 50 | Umbral acumulativo para intentar generar una vida |
| `DuracionCorazon` | 15 | Vigencia de cada corazón |
| `Recuperacion` | 15 | Espera al perder la última vida en red si la partida continúa |
| `DuracionPoder` | 10 | Poder de botín o [cofre](../src/juego/retos.js) |
| `Metas` | 6, 8, 3, 4, 12, 14, 12, 13, 14, 15, 16 | Objetivos por índice. Su longitud también determina la última sala |

## Parámetros que viven en JavaScript

| Archivo y símbolo | Valores de referencia | Precaución |
|---|---|---|
| [reloj](../src/motor/reloj.ts) · `PASO_FISICA` y [principal](../src/principal.js) · `MAXIMO_RETRASO` | 0,01 y 0,08 s | Proyectiles y predicción tienen subdivisiones propias |
| [salas](../src/juego/salas.js) · `meta`, `enSalida` | ×3 en equipo, X ≥ 1360 e Y a ≤ 82 de 722 para duelo | El umbral del resto está en `actualizarJugadores` |
| [resumen](../src/juego/resumen.js) · `duracionConteo`, `esperaResumen` | 1,85 y 5 s | Si retocas la animación revisa [faseResumen](../src/vista/animacion.js) |
| [retos](../src/juego/retos.js) · `segundosReto` | 30 s | Usa tiempo de juego y límite real |
| [vidas](../src/juego/vidas.js) · `reaparecer`, `puedeDonar` | 3 vidas tras espera, escudo 2 s, donante ≥ 2 | El rescate entrega una sola vida |
| [proyectiles](../src/juego/proyectiles.js) · `escalaNube` | 0,8 | Comprueba radio de choque y aspecto |
| [lago](../src/mundo/lago.js) · `velocidad` | Nadar ×0,6 y lluvia ×0,7 | Se multiplican. Juntos dejan el 42 % |
| [eventos](../src/juego/eventos.js) · `empezarEvento` | Duración 7 s, siguiente tras 25 a 40 s | `finEvento` revierte cambios temporales |
| [vestuario](../src/juego/vestuario.js) · `precios` | 0, 0, 0, 0, 50, 120, 220, 350, 500 | Umbrales por índice de traje |
| [participantes](../src/juego/participantes.js) y [conexión](../src/red/conexion.js) | 3 invitados, perfiles 0 a 4 | [Límites relacionados](10-escalabilidad.md) |
| [anfitrión](../src/red/anfitrion.js) · `sincronizar` | 50 ms, 8192 bytes en cola | [Frecuencias de red](06-red.md) |
| [menú](../src/interfaz/menu.js) · `montarInicio` | Versión visible 2.5.0 | El prefijo de red `pedottes-v11-` se gestiona aparte |

[Planos.cs](../Planos.cs) contiene `Muebles`, `Arcade` y `Taller`, los puntos `Vecinos`, `Invitados` y `Artesanos` y los candidatos `Sitios` para ventiladores. El exportador renombra `Muebles` como `muebles` y `Vecinos` como `inicio`. [`colocar`](../src/mundo/ventiladores.js) centra y reduce al 90 % muchos rectángulos originales y añade el ala lateral. Comprueba el resultado en pantalla.

## Ejemplo completo · duelo de dos minutos

1. Sustituye `SegundosCompetitivo = 90` por `SegundosCompetitivo = 120` en [Juego.cs](../Juego.cs).
2. Busca `90 segundos`, `90 s`, `1:30` y `SegundosCompetitivo` en la ayuda, menú, pruebas y documentación. Revisa el significado de cada coincidencia. El bono del 90 % se mantiene.
3. Con Node preparado mediante `npm ci` y .NET 10 en Windows, ejecuta `dotnet run --project Pedottes.csproj`. Comprueba que el JSON contiene 120 y que cambió el HTML local.
4. Ejecuta `npm run check` y `npm run build:vercel`. Comprueba en dos navegadores que el reloj parte de 2:00, no descuenta sin rival, abre la puerta al llegar a cero y reinicia en la sala siguiente.
5. Incluye fuente, recursos regenerados, HTML y textos en el mismo commit. Si falta el JSON, Vercel usará el valor anterior.

Para **añadir** una constante también debes incorporarla a `ExportarConfiguracion`. Consume `datos.MiParametro` en el módulo propietario. Si quieres una importación con nombre, agrégala además a la desestructuración de `parametros.js`. Evita mover preferencias por dispositivo al JSON compartido.

---

[← Simulación y mundo](03-simulacion.md) · [Índice](README.md) · [Catálogo de módulos →](05-modulos.md)
