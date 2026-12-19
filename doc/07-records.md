# Datos y récords

[← Multijugador y sincronización](06-red.md) · [Índice](README.md) · [Recetas para modificar el juego →](08-cambios.md)

## Qué sobrevive al cerrar la pestaña

```mermaid
flowchart TD
    P["Partida en memoria"] --> A["Puntos, apodo, perfil y sala"]
    P --> X["Posiciones y peligros · se pierden al salir"]
    A --> M["registrarMarca"]
    M --> L[("localStorage del dispositivo")]
    M -->|Servicio disponible y publicación elegida| V["POST /api/records"]
    V --> R[("Redis por modalidad")]
    R --> G["GET /api/records"]
    G --> T["Tabla remota"]
    L --> U["Tabla local"]
```

| Almacén | Clave | Alcance |
|---|---|---|
| Memoria del navegador | `partida`, `enlace` y colecciones | Sesión activa. Una recarga no restaura la partida |
| Almacenamiento local | `pedottes.auto` | Asistencia de disparo en móvil |
| Almacenamiento local | `pedottes.estrellas` | Saldo de vestuario |
| Almacenamiento local | `pedottes.marcas.v1` | Hasta diez mejores marcas por modalidad y dispositivo |
| Redis opcional | `pedottes:v1:0`, `pedottes:v1:1`, `pedottes:v1:2` | Clasificaciones individual, colaborativa y competitiva |

El almacenamiento local depende del perfil del navegador y del origen. La copia abierta desde archivo y el sitio público pueden tener tablas distintas. Los fallos de almacenamiento se toleran. El código de partida no sirve para recuperar un récord ni acredita identidad.

## Flujo de una marca

[El cliente](../src/interfaz/records.ts) comprueba disponibilidad por HTTPS. Al iniciar toma la elección de publicación. `registrarMarca` se ejecuta en resumen, reintento, victoria o derrota y se intenta también al salir. Requiere jugador con puntos y omite duplicados consecutivos. En individual usa `partida.puntos`. En red usa `partida.heroe.tantos` de cada dispositivo.

```mermaid
sequenceDiagram
    participant C as Navegador
    participant V as API de Vercel
    participant R as Redis
    C->>C: Guardar mejor marca local
    opt Publicación habilitada
        C->>V: POST con apodo y resultado
        V->>V: Validar origen, formato y rangos
        V->>R: Actualización atómica con EVAL
        R-->>V: Resultado o límite
        V-->>C: 204 o error
    end
    C->>V: GET por modalidad
    V->>R: ZREVRANGE de 0 a 4
    V-->>C: Hasta cinco filas o 503
```

## Contrato implementado en [api/records.ts](../api/records.ts)

La función usa la [interfaz web de Vercel](https://vercel.com/docs/functions/runtimes/node-js). Su método `fetch` recibe un `Request` y devuelve un `Response`. Los datos del cuerpo y la respuesta de Redis se validan en ejecución. El máximo de salas sale de [niveles.json](../config/niveles.json). La importación usa `with { type: 'json' }` para que Node 24 pueda cargarla sin empaquetador.

`GET /api/records?modo=1` devuelve una lista de objetos con `apodo`, `pts`, `sala` y `perfil`. Una escritura `POST /api/records` requiere origen HTTPS coincidente, tipo `application/json` y un objeto como este ejemplo ficticio.

```json
{"modo":1,"apodo":"Nube","pts":380,"sala":7,"perfil":2}
```

| Validación | Condición |
|---|---|
| `modo` | 0, 1 o 2 |
| `apodo` | Empieza con letra y admite hasta 16 caracteres según la expresión de la API |
| `pts` | Entero positivo, múltiplo de 10, hasta 1 000 000 |
| `sala` y `perfil` | Enteros de 1 a 11 y de 0 a 4 respectivamente |

Redis conserva hasta 100 miembros por modalidad. Cada miembro es el apodo normalizado a NFC y recortado. `ZADD GT` mantiene el mejor valor codificado mediante `pts × 100 + sala × 5 + perfil`. En el ejemplo se almacena **38037**. A igualdad de puntos se favorece la sala mayor y luego el número de perfil mayor. Dos personas con el mismo apodo comparten entrada. Cambiar el número de perfiles exige revisar la codificación y los datos anteriores.

| HTTP | Interpretación |
|---|---|
| 200 / 204 | Lectura correcta con caché compartida de 15 s / escritura aceptada, incluso si no mejora |
| 400 / 403 / 405 | Datos inválidos / origen o tipo incorrectos / método no admitido |
| 429 | Se excedieron 120 intentos de escritura en una ventana de 60 s sobre la clave compartida `pedottes:limite` |
| 503 | Faltan credenciales o falló Redis. El juego sigue con marcas locales |

## Prueba sin escrituras públicas

Ejecuta `node pruebas.mts`. [La prueba de la API](../tests/records.ts) crea solicitudes en memoria, examina los comandos enviados a un doble de Redis y verifica la codificación y la lectura. También simula credenciales ausentes, peticiones mal formadas, origen incorrecto, límite de escritura y respuestas incompletas. En producción basta con consultar `GET /api/records?modo=0` para verificar la disponibilidad sin registrar nombres.

## Configuración y límites

Configura en el entorno del servidor el par `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` o los equivalentes `KV_REST_API_URL` y `KV_REST_API_TOKEN`. No incluyas credenciales en las fuentes del cliente, capturas, JSON ni pruebas. Tras cambiar variables, despliega de nuevo y prueba la lectura en el entorno correspondiente.

El contrato describe el código, no certifica que producción tenga Redis configurado. La API comprueba la forma de la marca, pero confía en puntos enviados por el cliente. Para clasificaciones verificadas se necesitaría una autoridad de partida independiente. En un juego familiar conviene usar apodos sin información personal.

---

[← Multijugador y sincronización](06-red.md) · [Índice](README.md) · [Recetas para modificar el juego →](08-cambios.md)
