// Duelo de laboratorio. Mismas reglas y orden de cálculo que sala.mjs.
// El reloj es discreto. Se conservan los límites, radios y parámetros del juego.
sealed class Sala
{
    static readonly Mapa Config = (Mapa)Pd1.Datos["config"]!;
    static double Param(string grupo, string clave) => (double)((Mapa)Config[grupo]!)[clave]!;
    static readonly double Vel = Param("balance", "velocidadJugadorPxS") / 120;
    static readonly double Rapidez = Param("combate", "velocidadNubePxS") / 120;
    static readonly int Recarga = (int)Math.Ceiling(Param("combate", "segundosRecarga") * 60);
    static readonly int Premio = (int)Param("puntuacion", "puntosImpacto");
    readonly Mapa estado;
    readonly double[][] muebles;
    readonly Actor[] actores;
    readonly List<Nube> nubes = [];
    int paso;
    int ultimoSegundo;
    bool completa = true;
    public int Cantidad
    {
        get; private set;
    }
    public int Impactos
    {
        get; private set;
    }
    public int Disparos
    {
        get; private set;
    }
    sealed class Actor(Mapa datos, int i)
    {
        public readonly Mapa Datos = new(datos);
        public double X = (double)datos["x"]!, Y = (double)datos["y"]!, U, V, Resto;
        public int Orden = -100, Disponible, Puntos, Dormido, Seq, Tiros;
        public bool Activo = i >= 10;
    }
    sealed class Nube(Actor p, int autor, double u, double v)
    {
        public double X = p.X, Y = p.Y;
        public readonly double U = u, V = v;
        public readonly int Autor = autor, Turno = p.Tiros;
        public int Vida = 300;
    }
    public Sala(int plano)
    {
        var entorno = (Mapa)((object?[])Pd1.Datos["planos"]!)[plano]!;
        estado = new((Mapa)entorno["estado"]!);
        muebles = ((object?[])entorno["muebles"]!).Select(r => ((object?[])r!).Cast<double>().ToArray()).ToArray();
        actores = ((object?[])estado["jugadores"]!).Concat((object?[])estado["vecinos"]!).Select((p, i) => new Actor((Mapa)p!, i)).ToArray();
    }
    public int Alta(string nombre, int perfil)
    {
        int i = Array.FindIndex(actores, 0, 10, a => !a.Activo);
        if (i < 0)
            return -1;
        var a = actores[i];
        a.Activo = true;
        a.Datos["nombre"] = nombre;
        a.Datos["perfil"] = perfil;
        a.Puntos = a.Tiros = a.Dormido = a.Seq = a.Disponible = 0;
        a.Resto = 0;
        Cantidad++;
        completa = true;
        return i;
    }
    public void Baja(int i)
    {
        actores[i].Activo = false;
        Cantidad--;
        completa = true;
        nubes.RemoveAll(n => n.Autor == i);
    }
    public void Orden(int i, Mapa m)
    {
        bool mov = m.ContainsKey("mov");
        if (mov == m.ContainsKey("tiro") || m[mov ? "mov" : "tiro"] is not object?[] v ||
            v.Length != (mov ? 3 : 2) || v[0] is not double x || v[1] is not double y ||
            Math.Abs(x) > 2 || Math.Abs(y) > 2)
            throw new InvalidDataException();
        double l = Math.Sqrt(x * x + y * y);
        if (l > 0)
        {
            x /= l;
            y /= l;
        }
        var p = actores[i];
        if (mov)
        {
            if (v[2] is not double resto)
                throw new InvalidDataException();
            p.U = x;
            p.V = y;
            p.Resto = Math.Clamp(resto, 0, 1500);
            p.Orden = paso;
            if (m.GetValueOrDefault("seq") is double seq && double.IsInteger(seq) && seq >= 0 && seq <= int.MaxValue)
                p.Seq = (int)seq;
        }
        else if (l > 0 && p.Dormido == 0 && paso >= p.Disponible)
        {
            p.Disponible = paso + Recarga;
            p.Tiros++;
            Disparos++;
            nubes.Add(new Nube(p, i, x, y));
        }
    }
    bool Libre(double x, double y, int r)
    {
        if (x < 30 + r || x > 1530 - r || y < 110 + r || y > 900 - r)
            return false;
        foreach (var m in muebles)
            if (x > m[0] - r && x < m[0] + m[2] + r && y > m[1] - r && y < m[1] + m[3] + r)
                return false;
        return true;
    }
    static double Dist(Actor a, double x, double y) => (x - a.X) * (x - a.X) + (y - a.Y) * (y - a.Y);
    bool Cabe(Actor p, double x, double y)
    {
        if (!Libre(x, y, 18))
            return false;
        foreach (var q in actores)
            if (q != p && q.Activo && Dist(q, x, y) < 43.2 * 43.2)
                return false;
        return true;
    }
    public void Avanzar()
    {
        for (int sub = 0; sub < 2; sub++)
        {
            for (int i = 0; i < actores.Length; i++)
            {
                var p = actores[i];
                if (!p.Activo)
                    continue;
                if (p.Dormido > 0)
                {
                    p.Dormido--;
                    continue;
                }
                double dx, dy;
                if (i < 10)
                {
                    if (paso - p.Orden >= 18 || p.Resto <= 0)
                        continue;
                    double d = Math.Min(p.Resto, Vel);
                    dx = p.U * d;
                    dy = p.V * d;
                    p.Resto -= d;
                }
                else
                {
                    int dir = (paso / 60 + i) % 4;
                    dx = dir == 0 ? 0.5 : dir == 2 ? -0.5 : 0;
                    dy = dir == 1 ? 0.5 : dir == 3 ? -0.5 : 0;
                }
                if (Cabe(p, p.X + dx, p.Y))
                    p.X += dx;
                if (Cabe(p, p.X, p.Y + dy))
                    p.Y += dy;
            }
            for (int k = nubes.Count - 1; k >= 0; k--)
            {
                var n = nubes[k];
                n.X += n.U * Rapidez;
                n.Y += n.V * Rapidez;
                if (--n.Vida <= 0 || !Libre(n.X, n.Y, 8))
                {
                    nubes.RemoveAt(k);
                    continue;
                }
                for (int j = 0; j < actores.Length; j++)
                {
                    var q = actores[j];
                    if (j == n.Autor || !q.Activo || q.Dormido > 0 || Dist(q, n.X, n.Y) >= 26 * 26)
                        continue;
                    q.Dormido = j < 10 ? 180 : 360;
                    actores[n.Autor].Puntos += Premio * (j < 10 ? 3 : 1);
                    Impactos++;
                    nubes.RemoveAt(k);
                    break;
                }
            }
        }
        paso++;
    }
    static double R(double x) => Math.Floor(x * 1000 + 0.5) / 1000;
    public void Publicar(Action<int, byte[]> enviar)
    {
        bool total = completa || paso / 60 != ultimoSegundo;
        ultimoSegundo = paso / 60;
        completa = false;
        var filas = new List<object?>();
        var jugadores = new List<Mapa>();
        var vecinos = new List<Mapa>();
        for (int i = 0; i < actores.Length; i++)
        {
            var p = actores[i];
            if (!p.Activo)
                continue;
            Mapa d = total ? p.Datos : new();
            d["x"] = R(p.X);
            d["y"] = R(p.Y);
            d["d"] = R(p.Dormido / 120d);
            if (i < 10)
            {
                d["tantos"] = p.Puntos;
                d["seq"] = p.Seq;
            }
            var lista = i < 10 ? jugadores : vecinos;
            if (!total)
                filas.Add(new object?[] { i < 10 ? "jugadores" : "vecinos", lista.Count, d });
            lista.Add(d);
        }
        Mapa datos = total ? estado : new();
        datos["t"] = R(paso / 60d);
        datos["restante"] = R(90 - paso % 5400 / 60d);
        datos["nubes"] = nubes.Select(n => new Mapa
        {
            ["x"] = R(n.X),
            ["y"] = R(n.Y),
            ["u"] = R(n.U),
            ["v"] = R(n.V),
            ["vida"] = R(n.Vida / 120d),
            ["autor"] = n.Autor + 1,
            ["turno"] = n.Turno,
            ["traje"] = 0,
            ["viento"] = 0
        }).ToArray();
        var msg = new Mapa();
        if (total)
        {
            datos["jugadores"] = jugadores.ToArray();
            datos["vecinos"] = vecinos.ToArray();
            msg["estado"] = datos;
        }
        else
        {
            msg["delta"] = datos;
            msg["filas"] = filas.ToArray();
        }
        var comun = Pd1.Emitir(msg);
        for (int i = 0; i < 10; i++)
        {
            if (!actores[i].Activo)
                continue;
            enviar(i, Pd1.Emitir(new()
            {
                ["numero"] = i + 1,
                ["aplicado"] = 0
            }, comun));
        }
    }
}
