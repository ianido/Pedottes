using Pedottes;

// Ejecución desde Visual Studio: regenera los recursos de Windows antes de empaquetar la web.
var generador = new GeneradorRecursos("recursos");
generador.Exportar();
if (args.Contains("--solo-recursos"))
    return;
using var compilacion = System.Diagnostics.Process.Start(
    new System.Diagnostics.ProcessStartInfo("node", "scripts/compilar.mjs")
    {
        UseShellExecute = false,
    }
);
if (compilacion == null)
    throw new InvalidOperationException(
        "No se encontró Node.js. Ejecuta npm ci antes de compilar."
    );
compilacion.WaitForExit();
Environment.ExitCode = compilacion.ExitCode;
