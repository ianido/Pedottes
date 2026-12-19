# Parámetros y configuración

[← Simulación y mundo](03-simulacion.md) · [Índice](README.md) · [Catálogo de módulos →](05-modulos.md)

## Qué archivo tocar

```mermaid
flowchart TD
    A{"¿Qué cambia?"} -->|Tiempos y límites| B["config/juego.json"]
    A -->|Objetivos y peligros| C["config/niveles.json"]
    A -->|Poder o tema| D["config/habilidades.json y destinos.json"]
    A -->|Distribución o arte| E["Planos.cs y Arte"]
    B --> F["scripts/configuracion.mjs"]
    C --> F
    D --> F
    E --> G["GeneradorRecursos.cs"] --> H["recursos/juego.json y PNG"]
    F --> I["Compilar con esbuild"]
    H --> I
    F --> J["Ayuda de plantilla.html"] --> I
    I --> K["index.html o publicacion/web"]
```

## Configuración del juego

Edita [config/juego.json](../config/juego.json). [El validador](../scripts/configuracion.mjs) comprueba claves, unidades, límites y relaciones antes de generar los archivos. [El adaptador](../src/base/parametros.ts) conserva nombres anteriores como `datos.SegundosCompetitivo` para las reglas del juego. [recursos/juego.json](../recursos/juego.json) es la salida del generador de planos y se sobrescribe al regenerar en Windows.

| Grupo | Valores iniciales | Consumidores |
|---|---|---|
| `balance` | `velocidadJugadorPxS` 245, `segundosCompetitivo` 90, `segundosReto` 30, `factorCooperativo` 3 | Movimiento, metas, preguntas, ayuda y menú |
| `participantes` | `maximo` 4, `vidasIniciales` 3, `segundosRecuperacion` 15, `segundosEscudo` 2 | Altas, cambio de sala, rescate y reaparición |
| `combate` | `velocidadNubePxS` 335, `segundosRecarga` 0,34, `segundosAviso` 1,4, `segundosCaida` 1,5, `segundosSueno` 3, `segundosPoder` 10 | Disparo, alerta inicial, daño y botines |
| `clima` | `velocidadVientoPxS` 395, `segundosGiro` 10 | Ventiladores y reloj de ráfagas |
| `puntuacion` | `puntosImpacto` 10, `factorDuelo` 3, `puntosCorazon` 50, `segundosCorazon` 15 | Impactos, corazones y ayuda |
| `red` | `estadoMs` 50, `movimientoMs` 32, `caducidadMovimientoMs` 300, `compensacionMaximaMs` 150, `limiteColaBytes` 8192 | Anfitrión, invitado, historial y compensación |

El sufijo `PxS` indica unidades lógicas del tablero por segundo y `Ms` indica milisegundos. Escribe los decimales con punto en el JSON. El intervalo de movimiento debe ser inferior al de caducidad. El cupo acepta de dos a cuatro personas. Las pruebas de campaña con cuatro bots requieren la configuración de cuatro participantes.

[Los niveles](../config/niveles.json) determinan el orden y la meta de cada sala. [Destinos](../config/destinos.json) describe los temas y riesgos ambientales. [Habilidades](../config/habilidades.json) controla las propiedades del disparo. Consulta [cómo combinarlos](12-extensiones.md).

## Otros ajustes y consumidores en el código

| Archivo y símbolo | Valores de referencia | Precaución |
|---|---|---|
| [reloj](../src/motor/reloj.ts) · `PASO_FISICA` y [principal](../src/principal.ts) · `MAXIMO_RETRASO` | 0,01 y 0,08 s | Proyectiles y predicción tienen subdivisiones propias |
| [salas](../src/juego/salas.ts) · `meta`, `enSalida` | ×3 en equipo, X ≥ 1360 e Y a ≤ 82 de 722 para duelo | El umbral del resto está en `actualizarJugadores` |
| [resumen](../src/juego/resumen.ts) · `duracionConteo`, `esperaResumen` | 1,85 y 5 s | Si retocas la animación revisa [faseResumen](../src/vista/animacion.ts) |
| [retos](../src/juego/retos.ts) · `segundosReto` | 30 s | Usa tiempo de juego y límite real |
| [vidas](../src/juego/vidas.ts) · `reaparecer`, `puedeDonar` | 3 vidas tras espera, escudo 2 s, donante ≥ 2 | El rescate entrega una sola vida |
| [proyectiles](../src/juego/proyectiles.ts) · `escalaNube` | 0,8 | Comprueba radio de choque y aspecto |
| [lago](../src/mundo/lago.ts) · `velocidad` | Nadar ×0,6 y lluvia ×0,7 | Se multiplican. Juntos dejan el 42 % |
| [eventos](../src/juego/eventos.ts) · `empezarEvento` | Duración 7 s, siguiente tras 25 a 40 s | `finEvento` revierte cambios temporales |
| [vestuario](../src/juego/vestuario.ts) · `precios` | 0, 0, 0, 0, 50, 120, 220, 350, 500 | Umbrales por índice de traje |
| [participantes](../src/juego/participantes.ts) y [conexión](../src/red/conexion.ts) | 3 invitados, perfiles 0 a 4 | [Límites relacionados](10-escalabilidad.md) |
| [anfitrión](../src/red/anfitrion.ts) · `sincronizar` | 50 ms, 8192 bytes en cola | [Frecuencias de red](06-red.md) |
| [Entidades](../config/entidades.json) | Persecución, mordida y captura | px/s, px e impactos |
| [Cocodrilos](../src/funcionalidades/cocodrilos/configuracion.json) | Activo, espera, velocidad, alcance y caída | Booleano, segundos y píxeles |
| [versión](../src/motor/repeticion.ts) · `versionMotor` | Versión visible 3.1.0 | El prefijo de red `pedottes-v11-` se gestiona aparte |

[Planos.cs](../Planos.cs) contiene `Muebles`, `Arcade` y `Taller`, los puntos `Vecinos`, `Invitados` y `Artesanos` y los candidatos `Sitios` para ventiladores. El exportador renombra `Muebles` como `muebles` y `Vecinos` como `inicio`. [`colocar`](../src/mundo/ventiladores.ts) centra y reduce al 90 % muchos rectángulos originales y añade el ala lateral. Comprueba el resultado en pantalla.

## Ejemplo completo · duelo de dos minutos

1. En [config/juego.json](../config/juego.json) modifica `balance.segundosCompetitivo` a `120`.
2. Ejecuta `npm run check` y `npm run build`. El reloj arranca en `2:00`, el menú y la ayuda indican 120 segundos. El tiempo de la prueba completa aumenta con el de cada sala.
3. [La prueba de configuración](../tests/configuracion.mjs) sustituye en memoria ese valor por 73 segundos, simula un segundo y comprueba `1:12` y el texto de ayuda. El JSON de trabajo queda intacto.
4. Prueba dos navegadores con la misma compilación y revisa la puerta y el fin de la última sala. Para producción sigue [la guía de despliegue](09-despliegue.md).

[← Simulación y mundo](03-simulacion.md) · [Índice](README.md) · [Catálogo de módulos →](05-modulos.md)
