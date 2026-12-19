# Recetas para modificar el juego

[← Datos y récords](07-records.md) · [Índice](README.md) · [Pruebas y despliegue →](09-despliegue.md)

Estas son **recetas para cambios futuros**. Los ejemplos de sala, poder y campo de red no existen en 2.5.0. Empieza con [la preparación del entorno](09-despliegue.md) y termina con la matriz de pruebas de ese capítulo.

```mermaid
flowchart TD
    A{"¿Qué cambia?"} -->|Aspecto| B["Vista, DOM o CSS"]
    A -->|Regla común| C["Anfitrión y simulación"]
    A -->|Parámetro C#| D["Regenerar recursos"]
    C --> E{"¿Lo ve el invitado?"}
    E -->|Sí| F["Foto, recepción y transición"]
    E -->|No| G["Prueba individual"]
    F --> H["Prueba con dos navegadores"]
    B --> H
    D --> G
```

## 1 · Añadir una duodécima sala

Ejemplo: un jardín exterior sin lago. Hay dos decisiones independientes. Añadir un tema lo incorpora al sorteo. Añadir un objetivo extiende la duración de la campaña.

1. En [escenarios.js](../src/mundo/escenarios.js) añade una entrada a `destinos` siguiendo `plaza`. Define nombre, colores, `aire: true`, piezas, carga y riesgos compatibles. Puedes reutilizar `banco`, `farol` y `caja` para empezar.
2. En [Juego.cs](../Juego.cs) agrega una meta al final de `Metas` y regenera. `ultimaSala` se deriva de la longitud. Con seis temas aleatorios después del parque, el jardín puede aparecer **en cualquier puesto del 7 al 12**. Para que sea el último fijo, exclúyelo del sorteo y asígnalo explícitamente en `prepararMundo`.
3. Si añades piezas, implementa su dibujo en [entorno.js](../src/vista/entorno.js) y respeta el rectángulo usado por [ventiladores.js](../src/mundo/ventiladores.js). Mantén libre la ruta entre aparición, cofre y salida.
4. Actualiza el límite de sala en [la API](../api/records.js), la victoria en [resumen.js](../src/juego/resumen.js), la [portada](../src/interfaz/menu.js), la [ayuda](../plantilla.html), pruebas y documentación. Comprueba la fórmula de desempate antes de ampliar más la campaña.
5. Verifica con varias semillas que no haya ventiladores exteriores, que el mismo plano se recupere al reintentar y que un invitado recién llegado vea los mismos obstáculos.

**Aceptación:** la sala 11 abre la puerta, la 12 termina la partida y el contrato de récords acepta 12 y rechaza 13. Prueba el contrato con almacenamiento simulado.

## 2 · Agregar un superpoder

Ejemplo: una fruta que alarga la vida de la nube.

```mermaid
flowchart TD
    B["Jefe con autor"] --> C["soltarComida y recogerComida"]
    C --> P["jugador.poder"]
    R["Cofre resuelto"] --> P
    P --> L["lanzar copia el tipo en la nube"]
    L --> D["desplazar y consumirNube"]
    P --> V["Indicador y dibujo local"]
```

- Registra nombre, efecto y color en `comidas` de [botines.js](../src/juego/botines.js). `menu` se deriva de las claves. Revisa el sorteo del cofre en [retos.js](../src/juego/retos.js).
- En [proyectiles.js](../src/juego/proyectiles.js), ajusta `nube.vida` al lanzar. La duración del poder en el jugador y la vida de una nube ya lanzada son tiempos distintos.
- Añade el símbolo a [objetos.js](../src/vista/objetos.js) y, si cambia la forma, a [escena.js](../src/vista/escena.js). Actualiza la ayuda. Añade una [notificación de sesión](11-motor.md) para efectos locales y revisa la réplica del invitado para emitir el sonido en ambos extremos.
- Prueba dos jugadores que cruzan el botín en el mismo paso, expiración después de 10 s, tiro justo antes de expirar, choque con sofá y aparición tras cambiar de sala. Confirma que solo se adjudica una vez.

## 3 · Sincronizar un nuevo efecto temporal

Ejemplo: `escudoEspecialHasta` guarda el instante de finalización en el reloj de partida.

| Paso | Punto de edición | Comprobación |
|---|---|---|
| Definir | [estado](../src/base/estado.js) o entidad de [equipo](../src/juego/equipo.js) | Elegir si corresponde al mundo o a un jugador |
| Inicializar | [salas](../src/juego/salas.js) y [altas](../src/red/conexion.js) | Valor inicial también para quien entra tarde |
| Resolver | [simulación](../src/juego/simulacion.js) | Solo el anfitrión concede el efecto y decide si bloquea un impacto |
| Transmitir | [mensajes](../src/red/mensajes.js) | Los campos serializables de jugador ya viajan salvo exclusión en `omitir`. Los globales requieren entrada en `foto` |
| Aplicar | [invitado](../src/red/invitado.js) | Restaurar globales en `aplicarInstantanea`. Probar transición entre activo y ausente |
| Mostrar | [actores](../src/vista/actores.js) | Calcular duración restante con `partida.tiempo` y dibujar sin modificar la física |

Usa un cero explícito para desactivar el efecto. Un campo ausente puede dejar un valor anterior en un objeto actualizado mediante `Object.assign`. Prueba foto inicial, diferencia, nueva foto completa y cambio de sala. No envíes `performance.now()` como instante común entre máquinas. Si el contrato es incompatible, revisa [el prefijo de conexión](../src/red/conexion.js) para separar versiones.

## 4 · Cambiar la interfaz móvil o un control

1. Para un dato informativo empieza por [MarcadorMovil](../src/interfaz/marcador-movil.js) y [movil.css](../src/estilos/movil.css). Reutiliza el DOM y modifica texto solo si cambia. Si es una acción, añade su control en [plantilla.html](../plantilla.html).
2. En [tactil.js](../src/entrada/tactil.js) respeta el dedo asignado a cada mando. Comparte la acción con [escritorio.js](../src/entrada/escritorio.js). Limpia el estado al cancelar, perder foco o abrir un diálogo.
3. Si altera el mundo, valida la orden en [ordenes.js](../src/juego/ordenes.js). Mantén volumen, pantalla completa y apuntado asistido en el dispositivo.
4. Prueba 667 × 375 y 844 × 390 en horizontal, giro, dos dedos simultáneos, doble toque rápido, cambio de pestaña y salida. Comprueba también un escritorio con ratón y un dispositivo real para audio y barras de Safari.

## 5 · Mover un mueble

Para el sofá de la primera sala localiza el rectángulo en [Planos.cs](../Planos.cs) y su dibujo en [Escenarios.cs](../Arte/Escenarios.cs). Tras regenerar, revisa la reducción de los sólidos en `colocar`. Comprueba por los cuatro lados que un personaje no pueda atravesarlo y que bloquee el tiro directo. Verifica que las rutas de mascotas, la salida y los lugares de aparición sigan disponibles.

---

[← Datos y récords](07-records.md) · [Índice](README.md) · [Pruebas y despliegue →](09-despliegue.md)
