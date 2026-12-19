# Catálogo de módulos

[← Parámetros y configuración](04-parametros.md) · [Índice](README.md) · [Multijugador y sincronización →](06-red.md)

Los enlaces abren los **104 archivos de src** y las piezas externas que los acompañan. Busca el símbolo indicado dentro del archivo. Algunos son auxiliares internos. Para leer un caso de extremo a extremo sigue [el recorrido de un disparo](03-simulacion.md).

[Base](#entrada-y-estado) · [Interfaz](#interfaz-y-estilos) · [Juego](#reglas-de-la-partida) · [Mundo](#espacio-y-entorno) · [Red](#red) · [Vista y audio](#dibujo-y-sonido) · [C#](#generador-en-c) · [Herramientas](#herramientas-y-servicios)

## Entrada y estado

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [motor/comandos.ts](../src/motor/comandos.ts) | `Comando`, `codificar`, `decodificar` | Intenciones tipadas y conversión de mensajes. |
| [motor/estados.ts](../src/motor/estados.ts) | `estadoJugador`, `admiteTransicion`, `admiteComando` | Estado principal y permisos. |
| [motor/catalogo.ts](../src/motor/catalogo.ts) | `crearCatalogo`, `nivelActual`, `habilidad` | Composición de niveles, destinos y poderes por sesión. |
| [motor/sesion.ts](../src/motor/sesion.ts) | `SesionJuego`, `Entrada` | Contenedor del estado aislado, fuentes de tiempo, azar e intenciones. |
| [motor/reloj.ts](../src/motor/reloj.ts) | `simularIntervalo` | Subdivide los segundos suministrados en pasos de hasta 10 ms. |
| [motor/eventos.ts](../src/motor/eventos.ts) | `Eventos`, `Notificaciones` | Contrato de efectos y suscripciones cancelables por sesión. |
| [principal.js](../src/principal.js) | `cuadro`, `simular`, `dibujarSala` | Coordina reloj, red, audio y representación. |
| [base/parametros.js](../src/base/parametros.js) | `datos`, `Paso` | Parámetros JSON sin cargar imágenes ni audio. |
| [base/estado.js](../src/base/estado.js) | `EstadoSonidoLocal`, `EstadoInterfazLocal` | Estado de la pestaña. |
| [motor/entidades.ts](../src/motor/entidades.ts) | `RegistroEntidades`, `componer` | Identidades, capacidades y tipos de actores. |
| [motor/arbol.ts](../src/motor/arbol.ts) | `selector`, `secuencia`, `accion` | Composición de decisiones. |
| [motor/efectos.ts](../src/motor/efectos.ts) | `aplicar`, `vigente` | Políticas de duración e intensidad. |
| [motor/repeticion.ts](../src/motor/repeticion.ts) | `Grabador`, `Reproductor`, `versionMotor` | Entradas, semillas y comprobación de estado. |
| [juego/conductas.ts](../src/juego/conductas.ts) | `decidir` | Prioridad de las acciones del vecino. |
| [modalidades/reglas.ts](../src/modalidades/reglas.ts) | `ModalidadJuego` | Metas, puntos y salida. |
| [red/sucesos.ts](../src/red/sucesos.ts) | `observar`, `ReceptorSucesos` | Entrega de avisos una vez. |
| [Cocodrilos](../src/funcionalidades/cocodrilos/comportamiento.ts) | `actividadLago`, `nuevoCoco` | Persecución acuática según [configuración](../src/funcionalidades/cocodrilos/configuracion.json). |
| [Vista del cocodrilo](../src/funcionalidades/cocodrilos/vista.js) | `dibujarCocodrilos`, `avisoLago` | Animación y cuenta atrás. |
| [motor/estado.ts](../src/motor/estado.ts) | `EstadoPartida`, `EstadoEnlace` | Clases de estado. Cada sesión crea sus propias instancias. |
| [base/recursos.js](../src/base/recursos.js) | `datos`, `Paso` | Integra JSON, fondos, figuras y grabaciones para ambos destinos de compilación. |
| [base/pantalla.js](../src/base/pantalla.js) | `canvas`, `g`, `nombreValido` | Referencias del DOM, imágenes y validación del nombre. |
| [entrada/comandos.js](../src/entrada/comandos.js) | `mandar` | Ejecución local o envío y predicción del sonido. |
| [entrada/zonas.js](../src/entrada/zonas.js) | `sobreAvance` | Zona interactiva del botón de avance. |
| [entrada/respuestas.js](../src/entrada/respuestas.js) | `contestar` | Entrada de respuesta y envío o validación local. |
| [entrada/palancas.js](../src/entrada/palancas.js) | `marcha`, `miraMovil`, `soltarMandos` | Estado por dedo y liberación de los mandos. |
| [entrada/escritorio.js](../src/entrada/escritorio.js) | `orientar`, `disparar`, `solicitarSalida` | Combina teclas y puntero, transforma coordenadas y gestiona salida. |
| [entrada/tactil.js](../src/entrada/tactil.js) | `montarPalanca`, `procesarDisparo`, `actualizarMandos` | Captura dedos independientes, asistencia, pantalla completa y teclado de retos. |

## Interfaz y estilos

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [interfaz/vestuario.js](../src/interfaz/vestuario.js) | `tienda`, `probarVestuario`, `preferencias` | Selector, saldo local y previsualización. |
| [interfaz/sesion.js](../src/interfaz/sesion.js) | `sesion`, `teclas` | Crea la sesión de la pestaña y conserva el estado propio del dispositivo. |
| [interfaz/presentacion.ts](../src/interfaz/presentacion.ts) | `suscribir`, `orientar` | Conecta entradas y efectos del navegador a la sesión. |
| [interfaz/inicio.js](../src/interfaz/inicio.js) | `pedirNombre` | Restaura el formulario al arrancar y al salir. |
| [interfaz/portada.js](../src/interfaz/portada.js) | `formulario`, `comenzar` | Monta el menú, valida la elección e inicia la partida. |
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
| [juego/transiciones.js](../src/juego/transiciones.js) | `iniciarCierre` | Cierre común de sala y derrota. |
| [juego/participantes.ts](../src/juego/participantes.ts) | `admitir`, `nombreValido` | Validación del nombre, cupo, perfil de policía y alta de invitados o bots. |
| [juego/comportamientos.ts](../src/juego/comportamientos.ts) | `seguirRuta`, `avanzarAtaque`, `reaccionarAlImpacto` | Conductas compartidas entre enemigos. |
| [juego/ordenes.ts](../src/juego/ordenes.ts) | `ejecutarComando`, `orden`, `moverLocal`, `moverInvitados` | Normalización de intenciones, marcha remota y validación de recarga. |
| [juego/historial.js](../src/juego/historial.js) | `registrarPosiciones` | Ventana por sesión para compensar disparos. |
| [juego/estadisticas.ts](../src/juego/estadisticas.ts) | `nuevaFicha`, `precision`, `bonificacion` | Reglas numéricas de puntuación en TypeScript. |
| [juego/actividad.js](../src/juego/actividad.js) | `activo`, `eventos` | Consulta de eventos temporales sin importar a sus productores. |
| [juego/simulacion.ts](../src/juego/simulacion.ts) | `avanzar`, `actualizarJugadores`, `avanzarNube` | Orquesta un paso, decide contactos y detiene la lógica cuando cambia la fase. |
| [juego/equipo.ts](../src/juego/equipo.ts) | `equipo`, `prepararEquipo`, `masCercano` | Identidad, aparición y selección de objetivos. |
| [juego/salas.js](../src/juego/salas.js) | `iniciar`, `premiar`, `completar` | Reinicio de sala, objetivo, puntos y apertura de la salida. |
| [juego/vidas.js](../src/juego/vidas.js) | `tumbarJugador`, `reaparecer`, `recogerYReanimar` | Daño, corazones, posiciones seguras, recuperación y donación. |
| [juego/proyectiles.js](../src/juego/proyectiles.js) | `lanzar`, `desplazar`, `consumirNube` | Creación, viento, rebotes y registro de objetivos ya alcanzados. |
| [juego/vecinos.js](../src/juego/vecinos.js) | `caminar`, `visitar`, `apuntar` | Paseo, visitas al ventilador y preparación de contraataques. |
| [juego/jefes.js](../src/juego/jefes.js) | `entrada`, `doble`, `perseguir`, `huir` | Encuentros, patrulla, capturas del policía humano y retirada del jefe. |
| [juego/peligros.js](../src/juego/peligros.js) | `peste`, `resbalar`, `eructosTaller` | Charco, rastro de mascotas y eructos espontáneos. |
| [juego/botines.js](../src/juego/botines.js) | `poderDe`, `instanteContacto`, `recogerComida` | Catálogo de poderes, adjudicación exclusiva y explosiones de jefe. |
| [juego/eventos.js](../src/juego/eventos.js) | `nuevaAventura`, `ocupar`, `actividadExtra` | Misiones, baño, cofre, onda especial, abuela y eventos temporales. |
| [juego/retos.js](../src/juego/retos.js) | `abrirReto`, `revisarReto`, `resolver` | Operaciones, preguntas, validación, plazo y liberación. |
| [juego/resumen.js](../src/juego/resumen.js) | `registrarImpacto`, `cerrarSala`, `relojResumen` | Puntuación de sala y habilitación del avance. |
| [juego/minijuegos.js](../src/juego/minijuegos.js) | `siguiente`, `pasoMini`, `rondaLava` | Selección, lógica y premio de intermedios. |
| [juego/vestuario.js](../src/juego/vestuario.js) | `trajes`, `precios`, `tintes` | Catálogo de trajes y umbrales de puntos. |

## Espacio y entorno

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [mundo/planos.js](../src/mundo/planos.js) | `feria`, `ala`, `parque` | Rectángulos compartidos por dibujo y colisiones. |
| [mundo/agua.ts](../src/mundo/agua.ts) | `dentroAgua`, `enLago`, `tierra` | Geometría de lago, crecida y margen de tierra firme. |
| [mundo/escenarios.js](../src/mundo/escenarios.js) | `destinos`, `generarMundo`, `prepararMundo` | Catálogo de temas, semilla reproducible e itinerario. |
| [mundo/clima.js](../src/mundo/clima.js) | `actividadMundo`, `actualizarSolidos` | Viento, tormentas, crecida, sismo, ovni y objetos desplazados. |
| [mundo/colisiones.js](../src/mundo/colisiones.js) | `libre`, `transitable`, `mover`, `visible` | Límites, sólidos, cuerpos y líneas de visión. |
| [mundo/rutas.js](../src/mundo/rutas.js) | `BuscadorRutas`, `ruta` | Búsqueda en anchura con cola y cuadrícula reutilizables. |
| [mundo/ventiladores.js](../src/mundo/ventiladores.js) | `distribuir`, `colocar`, `tocar` | Ubicación de sólidos, alcance de la corriente y conmutación. |
| [mundo/lago.ts](../src/mundo/lago.ts) | `velocidad`, `nuevoCoco`, `actividadLago` | Velocidad y persecución acuática. |
| [mundo/patinodromo.js](../src/mundo/patinodromo.js) | `actividadParque`, `objetivoPolicia` | Comportamiento especial de la quinta sala, peleas y patrulla. |

## Red

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [red/transporte.ts](../src/red/transporte.ts) | `Transporte`, `Canal` | Envío, recepción, suscripciones, bytes pendientes y cierre. |
| [red/webrtc.ts](../src/red/webrtc.ts) | `CanalWebRTC` | Adaptador del canal de datos de PeerJS para navegador. |
| [red/memoria.ts](../src/red/memoria.ts) | `EnlaceMemoria` | Dos extremos, colas FIFO, latencia, corte y reanudación con reloj virtual. |
| [red/sala.js](../src/red/sala.js) | `SalaRed` | Admisión, identificación del emisor, publicación y retirada. |
| [red/replica.js](../src/red/replica.js) | `leerInstantanea`, `aplicarInstantanea` | Reconstrucción y actualización del mundo del invitado. |
| [red/medidas.js](../src/red/medidas.js) | `medir`, `transmitir` | Medición de tráfico JSON, ping y pong. |
| [red/canal.js](../src/red/canal.js) | `enlaces`, `salir`, `enviar` | Canales abiertos, envío de órdenes y salida. |
| [red/conexion.js](../src/red/conexion.js) | `comenzar`, `conectar` | Carga PeerJS, negocia el canal y conecta el adaptador. |
| [red/anfitrion.js](../src/red/anfitrion.js) | `sincronizar` | Distribuye cambios por conexión y controla la vigencia de la réplica. |
| [red/invitado.js](../src/red/invitado.js) | `controles`, `recibir`, `reconciliar` | Predice movimiento, reconstruye el mundo y corrige discrepancias. |
| [red/mensajes.js](../src/red/mensajes.js) | `foto`, `paquete`, `reconstruir` | Define instantáneas, diferencias por campos y reconstrucción. |
| [red/latencia.js](../src/red/latencia.js) | `visual`, `interpolar`, `compensacion` | Interpolación y cálculo del adelanto del disparo. |
| [red/diagnostico.js](../src/red/diagnostico.js) | `diagnostico` | Panel F3 y muestreo de FPS, cola y latencia. |

## Dibujo y sonido

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [vista/resumen.js](../src/vista/resumen.js) | `dibujarResumen` | Tabla, clasificación y botón de avance. |
| [vista/pista.js](../src/vista/pista.js) | `pistaPatines`, `baliza` | Pista, patines y luces policiales. |
| [vista/intermedios.js](../src/vista/intermedios.js) | `pintarMini` | Representación de los tres minijuegos. |
| [vista/explosiones.js](../src/vista/explosiones.js) | `dibujarExplosiones` | Partículas de derrota de jefes. |
| [vista/disfraces.js](../src/vista/disfraces.js) | `vestir` | Dibuja accesorios sobre el personaje. |
| [vista/corazones.js](../src/vista/corazones.js) | `dibujarCorazones` | Indicadores de vida y animación al caducar. |
| [vista/animacion.js](../src/vista/animacion.js) | `faseResumen` | Curvas del conteo y opción de movimiento reducido. |
| [vista/lienzo.js](../src/vista/lienzo.js) | `texto`, `barra`, `oval` | Primitivas Canvas y estilo común. |
| [vista/escena.js](../src/vista/escena.js) | `pintar`, `pintarPersonajes`, `pintarMira` | Compone fondo, ventiladores, personajes, nubes y puntero. |
| [vista/actores.js](../src/vista/actores.js) | `personaje`, `avatar`, `dibujarJefe` | Poses, disfraces, nombres y representación de jefes. |
| [vista/entorno.js](../src/vista/entorno.js) | `sueloNuevo`, `efectosMundo`, `ondasNado` | Decorado, agua, viento, fauna y peligros climáticos. |
| [vista/avisos.js](../src/vista/avisos.js) | `bocadillo`, `destellar`, `velo` | Alertas de peligro, destellos, frases y puerta del jefe. |
| [vista/objetos.js](../src/vista/objetos.js) | `dibujarComidas`, `indicadorPoder`, `avisosExtra` | Objetos interactivos, símbolos de poderes y efectos de aventura. |
| [vista/marcador.js](../src/vista/marcador.js) | `panel`, `final`, `bienvenida` | Puntuación, fase final y anuncio de incorporaciones. |
| [audio/tono.js](../src/audio/tono.js) | `tono` | Primitiva de síntesis compartida por música y efectos. |
| [audio/premios.js](../src/audio/premios.js) | `victoriaJefe`, `sonidoComida`, `avisoRescate` | Sonidos de recompensas y rescate. |
| [audio/voces.js](../src/audio/voces.js) | `precargarVoces`, `reaccion`, `cancelarVoz` | Bocadillos, frases locales y respaldo de la síntesis del navegador. |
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
| [Planos.cs](../Planos.cs) | Rectángulos y puntos iniciales |
| [GeneradorRecursos.cs](../GeneradorRecursos.cs) | Serializa JSON, tres fondos de 1000 × 1000, siete figuras en tres poses de 220 × 280 e icono de 512 × 512 |
| [Arte/Lienzo.cs](../Arte/Lienzo.cs) | Clase abstracta de dibujo con System.Drawing |
| [Arte/Personajes.cs](../Arte/Personajes.cs) | Dibuja figura por tipo, sentido y pose caída |
| [Arte/Escenarios.cs](../Arte/Escenarios.cs) | Pinta casa, arcade y taller |

## Herramientas y servicios

| Pieza | Función |
|---|---|
| [plantilla.html](../plantilla.html) y [manifest.webmanifest](../manifest.webmanifest) | DOM, ayuda, puntos de inserción para CSS y JS y metadatos de la aplicación web |
| [recursos](../recursos/) y [audio](../audio/) | Productos de C# y grabaciones. El paquete importa los WAV |
| [config/](../config/) y [scripts/configuracion.mjs](../scripts/configuracion.mjs) | Parámetros, catálogos, validación y sustitución de variables de ayuda |
| [Pruebas de configuración](../tests/configuracion.mjs) y [extensiones](../tests/extensiones.js) | Duración alternativa, órdenes equivalentes, transiciones y ampliación aislada |
| [scripts/compilar.mjs](../scripts/compilar.mjs) | Selecciona salida autónoma o minificada con recursos separados |
| [package.json](../package.json), [bloqueo de versiones](../package-lock.json) y [Prettier](../.prettierrc.json) | Comandos, versiones y estilo |
| [TypeScript](../tsconfig.json) y [arquitectura](../scripts/arquitectura.mjs) | Contratos estrictos y verificación de las importaciones |
| [Autoría de voces](../scripts/generar-voces.py) y [prueba de clips](../tests/voces.mjs) | Generación opcional y validación del WAV y sus marcas |
| [Ejecutor de red](../scripts/probar-red.mjs) y [mesa de prueba](../tests/mesa.js) | Compilación sin navegador y creación de un anfitrión con clientes virtuales |
| [Transporte](../tests/red.js) y [mediciones](../tests/infraestructura.js) | Pruebas del protocolo y medición de trabajo por cuadro |
| [Laboratorio](15-laboratorio.md), [compilador](../scripts/laboratorio.mjs) y [pruebas](../tests/laboratorio.js) | Editor, grabador y simulación por lotes. |
| [Ejecutor](../scripts/probar-motor.mjs) y [campaña](../tests/campana.js) | Aislamiento y recorrido con cuatro bots sin pantalla |
| [pruebas.cjs](../pruebas.cjs) y [tests/regresion.js](../tests/regresion.js) | Entorno simulado, compilación de las pruebas y casos funcionales |
| [vercel.json](../vercel.json) y [api/records.js](../api/records.js) | Publicación, caché y función de clasificación |

---

[← Parámetros y configuración](04-parametros.md) · [Índice](README.md) · [Multijugador y sincronización →](06-red.md)
