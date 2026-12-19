# Pruebas y despliegue

[← Recetas para modificar el juego](08-cambios.md) · [Índice](README.md) · [Cómo escalar →](10-escalabilidad.md)

## Elegir el circuito de trabajo

| Objetivo | Requisitos | Resultado |
|---|---|---|
| Jugar individualmente | Navegador y [index.html](../index.html) | Archivo autónomo |
| Editar JSON de configuración, JS, TypeScript, HTML, CSS o probar | Node.js y npm, probado con Node 24 | Compilación desde los recursos guardados en Git |
| Editar planos C# o arte | Lo anterior más Windows y SDK .NET 10 | Recursos portátiles regenerados |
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

## Qué se publica

```mermaid
flowchart TD
    A["Fuentes en Git y recursos exportados"] --> B["npm run build"]
    B --> C["index.html autónomo en raíz"]
    A --> D["Push a main"]
    D --> E["Vercel ejecuta npm run build:vercel"]
    E --> F{"¿Pasa npm test?"}
    F -->|No| X["Falla la compilación"]
    F -->|Sí| G["compilar.mjs --web"]
    G --> H["publicacion/web/index.html"]
    G --> I["assets con huella, icono y manifiesto"]
    H --> J["pedottes.vercel.app"]
    I --> J
    D --> K["api/records.js"]
    K --> J
```

[package.json](../package.json) define los comandos. [vercel.json](../vercel.json) especifica `npm run build:vercel` y `publicacion/web`. La integración con Git y la rama de producción se configuran en el proyecto de Vercel. Mantén la raíz del proyecto en la raíz del repositorio para que estén disponibles scripts, fuentes, recursos y API.

| Propiedad | Local | Vercel |
|---|---|---|
| Entrada | `src/principal.js` y `src/estilos/juego.css` | Las mismas |
| HTML | Script y estilo integrados | Plantilla compactada y enlaces a archivos externos |
| JS y CSS | Empaquetados, legibles | Minificados por esbuild |
| PNG y WAV del juego | URL de datos | Archivos con huella bajo `assets/` |
| Actualización | Abrir la copia regenerada | El HTML apunta a recursos versionados |

[El compilador](../scripts/compilar.mjs) usa los marcadores `<!-- ESTILOS -->` y `<!-- JUEGO -->`. Si se eliminan, se rompe la inserción. La cabecera de `/assets/(.*)` permite caché inmutable durante 31 536 000 s. La compresión de transferencia se comprueba en la respuesta HTTP mediante `Content-Encoding`. Es independiente de la minificación. El icono y el manifiesto están fuera de esa regla.

## Qué cubre cada comprobación

- `npm run format` reescribe las rutas indicadas en [package.json](../package.json) con Prettier. Revisa el diff antes de confirmar.
- `npm test` comprueba los contratos TypeScript, analiza los ciclos y la frontera del motor, ejecuta las regresiones y termina con [la campaña sin pantalla](11-motor.md).
- `node pruebas.cjs` inicia [pruebas.cjs](../pruebas.cjs), compila [regresion.js](../tests/regresion.js) con esbuild y usa DOM, audio y almacenamiento remoto simulados. Incluye salas, impactos, transiciones, rutas, sincronización y contrato de récords.
- `npm run check` verifica formato y ejecuta las pruebas. La compilación de Vercel corre `npm test` antes del empaquetado, sin el paso de formato.
- Una prueba de navegador comprueba otras fronteras. Una partida local correcta no garantiza que el CDN encuentre un WAV ni que dos navegadores puedan negociar WebRTC.

El archivo [tsconfig.json](../tsconfig.json) habilita TypeScript estricto para los archivos TS. esbuild empaqueta tanto JS como TS. El código JavaScript existente se migra por etapas.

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

---

[← Recetas para modificar el juego](08-cambios.md) · [Índice](README.md) · [Cómo escalar →](10-escalabilidad.md)
