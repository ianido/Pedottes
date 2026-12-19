using System.Text.Json;
using Pedottes;

var arte=new Dibujo();
arte.Icono();

var datos=new {
    sonidos=new[]{"Fart","Burp"}.Select(n=>Convert.ToBase64String(File.ReadAllBytes($"audio/{n}.wav"))),
    fondos=new[]{arte.Imagen(),arte.Imagen(-3),arte.Imagen(-4)}, Juego.Taller, Juego.Artesanos, Juego.Sitios, Juego.Metas, Juego.SegundosCompetitivo, Juego.PuntosCorazon, Juego.DuracionCorazon, Juego.DuracionPoder, Juego.Recuperacion, Juego.Arcade, Juego.Invitados,
    figuras=Enumerable.Range(-1,7).Select(t=>new[]{arte.Imagen(t,-1),arte.Imagen(t,1),arte.Imagen(t,0,true)}),
    Juego.Paso,Juego.Caida,Juego.Recarga,Juego.Duracion,Juego.Premio,
    Juego.Viento, Juego.Aviso, Juego.CaidaNino, muebles=Juego.Muebles, inicio=Juego.Vecinos
};
var json=JsonSerializer.Serialize(datos,new JsonSerializerOptions{IncludeFields=true});
File.WriteAllText("index.html",File.ReadAllText("plantilla.html").Replace("/*MOVIL*/",File.ReadAllText("movil.js")).Replace("/*MOVIL_CSS*/",File.ReadAllText("movil.css")).Replace("/*INICIO_CSS*/",File.ReadAllText("inicio.css")).Replace("/*INICIO_JS*/",File.ReadAllText("inicio.js")).Replace("/*DATOS*/",json).Replace("/*PARTIDA*/",File.ReadAllText("partida.js")).Replace("/*AVENTURA*/",File.ReadAllText("aventura.js")).Replace("/*MUNDOS*/",File.ReadAllText("mundos.js")).Replace("/*LAGO*/",File.ReadAllText("lago.js")).Replace("/*COMIDA*/",File.ReadAllText("comida.js")).Replace("/*PARQUE*/",File.ReadAllText("parque.js")).Replace("/*RED*/",File.ReadAllText("red.js")).Replace("/*REGLAS*/",File.ReadAllText("reglas.js")).Replace("/*FIESTA*/",File.ReadAllText("fiesta.js")).Replace("/*MUSICA*/",File.ReadAllText("musica.js")));
