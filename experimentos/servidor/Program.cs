using System.Net;
using System.Net.WebSockets;
using System.Diagnostics;
using System.Threading.Channels;
using System.Text;

if (args.Contains("--ensayo")) { Comparar.Ejecutar(); return; }
var builder = WebApplication.CreateBuilder(Array.Empty<string>());
builder.Logging.ClearProviders();
builder.WebHost.ConfigureKestrel(o => o.Listen(IPAddress.Loopback, 0));
var app = builder.Build();
// Una única región crítica para el laboratorio. Nunca se espera al socket dentro del bloqueo.
var salas = new Dictionary<string, Grupo>();
var reloj = Stopwatch.StartNew();
string host = "";
// Copia servida en memoria. El HTML del juego queda intacto.
var web = File.ReadAllText("../../index.html").Replace("<html lang=\"es\">", "<html lang=\"es\" data-piloto=\"local\">");
int nivel = Array.IndexOf(new[] { "casa", "feria", "parque" }, args.FirstOrDefault());
if (nivel < 0) nivel = 0;
int conexiones = 0;
app.UseWebSockets();
app.Run(async ctx =>
{
    var req = ctx.Request;
    if (req.Host.Value != host || req.Method != "GET")
    {
        ctx.Response.StatusCode = 403;
        return;
    }
    if (req.Path == "/")
    {
        ctx.Response.ContentType = "text/html; charset=utf-8";
        await ctx.Response.WriteAsync(web, ctx.RequestAborted);
        return;
    }
    if (req.Path != "/partida" || !ctx.WebSockets.IsWebSocketRequest || req.Headers.Origin.ToString() != "http://" + host)
    {
        ctx.Response.StatusCode = 403;
        return;
    }
    if (Interlocked.Increment(ref conexiones) > 510)
    {
        Interlocked.Decrement(ref conexiones);
        ctx.Response.StatusCode = 503;
        return;
    }
    try
    {
        using var ws = await ctx.WebSockets.AcceptWebSocketAsync(new WebSocketAcceptContext
        {
            DangerousEnableCompression = true,
            DisableServerContextTakeover = true
        });
        using var fin = CancellationTokenSource.CreateLinkedTokenSource(ctx.RequestAborted);
        fin.CancelAfter(5000);
        var cola = Channel.CreateBounded<byte[]>(new BoundedChannelOptions(16) { SingleReader = true });
        void Enviar(byte[] bytes)
        {
            if (!cola.Writer.TryWrite(bytes))
                fin.Cancel();
        }
        async Task Escribir()
        {
            try
            {
                await foreach (var paquete in cola.Reader.ReadAllAsync(fin.Token))
                {
                    // Alta y sondas son mensajes breves. Solo comprimimos estados grandes.
                    var flags = WebSocketMessageFlags.EndOfMessage;
                    if (paquete.Length < 384)
                        flags |= WebSocketMessageFlags.DisableCompression;
                    await ws.SendAsync(paquete.AsMemory(), WebSocketMessageType.Binary, flags, fin.Token);
                }
            }
            finally { fin.Cancel(); }
        }
        var salida = Escribir();
        var buf = new byte[1024];
        Grupo? g = null;
        int i = -1;
        double ventana = 0;
        int contador = 0;
        try
        {
            while (!fin.IsCancellationRequested)
            {
                int n = 0;
                ValueWebSocketReceiveResult trama;
                do
                {
                    if (n == buf.Length)
                        throw new InvalidDataException();
                    trama = await ws.ReceiveAsync(buf.AsMemory(n), fin.Token);
                    if (trama.MessageType == WebSocketMessageType.Close)
                        return;
                    if (trama.MessageType != WebSocketMessageType.Binary || trama.Count == 0)
                        throw new InvalidDataException();
                    n += trama.Count;
                } while (!trama.EndOfMessage);
                double ahora = reloj.Elapsed.TotalSeconds;
                if (ahora - ventana >= 1)
                {
                    contador = 0;
                    ventana = ahora;
                }
                if (++contador > 150)
                    throw new InvalidDataException();
                var m = Pd1.Leer(buf.AsMemory(0, n));
                lock (salas)
                {
                    if (g == null)
                    {
                        if (m.GetValueOrDefault("alta") is not Mapa alta ||
                            alta.GetValueOrDefault("nombre") is not string nombre || nombre.Length is < 1 or > 16 ||
                            alta.GetValueOrDefault("perfil") is not double perfil || perfil is < 0 or > 3 || !double.IsInteger(perfil))
                            throw new InvalidDataException();
                        string codigo;
                        if (m.GetValueOrDefault("op") is "crear" && salas.Count < 50)
                        {
                            do
                                codigo = Random.Shared.Next(10000, 100000).ToString();
                            while (salas.ContainsKey(codigo));
                            salas[codigo] = g = new Grupo(nivel);
                        }
                        else if (m.GetValueOrDefault("op") is "unir" && m.GetValueOrDefault("codigo") is string id && salas.TryGetValue(id, out g))
                            codigo = id;
                        else
                            throw new InvalidDataException();
                        i = g.Sala.Alta(nombre, (int)perfil);
                        if (i < 0)
                            throw new InvalidDataException();
                        g.Enviar[i] = Enviar;
                        fin.CancelAfter(Timeout.Infinite);
                        Enviar(Pd1.Emitir(new()
                        {
                            ["codigo"] = codigo,
                            ["llave"] = Guid.NewGuid().ToString()
                        }));
                    }
                    else if (m.GetValueOrDefault("op") is "salir")
                        return;
                    else if (m.GetValueOrDefault("ping") is double ping)
                        Enviar(Pd1.Emitir(new()
                        {
                            ["pong"] = ping
                        }));
                    else if (m.GetValueOrDefault("tocar") is not true && m.GetValueOrDefault("especial") is not true)
                        g.Sala.Orden(i, m);
                }
            }
        }
        finally
        {
            if (g != null && i >= 0)
            {
                lock (salas)
                {
                    g.Enviar[i] = null;
                    g.Sala.Baja(i);
                    if (g.Sala.Cantidad == 0)
                        salas.Remove(salas.First(kv => kv.Value == g).Key);
                }
            }
            cola.Writer.TryComplete();
            fin.Cancel();
            await salida;
        }
    }
    catch (Exception e) when (e is WebSocketException or OperationCanceledException or InvalidDataException or DecoderFallbackException or IOException) { }
    finally { Interlocked.Decrement(ref conexiones); }
});
await app.StartAsync();
var url = app.Urls.Single();
host = new Uri(url).Authority;
Console.WriteLine(url);
var medir = args.Contains("--medir");
// Recuperar pequeños retrasos sin entrar en un bucle ilimitado tras una pausa.
var token = app.Lifetime.ApplicationStopping;
var inicio = reloj.Elapsed.TotalMilliseconds;
long ultimo = 0;
using var proceso = Process.GetCurrentProcess();
var informe = inicio + 500;
try
{
    while (!token.IsCancellationRequested)
    {
        var ahora = reloj.Elapsed.TotalMilliseconds;
        if (medir && ahora >= informe)
        {
            proceso.Refresh();
            Console.WriteLine(System.Text.Json.JsonSerializer.Serialize(new
            {
                cpu = proceso.TotalProcessorTime.TotalMilliseconds,
                rss = proceso.WorkingSet64
            }));
            informe = ahora + 500;
        }
        long actual = (long)((ahora - inicio) * 60 / 1000);
        if (actual > ultimo)
        {
            int pasos = (int)Math.Min(6, actual - ultimo);
            ultimo = actual;
            lock (salas)
            {
                foreach (var g in salas.Values)
                    g.Paso(pasos);
            }
        }
        double siguiente = inicio + (ultimo + 1) * 1000d / 60;
        await Task.Delay(Math.Max(1, (int)Math.Ceiling(siguiente - reloj.Elapsed.TotalMilliseconds)), token);
    }
}
catch (OperationCanceledException) when (token.IsCancellationRequested) { }
await app.StopAsync();
await app.DisposeAsync();

sealed class Grupo(int nivel)
{
    public readonly Sala Sala = new(nivel);
    public readonly Action<byte[]>?[] Enviar = new Action<byte[]>?[10];
    int cuadro;
    public void Paso(int pasos)
    {
        int anterior = cuadro / 3;
        for (int i = 0; i < pasos; i++)
            Sala.Avanzar();
        cuadro += pasos;
        // Publicar solo el estado vigente aunque se hayan cruzado varios plazos.
        if (cuadro / 3 != anterior)
            Sala.Publicar((i, bytes) => Enviar[i]!(bytes));
    }
}
