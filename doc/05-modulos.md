# Catálogo de módulos

[← Parámetros y configuración](04-parametros.md) · [Índice](README.md) · [Multijugador y sincronización →](06-red.md)

Los enlaces abren los **52 archivos de src** y las piezas externas que los acompañan. Busca el símbolo indicado dentro del archivo. Algunos son auxiliares internos. Para leer un caso de extremo a extremo sigue [el recorrido de un disparo](03-simulacion.md).

[Base](#entrada-y-estado) · [Interfaz](#interfaz-y-estilos) · [Juego](#reglas-de-la-partida) · [Mundo](#espacio-y-entorno) · [Red](#red) · [Vista y audio](#dibujo-y-sonido) · [C#](#generador-en-c) · [Herramientas](#herramientas-y-servicios)

## Entrada y estado

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [principal.js](../src/principal.js) | `cuadro`, `simular`, `dibujarSala` | Coordina reloj, red, audio y representación. |
| [base/estado.js](../src/base/estado.js) | `EstadoPartida`, `EstadoEnlace` | Instancias compartidas por pestaña y colecciones de objetos activos. |
| [base/recursos.js](../src/base/recursos.js) | `datos`, `Paso` | Integra JSON, fondos, figuras y grabaciones para ambos destinos de compilación. |
| [base/pantalla.js](../src/base/pantalla.js) | `canvas`, `g`, `nombreValido` | Referencias del DOM, imágenes y validación del nombre. |
| [entrada/escritorio.js](../src/entrada/escritorio.js) | `orientar`, `disparar`, `solicitarSalida` | Combina teclas y puntero, transforma coordenadas y gestiona salida. |
| [entrada/tactil.js](../src/entrada/tactil.js) | `montarPalanca`, `procesarDisparo`, `actualizarMandos` | Captura dedos independientes, asistencia, pantalla completa y teclado de retos. |

## Interfaz y estilos

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [interfaz/portada.js](../src/interfaz/portada.js) | `pedirNombre` | Prepara portada y formulario, enlaza preferencias e inicio de sesión de juego. |
| [interfaz/menu.js](../src/interfaz/menu.js) | `montarInicio`, `mostrarPaso`, `elegirPerfil` | Construye tarjetas, navegación entre opciones y pie con versión. |
| [interfaz/ilustraciones.js](../src/interfaz/ilustraciones.js) | `img`, `icon`, `park` | Ilustraciones y miniaturas de portada usadas también por la tabla. |
| [interfaz/marcador-movil.js](../src/interfaz/marcador-movil.js) | `MarcadorMovil`, `textoSiCambia` | Refleja datos esenciales y despliega detalle sin reescribir texto idéntico. |
| [interfaz/resolucion.js](../src/interfaz/resolucion.js) | `rendimientoFeria`, `ajustarLienzo` | Convierte las muestras de FPS en resolución física para la feria. |
| [interfaz/records.js](../src/interfaz/records.js) | `registrarMarca`, `verTabla` | Gestiona mejores marcas locales y comunicación opcional con la API. |
| [estilos/juego.css](../src/estilos/juego.css) | `@import` | Punto de entrada del CSS. El orden de importación determina la cascada. |
| [estilos/base.css](../src/estilos/base.css) | `CSS` | Distribución del tablero, formularios, diálogos y reglas generales. |
| [estilos/inicio.css](../src/estilos/inicio.css) | `CSS` | Portada, tarjetas y diseño de los pasos de configuración. |
| [estilos/movil.css](../src/estilos/movil.css) | `CSS` | Orientación, área segura, mandos, botones y marcador táctil. |

## Reglas de la partida

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [juego/simulacion.js](../src/juego/simulacion.js) | `avanzar`, `actualizarJugadores`, `avanzarNube` | Orquesta un paso, decide contactos y detiene la lógica cuando cambia la fase. |
| [juego/equipo.js](../src/juego/equipo.js) | `equipo`, `prepararEquipo`, `conJugador` | Identidad, vecinos, puntos iniciales, geometría de feria y contexto de invitado. |
| [juego/salas.js](../src/juego/salas.js) | `iniciar`, `premiar`, `completar` | Reinicio de sala, objetivo, puntos y apertura de la salida. |
| [juego/vidas.js](../src/juego/vidas.js) | `tumbar`, `reaparecer`, `recogerYReanimar` | Daño, corazones, posiciones seguras, recuperación y donación. |
| [juego/proyectiles.js](../src/juego/proyectiles.js) | `lanzar`, `desplazar`, `consumirNube` | Creación, viento, rebotes y registro de objetivos ya alcanzados. |
| [juego/vecinos.js](../src/juego/vecinos.js) | `caminar`, `visitar`, `apuntar` | Paseo, visitas al ventilador y preparación de contraataques. |
| [juego/jefes.js](../src/juego/jefes.js) | `entrada`, `doble`, `perseguir`, `huir` | Encuentros, patrulla, capturas del policía humano y retirada del jefe. |
| [juego/peligros.js](../src/juego/peligros.js) | `peste`, `resbalar`, `eructosTaller` | Charco, rastro de mascotas y eructos espontáneos. |
| [juego/botines.js](../src/juego/botines.js) | `poderDe`, `instanteContacto`, `recogerComida` | Catálogo de poderes, adjudicación exclusiva y explosiones de jefe. |
| [juego/eventos.js](../src/juego/eventos.js) | `nuevaAventura`, `ocupar`, `actividadExtra` | Misiones, baño, cofre, onda especial, abuela y eventos temporales. |
| [juego/retos.js](../src/juego/retos.js) | `abrirReto`, `revisarReto`, `resolver` | Operaciones, preguntas, validación, plazo y liberación. |
| [juego/resumen.js](../src/juego/resumen.js) | `registrarImpacto`, `cerrarSala`, `faseResumen` | Estadísticas, bonos, animación y habilitación del avance. |
| [juego/minijuegos.js](../src/juego/minijuegos.js) | `siguiente`, `pasoMini`, `pintarMini` | Selección, lógica, presentación y premio de intermedios. |
| [juego/vestuario.js](../src/juego/vestuario.js) | `preferencias`, `contabilizar`, `vestir` | Disfraces, saldo persistente y representación del atuendo. |

## Espacio y entorno

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [mundo/escenarios.js](../src/mundo/escenarios.js) | `destinos`, `generarMundo`, `prepararMundo` | Catálogo de temas, semilla reproducible e itinerario. |
| [mundo/clima.js](../src/mundo/clima.js) | `actividadMundo`, `actualizarSolidos` | Viento, tormentas, crecida, sismo, ovni y objetos desplazados. |
| [mundo/colisiones.js](../src/mundo/colisiones.js) | `libre`, `transitable`, `mover`, `visible` | Límites, sólidos, cuerpos y líneas de visión. |
| [mundo/rutas.js](../src/mundo/rutas.js) | `BuscadorRutas`, `ruta` | Búsqueda en anchura con cola y cuadrícula reutilizables. |
| [mundo/ventiladores.js](../src/mundo/ventiladores.js) | `distribuir`, `colocar`, `tocar` | Ubicación de sólidos, alcance de la corriente y conmutación. |
| [mundo/lago.js](../src/mundo/lago.js) | `tierra`, `velocidad`, `actividadLago` | Elipse inundable, penalización de velocidad y persecución acuática. |
| [mundo/patinodromo.js](../src/mundo/patinodromo.js) | `actividadParque`, `objetivoPolicia` | Comportamiento especial de la quinta sala, peleas y patrulla. |

## Red

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [red/conexion.js](../src/red/conexion.js) | `comenzar`, `aceptar`, `salir` | Carga PeerJS, admite participantes y limpia los canales. |
| [red/anfitrion.js](../src/red/anfitrion.js) | `orden`, `moverInvitados`, `sincronizar` | Procesa entradas válidas, aplica movimiento y distribuye estado. |
| [red/invitado.js](../src/red/invitado.js) | `controles`, `recibir`, `reconciliar` | Predice movimiento, reconstruye el mundo y corrige discrepancias. |
| [red/mensajes.js](../src/red/mensajes.js) | `foto`, `paquete`, `reconstruir` | Define instantáneas, diferencias por campos y reconstrucción. |
| [red/latencia.js](../src/red/latencia.js) | `visual`, `registrarPosiciones`, `compensacion` | Interpolación local, historial y cálculo del adelanto permitido. |
| [red/diagnostico.js](../src/red/diagnostico.js) | `transmitir`, `medir`, `diagnostico` | Cuenta bytes JSON, mide ida y vuelta y alimenta F3. |

## Dibujo y sonido

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [vista/lienzo.js](../src/vista/lienzo.js) | `texto`, `barra`, `oval` | Primitivas Canvas y estilo común. |
| [vista/escena.js](../src/vista/escena.js) | `pintar`, `pintarPersonajes`, `pintarMira` | Compone fondo, ventiladores, personajes, nubes y puntero. |
| [vista/actores.js](../src/vista/actores.js) | `personaje`, `avatar`, `dibujarJefe` | Poses, disfraces, nombres y representación de jefes. |
| [vista/entorno.js](../src/vista/entorno.js) | `sueloNuevo`, `efectosMundo`, `ondasNado` | Decorado, agua, viento, fauna y peligros climáticos. |
| [vista/avisos.js](../src/vista/avisos.js) | `bocadillo`, `destellar`, `velo` | Alertas de peligro, destellos, frases y puerta del jefe. |
| [vista/objetos.js](../src/vista/objetos.js) | `dibujarComidas`, `indicadorPoder`, `avisosExtra` | Objetos interactivos, símbolos de poderes y efectos de aventura. |
| [vista/marcador.js](../src/vista/marcador.js) | `panel`, `final`, `bienvenida` | Puntuación, fase final y anuncio de incorporaciones. |
| [audio/efectos.js](../src/audio/efectos.js) | `activar`, `sonido`, `actualizarSirena`, `vigilarAudio` | Grabaciones, síntesis, voces, ambiente y recuperación del audio. |
| [audio/musica.js](../src/audio/musica.js) | `musica`, `persecucion`, `pararMusica` | Programa notas, música por escenario y tensión del jefe. |

## Generador en C#

```mermaid
classDiagram
    Lienzo <|-- Personajes
    Lienzo <|-- Escenarios
    GeneradorRecursos ..> Personajes
    GeneradorRecursos ..> Escenarios
    GeneradorRecursos ..> Juego
    GeneradorRecursos ..> Planos
    class GeneradorRecursos {
      +Exportar()
      -ExportarConfiguracion()
      -ExportarFigura()
    }
    class Lienzo {
      #Caja()
      #Ovalo()
      #Linea()
    }
    class Personajes {
      +Dibujar()
    }
    class Escenarios {
      +Casa()
      +Arcade()
      +Taller()
    }
```

| Archivo | Responsabilidad |
|---|---|
| [Pedottes.csproj](../Pedottes.csproj) y [Generar.cs](../Generar.cs) | Ejecutable .NET de generación. Decide si invocar también la compilación web |
| [Juego.cs](../Juego.cs) y [Planos.cs](../Planos.cs) | Parámetros, rectángulos y puntos iniciales |
| [GeneradorRecursos.cs](../GeneradorRecursos.cs) | Serializa JSON, tres fondos de 1000 × 1000, siete figuras en tres poses de 220 × 280 e icono de 512 × 512 |
| [Arte/Lienzo.cs](../Arte/Lienzo.cs) | Clase abstracta de dibujo con System.Drawing |
| [Arte/Personajes.cs](../Arte/Personajes.cs) | Dibuja figura por tipo, sentido y pose caída |
| [Arte/Escenarios.cs](../Arte/Escenarios.cs) | Pinta casa, arcade y taller |

## Herramientas y servicios

| Pieza | Función |
|---|---|
| [plantilla.html](../plantilla.html) y [manifest.webmanifest](../manifest.webmanifest) | DOM, ayuda, puntos de inserción para CSS y JS y metadatos de la aplicación web |
| [recursos](../recursos/) y [audio](../audio/) | Productos de C# y grabaciones. El paquete importa los WAV |
| [scripts/compilar.mjs](../scripts/compilar.mjs) | Selecciona salida autónoma o minificada con recursos separados |
| [package.json](../package.json), [bloqueo de versiones](../package-lock.json) y [Prettier](../.prettierrc.json) | Comandos, versiones y estilo |
| [pruebas.cjs](../pruebas.cjs) y [tests/regresion.js](../tests/regresion.js) | Entorno simulado, compilación de las pruebas y casos funcionales |
| [vercel.json](../vercel.json) y [api/records.js](../api/records.js) | Publicación, caché y función de clasificación |

---

[← Parámetros y configuración](04-parametros.md) · [Índice](README.md) · [Multijugador y sincronización →](06-red.md)
