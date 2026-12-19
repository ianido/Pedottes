using System.Drawing.Drawing2D;

namespace Pedottes;

/// <summary>El origen está en los pies. El tipo −1 es el protagonista y los demás índices corresponden a los vecinos.</summary>
internal sealed class Personajes(Graphics grafico) : Lienzo(grafico)
{
    public void Dibujar(int tipo, int paso, bool dormido)
    {
        bool animal = tipo >= 3,
            nino = tipo == -1;
        int piel = tipo switch
        {
            1 => 0xb96946,
            3 => 0xff983b,
            4 => 0xca8855,
            5 => Blanco,
            _ => 0xffbc83,
        };
        int ropa = tipo switch
        {
            0 => 0x32b8b6,
            1 => 0xf06596,
            2 => 0x8779f5,
            _ => Sol,
        };
        int pelo = tipo switch
        {
            1 => Tinta,
            2 => 0xddd8e9,
            _ => 0x753d32,
        };
        if (animal)
        {
            Linea(-21, -22, -40, -39, 12);
            Linea(-21, -22, -40, -39, 6, piel);
        }
        else
        {
            Ovalo(0, -78, 36, 35, pelo, 4);
            if (tipo == 2)
                Ovalo(-18, -106, 15, 14, pelo, 3);
            if (tipo == 1)
                foreach (int i in new[] { -1, 1 })
                    Ovalo(i * 29, -88, 16, 19, pelo, 3);
        }
        for (int i = -1; i <= 1; i += 2)
        {
            int x = i * (12 + paso * 5);
            Linea(i * 11, -22, x, -7, 13);
            Caja(
                x - 7,
                -11,
                18,
                10,
                animal ? piel
                    : nino ? Rojo
                    : Blanco,
                5
            );
            if (!animal)
            {
                Linea(i * 16, -44, i * 25, -27 + i * paso * 6, 14);
                Linea(i * 16, -44, i * 25, -27 + i * paso * 6, 7, piel);
            }
        }
        Caja(-21, animal ? -38 : -57, 42, animal ? 26 : 44, animal ? piel : ropa, 12, 4);
        if (!animal)
            Caja(-20, -24, 40, 11, 0x4065a9, 4);
        if (nino)
            Estrella(0, -36, 9);
        g.TranslateTransform(animal ? 7 : 0, animal ? -48 : -76);
        for (int i = -1; i <= 1; i += 2)
        {
            if (animal)
            {
                int h = tipo == 5 ? 24 : 15;
                Ovalo(i * 21, -22, h == 24 ? 10 : 12, h, piel, 4);
                Ovalo(i * 21, -22, 5, h - 5, 0xff8991);
            }
            else
                Ovalo(i * 32, 4, 8, 10, piel, 3);
        }
        Caja(-32, -29, 64, 58, piel, 26, 4);
        if (tipo == 4)
        {
            Ovalo(-29, -8, 11, 23, pelo, 3);
            Ovalo(28, -8, 10, 20, pelo, 3);
        }
        if (!animal)
        {
            Ovalo(-13, -23, 18, 9, pelo);
            Ovalo(14, -24, 16, 7, pelo);
        }
        if (nino)
        {
            Caja(-35, -43, 67, 28, Rojo, 14, 4);
            Caja(-7, -24, 52, 10, Rojo, 5);
            Ovalo(-4, -45, 6, 4, Rojo, 2);
            Linea(-24, -33, -15, -36, 4, 0xff9996);
        }
        for (int i = -1; i <= 1; i += 2)
        {
            int x = 4 + i * 13;
            if (tipo == 2)
                Ovalo(x, 0, 12, 12, Blanco, 3);
            if (dormido)
            {
                Linea(x - 4, -5, x + 4, 3);
                Linea(x - 4, 3, x + 4, -5);
            }
            else
            {
                Ovalo(x, -1, 4.7f, 7, Tinta);
                Ovalo(x + 1, -4, 1.8f, 2, Blanco);
            }
            Ovalo(i * 22, 10, 5, 3, 0xfd8280);
        }
        if (animal)
        {
            Ovalo(4, 14, 14, 10, Blanco);
            Ovalo(4, 9, 6, 4, Tinta);
            Linea(4, 11, 4, 15);
            Linea(4, 15, -1, 17);
            Linea(4, 15, 9, 17);
        }
        else
        {
            Ovalo(4, 13, dormido ? 5 : 9, 7, Tinta);
            if (!dormido)
                Ovalo(4, 16, 5, 3, Rojo);
            if (tipo == 0)
                foreach (int i in new[] { -1, 1 })
                    Ovalo(4 + i * 7, 9, 9, 4, pelo);
        }
    }
}
