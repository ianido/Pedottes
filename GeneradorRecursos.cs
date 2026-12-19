using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Text.Json;

namespace Pedottes;

/// <summary>Exporta datos y gráficos en formatos portables. Vercel usa estos archivos sin ejecutar GDI+.</summary>
internal sealed class GeneradorRecursos(string carpeta)
{
    public void Exportar()
    {
        Directory.CreateDirectory(carpeta);
        ExportarConfiguracion();
        ExportarFondo("casa", arte => arte.Casa());
        ExportarFondo("arcade", arte => arte.Arcade());
        ExportarFondo("taller", arte => arte.Taller());
        for (int tipo = -1; tipo <= 5; tipo++)
        {
            ExportarFigura(tipo, "izquierda", -1);
            ExportarFigura(tipo, "derecha", 1);
            ExportarFigura(tipo, "suelo", 0, true);
        }
        Guardar("pedottes.png", 512, 512, g =>
        {
            g.Clear(Color.FromArgb(0x79, 0xde, 0xfa));
            g.TranslateTransform(256, 483);
            g.ScaleTransform(3.55f, 3.55f);
            new Personajes(g).Dibujar(-1, 0, false);
        });
    }

    private void ExportarConfiguracion()
    {
        var datos = new
        {
            Juego.Paso,
            Juego.Caida,
            Juego.Recarga,
            Juego.Duracion,
            Juego.Premio,
            Juego.Viento,
            Juego.Metas,
            Juego.SegundosCompetitivo,
            Juego.PuntosCorazon,
            Juego.DuracionCorazon,
            Juego.DuracionPoder,
            Juego.Recuperacion,
            Juego.Aviso,
            Juego.CaidaNino,
            muebles = Planos.Muebles,
            inicio = Planos.Vecinos,
            Planos.Taller,
            Planos.Artesanos,
            Planos.Sitios,
            Planos.Arcade,
            Planos.Invitados,
        };
        File.WriteAllText(
            Path.Combine(carpeta, "juego.json"),
            JsonSerializer.Serialize(datos, new JsonSerializerOptions { WriteIndented = true })
                + "\n"
        );
    }

    private void ExportarFondo(string nombre, Action<Escenarios> pintar) =>
        Guardar(Path.Combine(carpeta, nombre + ".png"), 1000, 1000, g => pintar(new Escenarios(g)));

    private void ExportarFigura(int tipo, string pose, int paso, bool dormido = false)
    {
        Guardar(Path.Combine(carpeta, $"figura-{tipo + 1}-{pose}.png"), 220, 280, g =>
        {
            g.ScaleTransform(2, 2);
            g.TranslateTransform(55, 138);
            new Personajes(g).Dibujar(tipo, paso, dormido);
        });
    }

    private static void Guardar(string ruta, int ancho, int alto, Action<Graphics> pintar)
    {
        using var imagen = new Bitmap(ancho, alto);
        using var grafico = Graphics.FromImage(imagen);
        grafico.SmoothingMode = SmoothingMode.AntiAlias;
        pintar(grafico);
        imagen.Save(ruta, ImageFormat.Png);
    }
}
