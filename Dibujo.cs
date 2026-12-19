using System.Drawing.Drawing2D;

namespace Pedottes;

class Dibujo
{
    const int Tinta=0x322442, Blanco=0xfff9e6, Sol=0xffcf38, Rojo=0xf44c49, Verde=0x68bb79;
    Graphics g=null!;
    static Color ColorDe(int c)=>Color.FromArgb(255,(c>>16)&255,(c>>8)&255,c&255);
    void Figura(GraphicsPath p,int c,float borde)
    {
        using var b=new SolidBrush(ColorDe(c));
        using var pen=new Pen(ColorDe(Tinta),borde){LineJoin=LineJoin.Round};
        g.FillPath(b,p);
        if(borde>0) g.DrawPath(pen,p);
    }
    void Caja(float x,float y,float w,float h,int c,float r=8,float borde=3)
    {
        using var p=new GraphicsPath();
        float d=Math.Min(Math.Min(w,h),2*r);
        if(d==0) p.AddRectangle(new RectangleF(x,y,w,h));
        else {
            p.AddArc(x,y,d,d,180,90); p.AddArc(x+w-d,y,d,d,270,90);
            p.AddArc(x+w-d,y+h-d,d,d,0,90); p.AddArc(x,y+h-d,d,d,90,90);
            p.CloseFigure();
        }
        Figura(p,c,borde);
    }
    void Ovalo(float x,float y,float a,float b,int c,float borde=0)
    {
        using var p=new GraphicsPath();
        p.AddEllipse(x-a,y-b,2*a,2*b);
        Figura(p,c,borde);
    }
    void Linea(float x,float y,float u,float v,float ancho=3,int c=Tinta)
    {
        using var p=new Pen(ColorDe(c),ancho){StartCap=LineCap.Round,EndCap=LineCap.Round};
        g.DrawLine(p,x,y,u,v);
    }
    void Texto(string s,float x,float y,float tam,int c,float borde=0)
    {
        using var p=new GraphicsPath();
        using var f=new FontFamily("Arial Black");
        p.AddString(s,f,0,tam,PointF.Empty,StringFormat.GenericTypographic);
        var b=p.GetBounds();
        using var m=new Matrix();
        m.Translate(x-b.X-b.Width/2,y-b.Y-b.Height/2);
        p.Transform(m);
        if(borde>0) Figura(p,c,borde);
        Figura(p,c,0);
    }
    void Estrella(float x,float y,float r)
    {
        using var p=new GraphicsPath();
        p.AddPolygon(Enumerable.Range(0,10).Select(i=>{
            float a=i*MathF.PI/5, k=i%2==0?r:r*.51f;
            return new PointF(x+k*MathF.Sin(a),y-k*MathF.Cos(a));
        }).ToArray());
        Figura(p,Sol,2.5f);
    }
    void Fondo()
    {
        g.Clear(ColorDe(0x382947));
        Caja(12,91,976,827,0xb56254,18,5);
        for(int i=0;i<4;i++){
            int x=30+i%2*470,y=110+i/2*395;
            int piso=new[]{0xffd298,0xbce7df,0xe4c9f0,0xffbfa3}[i];
            Caja(x,y,470,395,piso,0,0);
            for(int j=0;j<10;j++){
                int yy=y+j*39;
                Linea(x,yy,x+469,yy,2,piso-0x101010);
                for(int k=0;k<3;k++){
                    int xx=x+40+j%2*70+k*150;
                    Linea(xx,yy,xx,yy+38,2,piso-0x101010);
                }
            }
        }
        void Alfombra(int x,int y,int w,int h,int c){
            Caja(x,y,w,h,c,34,0);
            Caja(x+7,y+7,w-14,h-14,Blanco,29,0);
            Caja(x+11,y+11,w-22,h-22,c,26,0);
        }
        Alfombra(91,222,248,161,0xf59971);
        Alfombra(125,599,229,206,0xad94e2);
        Alfombra(656,615,228,177,0xf79c85);
        for(int i=0;i<Juego.Muebles.Length;i++){
            var m=Juego.Muebles[i];
            int x=m[0],y=m[1],w=m[2],h=m[3];
            var estado=g.Save();
            g.TranslateTransform((x+w/2f)*.1f,(y+h/2f)*.1f);
            g.ScaleTransform(.9f,.9f);
            Caja(x,y+6,w,h,0x92555a,8,3);
            if(i<6){
                Caja(x,y,w,h,0xf18d68,5,3);
                Linea(x+6,y+5,x+w-6,y+5,4,0xffc088);
            }else if(i==6){
                Caja(x,y,w,h,0xec5469,18);
                for(int j=0;j<3;j++)Caja(x+20+j*70,y+17,69,62,0xff8a87,12);
                foreach(int a in new[]{x,x+w-25}) Caja(a,y+7,25,79,0xff9991,12);
                Caja(x+4,y-6,w-8,32,0xfe7275,14);
                Caja(x+39,y+20,39,36,Sol,10);Caja(x+165,y+20,39,36,Sol,10);
            }else if(i==7){
                Caja(x,y,w,h,Blanco);
                Caja(x+10,y+8,83,58,0x627491);
                for(int j=0;j<4;j++)Ovalo(x+32+j%2*37,y+24+j/2*25,10,10,Tinta,2);
                Caja(x+119,y+8,80,58,0x9ccbd6);
                Ovalo(x+159,y+40,6,6,Tinta);
                Linea(x+157,y+3,x+157,y+23,9,Tinta);
            }else if(i==8){
                Caja(x,y,w,h,0xefaa69,21);
                Ovalo(x+60,y+40,31,26,Blanco,3);
                Ovalo(x+48,y+41,12,12,Rojo,2);Ovalo(x+72,y+41,12,12,Verde,2);
                Ovalo(x+60,y+29,12,12,Sol,2);
            }else if(i==9){
                Caja(x,y,w,h,Blanco,15);
                for(int j=0;j<2;j++)Caja(x+8+j*72,y+9,68,47,0xffe5cc,14);
                Caja(x,y+64,w,h-64,0x7193ed,13);
                Caja(x,y+58,w,26,0xabcafa,10);
                for(int j=0;j<5;j++)Estrella(x+37+j%2*78,y+110+j*22,13);
            }else if(i==10){
                Caja(x,y,w,h,0xdc9566);
                Caja(x+14,y+10,65,51,Blanco,4);
                for(int j=0;j<4;j++)Linea(x+24,y+21+9*j,x+61,y+21+9*j,3,0x7193ed);
                for(int j=0;j<4;j++)Caja(x+125+j*21,y+14,20,49,new[]{Rojo,Sol,Verde,Blanco}[j],3);
            }else if(i>=11){
                Ovalo(x+27,y+27,30,30,0xcb7953,3);
                for(int j=0;j<6;j++)Ovalo(x+27+18*MathF.Cos(j*1.047f),y+27+18*MathF.Sin(j*1.047f),13,14,Verde,2);
                Ovalo(x+27,y+27,14,14,0xaadb65,2);
            }
            g.Restore(estado);
        }
    }
    void Juegos()
    {
        g.Clear(ColorDe(0x382947));
        Caja(12,91,976,827,0x6445ac,18,5);
        Caja(30,110,940,790,0x414879,0,0);
        for(int j=0;j<10;j++)for(int i=0;i<12;i++){
            if((i+j)%2==0)Caja(30+i*78,110+j*79,78,79,0x495388,1,0);
            if((i+3*j)%7==0)Estrella(68+i*78,149+j*79,9);
        }
        int[] colores=[0x56ebff,0xff6cab,Sol,0x71f0ae];
        for(int i=0;i<3;i++){
            Caja(49+i*9,132+i*9,902-i*18,746-i*18,colores[i],32,0);
            Caja(53+i*9,136+i*9,894-i*18,738-i*18,0x414879,30,0);
        }
        for(int j=0;j<9;j++)for(int i=0;i<11;i++)
            if((i+2*j)%4==0)Estrella(99+80*i,189+78*j,10);
        Ovalo(555,438,171,118,0xa372ee,5);
        Ovalo(555,438,156,105,0x7754bd,4);
        Estrella(555,438,83);
        for(int i=0;i<Juego.Arcade.Length;i++){
            var m=Juego.Arcade[i];
            int x=m[0],y=m[1],w=m[2],h=m[3],c=colores[i%4];
            var estado=g.Save();
            g.TranslateTransform((x+w/2f)*.1f,(y+h/2f)*.1f);
            g.ScaleTransform(.9f,.9f);
            Caja(x,y+9,w,h,Tinta,13);
            if(i<3){
                Caja(x,y,w,h,c,12,4);
                Caja(x+8,y+9,78,64,Tinta);
                Estrella(x+47,y+40,23);
                Linea(x+22,y+96,x+22,y+82,6);
                Ovalo(x+22,y+82,9,9,Rojo,3);
                Ovalo(x+58,y+93,8,8,Blanco,2);Ovalo(x+76,y+86,7,7,Sol,2);
            }
            else if(i==7){
                Caja(x,y,w,h,0xcc7452,17,5);
                Caja(x+11,y+11,w-22,h-22,0x209982,12);
                foreach(int a in new[]{x+15,x+w/2,x+w-15})
                    foreach(int b in new[]{y+14,y+h-14})Ovalo(a,b,10,10,Tinta);
                for(int j=0;j<6;j++)Ovalo(x+149+j/2*20,y+37+(j%3)*23,10,10,colores[j%4],2);
                Ovalo(x+70,y+70,11,11,Blanco,2);
            }else{
                Caja(x,y,w,h,c,16,4);
                Caja(x+9,y+9,w-18,h-18,0x593f99,12);
                for(int j=1;j<=3;j++)
                    Estrella(x+(w>h?w*j/4:w/2),y+(w>h?h/2:h*j/4),16);
            }
            g.Restore(estado);
        }
    }
    void Taller()
    {
        g.Clear(ColorDe(0x382947));
        Caja(12,91,976,827,0x328b88,18,5);
        Caja(30,110,940,790,0xa7e5cc,0,0);
        for(int j=0;j<10;j++)for(int i=0;i<12;i++){
            int x=30+i*78,y=110+j*79;
            if((i+j)%2==0)Caja(x,y,78,79,0xbcefd3,1,0);
            Ovalo(x+39,y+39,5,5,0x81cebc);
        }
        Ovalo(520,586,190,157,0xf0809b,4);
        Ovalo(520,586,178,145,Blanco);
        Ovalo(520,586,170,137,0xf0809b);
        for(int i=0;i<8;i++)Estrella(520+138*MathF.Cos(i*.7854f),586+109*MathF.Sin(i*.7854f),15);
        Caja(740,110,230,200,0x784697,10,5);
        Caja(754,124,202,172,0x4b2a67,6);
        for(int i=0;i<5;i++)Linea(774+i*40,138,774+i*40,282,12,0x60357d);
        Texto("CALABÚ",856,154,24,Sol,4);
        foreach(int x in new[]{832,856,880})Ovalo(x,223,26,34,0xff892f,3);
        Linea(854,190,863,178,9,Verde);
        foreach(int x in new[]{838,874})Ovalo(x,220,7,10,Tinta);
        Ovalo(856,240,12,7,Tinta);

        int[] tonos=[0xec6776,0x9863ca,0xf6a035,0x4189bc];
        for(int i=1;i<Juego.Taller.Length;i++){
            var m=Juego.Taller[i];
            int x=m[0],y=m[1],w=m[2],h=m[3];
            var estado=g.Save();
            g.TranslateTransform((x+w/2f)*.1f,(y+h/2f)*.1f);
            g.ScaleTransform(.9f,.9f);
            Caja(x,y+8,w,h,0x714566,11,4);
            if(i==5||i==7){
                Caja(x,y,w,h,tonos[i%4],10,4);
                Caja(x+w/2-11,y,22,h,Sol,0,2);
                Caja(x,y+h/2-11,w,22,Sol,0,2);
                foreach(int a in new[]{-1,1})Ovalo(x+w/2+15*a,y+h/2,17,12,Sol,3);
                Ovalo(x+w/2,y+h/2,9,9,0xfe8e42,2);
                g.Restore(estado);continue;
            }
            int n=Math.Max(w,h)>180?3:2;
            for(int j=0;j<n;j++){
                int a=x+(w>h?j*w/n:0),b=y+(w>h?0:j*h/n);
                int l=w>h?w/n:w,k=w>h?h:h/n;
                Caja(a,b,l,k,tonos[(i+j)%4],10);
                Caja(a+7,b+7,l-14,k-14,Blanco,7,2);
                Texto("ABC"[(i+j)%3].ToString(),a+l/2,b+k/2,32,tonos[(i+j)%4]);
            }
            g.Restore(estado);
        }
    }
    void Personaje(int tipo,int paso,bool dormido)
    {
        bool animal=tipo>=3, nino=tipo==-1;
        int piel=tipo switch {1=>0xb96946,3=>0xff983b,4=>0xca8855,5=>Blanco,_=>0xffbc83};
        int ropa=tipo switch {0=>0x32b8b6,1=>0xf06596,2=>0x8779f5,_=>Sol};
        int pelo=tipo switch {1=>Tinta,2=>0xddd8e9,_=>0x753d32};
        if(animal){
            Linea(-21,-22,-40,-39,12);
            Linea(-21,-22,-40,-39,6,piel);
        } else {
            Ovalo(0,-78,36,35,pelo,4);
            if(tipo==2) Ovalo(-18,-106,15,14,pelo,3);
            if(tipo==1) foreach(int i in new[]{-1,1}) Ovalo(i*29,-88,16,19,pelo,3);
        }
        for(int i=-1;i<=1;i+=2){
            int x=i*(12+paso*5);
            Linea(i*11,-22,x,-7,13);
            Caja(x-7,-11,18,10,animal?piel:nino?Rojo:Blanco,5);
            if(!animal){
                Linea(i*16,-44,i*25,-27+i*paso*6,14);
                Linea(i*16,-44,i*25,-27+i*paso*6,7,piel);
            }
        }
        Caja(-21,animal?-38:-57,42,animal?26:44,animal?piel:ropa,12,4);
        if(!animal) Caja(-20,-24,40,11,0x4065a9,4);
        if(nino) Estrella(0,-36,9);
        g.TranslateTransform(animal?7:0,animal?-48:-76);
        for(int i=-1;i<=1;i+=2){
            if(animal) {
                int h=tipo==5?24:15;
                Ovalo(i*21,-22,h==24?10:12,h,piel,4);
                Ovalo(i*21,-22,5,h-5,0xff8991);
            } else Ovalo(i*32,4,8,10,piel,3);
        }
        Caja(-32,-29,64,58,piel,26,4);
        if(tipo==4) {
            Ovalo(-29,-8,11,23,pelo,3);
            Ovalo(28,-8,10,20,pelo,3);
        }
        if(!animal){
            Ovalo(-13,-23,18,9,pelo);
            Ovalo(14,-24,16,7,pelo);
        }
        if(nino){
            Caja(-35,-43,67,28,Rojo,14,4);
            Caja(-7,-24,52,10,Rojo,5);
            Ovalo(-4,-45,6,4,Rojo,2);
            Linea(-24,-33,-15,-36,4,0xff9996);
        }
        for(int i=-1;i<=1;i+=2){
            int x=4+i*13;
            if(tipo==2) Ovalo(x,0,12,12,Blanco,3);
            if(dormido){
                Linea(x-4,-5,x+4,3); Linea(x-4,3,x+4,-5);
            }else{
                Ovalo(x,-1,4.7f,7,Tinta);
                Ovalo(x+1,-4,1.8f,2,Blanco);
            }
            Ovalo(i*22,10,5,3,0xfd8280);
        }
        if(animal) {
            Ovalo(4,14,14,10,Blanco);
            Ovalo(4,9,6,4,Tinta);
            Linea(4,11,4,15);
            Linea(4,15,-1,17);Linea(4,15,9,17);
        } else {
            Ovalo(4,13,dormido?5:9,7,Tinta);
            if(!dormido) Ovalo(4,16,5,3,Rojo);
            if(tipo==0) foreach(int i in new[]{-1,1}) Ovalo(4+i*7,9,9,4,pelo);
        }
    }

    public void Icono()
    {
        using var bmp=new Bitmap(512,512);
        using var lienzo=Graphics.FromImage(bmp);
        g=lienzo;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        g.Clear(ColorDe(0x79defa));
        g.TranslateTransform(256,483);
        g.ScaleTransform(3.55f,3.55f);
        Personaje(-1,0,false);
        bmp.Save("pedottes.png",System.Drawing.Imaging.ImageFormat.Png);
    }
    public string Imagen(int tipo=-2,int paso=0,bool dormido=false)
    {
        bool fondo=tipo<=-2;
        using var bmp=new Bitmap(fondo?1000:220,fondo?1000:280);
        using var lienzo=Graphics.FromImage(bmp);
        g=lienzo;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        if(tipo==-4) Taller(); else if(tipo==-3) Juegos(); else if(fondo) Fondo();
        else {
            g.ScaleTransform(2,2);
            g.TranslateTransform(55,138);
            Personaje(tipo,paso,dormido);
        }
        using var stream=new MemoryStream();
        bmp.Save(stream,System.Drawing.Imaging.ImageFormat.Png);
        return "data:image/png;base64,"+Convert.ToBase64String(stream.ToArray());
    }
}
