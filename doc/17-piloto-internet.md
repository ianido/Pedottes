# Prueba privada con diez computadoras

[Índice](README.md) · [Prueba local](16-piloto.md) · [Plantilla](../render.yaml)

Desde la versión 3.4.2 se recomienda el [directorio automático](18-directorio.md). Para una sala privada con clave, el organizador puede usar [la web de Vercel](https://pedottes.vercel.app/) o abrir la URL de Render. La partida se ejecuta en Node. El enlace y el QR llevan a cada invitado directamente al juego de Render. El modo clásico de cuatro personas en Vercel sigue usando WebRTC por separado.

## Configurar Render

1. En [Render](https://dashboard.render.com/) revisa las cuotas en *Billing*. Si ya existe el servicio, entra en él y usa **Manual Deploy → Deploy latest commit** de `main` cuando nadie esté jugando. No crees un segundo servicio.
2. Para crearlo por primera vez elige **New → Blueprint** y conecta `ianido/Pedottes`. Selecciona `main`, ponle un nombre al Blueprint y usa `render.yaml` de la raíz. [Guía de Blueprints](https://render.com/docs/infrastructure-as-code).
3. Revisa que aparezca un solo servicio web **Free** de $0, sin base de datos ni disco. Si se propone un cargo, detente. Elige **Deploy Blueprint** y espera a *Live*. La plantilla prepara Node 24, instala las dependencias y ejecuta `npm run piloto:internet`. Los despliegues del código del servidor son manuales para evitar cortar partidas.
4. Copia la dirección HTTPS que termina en `.onrender.com`. Añade `/salud` a la dirección en otra pestaña y verifica que responde `OK`. En **Environment** del servicio consulta la [variable generada](https://render.com/docs/blueprint-spec) `PILOTO_CLAVE`. Es privada del organizador. Nunca la publiques en el repositorio, la incluyas en enlaces o la compartas con los jugadores.

## Invitar al grupo

1. En [Pedottes](https://pedottes.vercel.app/) abre **Multijugador → Opciones avanzadas de conexión → Render privado**. Escribe únicamente la URL de tu propio servicio y su clave. Alternativamente, abre la raíz de tu servicio de Render e introduce la clave allí. En ambos casos elige **Crear partida**, las reglas, el personaje y las preguntas.
2. La sala admite de 2 a 10 personas, incluido el organizador. Ajusta el cupo con **−** y **+**. Usa **Copiar enlace** o muestra el QR solo al grupo de confianza. Cada invitado abre el enlace, elige apodo y personaje y pulsa **¡Listo!**. Solo cabe un policía. El número de cinco cifras sirve para personas que ya tienen acceso al servidor.
3. El organizador pulsa **¡Empezar!** cuando todos estén listos. El reloj permanece detenido hasta ese momento. Al iniciar se cierra la entrada a nuevos jugadores, aunque haya plazas libres. Se permite recuperar una conexión interrumpida sin recargar la página.
4. Para retirar a un jugador usa **×** en su ficha o **Esc → Administrar jugadores** durante la partida. Al expulsarlo se renueva la invitación. Quienes ya están dentro conservan su plaza. Al salir el organizador toma el relevo el siguiente jugador. Una desconexión imprevista reserva la plaza unos 15 segundos antes de liberar el puesto.
5. Las invitaciones llevan un pase aleatorio para una sola sala en el fragmento del enlace. El navegador genera el QR localmente. La conexión usa [WebSocket seguro](https://render.com/docs/websocket) y la clave se envía al servidor indicado únicamente en el alta del organizador desde Vercel. Para acceso desde otro dominio se debe adaptar la lista de orígenes permitidos en el cliente y el servidor.

## Validar los diez equipos

Pulsa **F3** en el equipo organizador. Se muestran los FPS, el ping y el porcentaje de muestras de cada jugador con al menos 40 FPS. Las muestras se toman aproximadamente cada segundo con la pestaña visible. Una raya indica que aún faltan datos recientes. Se conservan en memoria durante la sala. Cada equipo también puede consultar su p95 entre cuadros y tráfico PD1 local.

Primero prueba quince minutos en la casa, la feria y el parque. Después juega una hora con los diez equipos activos, apunta los resultados por jugador y verifica que cada uno llegue al 95 % de muestras a 40 FPS o más. Prueba un corte de red breve sin recargar y una salida del organizador. Anota los bloqueos por separado. Los ensayos locales no verifican el rendimiento de Render ni de redes externas.

## Límites del piloto

El [servicio gratuito](https://render.com/docs/free) puede dormir tras 15 minutos sin tráfico entrante y tardar alrededor de un minuto en despertar. Hay 750 horas gratuitas compartidas por espacio al mes. Un reinicio borra las salas y vuelve a pedir la clave. Para cambiarla, sustituye la variable por un secreto aleatorio de 24 a 128 caracteres y reinicia fuera de la prueba. Los récords del piloto privado se quedan en el navegador.

La [cuota de tráfico](https://render.com/docs/free) se comparte con los demás servicios del espacio. Sin método de pago, agotar la cuota de tráfico puede suspender los servicios gratuitos. Con método de pago se puede cobrar el exceso. Comprueba los límites antes de cada prueba. El acceso compartido está pensado para un grupo de confianza.

## Comprobaciones de la versión 3.4

`npm run prueba:piloto` usa puertos temporales locales para validar las reglas de acceso, cupos, espera sin simulación, permisos, relevo, reconexión, caducidad de la invitación, diez altas, inicio, expulsión y diagnósticos. Una prueba adicional con el paquete web, diez sesiones aisladas de Chrome sin interfaz y un proxy local comprobó el QR y el acceso por invitación. Durante un minuto en la casa competitiva con disparos, las 590 muestras recibidas alcanzaron al menos 40 FPS. Todos los procesos se ejecutaron en la misma computadora. Falta la medición de una hora en diez equipos por Internet.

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
