# Ejecutar el motor sin pantalla

[← Escalabilidad](10-escalabilidad.md) · [Índice](README.md) · [Plan y siguientes fases](../plans/desacoplamiento-del-motor.md)

La [campaña](../tests/campana.js) también se puede [grabar, repetir o abrir en el laboratorio](15-laboratorio.md).

## Probar en un minuto

En la raíz, con Node y npm disponibles, ejecuta los comandos siguientes. Si ya preparaste las dependencias de esta versión puedes omitir el primer paso.

```powershell
npm ci
npm run prueba:partida
```

[El ejecutor](../scripts/probar-motor.mjs) compila la [prueba](../tests/partida.js) a `obj/partida.mjs` con esbuild y la ejecuta en Node. No abre ventanas, no define un DOM simulado, no conecta con PeerJS ni envía marcas. Una aserción comprueba que no existan los objetos de navegador usados para dibujar o reproducir audio.

## El mismo motor en dos entornos

```mermaid
flowchart TD
    A["Navegador · teclado, puntero y WebRTC"] --> C["Entrada local y órdenes"]
    B["Node · cuatro bots con semilla"] --> C
    C --> D["SesionJuego"]
    D --> E["simularIntervalo"]
    E --> F["avanzar en pasos de hasta 10 ms"]
    F --> G["Estado de la sesión"]
    F --> H["Notificaciones por sesión"]
    G --> I["Navegador · vista y sincronización"]
    H --> J["Navegador · sonido y avisos"]
    G --> K["Node · aserciones"]
    H --> L["Node · observadores opcionales"]
```

Las flechas describen el flujo de datos. El motor nunca importa los adaptadores de la fila inferior. [La verificación del grafo](../scripts/arquitectura.mjs) protege esta frontera y rechaza ciclos de módulos incluso fuera del motor.

## Cómo funciona la prueba

| Paso | Acción | Qué detecta |
|---|---|---|
| Aislamiento | Crea dos sesiones con semilla 83, envía un tiro a una y luego a la otra | Cambios de estado, reloj, historial o notificaciones que se filtren entre mundos |
| Altas | Crea un anfitrión y tres invitados y comprueba el rechazo del quinto | Errores de cupo y de aparición |
| Campaña | Usa semilla 47 para el mundo y 765 para las intenciones de los bots | Secuencias reproducibles sin sustituir el azar global |
| Combate | Mueve, apunta, dispara y responde operaciones usando el estado observado | Un jugador inactivo, posiciones inválidas o falta de puntuación |
| Puerta | Consulta rutas y da órdenes hacia distintos lugares del umbral | Atascos, puertas anticipadas o paso sin los cuatro jugadores |
| Avance | Espera la animación, el plazo y el permiso de avanzar | Saltos de sala, ausencia de resumen, derrota o victoria prematura |

Se recorren **11 salas de competitivo clásico**, con 90 s de simulación por sala y diez cruces. La última sala termina al vencer el plazo. El reloj avanza sin esperar al tiempo real. Los bots no escriben posiciones, puntos, vidas ni resultados para superar una sala. Una ejecución de referencia simuló 1176,4 segundos, contando recorridos y resúmenes.

La prueba comprueba el mundo del anfitrión. No mide latencia de Internet ni renderiza los clientes. Las pruebas de [regresión](../tests/regresion.js) cubren otras modalidades, mensajes, audio simulado y controles. Para comprobar la conexión real usa dos navegadores como indica la [guía de despliegue](09-despliegue.md).

## Crear otra simulación

Ejemplo para un módulo dentro de `tests/`, empaquetado con esbuild como en el ejecutor anterior.

```js
import { SesionJuego } from '../src/motor/sesion.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { iniciar } from '../src/juego/salas.ts';

const sesion = new SesionJuego();
sesion.partida.jugador = 'Nube';
const cancelar = sesion.eventos.suscribir({
  salaIniciada() {
    console.log('Sala', sesion.partida.sala + 1);
  },
});

iniciar(sesion, 0);
simularIntervalo(sesion, 0.05);
cancelar();
```

El navegador crea su sesión en [interfaz/sesion.ts](../src/interfaz/sesion.ts). En Node crea una instancia por partida. Las opciones de [SesionJuego](../src/motor/sesion.ts) aceptan una función de azar que devuelve valores entre 0 incluido y 1 excluido, un reloj en milisegundos y un adaptador de entrada. Una fuente de azar constante puede dejar sin solución el sorteo de preguntas. Usa la función con semilla de la prueba para repetir casos.

## Añadir un efecto sin acoplarlo al dibujo

```mermaid
sequenceDiagram
    participant J as Regla del jefe
    participant B as Botines
    participant E as Eventos de sesión
    participant V as Presentación opcional
    J->>B: explotarJefe
    B->>B: Registrar explosión en premios
    B->>E: emitir jefeDerrotado
    E-->>V: Reproducir la señal si hay suscriptor
    J->>B: soltarComida
    J->>J: Resolver el premio
```

1. Declara la carga de la señal en [Notificaciones](../src/motor/eventos.ts).
2. Emite el hecho en la regla mediante `sesion.eventos.emitir`. Las decisiones de combate, victoria y puntuación siguen en funciones explícitas del motor.
3. Conecta la respuesta visual o sonora en [presentacion.ts](../src/interfaz/presentacion.ts). La entrega es síncrona. Evita trabajo costoso en el receptor. Una excepción del receptor puede interrumpir el paso.
4. Para el invitado, revisa [reproducirCambios](../src/red/invitado.ts). Los eventos locales no se transmiten automáticamente. La réplica deduce muchos efectos al comparar instantáneas.
5. Prueba sin observador, con uno y tras cancelar la suscripción. Ejecuta `npm run check`.

## Qué queda por separar

El anfitrión real y los bots usan el mismo motor. La partida visual sigue montando una sesión por pestaña y conserva adaptadores específicos para teclado, móvil y PeerJS. El motor recibe directamente al jugador de cada acción. La [prueba de extensiones](../tests/extensiones.js) verifica las mismas cinco órdenes por dos rutas y añade una sala y una habilidad de prueba. El motor y sus adaptadores están en [TypeScript estricto](14-evolucion.md#17--typescript-estricto). Las pruebas de comportamiento se ejecutan sobre el código empaquetado.

[Volver al índice](README.md) · [Comandos, estados y extensiones →](12-extensiones.md)
