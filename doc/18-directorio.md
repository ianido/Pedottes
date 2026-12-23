# Directorio y administración · 3.4.1 y 3.4.2

En [Pedottes](https://pedottes.vercel.app/) elige **Multijugador → Crear partida** o **Unirse**. La conexión automática compara tiempo de respuesta desde el navegador, ocupación, CPU y frecuencia de simulación. Intenta hasta tres nodos. Cada servidor tiene un primer dígito propio del 1 al 9 y asigna las otras cuatro cifras al azar. Para entrar por código basta con escribir las cinco cifras mientras la sala esté en espera. No publiques el código, cualquiera que lo conozca podría entrar. Al retirar a un participante se invalida la invitación anterior y se exige el enlace renovado. La espera del directorio vence a los 15 minutos.

En **Opciones avanzadas** puedes elegir un servidor para crear la partida, usar WebRTC clásico de cuatro plazas o [conectar tu propio Render con clave](17-piloto-internet.md). Todos deben usar el mismo modo. Los enlaces y QR abren directamente el juego del servidor. Al elegir personaje aparece un apodo combinando palabras. Pulsa el dado para cambiarlo o escribe uno propio.

## Preparar la instalación una vez

1. En [Vercel](https://vercel.com/dashboard) conecta la integración de Supabase al proyecto `pedottes` en Production. Confirma que aparece `POSTGRES_URL` en **Settings → Environment Variables**. Se admite también `DATABASE_URL`. Usa la URL del pool de transacciones de PostgreSQL, sin exponerla al navegador. No hace falta copiar la contraseña ni claves de Supabase a Render. [Variables sincronizadas](https://supabase.com/docs/guides/integrations/vercel-marketplace).
2. En [Google Cloud](https://console.cloud.google.com/auth/clients) configura Google Auth Platform, audiencia externa y un cliente OAuth de tipo aplicación web. Si el modo sigue siendo de prueba, agrega la cuenta de Google autorizada a los usuarios de prueba. Usa `openid email profile`. En [Microsoft Entra](https://entra.microsoft.com/) registra una aplicación para cuentas de cualquier organización y cuentas personales Microsoft. Agrega plataforma **Web**, permiso delegado Microsoft Graph `User.Read` y un secreto de cliente. Guarda su **valor**, no el identificador del secreto. [Google](https://developers.google.com/identity/openid-connect/openid-connect) y [Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow).
3. En ambos clientes registra exactamente esta URL de redirección, sin barra final, para el dominio de producción.

```text
https://pedottes.vercel.app/api/admin
```

4. Agrega a **Vercel → pedottes → Settings → Environment Variables → Production** las variables `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` y `PEDOTTES_CIFRADO`. La última es una clave independiente de 32 bytes aleatorios en 64 caracteres hexadecimales. Genera una sola vez en PowerShell 7 con Node instalado y pega en el campo privado. El comando copia al portapapeles sin mostrarla.

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
```

Guárdala en un gestor de secretos. Si la cambias deberás volver a introducir las claves de los nodos. Mantén las credenciales de producción fuera de Preview y del repositorio. [Despliega de nuevo](https://vercel.com/docs/environment-variables) para aplicar cambios. La conexión a Supabase incluye su certificado raíz público y valida el nombre del servidor. Si un proveedor necesita una autoridad certificadora privada se admite `PEDOTTES_CA` en PEM para validar TLS.

5. En [Render](https://dashboard.render.com/) abre el servicio existente y selecciona **Manual Deploy → Deploy latest commit** de `main` cuando no haya partidas en curso. Conserva `PILOTO_CLAVE`, el inicio `npm run piloto:internet` y el resto de [la configuración](../render.yaml). Verifica [/pulso](https://pedottes-piloto.onrender.com/pulso). Debe devolver JSON.
6. Entra en [/admin](https://pedottes.vercel.app/admin). El número 1 y el host `pedottes-piloto.onrender.com` están sugeridos. Elige región, deja una sala inicialmente, introduce `PILOTO_CLAVE` y guarda. Un nodo dormido puede tardar en despertar. Espera un minuto y reintenta si falla la verificación. Para registrar otros nodos elige **Nuevo**, asigna un número libre y usa su propia clave. Cada nodo requiere un servicio real. El formulario registra instancias existentes.
7. En [el directorio](https://pedottes.vercel.app/api/directorio), una respuesta `[]` significa que PostgreSQL respondió y aún no hay servidores activos. Tras el alta verás el nombre y host públicos. Si falla con `falta_conexion` revisa Production y redespliega. Si devuelve `certificado_postgres` revisa [el certificado de Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement). Ante `permisos_esquema` revisa los permisos de creación. Para `directorio_no_disponible` revisa la conexión del pool y los registros de la función.

## Qué queda guardado

Vercel ejecuta las funciones de `api/`. Solo estas leen PostgreSQL por TLS mediante `pg`. La primera consulta inicializa el esquema privado `pedottes` y las tablas `admins`, `sesiones`, `nodos` e `intentos`. No añadas ese esquema a las tablas expuestas por la API de Supabase. Para revisar la instalación en el editor SQL de Supabase sin mostrar credenciales, ejecuta

```sql
select table_name from information_schema.tables where table_schema = 'pedottes';
select proveedor, activo, identidad is not null as vinculado from pedottes.admins;
select id, nombre, estado, limite from pedottes.nodos;
```

El acceso usa código OAuth, PKCE y validación de identidad en el servidor. Solo se admiten las dos cuentas preautorizadas, guardadas como huellas por proveedor. Google exige correo verificado. Entra usa `common` para iniciar sesión. Para la cuenta Hotmail aprobada se exige el emisor personal y su correo principal de Graph. Una cuenta de otro tenant con la misma dirección declarada no recibe permisos. La primera entrada vincula el identificador estable. Si Hotmail es un alias y Graph devuelve otra dirección, se deniega el acceso. No desactives esa comprobación. El panel comprueba permisos en cada operación, caduca a los 30 minutos y permite cerrar sesión. Para revocar una cuenta cambia `activo` a `false` en `pedottes.admins`.

Las claves de Render se cifran con AES-256-GCM. Vercel firma solicitudes al nodo y el jugador recibe solo un pase aleatorio de un uso válido 25 segundos. El panel consulta el estado cada 15 segundos mientras está visible. El ping del panel mide el trayecto desde Vercel. F3 mide el de cada jugador. Los Hz indican los ciclos del motor, distintos de las 20 actualizaciones de red por segundo.

El límite de una a cinco salas se aplica a nuevas reservas del directorio. **Mantenimiento** deja unirse a las existentes. **Fuera del directorio** oculta y deja de sondear el nodo. Ninguno detiene el servicio ni revoca enlaces directos. El servidor conserva en memoria las partidas, incluidas posiciones y disparos. Reiniciar Render termina las partidas. Los récords siguen en Upstash Redis.
