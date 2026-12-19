namespace Pedottes;

// Coordenadas en el tablero de 1560 x 1000. Cada rectángulo es un obstáculo.
static class Juego
{
    public const int Paso=245, Caida=335, Premio=10, Duracion=3, Viento=395;
    public const double Recarga=.34, Aviso=1.4, CaidaNino=1.5;
    public static readonly int[][] Muebles=[
        [487,110,26,130],[487,395,26,190],[487,746,26,154],
        [30,487,134,26],[335,487,330,26],[836,487,134,26],
        [83,186,250,91],[725,138,210,76],[770,290,120,80],
        [70,575,157,226],[692,795,232,77],
        [399,152,55,55],[87,359,55,55],[893,402,55,55],
        [394,807,55,55],[538,544,55,55],[895,560,55,55]
    ];
    public static readonly int[][] Vecinos=[
        [248,318],[670,226],[344,751],[600,840],[792,632],[583,370]
    ];

    public static readonly int[][] Arcade=[
        [90,159,94,111],[187,159,94,111],[284,159,94,111],
        [639,182,237,94],[790,398,118,255],
        [103,477,151,82],[254,477,65,192],[406,594,251,135],
        [88,783,209,66],[696,782,194,70]
    ];
    public static readonly int[][] Invitados=[
        [177,389],[545,204],[693,480],[384,818],[166,670],[524,507]
    ];
    public static readonly int[][] Taller=[
        [740,110,230,200],[103,180,201,83],
        [463,154,77,130],[180,385,77,205],[403,542,210,85],
        [760,454,139,102],[770,672,78,148],[220,716,136,92]
    ];
    public static readonly int[][] Artesanos=[
        [353,313],[643,184],[624,723],[116,632],[462,709],[685,420]
    ];
    // Anclajes comprobados por sala. El tercer valor indica el sentido del aire.
    public static readonly int[][][] Sitios=[
        [[411,334,1],[346,653,1],[680,688,1],[668,324,-1],[1080,400,1]],
        [[262,375,1],[383,385,1],[610,460,-1],[565,339,1],[1100,400,1]],
        [[393,414,1],[640,333,-1],[624,810,-1],[135,340,1],[1100,400,1]],
        [[320,390,1],[820,700,1],[1150,430,-1]],
        [[175,475,1],[772,335,1],[1280,740,-1],[790,680,-1]],
        [[245,458,1],[535,230,1],[1170,535,-1],[994,805,-1]]
    ];
    public const int SegundosCompetitivo=90, PuntosCorazon=50, DuracionCorazon=15, DuracionPoder=10, Recuperacion=15;
    public static readonly int[] Metas=[6,8,3,4,12,14];
}
