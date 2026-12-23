global using Mapa = System.Collections.Generic.Dictionary<string, object?>;
using System.Buffers;
using System.Buffers.Binary;
using System.Text;
using System.Text.Json;

// PD1 del piloto. Se generan las palabras desde binario.ts, jamás desde la red.
static class Pd1
{
    static readonly UTF8Encoding Utf8 = new(false, true);
    public static readonly Mapa Datos = CargarDatos();
    static Mapa CargarDatos()
    {
        using var doc = JsonDocument.Parse(File.ReadAllBytes("obj/datos.json"));
        return (Mapa)Json(doc.RootElement)!;
    }
    static readonly object?[] Palabras = (object?[])Datos["palabras"]!;
    static readonly Dictionary<string, byte> Tabla = Palabras.Select((s, i) => ((string)s!, i))
        .ToDictionary(a => a.Item1, a => checked((byte)(42 + a.i)));

    static object? Json(JsonElement e) => e.ValueKind switch
    {
        JsonValueKind.Object => e.EnumerateObject().ToDictionary(p => p.Name, p => Json(p.Value)),
        JsonValueKind.Array => e.EnumerateArray().Select(Json).ToArray(),
        JsonValueKind.Number => e.GetDouble(),
        JsonValueKind.String => e.GetString(),
        JsonValueKind.Null => null,
        _ => e.GetBoolean()
    };

    public static byte[] Emitir(Mapa m, ReadOnlySpan<byte> comun = default)
    {
        var b = new ArrayBufferWriter<byte>(comun.IsEmpty ? 512 : 32);
        Byte(0xd1);
        Valor(m);
        if (comun.IsEmpty)
            return b.WrittenSpan.ToArray();

        // Un solo mapa PD1. Quitamos el cierre común y la cabecera PD1/mapa del sufijo.
        // Cada envío asíncrono conserva su propio búfer.
        var prefijo = comun[..^1];
        var sufijo = b.WrittenSpan[2..];
        var salida = GC.AllocateUninitializedArray<byte>(prefijo.Length + sufijo.Length);
        prefijo.CopyTo(salida);
        sufijo.CopyTo(salida.AsSpan(prefijo.Length));
        return salida;

        void Byte(byte n)
        {
            b.GetSpan(1)[0] = n;
            b.Advance(1);
        }
        void Nat(uint n)
        {
            while (n >= 128)
            {
                Byte((byte)(128 | (n & 127)));
                n >>= 7;
            }
            Byte((byte)n);
        }
        void Texto(string s)
        {
            if (Tabla.TryGetValue(s, out var t))
            {
                Byte(t);
                return;
            }
            var n = Utf8.GetByteCount(s);
            Byte(6);
            Nat((uint)n);
            b.Advance(Utf8.GetBytes(s, b.GetSpan(n)));
        }
        void Numero(double v)
        {
            if (!double.IsFinite(v))
                throw new InvalidDataException();
            bool ent = double.IsInteger(v);
            if (ent && v >= -1 && v <= 31)
            {
                Byte((byte)(10 + v));
                return;
            }
            var z = ent ? v : Math.Round(v * 1000);
            if (z >= int.MinValue && z <= int.MaxValue && (ent || z / 1000 == v))
            {
                int n = (int)z;
                Byte(ent ? (byte)4 : (byte)5);
                Nat((uint)((n << 1) ^ (n >> 31)));
                return;
            }
            Byte(3);
            BinaryPrimitives.WriteDoubleLittleEndian(b.GetSpan(8), v);
            b.Advance(8);
        }
        void Valor(object? v)
        {
            switch (v)
            {
                case null:
                    Byte(0);
                    break;
                case bool flag:
                    Byte(flag ? (byte)2 : (byte)1);
                    break;
                case int i:
                    Numero(i);
                    break;
                case double d:
                    Numero(d);
                    break;
                case string s:
                    Texto(s);
                    break;
                case Mapa o:
                    Byte(8);
                    foreach (var kv in o)
                    {
                        Texto(kv.Key);
                        Valor(kv.Value);
                    }
                    Byte(0);
                    break;
                case object?[] a:
                    Byte(7);
                    Nat((uint)a.Length);
                    foreach (var x in a)
                        Valor(x);
                    break;
                default:
                    throw new InvalidDataException();
            }
        }
    }

    // Solo se leen altas y órdenes pequeñas. Cada lectura respeta el fin de la trama.
    public static Mapa Leer(ReadOnlyMemory<byte> datos)
    {
        int pos = 0;
        if (datos.Length > 1024 || Byte() != 0xd1 || LeerValor(0) is not Mapa m || pos != datos.Length)
            throw new InvalidDataException();
        return m;
        byte Byte() => pos < datos.Length ? datos.Span[pos++] : throw new InvalidDataException();
        uint Nat()
        {
            uint v = 0;
            for (int k = 0; k <= 28; k += 7)
            {
                var a = Byte();
                if (k == 28 && a > 15)
                    throw new InvalidDataException();
                v |= (uint)(a & 127) << k;
                if (a < 128)
                    return v;
            }
            throw new InvalidDataException();
        }
        int Cantidad()
        {
            uint n = Nat();
            return n <= datos.Length - pos ? (int)n : throw new InvalidDataException();
        }
        string Texto(byte t)
        {
            if (t >= 42 && t - 42 < Palabras.Length)
                return (string)Palabras[t - 42]!;
            if (t != 6)
                throw new InvalidDataException();
            var n = Cantidad();
            pos += n;
            return Utf8.GetString(datos.Span.Slice(pos - n, n));
        }
        object? LeerValor(int nivel)
        {
            if (nivel > 8)
                throw new InvalidDataException();
            var t = Byte();
            switch (t)
            {
                case 0:
                    return null;
                case 1:
                    return false;
                case 2:
                    return true;
                case 3:
                    if (datos.Length - pos < 8)
                        throw new InvalidDataException();
                    var v = BinaryPrimitives.ReadDoubleLittleEndian(datos.Span[pos..]);
                    pos += 8;
                    return double.IsFinite(v) ? v : throw new InvalidDataException();
                case 4:
                case 5:
                    var u = Nat();
                    var x = (int)(u >> 1) ^ -(int)(u & 1);
                    return t == 4 ? (double)x : x / 1000d;
                case 7:
                    var a = new object?[Cantidad()];
                    for (int i = 0; i < a.Length; i++)
                        a[i] = LeerValor(nivel + 1);
                    return a;
                case 8:
                    var o = new Mapa();
                    for (var k = Byte(); k != 0; k = Byte())
                    {
                        string clave = Texto(k);
                        if (clave is "__proto__" or "constructor" or "prototype" || !o.TryAdd(clave, LeerValor(nivel + 1)))
                            throw new InvalidDataException();
                    }
                    return o;
                default:
                    return t >= 9 && t < 42 ? t - 10d : Texto(t);
            }
        }
    }
}
