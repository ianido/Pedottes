const perfiles=['Nico','Luna','Leo','Rosa','Policía'];
const finalistas=[[260,480],[804,235],[1260,525],[616,705],[904,535],[1330,810]];
const feria=[[150,250,180,90],[360,540,140,170],[666,315,185,115],[980,610,240,92],[1110,180,108,148]];
const ala=[[1060,240,145,75],[1240,529,170,88],[1030,740,120,80]];
let perfil=0, respuesta='',errorReto='',turno=0,ola=0,anfitrion=null;
const extras=[];
const equipo=()=>[anfitrion||heroe,...extras];
const jefes=()=>vecinos.filter(p=>p.jefe);
const policia=p=>p.perfil===4;
function elegirPerfil(){
 const grupo=document.querySelector('#equipo');
 if(!grupo?.append)return;
 perfiles.forEach((nombre,i)=>{
  const b=document.createElement('button'),im=document.createElement('canvas');
  b.type='button';b.className='pick';im.width=200;im.height=220;im.setAttribute('aria-hidden','true');
  b.append(im,nombre);grupo.append(b);
  b.onclick=()=>{
   perfil=i;Array.from(grupo.children).forEach((c,k)=>c.setAttribute('aria-pressed',k===i));
   opciones();
  };
 });
 grupo.children[0].click();
}
function posicion(p){
 const lugares=[[1130,450],[1380,355],[936,475],[665,535],[325,320]];
 for(const [x,y] of lugares)if(tierra(x,y)&&transitable(p,x,y)){Object.assign(p,{x,y});return}
 for(let y=150;y<870;y+=52)for(let x=80;x<1500;x+=52)if(tierra(x,y)&&transitable(p,x,y)){Object.assign(p,{x,y});return}
}
function prepararEquipo(){
 turno=0;ola=0;respuesta=errorReto='';
 Object.assign(heroe,{perfil,nombre:jugador,numero:1,reto:null});
 for(const p of equipo()){
  if(!sala){p.tantos=0;p.aciertos=0}
  p.causante=p.aparicion=p.donacion=null;p.mov=null;p.patin=null;
 }
 if(sala>=6)Object.assign(heroe,{x:110,y:805});
 if(sala===5)Object.assign(heroe,{x:330,y:785});
 if(sala===4)Object.assign(heroe,{x:780,y:810});
 if(sala===3)Object.assign(heroe,{x:758,y:790});
 for(const p of extras){posicion(p);Object.assign(p,{d:0,reto:null,escudo:2,espera:0})}
}
function operacion(){
 const min=Math.random()<.5?10:100;
 const numero=()=>min+Math.floor(Math.random()*9*min);
 const suma=Math.random()<.5;
 let a,b;
 do{a=numero();b=numero()}while(suma?a%10+b%10<10:a<=b||a%10>=b%10);
 return {a,b,suma};
}
// El anfitrión comparte el vencimiento en tiempo de juego. El reloj local
// también acota la espera cuando el navegador ralentiza la simulación.
const segundosReto=30,limitesReto=new WeakMap();
function abrirReto(p,cofre){
 p.reto={...pregunta(p),cofre,vence:t+segundosReto};
 limitesReto.set(p.reto,performance.now()+segundosReto*1000);
 p.mov=p.patin=null;
 if(p===(anfitrion||heroe)){teclas.clear();respuesta=errorReto=''}
 if(p===heroe)patin=null;
}
function encerrar(p){
 if(p.reto||p.d||p.escudo||policia(p)||modo!=='juego')return;
 abrirReto(p,false);p.x=1412+(p.numero-1)*26;p.y=198;
 tono([400,240,155],'triangle',.2,.45);
}
function cerrarReto(p,acierto=false){
 const q=p.reto;
 if(!q)return;
 p.reto=null;p.mov=p.patin=null;
 if(p===(anfitrion||heroe)){teclas.clear();respuesta=errorReto=''}
 if(p===heroe)patin=null;
 if(q.cofre)p.cofreListo=true;
 // Otro personaje puede haber ocupado el lugar durante la pregunta.
 if(!q.cofre||!transitable(p,p.x,p.y))posicion(p);
 p.escudo=3;
 if(!acierto)return;
 p.ficha.preguntas=(p.ficha.preguntas||0)+1;
 if(q.cofre){p.poder={tipo:elegir(menu),id:++idComida,fin:t+datos.DuracionPoder};sonidoComida()}
 sonido(true);
}
function revisarReto(p){
 const q=p.reto;
 if(!q)return false;
 const real=(limitesReto.get(q)-performance.now())/1000;
 if(real<q.vence-t-.1)q.vence=t+real;
 if(q.vence-t<=1e-8||real<=0){cerrarReto(p);return false}
 return true;
}
function resolver(p,n){
 if(modo!=='juego'||!revisarReto(p)||n!==solucion(p.reto))return false;
 cerrarReto(p,true);return true;
}
function contestar(e){
 e.preventDefault();
 if(e.repeat)return;
 if(/^\d$/.test(e.key)&&respuesta.length<4){respuesta+=e.key;errorReto=''}
 if(e.key==='Backspace')respuesta=respuesta.slice(0,-1);
 if(e.key==='Enter'&&respuesta){
  if(invitado)enviar({resultado:Number(respuesta)});
  else resolver(heroe,Number(respuesta));
  if(heroe.reto){const q=heroe.reto;errorReto=Number(respuesta)===solucion(q)?'':'Inténtalo otra vez'}
  respuesta='';
 }
}
function agenteHumano(p){
 if(p.wc||p.reto||!policia(p)||p.d||modo!=='juego')return;
 if(competitivo)for(const q of equipo())if(q!==p&&!q.reto&&!q.d&&!q.escudo&&distancia(p,q)<=separacion+3){
  encerrar(q);p.ficha.capturas++;anotar(p,true);
 }
 // En solitario o en equipo la misión del policía es atrapar a los vecinos.
 if(!competitivo){
  const q=vecinos.find(v=>v.tipo<3&&!v.d&&distancia(p,v)<=separacion+3);
  if(q){q.d=Duracion;q.objetivo=null;q.enojo=false;p.ficha.capturas++;premiar(q,p.numero)}
  for(const v of jefes())if(!v.entrada&&distancia(p,v)<=separacion+3){p.ficha.capturas++;huir(v,p.numero)}
 }
}
function doble(dt){
 if(sala!==3||modo!=='juego'||jefes().length||(!competitivo&&ola>=meta()/2))return;
 if(!anuncio){anuncio=1.8;tono([160,320,180],'triangle',.25,.6)}
 anuncio-=dt;if(anuncio>0)return;
 anuncio=0;ola++;destellar();
 for(const [x,lanza] of [[102,false],[1410,true]]){
  const p={x,y:451,jefe:true,lanza,tipo:6,dir:lanza?-1:1,d:0,pasos:[],recalcular:0,entrada:0,alerta:1,brillo:t,recarga:2};
  if(!transitable(p,p.x,p.y))posicion(p);
  vecinos.push(p);jefe=p;
 }
}
function rival(p,dt){
 if(p.abuela)return abuela(p,dt);
 if(p.lanza&&!heroe.d&&!heroe.reto){
  p.recarga-=dt;
  if(p.objetivo){
   p.aviso-=dt;
   if(p.aviso<=0){nubes.push(p.objetivo);p.objetivo=null;p.recarga=3}
   return;
  }
  if(p.recarga<=0){apuntar(p);p.recarga=.4}
 }
 perseguir(p,dt);
}
let fondoFeria=null;
function paisaje(n=sala){
 if(n===3&&fondoFeria){
  g.drawImage(fondoFeria,0,0,1560,1000);
  return;
 }
 g.fillStyle='#382947';g.fillRect(0,0,1560,1000);
 if(n>=6)sueloNuevo();
 else if(n===5)dibujarParque();
 else{
 if(n<3)g.drawImage(fondos[n],0,0);
 const x=n>=3?30:970;
 barra(x,91,1548-x,827,['#b56254','#6445ac','#328b88','#b74a77','#354990'][n]);
 barra(x,110,1530-x,790,['#f9d5a4','#454e82','#a7e5cc','#ffdf94','#8ee2ed'][n],0);
 for(let i=x+35;i<1520;i+=67)for(let j=143;j<900;j+=65)circulo(i,j,4,'#ffffff45');
 if(n===4)pistaPatines();
 if(n===3){
  for(let i=0;i<18;i++)barra(34+i*83,111,82,43,i%2?'#fff1d6':'#ef6078',13);
  circulo(750,519,174,'#f47a90',5);circulo(750,519,154,'#fff2c4',4);texto('★',750,523,145,'#ffb32a',6);
 }
 if(n<3){
  const centro=1240;
  circulo(centro,438,127,['#ffae88','#8379db','#6fc7b6'][n],3);
  circulo(centro,438,113,'#fff1c7');circulo(centro,438,103,['#ffae88','#8379db','#6fc7b6'][n]);
  texto(['☀','★','♫'][n],centro,438,86,'#fff5cc',4);
 }
 for(const [a,b,w,h] of n===4?parque:n===3?feria:ala){
  barra(a,b+6,w,h,tinta,16);barra(a+3,b+3,w-6,h-6,['#e7775a','#7856bd','#46ada1','#609ce2','#e16494'][n],13);
  for(let i=1;i<=3;i++)texto('★',a+w*i/4,b+h/2,25,'#ffdc62',3);
 }
 }
 barra(1380,110,150,120,tinta);barra(1390,119,130,100,'#6c7493');
 for(let i=0;i<5;i++)barra(1400+i*26,128,7,89,tinta);
 etiqueta('CÁRCEL',1454,133,116,'#fff2a4');
 if(n===3){
  fondoFeria=document.createElement('canvas');
  fondoFeria.width=canvas.width;fondoFeria.height=canvas.height;
  fondoFeria.getContext('2d',{alpha:false}).drawImage(canvas,0,0);
 }
}
function gorra(){
 barra(-19,-38,38,13,'#204a98');barra(-22,-28,44,6,tinta);
 texto('★',0,-32,14,'#ffdf4c');
}
function dibujarJefe(p){
 g.scale(.9,.9);
 if(p.abuela){dibujarAbuela(p);return}
 if(p.agente){g.scale(.65,.65);personaje(0,0,30,p.dir);g.scale(1/.65,1/.65);gorra();baliza(p)}
 else calabu(p);
}
function avatar(p){
 if(p.escudo)circulo(0,-9,35,'#58eaffaa',3);
 circulo(0,0,22,p===heroe?'#ffe156':'#74edfa',3);
 g.save();g.scale(.585,.585);
 personaje([-1,1,0,2,0][p.perfil],0,31,p.dir,p.d,p.duracion||Duracion);g.restore();
 vestir(p);if(policia(p))gorra();else texto('★',0,8,13,'#ffde30',2);

}
function mostrarJugadores(){
 for(const p of equipo()){
  const color=p===heroe?'#ffe35b':'#94faff';
  if(p.aparicion){
   const {x,y,inicio}=p.aparicion,edad=t-inicio;
   if(edad>=0&&edad<.8){
    g.save();
    if(edad<.46&&!reducido?.matches){
     for(const [a,b] of [[0,y],[1560,y],[x,90],[x,915]]){
      for(let i=5;i>=0;i--){
       const k=Math.min(1,1-edad/.46+i*.018);
       g.globalAlpha=1-i*.16;
       circulo(x+(a-x)*k,y+(b-y)*k,10-i,color,2);
      }
     }
    }else{
     g.globalAlpha=Math.min(1,(.8-edad)*3);
     const radio=reducido?.matches?45:35+(edad-.46)*125;
     g.lineWidth=6;g.strokeStyle=color;g.beginPath();g.arc(x,y,radio,0,Math.PI*2);g.stroke();
     if(!reducido?.matches)texto('✦',x,y,105,'#fff8b0',3);
    }
    g.restore();
   }
  }
  const pos=visual(p);
  if(p.nombre)texto(p.nombre+(codigo?'  ♥'+p.vidas:''),Math.max(112,Math.min(1448,pos.x)),Math.min(903,pos.y+39),18,color,5);
  const aviso=!p.recuperando&&p.donacion&&t-p.donacion.inicio<1.4;
  const x=Math.max(175,Math.min(1385,pos.x)),y=Math.max(142,pos.y-72);
  if(aviso){
   const gana=p.donacion.deltaVida>0;
   etiqueta(gana?'♥ +1  ¡Salvado!':'♥ −1  ¡Vida cedida!',x,gana?y:Math.min(882,pos.y+79),190,gana?'#c0fc77':'#ffb6cc');
  }else if(p.recuperando){
   const donar=puedeDonar(heroe,p);
   const accion='Toca para donar ♥';
   etiqueta((donar?accion+'   ':'')+Math.ceil(p.d)+' s',x,y,donar?300:80,'#ffb6cc');
  }
 }
}
function panel(){
 if(modo==='juego'||modo==='puerta')mostrarJugadores();
 if(heroe.recuperando&&(modo==='juego'||modo==='puerta')){
  const segundos=Math.ceil(heroe.d);
  const y=heroe.y<450?760:214;
  barra(464,y-48,632,98,'#30213ef5',22);
  texto('Espera '+segundos+(segundos===1?' segundo':' segundos')+' para recuperarte',780,y-12,28,'#ffdf68');
  texto(equipo().some(p=>puedeDonar(p,heroe))?'Volverás con 3 vidas o pueden donarte una ahora':'Volverás con 3 vidas y 2 s de escudo',780,y+21,19);
 }
 if(competitivo&&(modo==='puerta'||modo==='juego')&&equipo().length<2)etiqueta('Esperando a otro jugador…',780,175,320,'#ffdf77');
 if(heroe.reto&&(modo==='juego'||modo==='puerta')){
  const q=heroe.reto;
  g.fillStyle='#22183299';g.fillRect(0,90,1560,826);
  barra(392,254,776,480,'#ffd34f',36);barra(400,262,760,464,tinta,30);
  const queda=Math.max(0,Math.min(segundosReto,q.vence-t)),color=queda<=5?'#ff9990':'#9bf4e5';
  texto(q.cofre?'¡Cofre sorpresa!':'¡Estás en la cárcel!',780,315,43,'#ffdc56');
  texto(Math.ceil(queda)+' s',508,361,25,color);
  barra(568,353,520,16,'#62457a',8);
  if(queda>0)barra(568,353,520*queda/segundosReto,16,color,8);
  texto(q.cofre?'Acierta y gana una comida':q.titulo?'Para salir, responde la pregunta':'Para salir, resuelve esta operación',780,406,28);
  if(q.titulo){
   texto(q.titulo,780,475,29,'#b2fa78');
   texto(q.opciones.map((s,i)=>(i+1)+'. '+s).join('     '),780,524,24);
   texto(respuesta||'?',780,567,31,'#ffda43');
  }else texto(q.a+(q.suma?' + ':' − ')+q.b+' = '+(respuesta||'?'),780,514,62,'#b2fa78');
  texto(errorReto,780,608,25,'#ffb994');
  texto(tactil?'Toca tu respuesta y pulsa ✓':q.titulo?'Escribe 1, 2 o 3 y pulsa Enter':'Escribe el resultado y pulsa Enter',780,655,24);
  texto(q.cofre?'Al llegar a cero, el cofre se cierra sin premio.':'Al llegar a cero, sales sin perder vidas.',780,697,18,'#ffdc84');
 }
 texto(codigo?'PARTIDA  '+codigo:'INDIVIDUAL',1183,33,29,'#ffda43');
 texto(codigo?(competitivo?'COMPETITIVO':'COLABORATIVO')+'  •  '+equipo().length+(extras.length?' jugadores':' jugador'):perfiles[perfil],1183,69,18);
 if(!tactil)texto('B  ♫  '+(conMusica&&!mudo?'ON':'OFF'),1480,955,17,'#ffda43');
 if(mundo?.aire&&modo==='juego'){if(poderDe(heroe))etiqueta(comidas[heroe.poder.tipo].nombre+' '+Math.ceil(heroe.poder.fin-t)+' s',1195,139,185,'#ffe564')}
 else if(poderDe(heroe)&&modo==='juego')indicadorPoder();
 else if(!tactil)texto(competitivo?(modo==='puerta'?'¡Todos a la zona verde!':tiempo()+'   •   Rival +30   /   Vecino +10'):codigo?'Esc • Salir de la partida':policia(heroe)?'Atrapa por contacto':sala===3?'¡Dos jefes por ronda!':sala===5?'Nada menos de 3 s': 'E • Baño, cofre o ventilador',1240,954,15);
 if(mundo?.agua&&modo==='juego')avisoLago();
 if(sala===3&&anuncio)etiqueta('¡Llegan dos jefes!',780,200,230,'#ffdc62');
}
