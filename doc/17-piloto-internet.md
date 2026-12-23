# Prueba privada con diez computadoras

[Índice](README.md) · [Prueba local](16-piloto.md) · [Plantilla](../render.yaml)

Todos abren la misma dirección HTTPS de Render. El servicio sirve el juego y simula la partida. Cada navegador mantiene un [WebSocket seguro](https://render.com/docs/websocket) con ese servicio. Basta una instancia y las salas viven en memoria. La versión de Vercel conserva sus propias salas WebRTC de cuatro.

## Preparar una prueba sin cargos

1. En el [panel de Render](https://dashboard.render.com/) elige un espacio Hobby sin método de pago. Comprueba el consumo disponible en *Billing*. Si la cuenta exige aceptar un cobro, detente.
2. Usa **New → Blueprint** y conecta únicamente el repositorio `ianido/Pedottes`. Selecciona `main` y el archivo `render.yaml` de la raíz. [Guía de Blueprints](https://render.com/docs/infrastructure-as-code).
3. Revisa que aparezca un único servicio web **Free** de $0, sin base de datos ni discos. Si el nombre está ocupado elige otro nombre único. Selecciona una región cercana al grupo si está disponible. Pulsa **Deploy Blueprint**. Espera hasta que indique *Live*.
4. En el servicio abre **Environment** y copia el valor generado de `PILOTO_CLAVE`. Compártelo en privado con los participantes junto a la dirección HTTPS que Render asignó al servicio. Evita incluir la clave en la URL, en Git o en capturas. [Variables generadas](https://render.com/docs/blueprint-spec).
5. Cada persona abre esa dirección, escribe la clave y elige un apodo. Una elige **Multijugador → Crear partida**. Las otras nueve usan **Unirse** con las cinco cifras. La clave abre el sitio y el código identifica la sala.
6. Pulsen **F3** y comprueben que muestra **PD1**. Prueben durante 15 minutos. Anoten FPS, tiempo p95 entre cuadros, ping y tráfico en la casa, la feria y el parque. Para el objetivo de 40 FPS, comprueben en cuántos equipos el p95 supera los 25 ms. Pidan a alguien que corte brevemente la red y vuelva sin recargar.
7. Revisen el consumo tras la partida y suspendan el servicio si terminó la prueba. Para una próxima versión usen **Manual Deploy → Deploy latest commit** fuera de la partida. La plantilla desactiva los despliegues automáticos del servidor para evitar cortes.

El [servicio gratuito](https://render.com/docs/free) puede dormir tras 15 minutos sin tráfico entrante y tardar alrededor de un minuto en despertar. Hay 750 horas gratuitas compartidas por espacio al mes. Un reinicio borra las salas y vuelve a pedir la clave. Para cambiarla, sustituye la variable por un secreto aleatorio de 24 a 128 caracteres y reinicia fuera de la prueba. Los récords del piloto privado se quedan en el navegador.

El [tráfico saliente incluido en Hobby](https://render.com/docs/outbound-bandwidth) es de 5 GB al mes para todo el espacio. Sin método de pago, agotar la cuota de tráfico puede suspender los servicios gratuitos. Con método de pago se puede cobrar el exceso. Comprueba los límites antes de cada prueba. El acceso compartido está pensado para un grupo de confianza.

## Qué se transmite

Desde la versión 3.3.0, el [cliente](../src/red/piloto.ts), los [bots](../scripts/feria.ts) y el [servidor](../scripts/servidor.ts) usan [PD1](../src/red/binario.ts) en los dos sentidos. El jugador manda órdenes. El servidor calcula posiciones, impactos y puntuaciones, publica diferencias hasta 20 veces por segundo y renueva periódicamente la instantánea completa. Se mantienen la predicción, interpolación y compensación existentes.

Cada mensaje comienza con `0xd1`. Un diccionario convierte campos y valores frecuentes en un byte. Los enteros usan representación corta o de longitud variable. Las milésimas se codifican como enteros solo si se recupera el valor exacto. Los demás números usan 64 bits y los textos libres usan UTF-8. Cambiar los índices del diccionario exige otra versión. Se rechazan mensajes incompatibles y comandos de más de 1024 bytes. Tras actualizar el servidor hay que recargar las pestañas antiguas.

## Medida reproducible

A partir de la versión 3.3.1, F3 y `medir:trafico` contabilizan los bytes PD1 antes de la compresión WebSocket. Para observar los bytes reales recibidos por los sockets y la regularidad del envío, usa [la prueba de cadencia](18-cadencia.md).

Ejecuta `npm run medir:trafico` con Node 24 tras `npm ci`. La [prueba](../tests/trafico.ts) codifica cada mensaje en ambos formatos y comprueba que la reconstrucción coincide. Diez jugadores simulados por escenario durante 90 segundos. Suma de los diez canales en kB/s decimales.

| Dirección | JSON | PD1 | Ahorro |
| --- | ---: | ---: | ---: |
| Servidor a jugadores, casa | 380,82 | 119,02 | 68,7 % |
| Servidor a jugadores, feria | 433,48 | 136,27 | 68,6 % |
| Servidor a jugadores, parque | 624,08 | 188,24 | 69,8 % |
| Jugadores al servidor, cada escenario | 19,61 | 9,78 | 50,1 % |

Quince minutos de juego con esos ritmos representan entre 107 y 170 MB de salida para la sala, más la carga de la página (unos 27 MB para diez descargas sin compresión), cabeceras y transporte. Esta comparación mide los datos del juego. El ping real y los FPS dependen de la red, de la región elegida y de los equipos.

Para comprobar la compatibilidad y el acceso usa `npm run prueba:red` y `npm run prueba:piloto`. La prueba privada simula el proxy de Render en local. La verificación de extremo a extremo con HTTPS y diez equipos distintos se hace tras publicar el servicio.
