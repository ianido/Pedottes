# Pruebas y despliegue

[← Recetas para modificar el juego](08-cambios.md) · [Índice](README.md) · [Cómo escalar →](10-escalabilidad.md)

## Elegir el circuito de trabajo

| Objetivo | Requisitos | Resultado |
|---|---|---|
| Jugar individualmente | Navegador y [index.html](../index.html) | Archivo autónomo |
| Editar JSON de configuración, TypeScript, HTML, CSS o probar | Node.js 24.x y npm | Compilación desde los recursos guardados en Git |
| Editar planos C# o arte | Lo anterior más Windows y SDK .NET 10 | Recursos portátiles regenerados |
| Probar el [servidor local](16-piloto.md) | Node 24, npm y WebSocket local | `npm run piloto` o `npm run piloto:feria`. El servidor queda fuera del sitio estático. |
| Probar desde [diez equipos](17-piloto-internet.md) | Un servicio web en Render | Plantilla [render.yaml](../render.yaml) con clave y una instancia. |
| Publicar | Repositorio vinculado a Vercel y cambio en `main` | Sitio estático y función de récords |

Desde la raíz del repositorio, instala las dependencias de desarrollo al comenzar y cuando cambie [package-lock.json](../package-lock.json).

```powershell
npm ci
npm run check
```

Para editar el cliente, modifica `src/` o `plantilla.html` y luego ejecuta lo siguiente.

```powershell
npm run build
npm run check
npm run build:vercel
```

Para cambios en C# sustituye el primer comando por `dotnet run --project Pedottes.csproj`. [Generar.cs](../Generar.cs) exporta los recursos y ejecuta Node. Si solo necesitas los recursos usa `dotnet run --project Pedottes.csproj -- --solo-recursos` y después reconstruye el HTML local.

## Cómo se ejecuta TypeScript

Node 24 ejecuta las entradas `.mts` como módulos ES. Las declaraciones de [@types/node](../package.json) son una dependencia de desarrollo. Node elimina los tipos al ejecutar cada script. La comprobación completa corresponde a `npm run tipos`.

```mermaid
flowchart TD
    C["npm run check"] --> F["Prettier"]
    F --> T["npm test"]
    T --> A["Configuración y reloj alternativo"]
    A --> B["tsc · tipos de todo el proyecto"]
    B --> G["Arquitectura · fuentes y dependencias"]
    G --> P["pruebas.mts"]
    P --> D["Regresiones con navegador simulado"]
    P --> R["API con Redis simulado"]
    P --> V["Voces WAV"]
    D --> N["Red, campaña y laboratorio"]
    R --> N
    V --> N
```

Las pruebas que importan el motor o los recursos del juego se empaquetan con esbuild. La prueba HTTP importa la función de récords directamente en Node para detectar errores de carga antes del despliegue. Las salidas temporales `.mjs` de `obj/` no se versionan. Para una prueba del motor sin pantalla, añade el caso en [tests/partida.ts](../tests/partida.ts) o importa el nuevo módulo desde allí. Para una prueba con DOM usa [los dobles](../tests/dobles.ts) y [regresion.ts](../tests/regresion.ts). Prueba la API con [records.ts](../tests/records.ts), que reemplaza temporalmente `fetch` y restaura el entorno al terminar.

## Qué se publica

```mermaid
flowchart TD
    A["Fuentes en Git y recursos exportados"] --> B["npm run build"]
    B --> C["index.html autónomo en raíz"]
    A --> D["Push a main"]
    D --> E["Vercel ejecuta npm run build:vercel"]
    E --> F{"¿Pasa npm test?"}
    F -->|No| X["Falla la compilación"]
    F -->|Sí| G["compilar.mts --web"]
    G --> H["publicacion/web/index.html"]
    G --> I["assets con huella, icono y manifiesto"]
    H --> J["pedottes.vercel.app"]
    I --> J
    D --> K["api/records.ts"]
    K --> J
```

[package.json](../package.json) define los comandos. [vercel.json](../vercel.json) especifica `npm run build:vercel` y `publicacion/web`. La integración con Git y la rama de producción se configuran en el proyecto de Vercel. Mantén la raíz del proyecto en la raíz del repositorio para que estén disponibles scripts, fuentes, recursos y API.

| Propiedad | Local | Vercel |
|---|---|---|
| Entrada | `src/principal.ts` y `src/estilos/juego.css` | Las mismas |
| HTML | Script y estilo integrados | Plantilla compactada y enlaces a archivos externos |
| JS y CSS | Empaquetados, legibles | Minificados por esbuild |
| PNG y WAV del juego | URL de datos | Archivos con huella bajo `assets/` |
| Actualización | Abrir la copia regenerada | El HTML apunta a recursos versionados |

[El compilador](../scripts/compilar.mts) usa los marcadores `<!-- ESTILOS -->` y `<!-- JUEGO -->`. Si se eliminan, se rompe la inserción. La cabecera de `/assets/(.*)` permite caché inmutable durante 31 536 000 s. La compresión de transferencia se comprueba en la respuesta HTTP mediante `Content-Encoding`. Es independiente de la minificación. El icono y el manifiesto están fuera de esa regla.

## Qué cubre cada comprobación

- `npm run format` reescribe las rutas indicadas en [package.json](../package.json) con Prettier. Revisa el diff antes de confirmar.
- `npm test` comprueba los contratos TypeScript, analiza los ciclos y la frontera del motor, ejecuta las regresiones, [la campaña sin pantalla](11-motor.md) y las [pruebas del laboratorio](15-laboratorio.md).
- `node pruebas.mts` inicia [pruebas.mts](../pruebas.mts), compila [regresion.ts](../tests/regresion.ts) con esbuild y usa DOM, audio y almacenamiento remoto simulados. Incluye salas, impactos, transiciones, rutas, sincronización y contrato de récords.
- `npm run prueba:red` valida la compatibilidad de mensajes y la convergencia de tres invitados con retrasos y cortes simulados. `npm run medir:infraestructura` genera la [tabla de referencia](13-infraestructura.md) bajo demanda. Los tiempos dependen del equipo y quedan fuera del criterio de aprobación de Vercel.
- [La prueba de voces](../tests/voces.ts), incluida en `node pruebas.mts`, comprueba que los doce segmentos existan, tengan muestras audibles y respeten la cancelación y el silencio.
- `npm run check` verifica formato y ejecuta las pruebas. La compilación de Vercel corre `npm test` antes del empaquetado, sin el paso de formato.
- Una prueba de navegador comprueba otras fronteras. Una partida local correcta no garantiza que el CDN encuentre un WAV ni que dos navegadores puedan negociar WebRTC.

El archivo [tsconfig.json](../tsconfig.json) activa la comprobación estricta en `src/`, `herramientas/`, `scripts/`, `tests/`, `pruebas.mts` y `api/`. `npm run tipos` ejecuta `tsc --noEmit`. El empaquetado es independiente y lo hace esbuild. Ejecuta `npm run check` antes de generar el HTML local, ya que `npm run build` por sí solo omite la verificación de tipos.

## Lista de publicación

1. Revisa `git status -sb` y `git diff --stat`. Incluye las fuentes modificadas y el HTML local regenerado para cambios del juego. Si cambió C#, revisa también `recursos/` y `pedottes.png`. Un cambio solo documental no necesita regenerarlos.
2. Ejecuta las comprobaciones. Prueba desde cero el HTML autónomo y, para la salida de producción, sirve `publicacion/web` con un servidor HTTP local. Si dispones de Python puedes usar `python -m http.server 8080 --bind 127.0.0.1 --directory publicacion/web`. El servidor estático no ejecuta la API.
3. Confirma solo los archivos del cambio. Mantén fuera `obj/`, `bin/`, `node_modules/`, `publicacion/` y secretos. Al incorporar el commit en `main` se activa el despliegue del proyecto vinculado.
4. En Vercel comprueba el commit y el resultado de la compilación. En [producción](https://pedottes.vercel.app/) abre la pestaña Red con caché desactivada, comprueba el HTML y las rutas de CSS, JS, PNG y WAV. Verifica las cabeceras y comprueba la versión en la portada si cambió.
5. Inicia una partida desde computadora y únete desde un segundo navegador. Comprueba una entrada, un disparo, cambio de sala y salida. Para récords consulta [el contrato y el modo local](07-records.md) sin enviar marcas de prueba a producción.

## Si algo falla

| Síntoma | Primera comprobación |
|---|---|
| Cambio de C# ausente en línea | Comparar [JSON versionado](../recursos/juego.json) con [Planos.cs](../Planos.cs) |
| Portada carga pero no arranca la animación | Ver consola y rutas de `assets`. El arranque espera `decode()` de fondos y figuras |
| Funciona desde archivo y falla en la web | Verificar carpeta de salida, mayúsculas de rutas y referencias relativas |
| No hay tabla remota | Examinar respuesta de `/api/records?modo=0` y variables del entorno correcto |
| Solo falla el multijugador | Verificar carga de PeerJS, código, conectividad y [diagnóstico](06-red.md) |

Si una revisión rompe producción, identifica el último commit funcional. En una rama limpia prepara `git revert SHA_DEL_CAMBIO`, revisa la reversión, repite las pruebas e intégrala en `main`. Verifica el nuevo despliegue. Una reversión de Git no revierte datos persistidos en Redis.

## Voces en dispositivos táctiles

```mermaid
flowchart TD
    A["Gesto para jugar"] --> B["Activar AudioContext"]
    B --> C["Dispositivo táctil · precargar voces.wav"]
    R["Reacción o aviso"] --> D{"¿Táctil?"}
    D -->|Sí| E["Frase fija según voces.json"]
    D -->|No| S["Voz española del sistema"]
    S -->|Ausente, error o sin inicio en 850 ms| E
    E --> F["Canal de efectos con volumen y silencio"]
    C --> F
```

[Las voces](../src/audio/voces.ts) emplean un [WAV](../audio/voces.wav) compartido y [marcas de inicio y duración](../audio/voces.json) en segundos. El HTML autónomo lo incluye en el archivo y la web lo descarga por separado. En táctil el bocadillo mantiene el nombre personalizado y la reproducción usa una frase genérica. El apodo solo se pronuncia con síntesis que el navegador identifique como local. El juego conserva la separación mínima entre reacciones. Si la descarga o decodificación falla quedan el bocadillo y un efecto sintetizado.

**Comprobación en iPhone.** Con el volumen multimedia activo, recarga, entra en una partida y toca el botón de disparo para acertar a una persona. Verifica que el bocadillo tenga voz. Silencia desde el engranaje, vuelve a activar el sonido y repite tras cambiar de pestaña. La prueba de WebKit en Windows cubre navegación y controles. Esa compilación carece de Web Audio, así que hay que comprobar el sonido final en un dispositivo físico.

**Autoría opcional.** Los doce textos de [generar-voces.py](../scripts/generar-voces.py) son frases fijas del juego. Se generaron localmente con Piper TTS 1.9.2 y el modelo [es_ES-davefx-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_ES/davefx/medium). [Su ficha](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/davefx/medium/MODEL_CARD) identifica el conjunto de datos como CC0. Para cambiarlos, prepara un entorno Python aislado con `piper-tts` y NumPy, coloca el ONNX y su `.onnx.json` juntos y ejecuta `python scripts/generar-voces.py ruta/al/modelo.onnx`. Revisa los clips resultantes de oído, actualiza las pruebas si cambia el repertorio y versiona únicamente el WAV, el índice y el generador. El juego y la compilación web funcionan sin Python ni el modelo.

---

[← Recetas para modificar el juego](08-cambios.md) · [Índice](README.md) · [Cómo escalar →](10-escalabilidad.md)
