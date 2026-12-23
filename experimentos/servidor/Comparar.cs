using System.Diagnostics;
using System.Text.Json;

static class Comparar
{
    public static void Ejecutar()
    {
        var ordenes = JsonSerializer.Deserialize<string[][][]>(File.ReadAllText("obj/ordenes.json"))!
            .Select(t => t.Select(p => p.Select(Convert.FromBase64String).ToArray()).ToArray()).ToArray();
        using var archivo = new BinaryWriter(File.Create("obj/csharp.bin"));
        for (int vuelta = -10; vuelta < 9; vuelta++)
        {
            double sim = 0, red = 0;
            int impactos = 0, disparos = 0;
            for (int nivel = 0; nivel < 3; nivel++)
            {
                var s = new Sala(nivel);
                for (int i = 0; i < 10; i++)
                    s.Alta("Peña" + i, i % 4);
                int cuadro = 0;
                foreach (var paso in ordenes)
                {
                    var t = Stopwatch.GetTimestamp();
                    for (int i = 0; i < 10; i++)
                        foreach (var m in paso[i])
                            s.Orden(i, Pd1.Leer(m));
                    var u = Stopwatch.GetTimestamp();
                    s.Avanzar();
                    var v = Stopwatch.GetTimestamp();
                    if (++cuadro % 3 == 0)
                        s.Publicar((i, bytes) =>
                        {
                            if (vuelta == -10)
                            {
                                archivo.Write(bytes.Length);
                                archivo.Write(bytes);
                            }
                        });
                    var w = Stopwatch.GetTimestamp();
                    sim += v - u;
                    red += u - t + w - v;
                }
                impactos += s.Impactos;
                disparos += s.Disparos;
            }
            if (vuelta >= 0)
                Console.WriteLine(JsonSerializer.Serialize(new
                {
                    sim = sim * 1000 / Stopwatch.Frequency,
                    red = red * 1000 / Stopwatch.Frequency,
                    impactos,
                    disparos
                }));
        }
        // Retrasos controlados fuera del tramo cronometrado. El cliente comprueba
        // que no haya ráfagas y que se renueve la base al cruzar el segundo.
        var grupo = new Grupo(0);
        var mensajes = new List<byte[]>();
        grupo.Enviar[grupo.Sala.Alta("Bot", 0)] = mensajes.Add;
        grupo.Paso(2);
        grupo.Paso(1);
        grupo.Paso(6);
        for (int i = 0; i < 16; i++)
            grupo.Paso(3);
        grupo.Paso(5);
        grupo.Paso(1);
        File.WriteAllText("obj/plazos.json", JsonSerializer.Serialize(mensajes));
    }
}
