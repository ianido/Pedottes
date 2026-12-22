# Catálogo de módulos

[← Parámetros y configuración](04-parametros.md) · [Índice](README.md) · [Multijugador y sincronización →](06-red.md)

Los enlaces abren los **114 archivos de src** (108 módulos TypeScript, un archivo de declaraciones, cuatro estilos y una configuración JSON) y las piezas externas que los acompañan. Busca el símbolo indicado dentro del archivo. Algunos son auxiliares internos. Para leer un caso de extremo a extremo sigue [el recorrido de un disparo](03-simulacion.md).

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
| [principal.ts](../src/principal.ts) | `cuadro`, `simular`, `dibujarSala` | Coordina reloj, red, audio y representación. |
| [base/parametros.ts](../src/base/parametros.ts) | `datos`, `Paso` | Parámetros JSON sin cargar imágenes ni audio. |
| [base/estado.ts](../src/base/estado.ts) | `EstadoSonidoLocal`, `EstadoInterfazLocal` | Estado de la pestaña. |
| [motor/entidades.ts](../src/motor/entidades.ts) | `RegistroEntidades`, `componer` | Identidades, capacidades y tipos de actores. |
| [motor/arbol.ts](../src/motor/arbol.ts) | `selector`, `secuencia`, `accion` | Composición de decisiones. |
| [motor/efectos.ts](../src/motor/efectos.ts) | `aplicar`, `vigente` | Políticas de duración e intensidad. |
| [motor/repeticion.ts](../src/motor/repeticion.ts) | `Grabador`, `Reproductor`, `versionMotor` | Entradas, semillas y comprobación de estado. |
| [juego/conductas.ts](../src/juego/conductas.ts) | `decidir` | Prioridad de las acciones del vecino. |
| [modalidades/reglas.ts](../src/modalidades/reglas.ts) | `ModalidadJuego` | Metas, puntos y salida. |
| [red/sucesos.ts](../src/red/sucesos.ts) | `observar`, `ReceptorSucesos` | Entrega de avisos una vez. |
| [Cocodrilos](../src/funcionalidades/cocodrilos/comportamiento.ts) | `actividadLago`, `nuevoCoco` | Persecución acuática según [configuración](../src/funcionalidades/cocodrilos/configuracion.json). |
| [Vista del cocodrilo](../src/funcionalidades/cocodrilos/vista.ts) | `dibujarCocodrilos`, `avisoLago` | Animación y cuenta atrás. |
| [motor/estado.ts](../src/motor/estado.ts) | `EstadoPartida`, `EstadoEnlace` | Clases de estado. Cada sesión crea sus propias instancias. |
| [recursos.d.ts](../src/recursos.d.ts) | `Peer`, `Window`, `Navigator` | Tipos del navegador, PeerJS, audio WAV e imágenes PNG. Las declaraciones no cargan los recursos. |
| [base/recursos.ts](../src/base/recursos.ts) | `datos`, `Paso` | Integra JSON, fondos, figuras y grabaciones para ambos destinos de compilación. |
| [base/pantalla.ts](../src/base/pantalla.ts) | `canvas`, `g`, `nombreValido` | Referencias del DOM, imágenes y validación del nombre. |
| [entrada/comandos.ts](../src/entrada/comandos.ts) | `mandar` | Ejecución local o envío y predicción del sonido. |
| [entrada/zonas.ts](../src/entrada/zonas.ts) | `sobreAvance` | Zona interactiva del botón de avance. |
| [entrada/respuestas.ts](../src/entrada/respuestas.ts) | `contestar` | Entrada de respuesta y envío o validación local. |
| [entrada/palancas.ts](../src/entrada/palancas.ts) | `marcha`, `miraMovil`, `soltarMandos` | Estado por dedo y liberación de los mandos. |
| [entrada/escritorio.ts](../src/entrada/escritorio.ts) | `orientar`, `disparar`, `solicitarSalida` | Combina teclas y puntero, transforma coordenadas y gestiona salida. |
| [entrada/tactil.ts](../src/entrada/tactil.ts) | `montarPalanca`, `procesarDisparo`, `actualizarMandos` | Captura dedos independientes, asistencia, pantalla completa y teclado de retos. |

## Interfaz y estilos

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [interfaz/vestuario.ts](../src/interfaz/vestuario.ts) | `tienda`, `probarVestuario`, `preferencias` | Selector, saldo local y previsualización. |
| [interfaz/sesion.ts](../src/interfaz/sesion.ts) | `sesion`, `teclas` | Crea la sesión de la pestaña y conserva el estado propio del dispositivo. |
| [interfaz/presentacion.ts](../src/interfaz/presentacion.ts) | `suscribir`, `orientar` | Conecta entradas y efectos del navegador a la sesión. |
| [interfaz/inicio.ts](../src/interfaz/inicio.ts) | `pedirNombre` | Restaura el formulario al arrancar y al salir. |
| [interfaz/portada.ts](../src/interfaz/portada.ts) | `formulario`, `comenzar` | Monta el menú, valida la elección e inicia la partida. |
| [interfaz/menu.ts](../src/interfaz/menu.ts) | `montarInicio`, `mostrarPaso`, `elegirPerfil` | Construye tarjetas, navegación entre opciones y pie con versión. |
| [interfaz/ilustraciones.ts](../src/interfaz/ilustraciones.ts) | `img`, `icon`, `park` | Ilustraciones y miniaturas de portada usadas también por la tabla. |
| [interfaz/marcador-movil.ts](../src/interfaz/marcador-movil.ts) | `MarcadorMovil`, `textoSiCambia` | Refleja datos esenciales y despliega detalle sin reescribir texto idéntico. |
| [interfaz/resolucion.ts](../src/interfaz/resolucion.ts) | `rendimientoFeria`, `ajustarLienzo` | Convierte las muestras de FPS en resolución física para la feria. |
| [interfaz/records.ts](../src/interfaz/records.ts) | `registrarMarca`, `verTabla` | Gestiona mejores marcas locales y comunicación opcional con la API. |
| [estilos/juego.css](../src/estilos/juego.css) | `@import` | Punto de entrada del CSS. El orden de importación determina la cascada. |
| [estilos/base.css](../src/estilos/base.css) | `CSS` | Distribución del tablero, formularios, diálogos y reglas generales. |
| [estilos/inicio.css](../src/estilos/inicio.css) | `CSS` | Portada, tarjetas y diseño de los pasos de configuración. |
| [estilos/movil.css](../src/estilos/movil.css) | `CSS` | Orientación, área segura, mandos, botones y marcador táctil. |

## Reglas de la partida

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [juego/transiciones.ts](../src/juego/transiciones.ts) | `iniciarCierre` | Cierre común de sala y derrota. |
| [juego/participantes.ts](../src/juego/participantes.ts) | `admitir`, `nombreValido` | Validación del nombre, cupo, perfil de policía y alta de invitados o bots. |
| [juego/comportamientos.ts](../src/juego/comportamientos.ts) | `seguirRuta`, `avanzarAtaque`, `reaccionarAlImpacto` | Conductas compartidas entre enemigos. |
| [juego/ordenes.ts](../src/juego/ordenes.ts) | `ejecutarComando`, `orden`, `moverLocal`, `moverInvitados` | Normalización de intenciones, marcha remota y validación de recarga. |
| [juego/historial.ts](../src/juego/historial.ts) | `registrarPosiciones` | Ventana por sesión para compensar disparos. |
| [juego/estadisticas.ts](../src/juego/estadisticas.ts) | `nuevaFicha`, `precision`, `bonificacion` | Reglas numéricas de puntuación en TypeScript. |
| [juego/actividad.ts](../src/juego/actividad.ts) | `activo`, `eventos` | Consulta de eventos temporales sin importar a sus productores. |
| [juego/simulacion.ts](../src/juego/simulacion.ts) | `avanzar`, `actualizarJugadores`, `avanzarNube` | Orquesta un paso, decide contactos y detiene la lógica cuando cambia la fase. |
| [juego/equipo.ts](../src/juego/equipo.ts) | `equipo`, `prepararEquipo`, `masCercano` | Identidad, aparición y selección de objetivos. |
| [juego/salas.ts](../src/juego/salas.ts) | `iniciar`, `premiar`, `completar` | Reinicio de sala, objetivo, puntos y apertura de la salida. |
| [juego/vidas.ts](../src/juego/vidas.ts) | `tumbarJugador`, `reaparecer`, `recogerYReanimar` | Daño, corazones, posiciones seguras, recuperación y donación. |
| [juego/proyectiles.ts](../src/juego/proyectiles.ts) | `lanzar`, `desplazar`, `consumirNube` | Creación, viento, rebotes y registro de objetivos ya alcanzados. |
| [juego/vecinos.ts](../src/juego/vecinos.ts) | `caminar`, `visitar`, `apuntar` | Paseo, visitas al ventilador y preparación de contraataques. |
| [juego/jefes.ts](../src/juego/jefes.ts) | `entrada`, `doble`, `perseguir`, `huir` | Encuentros, patrulla, capturas del policía humano y retirada del jefe. |
| [juego/peligros.ts](../src/juego/peligros.ts) | `peste`, `resbalar`, `eructosTaller` | Charco, rastro de mascotas y eructos espontáneos. |
| [juego/botines.ts](../src/juego/botines.ts) | `poderDe`, `instanteContacto`, `recogerComida` | Catálogo de poderes, adjudicación exclusiva y explosiones de jefe. |
| [juego/eventos.ts](../src/juego/eventos.ts) | `nuevaAventura`, `ocupar`, `actividadExtra` | Misiones, baño, cofre, onda especial, abuela y eventos temporales. |
| [juego/retos.ts](../src/juego/retos.ts) | `abrirReto`, `revisarReto`, `resolver` | Operaciones, preguntas, validación, plazo y liberación. |
| [juego/resumen.ts](../src/juego/resumen.ts) | `registrarImpacto`, `cerrarSala`, `relojResumen` | Puntuación de sala y habilitación del avance. |
| [juego/minijuegos.ts](../src/juego/minijuegos.ts) | `siguiente`, `pasoMini`, `rondaLava` | Selección, lógica y premio de intermedios. |
| [juego/vestuario.ts](../src/juego/vestuario.ts) | `trajes`, `precios`, `tintes` | Catálogo de trajes y umbrales de puntos. |

## Espacio y entorno

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [mundo/planos.ts](../src/mundo/planos.ts) | `feria`, `ala`, `parque` | Rectángulos compartidos por dibujo y colisiones. |
| [mundo/agua.ts](../src/mundo/agua.ts) | `dentroAgua`, `enLago`, `tierra` | Geometría de lago, crecida y margen de tierra firme. |
| [mundo/escenarios.ts](../src/mundo/escenarios.ts) | `destinos`, `generarMundo`, `prepararMundo`, `crearClima` | Catálogo de temas, semilla reproducible, itinerario y clima inicial compartido con el laboratorio. |
| [mundo/clima.ts](../src/mundo/clima.ts) | `actividadMundo`, `actualizarSolidos` | Viento, tormentas, crecida, sismo, ovni y objetos desplazados. |
| [mundo/colisiones.ts](../src/mundo/colisiones.ts) | `libre`, `transitable`, `mover`, `visible` | Límites, sólidos, cuerpos y líneas de visión. |
| [mundo/rutas.ts](../src/mundo/rutas.ts) | `BuscadorRutas`, `ruta` | Búsqueda en anchura con cola y cuadrícula reutilizables. |
| [mundo/ventiladores.ts](../src/mundo/ventiladores.ts) | `distribuir`, `colocar`, `tocar` | Ubicación de sólidos, alcance de la corriente y conmutación. |
| [mundo/lago.ts](../src/mundo/lago.ts) | `velocidad`, `nuevoCoco`, `actividadLago` | Velocidad y persecución acuática. |
| [mundo/patinodromo.ts](../src/mundo/patinodromo.ts) | `actividadParque`, `objetivoPolicia` | Comportamiento especial de la quinta sala, peleas y patrulla. |

## Red

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [red/transporte.ts](../src/red/transporte.ts) | `Transporte`, `Canal` | Envío, recepción, suscripciones, bytes pendientes y cierre. |
| [red/webrtc.ts](../src/red/webrtc.ts) | `CanalWebRTC` | Adaptador del canal de datos de PeerJS para navegador. |
| [red/memoria.ts](../src/red/memoria.ts) | `EnlaceMemoria` | Dos extremos, colas FIFO, latencia, corte y reanudación con reloj virtual. |
| [red/binario.ts](../src/red/binario.ts) | `empaquetar`, `desempaquetar` | Protocolo [PD1](17-piloto-internet.md) para el piloto WebSocket. |
| [red/piloto.ts](../src/red/piloto.ts) | `CanalPiloto` | Transporte WebSocket y reanudación del [piloto local](16-piloto.md). |
| [red/sala.ts](../src/red/sala.ts) | `SalaRed` | Admisión, identificación del emisor, publicación y retirada. |
| [red/replica.ts](../src/red/replica.ts) | `leerInstantanea`, `aplicarInstantanea` | Reconstrucción y actualización del mundo del invitado. |
| [red/medidas.ts](../src/red/medidas.ts) | `medir`, `transmitir` | Medición de tráfico JSON o PD1, ping y pong. |
| [red/canal.ts](../src/red/canal.ts) | `enlaces`, `salir`, `enviar` | Canales abiertos, envío de órdenes y salida. |
| [red/conexion.ts](../src/red/conexion.ts) | `comenzar`, `conectar` | Carga PeerJS, negocia el canal y conecta el adaptador. |
| [red/anfitrion.ts](../src/red/anfitrion.ts) | `sincronizar` | Distribuye cambios por conexión y controla la vigencia de la réplica. |
| [red/invitado.ts](../src/red/invitado.ts) | `controles`, `recibir`, `reconciliar` | Predice movimiento, reconstruye el mundo y corrige discrepancias. |
| [red/protocolo.ts](../src/red/protocolo.ts) | `Alta`, `Mensaje`, `esAlta`, `esMensaje` | Valida altas y la estructura inicial de los mensajes v11 y describe las diferencias por fila. |
| [red/mensajes.ts](../src/red/mensajes.ts) | `foto`, `paquete`, `reconstruir` | Define instantáneas, diferencias por campos y reconstrucción. |
| [red/latencia.ts](../src/red/latencia.ts) | `visual`, `interpolar`, `compensacion` | Interpolación y cálculo del adelanto del disparo. |
| [red/diagnostico.ts](../src/red/diagnostico.ts) | `diagnostico` | Panel F3 y muestreo de FPS, cola y latencia. |

## Dibujo y sonido

| Archivo | Busca | Responsabilidad |
|---|---|---|
| [vista/resumen.ts](../src/vista/resumen.ts) | `dibujarResumen` | Tabla, clasificación y botón de avance. |
| [vista/pista.ts](../src/vista/pista.ts) | `pistaPatines`, `baliza` | Pista, patines y luces policiales. |
| [vista/intermedios.ts](../src/vista/intermedios.ts) | `pintarMini` | Representación de los tres minijuegos. |
| [vista/explosiones.ts](../src/vista/explosiones.ts) | `dibujarExplosiones` | Partículas de derrota de jefes. |
| [vista/disfraces.ts](../src/vista/disfraces.ts) | `vestir` | Dibuja accesorios sobre el personaje. |
| [vista/corazones.ts](../src/vista/corazones.ts) | `dibujarCorazones` | Indicadores de vida y animación al caducar. |
| [vista/animacion.ts](../src/vista/animacion.ts) | `faseResumen` | Curvas del conteo y opción de movimiento reducido. |
| [vista/lienzo.ts](../src/vista/lienzo.ts) | `texto`, `barra`, `oval` | Primitivas Canvas y estilo común. |
| [vista/escena.ts](../src/vista/escena.ts) | `pintar`, `pintarPersonajes`, `pintarMira` | Compone fondo, ventiladores, personajes, nubes y puntero. |
| [vista/actores.ts](../src/vista/actores.ts) | `personaje`, `avatar`, `dibujarJefe` | Poses, disfraces, nombres y representación de jefes. |
| [vista/entorno.ts](../src/vista/entorno.ts) | `sueloNuevo`, `efectosMundo`, `ondasNado` | Decorado, agua, viento, fauna y peligros climáticos. |
| [vista/avisos.ts](../src/vista/avisos.ts) | `bocadillo`, `destellar`, `velo` | Alertas de peligro, destellos, frases y puerta del jefe. |
| [vista/objetos.ts](../src/vista/objetos.ts) | `dibujarComidas`, `indicadorPoder`, `avisosExtra` | Objetos interactivos, símbolos de poderes y efectos de aventura. |
| [vista/marcador.ts](../src/vista/marcador.ts) | `panel`, `final`, `bienvenida` | Puntuación, fase final y anuncio de incorporaciones. |
| [audio/tono.ts](../src/audio/tono.ts) | `tono` | Primitiva de síntesis compartida por música y efectos. |
| [audio/premios.ts](../src/audio/premios.ts) | `victoriaJefe`, `sonidoComida`, `avisoRescate` | Sonidos de recompensas y rescate. |
| [audio/voces.ts](../src/audio/voces.ts) | `precargarVoces`, `reaccion`, `cancelarVoz` | Bocadillos, frases locales y respaldo de la síntesis del navegador. |
| [audio/efectos.ts](../src/audio/efectos.ts) | `activar`, `sonido`, `actualizarSirena`, `vigilarAudio` | Grabaciones, síntesis, voces, ambiente y recuperación del audio. |
| [audio/musica.ts](../src/audio/musica.ts) | `musica`, `persecucion`, `pararMusica` | Programa notas, música por escenario y tensión del jefe. |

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
| [config/](../config/) y [scripts/configuracion.mts](../scripts/configuracion.mts) | Parámetros, catálogos, validación y sustitución de variables de ayuda |
| [Pruebas de configuración](../tests/configuracion.mts) con [reloj](../tests/reloj.ts) y [extensiones](../tests/extensiones.ts) | Duración alternativa, órdenes equivalentes, transiciones y ampliación aislada |
| [scripts/compilar.mts](../scripts/compilar.mts) | Selecciona salida autónoma o minificada con recursos separados |
| [package.json](../package.json), [bloqueo de versiones](../package-lock.json) y [Prettier](../.prettierrc.json) | Comandos, versiones y estilo |
| [TypeScript](../tsconfig.json) y [arquitectura](../scripts/arquitectura.mts) | Contratos estrictos y verificación de las importaciones |
| [Autoría de voces](../scripts/generar-voces.py) y [prueba de clips](../tests/voces.ts) | Generación opcional y validación del WAV y sus marcas |
| [Ejecutor de red](../scripts/probar-red.mts) y [mesa de prueba](../tests/mesa.ts) | Compilación sin navegador y creación de un anfitrión con clientes virtuales |
| [Transporte](../tests/red.ts) y [mediciones](../tests/infraestructura.ts) | Pruebas del protocolo y medición de trabajo por cuadro |
| [Laboratorio](15-laboratorio.md), [compilador](../scripts/laboratorio.mts) y [pruebas](../tests/laboratorio.ts) | Editor, grabador y simulación por lotes. |
| [Ejecutor](../scripts/probar-motor.mts) y [campaña](../tests/campana.ts) | Aislamiento y recorrido con cuatro bots sin pantalla |
| [pruebas.mts](../pruebas.mts) y [tests/regresion.ts](../tests/regresion.ts) | Entorno simulado, compilación de las pruebas y casos funcionales |
| [Dobles de prueba](../tests/dobles.ts) | Vecinos, nubes y eventos del navegador con tipos del juego |
| [Pruebas de récords](../tests/records.ts) | Peticiones HTTP en memoria y verificación del formato que recibe Redis |
| [Partida completa](../tests/partida.ts) y [evolución](../tests/evolucion.ts) | Aislamiento de sesiones, componentes, efectos y modalidades |
| [vercel.json](../vercel.json) y [api/records.ts](../api/records.ts) | Publicación, caché y función de clasificación |

---

[← Parámetros y configuración](04-parametros.md) · [Índice](README.md) · [Multijugador y sincronización →](06-red.md)
