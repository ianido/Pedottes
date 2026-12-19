namespace Pedottes;

/// <summary>Parámetros serializados con las mismas claves que consume la simulación web.</summary>
internal static class Juego
{
    public const int Paso = 245,
        Caida = 335,
        Premio = 10,
        Duracion = 3,
        Viento = 395;
    public const double Recarga = .34,
        Aviso = 1.4,
        CaidaNino = 1.5;

    // Tiempos en segundos, velocidades en píxeles por segundo.
    public const int SegundosCompetitivo = 90,
        PuntosCorazon = 50,
        DuracionCorazon = 15,
        DuracionPoder = 10,
        Recuperacion = 15;
    public static readonly int[] Metas = [6, 8, 3, 4, 12, 14, 12, 13, 14, 15, 16];
}
