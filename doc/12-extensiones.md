# Comandos, estados y extensiones

[← Motor sin pantalla](11-motor.md) · [Índice](README.md) · [Plan de desacoplamiento](../plans/desacoplamiento-del-motor.md)

## Cómo llega un disparo a la simulación

```mermaid
flowchart TD
    A["Teclado, ratón o táctil"] --> B["mandar"]
    B -->|Anfitrión| C["ejecutarComando"]
    B -->|Invitado| D["codificar"] --> E["WebRTC"] --> F["orden y decodificar"]
    F --> C
    G["Bot"] --> C
    H["orientar"] --> I["moverLocal"] --> C
    C --> J{"¿Estado compatible?"}
    J -->|Sí| K["Regla, recarga y colisión"]
    J -->|No| L["Descartar"]
```

El [contrato](../src/motor/comandos.ts) separa las intenciones del formato de red. El [adaptador](../src/entrada/comandos.ts) predice el sonido en el invitado. [La autoridad](../src/juego/ordenes.ts) vuelve a comprobar la recarga y aplica el adelanto por latencia. Las muestras locales de dirección se toman por paso. Los mensajes de movimiento remoto caducan si dejan de renovarse.

| Comando | Representación de red | Restricción principal |
|---|---|---|
| `mover` | `mov: [x, y, distancia]` y `seq` opcional | Activo en juego, puerta o minijuego |
| `disparar` | `tiro: [x, y]` | Activo, dirección no nula y recarga lista. Policía requiere poder |
| `interactuar` | `tocar: true` | Activo o dentro del baño. Hay un límite de frecuencia en recepción |
| `especial` | `especial: true` | La regla comprueba carga, perfil y efecto anterior |
| `responder` | `resultado: entero` | Reto vigente en cofre o cárcel |

## Qué estados se excluyen

[estadoJugador](../src/motor/estados.ts) deriva la situación de cada participante de sus campos replicados. El escudo, el poder y el clima siguen siendo independientes. Un participante activo puede tener un poder y nadar bajo la lluvia al mismo tiempo.

```mermaid
stateDiagram-v2
    [*] --> activo
    activo --> bano: entrar
    bano --> activo: salir
    activo --> cofre: abrir
    activo --> carcel: captura
    cofre --> activo: respuesta, plazo o puerta
    carcel --> activo: respuesta, plazo o puerta
    activo --> caido: impacto sin escudo
    caido --> activo: despertar
    caido --> recuperando: sin vidas y con equipo en pie
    recuperando --> activo: rescate o espera
```

La derrota colectiva y el reintento individual pertenecen al estado de la partida. Las funciones reciben el jugador afectado de forma explícita. Durante un reto, los otros participantes conservan el control.

## Cómo extender una partida

```mermaid
flowchart TD
    N["niveles.json"] --> C["crearCatalogo"]
    H["habilidades.json"] --> C
    D["destinos.json"] --> C
    T["Extensiones de prueba"] -. opcional .-> C
    C --> S["SesionJuego"]
    S --> O["Objetivo, meta y peligros"]
    S --> M["Tema y semilla"]
    S --> P["Botín, recarga y vuelo"]
    M --> G["Plano, viento y clima"]
```

Ejemplo reducido de [la prueba ejecutable](../tests/extensiones.ts), que se ejecuta con `npm run prueba:partida`.

```js
const catalogo = crearCatalogo({
  habilidades: {
    limon: {
      nombre: 'Limón', efecto: 'Doble rebote', color: '#ffff00',
      angulos: [-0.1, 0.1], rebotes: 2, segundosRecarga: 0.8
    }
  },
  destinos: {
    biblioteca: {
      nombre: 'BIBLIOTECA', suelo: '#ffeedd', acento: '#234123',
      piezas: ['libros'], riesgos: ['sismo']
    }
  },
  niveles: [{
    id: 'lectura', generador: 'destino', tema: 'biblioteca',
    objetivo: 'impactos', meta: 1, peligros: ['rastros']
  }]
})
const sesion = new SesionJuego({ catalogo })
iniciar(sesion, catalogo.niveles.length - 1)
```

- **Poderes.** Los ángulos están en radianes. El catálogo permite combinar ángulos, rebotes, duración de vuelo, factor de velocidad, recarga, congelación y área. [Proyectiles](../src/juego/proyectiles.ts) interpreta esas propiedades. Un efecto físico inédito requiere programar su comportamiento y representación.
- **Salas.** `fijo` usa un plano existente de 0 a 4. `destino` reserva un tema. `sorteo` toma uno de los temas restantes sin repetirlo. En competitivo manda el reloj. Para los demás modos se elige `impactos` o `jefes` y una meta. Una sala de jefes requiere `refuerzos` o `pareja`. El campo opcional `intermedio` selecciona pollo, lava o patata en Fiesta.
- **Enemigos.** [Comportamientos](../src/juego/comportamientos.ts) comparte el aviso y lanzamiento entre vecinos y jefes, y la ruta entre mascotas y perseguidores. [Jefes](../src/juego/jefes.ts) decide si el contacto implica captura o daño.
- **Publicación.** Todos los clientes deben compilar los mismos catálogos. La red intercambia identificadores y semillas. Las extensiones de prueba viven en el proceso de Node. Para incorporar una al juego público sigue [las recetas](08-cambios.md) y revisa gráficos, música, ayuda y sincronización.

[Volver al índice](README.md) · [Decisión de infraestructura →](13-infraestructura.md)
