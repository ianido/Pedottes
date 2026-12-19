// El anfitrión elige la comida y resuelve el primer contacto de cada paso.
const comidas={
 chile:{nombre:'Chile',efecto:'Fuego rápido',color:'#ff793f'},
 frijoles:{nombre:'Frijoles',efecto:'Disparo triple',color:'#ffab91'},
 refresco:{nombre:'Refresco',efecto:'Eructo expansivo',color:'#ffdc54'},
 brocoli:{nombre:'Brócoli',efecto:'Nube gigante',color:'#75e863'},
 helado:{nombre:'Helado',efecto:'Congelación',color:'#89eeff'},
 ajo:{nombre:'Ajo',efecto:'Tres rebotes',color:'#dcacff'}
};
const menu=Object.keys(comidas);
let botines=[],idComida=0;
const poderDe=p=>p.poder&&p.poder.fin>t+1e-8?p.poder.tipo:null;
const recargaDe=p=>poderDe(p)==='refresco'?1.25:Recarga;
function soltarComida(p){
 const tipo=menu[Math.floor(Math.random()*menu.length)];
 const sitio={x:p.x,y:p.y};
 if(botines.some(c=>distancia(c,p)<55)){
  for(const [u,v] of rumbos){
   const q={x:p.x+u*64,y:p.y+v*64};
   if(libre(q.x,q.y,21)&&visible(p,q)&&!botines.some(c=>distancia(c,q)<55)){
    Object.assign(sitio,q);break;
   }
  }
 }
 botines.push({...sitio,tipo,id:++idComida,inicio:t});
}
function sonidoComida(){
 [523,659,784,1046].forEach((f,i)=>tono([f*.9,f,f],'sine',.15,.21,i*.065));
}
function instanteContacto(a,p,c){
 const dx=a.x-c.x,dy=a.y-c.y,u=p.x-a.x,v=p.y-a.y;
 const r=dx*dx+dy*dy-38*38;
 if(r<=0)return 0;
 const l=u*u+v*v,b=dx*u+dy*v,d=b*b-l*r;
 if(!l||b>=0||d<0)return Infinity;
 const fraccion=(-b-Math.sqrt(d))/l;
 return fraccion<=1?fraccion:Infinity;
}
function recogerComida(antes){
 if(!antes)return;
 for(let i=botines.length-1;i>=0;i--){
  const c=botines[i];
  let primero=Infinity,ganador=null;
  for(const [p,a] of antes){
   if(p.d||p.reto||!visible(p,c))continue;
   const instante=instanteContacto(a,p,c);
   if(instante===Infinity)continue;
   if(instante<primero||instante===primero&&Math.random()<.5){
    primero=instante;ganador=p;
   }
  }
  if(!ganador)continue;
  botines.splice(i,1);
  ganador.poder={tipo:c.tipo,id:c.id,fin:t+datos.DuracionPoder};
  sonidoComida();
 }
}
function sonidoDisparo(p){
 if(poderDe(p)==='refresco')eructo();
 else if(policia(p))tono([550,950,390],'triangle',.12,.18);
 else sonido(false);
}
function lanzar(p,u,v,adelanto=0){
 const poder=poderDe(p);
 for(const angulo of poder==='frijoles'?[0,-.30,.30]:[0]){
  const co=Math.cos(angulo),si=Math.sin(angulo);
  const nube={traje:p.traje,turno:p.ficha.tiros+1,autor:p.numero,x:p.x,y:p.y,u:u*co-v*si,v:u*si+v*co,viento:0,vida:2.5};
  if(adelanto)nube.adelanto=adelanto;
  if(poder)nube.poder=poder;
  if(policia(p))nube.estrella=true;
  if(poder==='refresco'){nube.radio=0;nube.vida=.55}
  if(poder==='brocoli')nube.vida=4.5;
  if(activo(4))nube.rebotes=5;
  if(poder==='ajo'){nube.rebotes=3;nube.vida=4}
  nubes.push(nube);p.ficha.tiros++;
 }
 sonidoDisparo(p);
}
// Rebote en la cara del obstáculo, sin atravesar el mueble al girar.
function rebotar(n,x,y){
 if(!n.rebotes)return false;
 n.rebotes--;
 const horizontal=libre(n.x,y,radioNube(n)),vertical=libre(x,n.y,radioNube(n));
 if(!horizontal||vertical){n.u=-n.u;n.x=x;n.viento=0}
 if(!vertical||horizontal){n.v=-n.v;n.y=y}
 tono([490,790],'triangle',.075,.11);
 return true;
}
const alcanzados=new WeakMap();
const escalaNube=.8;
const radioNube=n=>n.estrella?10:10*escalaNube;
function puedeAlcanzar(n,q,lugar,radio){
 if(!lugar)return false;
 if(n.poder==='refresco'||n.poder==='brocoli'){
  const alcance=n.poder==='refresco'?n.radio+15:radio-10+32*(n.estrella?1:escalaNube);
  return distancia(lugar,n)<alcance&&!alcanzados.get(n)?.has(q)&&visible(n,lugar);
 }
 return distancia(lugar,n)<radio-10+radioNube(n);
}
function consumirNube(n,i,q){
 if(n.poder==='refresco'||n.poder==='brocoli'){
  if(!alcanzados.has(n))alcanzados.set(n,new WeakSet());
  alcanzados.get(n).add(q);
 }else nubes.splice(i,1);
}
function insignia(tipo,x,y,escala){
 g.save();g.translate(x,y);g.scale(escala,escala);
 circulo(0,0,28,comidas[tipo].color,3);circulo(0,0,23,'#fff6da');
 function ovalo(x,y,w,h,angulo,color){
  g.beginPath();g.ellipse(x,y,w,h,angulo,0,Math.PI*2);g.fillStyle=color;g.fill();g.lineWidth=2;g.strokeStyle=tinta;g.stroke();
 }
 if(tipo==='chile'){
  ovalo(1,2,17,7,-.72,'#ff3939');ovalo(11,-11,7,4,.6,'#68c654');
  barra(-5,1,6,3,'#ffcf81');
 }else if(tipo==='frijoles'){
  for(const [a,b,r] of [[-7,-6,-.4],[7,-4,.7],[0,9,1.4]]){
   ovalo(a,b,6,9,r,'#ae403d');circulo(a-2,b-2,2,'#ffb783');
  }
 }else if(tipo==='refresco'){
  barra(2,-19,4,14,tinta);barra(2,-19,12,4,tinta);
  barra(-12,-10,24,28,tinta,5);barra(-10,-8,20,24,'#fe5858',4);barra(-14,-11,28,5,tinta);
  texto('★',0,5,15,'#ffec67');
 }else if(tipo==='brocoli'){
  barra(-5,-3,10,21,'#58b841',4);
  for(const [a,b] of [[-9,-3],[9,-3],[0,-10]])circulo(a,b,9,'#4ec655',2);
 }else if(tipo==='helado'){
  g.beginPath();g.moveTo(-11,0);g.lineTo(0,20);g.lineTo(11,0);g.closePath();g.fillStyle='#ffba55';g.fill();g.strokeStyle=tinta;g.lineWidth=2;g.stroke();
  circulo(0,-6,12,'#ff9dcc',2);circulo(1,-17,4,'#fa4343',2);
 }else{
  barra(-3,-18,6,13,'#689a51');
  for(const i of [-1,1,0])ovalo(i*8,4,8,i?10:14,-i*.45,i?'#d7bbf8':'white');
 }
 g.restore();
}
function dibujarComidas(){
 if(modo!=='juego'&&modo!=='puerta')return;
 for(const c of botines){
  const y=c.y-(reducido?.matches?0:4*Math.sin(5*t)+30*Math.sin(Math.PI*Math.min(1,(t-c.inicio)*2)));
  insignia(c.tipo,c.x,y,1);
  etiqueta(comidas[c.tipo].nombre,Math.max(95,Math.min(1465,c.x)),y<160?y+48:y-47,114,'#fff398');
 }
 for(const p of equipo()){
  const tipo=poderDe(p);
  if(!tipo)continue;
  const pos=visual(p),x=pos.x>1470?pos.x-41:pos.x+41;
  insignia(tipo,x,pos.y-32,.61);
  texto(Math.ceil(p.poder.fin-t),x,pos.y-7,16,'#fff47f',4);
 }
}
function indicadorPoder(){
 const poder=heroe.poder,tipo=poder.tipo;
 insignia(tipo,1105,956,.8);
 texto(comidas[tipo].efecto+'  •  '+Math.ceil(poder.fin-t)+' s',1263,946,19,comidas[tipo].color);
 barra(1140,967,245,9,'#67517a');
 barra(1140,967,245*(poder.fin-t)/datos.DuracionPoder,9,comidas[tipo].color);
}
function dibujarOnda(n){
 g.save();g.globalAlpha=Math.min(1,n.vida*5);
 g.beginPath();g.arc(n.x,n.y,n.radio,0,2*Math.PI);g.strokeStyle='#ffcf3f';g.lineWidth=7;g.stroke();
 g.fillStyle='#ffce382b';g.fill();texto(n.estrella?'★':'¡BURP!',n.x,n.y,25,'#fff39a',5);g.restore();
}
