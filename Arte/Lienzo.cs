using System.Drawing.Drawing2D;

namespace Pedottes;

/// <summary>Primitivas vectoriales comunes a los personajes y los fondos.</summary>
/// <remarks>El llamador conserva la propiedad del contexto de dibujo.</remarks>
internal abstract class Lienzo(Graphics grafico)
{
    protected const int Tinta = 0x322442,
        Blanco = 0xfff9e6,
        Sol = 0xffcf38,
        Rojo = 0xf44c49,
        Verde = 0x68bb79;
    protected readonly Graphics g = grafico;

    protected static Color ColorDe(int c) =>
        Color.FromArgb(255, (c >> 16) & 255, (c >> 8) & 255, c & 255);

    protected void Figura(GraphicsPath p, int c, float borde)
    {
        using var b = new SolidBrush(ColorDe(c));
        using var pen = new Pen(ColorDe(Tinta), borde) { LineJoin = LineJoin.Round };
        g.FillPath(b, p);
        if (borde > 0)
            g.DrawPath(pen, p);
    }

    protected void Caja(float x, float y, float w, float h, int c, float r = 8, float borde = 3)
    {
        using var p = new GraphicsPath();
        float d = Math.Min(Math.Min(w, h), 2 * r);
        if (d == 0)
            p.AddRectangle(new RectangleF(x, y, w, h));
        else
        {
            p.AddArc(x, y, d, d, 180, 90);
            p.AddArc(x + w - d, y, d, d, 270, 90);
            p.AddArc(x + w - d, y + h - d, d, d, 0, 90);
            p.AddArc(x, y + h - d, d, d, 90, 90);
            p.CloseFigure();
        }
        Figura(p, c, borde);
    }

    protected void Ovalo(float x, float y, float a, float b, int c, float borde = 0)
    {
        using var p = new GraphicsPath();
        p.AddEllipse(x - a, y - b, 2 * a, 2 * b);
        Figura(p, c, borde);
    }

    protected void Linea(float x, float y, float u, float v, float ancho = 3, int c = Tinta)
    {
        using var p = new Pen(ColorDe(c), ancho)
        {
            StartCap = LineCap.Round,
            EndCap = LineCap.Round,
        };
        g.DrawLine(p, x, y, u, v);
    }

    protected void Texto(string s, float x, float y, float tam, int c, float borde = 0)
    {
        using var p = new GraphicsPath();
        using var f = new FontFamily("Arial Black");
        p.AddString(s, f, 0, tam, PointF.Empty, StringFormat.GenericTypographic);
        var b = p.GetBounds();
        using var m = new Matrix();
        m.Translate(x - b.X - b.Width / 2, y - b.Y - b.Height / 2);
        p.Transform(m);
        if (borde > 0)
            Figura(p, c, borde);
        Figura(p, c, 0);
    }

    protected void Estrella(float x, float y, float r)
    {
        using var p = new GraphicsPath();
        p.AddPolygon(
            Enumerable
                .Range(0, 10)
                .Select(i =>
                {
                    float a = i * MathF.PI / 5,
                        k = i % 2 == 0 ? r : r * .51f;
                    return new PointF(x + k * MathF.Sin(a), y - k * MathF.Cos(a));
                })
                .ToArray()
        );
        Figura(p, Sol, 2.5f);
    }
}
