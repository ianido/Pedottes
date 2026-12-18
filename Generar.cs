using System.Text.Json;
using Pedottes;

var arte=new Dibujo();

var datos=new {
    fondos=new[]{arte.Imagen(),arte.Imagen(-3),arte.Imagen(-4)}, Juego.Taller, Juego.Artesanos, Juego.Sitios, Juego.Metas, Juego.Arcade, Juego.Invitados,
    figuras=Enumerable.Range(-1,7).Select(t=>new[]{arte.Imagen(t,-1),arte.Imagen(t,1),arte.Imagen(t,0,true)}),
    Juego.Paso,Juego.Caida,Juego.Recarga,Juego.Duracion,Juego.Premio,
    Juego.Viento, Juego.Aviso, Juego.CaidaNino, muebles=Juego.Muebles, inicio=Juego.Vecinos
};
var json=JsonSerializer.Serialize(datos,new JsonSerializerOptions{IncludeFields=true});
File.WriteAllText("index.html",File.ReadAllText("plantilla.html").Replace("/*DATOS*/",json).Replace("/*REGLAS*/",File.ReadAllText("reglas.js")).Replace("/*FIESTA*/",File.ReadAllText("fiesta.js")));
