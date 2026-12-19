// El anfitrión baraja los destinos. La semilla basta para reconstruir el plano en cada navegador.
const destinos={
 parque:{nombre:'PARQUE',aire:true,agua:true,carga:['rama','banco','pelota'],riesgos:['lluvia','ovni','ciclon']},
 escuela:{nombre:'ESCUELA',suelo:'#ffdc99',acento:'#328484',piezas:['pupitre','libros','muro'],riesgos:['sismo']},
 teatro:{nombre:'TEATRO',suelo:'#a892ca',acento:'#bf3961',piezas:['butacas','caja','piano'],riesgos:['sismo']},
 bosque:{nombre:'BOSQUE',suelo:'#82c676',acento:'#186859',aire:true,agua:true,piezas:['pino','troncos','pino'],carga:['rama','troncos'],riesgos:['ciclon','lluvia','ovni']},
 zoo:{nombre:'ZOO',suelo:'#ffdf97',acento:'#ce6b36',aire:true,piezas:['palma','cebra','caja'],carga:['caja','pelota','rama'],riesgos:['ovni','ciclon','lluvia','sismo']},
 plaza:{nombre:'PLAZA',suelo:'#a8cdde',acento:'#4073a6',aire:true,piezas:['banco','farol','muro','caja'],carga:['banco','caja','cono'],riesgos:['sismo','lluvia','ciclon','ovni']}
};
const ultimaSala=datos.Metas.length-1;
const campistas=[[370,280],[868,194],[1368,416],[103,586],[637,820],[1140,798]];
let itinerario=[],plano=null,mundo=null,clima=null,decorado=null;
function generarMundo({tema,semilla}){
 const d=destinos[tema],objetos=[];
 let z=semilla;
 const azar=()=>((z=(Math.imul(1664525,z)+1013904223)>>>0)/4294967296);
 if(tema==='parque')return {...d,tema,objetos:arboles.map(a=>[...a,'arbol'])};
 // Las franjas entre celdas quedan libres para caminar, incluso con cuatro jugadores.
 for(const x of [228,490,752,1014,1260])for(const y of [263,506,733]){
  if(d.agua&&x>300&&x<1150)continue;
  if(azar()<.21&&y!==506)continue;
  const tipo=d.piezas[Math.floor(azar()*d.piezas.length)];
  const w=['pino','farol','palma'].includes(tipo)?56:tipo==='caja'?76:144;
  const h=tipo==='muro'?42:tipo==='caja'?76:60;
  objetos.push([Math.round(x-w/2+azar()*28-14),Math.round(y-h/2+azar()*34-17),w,h,tipo]);
 }
 return {...d,tema,objetos};
}
function montarPlano(p){
 plano=p;mundo=p?generarMundo(p):null;decorado=fondoLago=null;
}
function prepararMundo(n,reintento){
 if(!n)itinerario=[];
 if(!itinerario.length&&n>=6){
  itinerario=Object.keys(destinos).filter(k=>k!=='parque');
  for(let i=itinerario.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [itinerario[i],itinerario[j]]=[itinerario[j],itinerario[i]];
  }
 }
 if(!reintento||!plano)montarPlano(n<5?null:{tema:n===5?'parque':itinerario[n-6],semilla:Math.floor(Math.random()*4294967296)});
 else montarPlano(plano);
 clima=mundo?{reloj:0,proximo:7,proximoGiro:10,ciclo:0,volando:[],quitados:[],crecida:0}:null;
 if(mundo?.aire)girarViento();
}
function girarViento(){
 const anterior=clima.direccion;
 clima.direccion=anterior==null?Math.floor(Math.random()*8):(anterior+1+Math.floor(Math.random()*7))%8;
 const a=clima.direccion*Math.PI/4;
 clima.u=Math.cos(a);clima.v=Math.sin(a);
 clima.fuerza=anterior==null?1+Math.floor(Math.random()*3):1+(clima.fuerza+Math.floor(Math.random()*2))%3;
}
const tormenta=()=>clima?.tipo==='ciclon'&&clima.reloj>=clima.inicio;
const intensidad=()=>tormenta()?4:clima.fuerza;
function soplar(n,dt){
 const k=1-Math.exp(-4.2*dt),f=[0,45,86,132,205][intensidad()];
 n.viento+=(clima.u*f-n.viento)*k;
 n.vertical=(n.vertical||0)*(1-k)+clima.v*f*k;
 n.vientoUsado=true;
}
const llueve=p=>modo==='juego'&&(tormenta()||clima?.tipo==='lluvia'&&clima.reloj>=clima.inicio)&&
 (!clima.mitad||(p.x<780?-1:1)===clima.mitad);
const peligroso=p=>!p.d&&!p.reto&&!p.wc&&!p.escudo;
function provocar(tipo){
 if(!mundo?.riesgos.includes(tipo))return false;
 const inicio=clima.reloj+2.2;
 const blanco=elegir(equipo().filter(peligroso))||heroe;
 Object.assign(clima,{tipo,inicio,fin:inicio+({sismo:4,ovni:2.7,lluvia:10,ciclon:10})[tipo],
  mitad:tipo==='lluvia'?elegir([-1,1]):0,foco:{x:blanco.x,y:blanco.y},rayo:null,lanzar:inicio,proximoRayo:inicio,
  sacudidas:[],atrapados:[],arranque:false});
 return true;
}
function moverEscombros(dt){
 const c=clima;
 if(c.reloj>=c.lanzar){
  c.lanzar=c.reloj+.96;
  const candidatos=mundo.objetos.map((a,i)=>i).filter(i=>!c.quitados.includes(i)&&mundo.objetos[i][4]!=='muro');
  let x,y,tipo;
  if(!c.arranque&&candidatos.length){
   const i=elegir(candidatos),[a,b,w,h,k]=mundo.objetos[i];
   c.arranque=true;c.quitados.push(i);x=a+w/2;y=b+h/2;tipo=k;
   actualizarSolidos();
  }else{
   // Proyectar un carril hacia atrás hasta el borde de barlovento.
   const px=160+Math.random()*1230,py=190+Math.random()*620;
   const d=Math.min(Math.abs(c.u)<.001?Infinity:(px-(c.u>0?12:1548))/c.u,Math.abs(c.v)<.001?Infinity:(py-(c.v>0?95:915))/c.v);
   x=px-c.u*d;y=py-c.v*d;tipo=elegir(mundo.carga);
  }
  c.volando.push({x,y,tipo,sale:c.reloj+.85});
 }
 for(let i=c.volando.length-1;i>=0;i--){
  const o=c.volando[i];
  if(c.reloj<o.sale)continue;
  o.x+=c.u*298*dt;o.y+=c.v*298*dt;
  const p=equipo().find(q=>peligroso(q)&&distancia(q,o)<42);
  if(p)conJugador(p,()=>tumbar(1.45));
  if(p||o.x<0||o.x>1560||o.y<80||o.y>930)c.volando.splice(i,1);
 }
 if(c.reloj>=c.proximoRayo){
  const p=elegir(equipo().filter(peligroso));
  if(p)c.rayo={x:p.x,y:p.y,cae:c.reloj+1.55};
  c.proximoRayo=c.reloj+3.4;
 }
 const r=c.rayo;
 if(r&&!r.cayo&&c.reloj>=r.cae){
  r.cayo=true;
  for(const p of equipo())if(peligroso(p)&&distancia(p,r)<72)conJugador(p,()=>tumbar(1.5));
 }
}
function actualizarSolidos(){
 muebles=mundo.objetos.filter((a,i)=>!clima.quitados.includes(i)).map(a=>a.slice(0,4));
 muebles.push([1380,110,150,120]);
 fondoLago=null;
}
function sacudir(){
 const c=clima;
 for(const p of equipo()){
  if(!peligroso(p)||c.sacudidas.includes(p.numero))continue;
  for(const [i,[x,y,w,h]] of mundo.objetos.entries()){
   if(c.quitados.includes(i))continue;
   const [a,b]=temblor(i);
   if(Math.hypot(Math.max(x+a-p.x,0,p.x-x-a-w),Math.max(y+b-p.y,0,p.y-y-b-h))<=22){
    c.sacudidas.push(p.numero);conJugador(p,()=>tumbar(1.45));break;
   }
  }
 }
}
function temblor(i){
 if(clima?.tipo!=='sismo'||clima.reloj<clima.inicio)return [0,0];
 const fase=(clima.reloj-clima.inicio)*7+i;
 return [32*Math.cos(fase),28*Math.sin(fase)];
}
function actividadMundo(dt){
 const c=clima;if(!c)return;
 c.reloj+=dt;
 if(mundo.aire&&c.reloj>=c.proximoGiro-1e-8){c.proximoGiro+=10;girarViento()}
 if(!c.tipo&&c.reloj>=c.proximo){
  if(aventura.evento==null||aventura.fin<=t)provocar(mundo.riesgos[c.ciclo++%mundo.riesgos.length]);
 }
 const activo=c.tipo&&c.reloj>=c.inicio;
 if(mundo.agua){
  const crecer=activo&&(c.tipo==='lluvia'||c.tipo==='ciclon');
  c.crecida=Math.min(1,Math.max(0,c.crecida+(crecer?dt/6:-dt/8)));
 }
 if(!activo)return;
 if(c.tipo==='sismo')sacudir();
 if(c.tipo==='ciclon')moverEscombros(dt);
 if(c.tipo==='ovni'){
  for(const p of equipo())if(peligroso(p)&&!c.atrapados.includes(p.numero)&&distancia(c.foco,p)<97){
   c.atrapados.push(p.numero);p.d=p.duracion=1.65;p.abducido=t+1.65;p.superFin=0;p.patin=null;
   if(p===heroe)patin=null;
  }
 }
 if(c.reloj>=c.fin){
  c.tipo=null;c.proximo=c.reloj+9+Math.random()*4;c.volando=[];c.rayo=null;
 }
}

// El decorado estático se pinta una vez. Los objetos móviles se dibujan encima.
function sueloNuevo(){
 const {tema,suelo,acento}=mundo;
 if(!decorado){
  barra(16,92,1528,824,acento,30);barra(30,110,1500,790,suelo,24);
  if(tema==='escuela'){
   for(let i=0;i<19;i++)barra(36,137+i*41,1488,3,'#d79755');
   for(let i=0;i<10;i++)barra(72+151*i,145,65,730,'#ffefd138');
   barra(538,113,484,100,'#a45938');barra(547,122,466,82,'#236561');
   texto('A B C    ✎    7 + 8 = 15',780,163,31,'#fff8cb');
   for(let i=0;i<5;i++)circulo(525+i*127,506,48,['#ff9777','#8bc3ef','#c9e061','#fa878c','#b29be4'][i]);
  }else if(tema==='teatro'){
   barra(648,119,268,780,'#b32958');barra(662,119,240,780,'#ffcc67');barra(670,119,224,780,'#d54b67');
   for(let i=0;i<20;i++){
    barra(40+i*66,110,68,67+i%2*18,'#852549',24);barra(43+i*66,110,54,55+i%2*18,'#df4667',23);
    circulo(69+i*66,156,7,'#fff59e');
   }
   for(let j=0;j<4;j++)texto('★',780,270+j*175,64,'#ffc668',3);
  }else if(tema==='plaza'){
   for(let i=0;i<21;i++)for(let j=0;j<11;j++)barra(37+i*71,115+j*71,68,68,(i+j)%2?'#c3ddeb':'#b3d1e8',6);
   barra(30,351,1500,105,'#525876',0);barra(561,110,125,790,'#525876',0);
   for(let i=0;i<23;i++)barra(43+i*65,400,37,6,'#ffdd7d');
   for(let i=0;i<12;i++)barra(620,127+i*64,6,34,'#ffdd7d');
   for(let i=0;i<7;i++)barra(710+i*17,362,11,80,'#fffdea',2);
  }else{
   for(let i=0;i<240;i++){
    const x=53+(i*379)%1440,y=128+(i*193)%740;
    oval(x,y,7,3,'#70412d29');if(i%8===0)texto(tema==='zoo'?'🐾':'✿',x,y,18,i%3?'#fff6bb':'#ff9897');
   }
   if(tema==='bosque'){
    oval(778,501,431,281,'#4c9f66');oval(778,501,420,272,'#ecc385');oval(778,501,372,234,'#96cf68');
    for(let i=0;i<18;i++)texto('✦',80+74*i,143,17,'#fbff86');
   }else{
    barra(56,355,1452,101,'#f9ac5d',44);barra(56,352,1452,93,'#ffeabe',44);
    for(let i=0;i<17;i++)barra(46+i*78,110,77,43,i%2?'#fff7d2':'#37ad9c',15);
    texto('★  Z O O  ★',780,390,38,'#ff9053',4);
   }
  }
  decorado=document.createElement('canvas');decorado.width=1560;decorado.height=1000;
  decorado.getContext('2d').drawImage(canvas,0,0);
 }else g.drawImage(decorado,0,0);
 if(mundo.agua)aguaVariable();
 mundo.objetos.forEach(([x,y,w,h,k],i)=>{
  if(clima.quitados.includes(i))return;
  const [u,v]=temblor(i);
  if(clima.tipo==='sismo')barra(x-54,y-54,w+108,h+108,'#ff384951',39);
  g.save();g.translate(x+w/2+u,y+h/2+v);objeto(k,w,h);g.restore();
 });
}
function objeto(k,w,h){
 const x=-w/2,y=-h/2;
 oval(2,h/2,w*.61,12,'#38275841');
 if(k==='arbol'){tronco(0,0);return}
 if(['pino','palma','farol'].includes(k)){
  barra(-11,-83,22,110,'#633b3a');barra(-6,-83,9,105,'#ba7654');
  if(k==='pino'){
   for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(0,-84-i*26);g.lineTo(-60+i*10,1-i*31);g.lineTo(60-i*10,1-i*31);g.closePath();
    g.fillStyle=['#127659','#209760','#7fce60'][i];g.fill();g.strokeStyle='#1d5d49';g.lineWidth=4;g.stroke();
   }
  }else if(k==='palma'){
   for(let i=-2;i<3;i++){g.save();g.translate(0,-82);g.rotate(i*.98);oval(0,-26,18,42,i%2?'#26895c':'#85c649',3);g.restore()}
   for(let i=-1;i<=1;i++)circulo(i*16,-71+i%2*7,10,'#98502d',2);
  }else{
   barra(-25,-107,50,53,tinta);barra(-19,-100,38,38,'#fff4a5');barra(-31,-112,62,10,tinta);circulo(0,-119,8,tinta);
   barra(-26,4,52,23,tinta);
  }
  return;
 }
 if(k==='pelota'){circulo(0,0,32,'#f96969',4);circulo(0,0,20,'#ffeda9');circulo(0,0,11,'#5fcde2');return}
 if(k==='cono'){barra(-34,19,68,15,tinta);barra(-23,-7,46,30,'#ff752e');barra(-17,-18,34,16,'white');barra(-10,-37,20,22,'#ff752e');return}
 if(k==='rama'||k==='troncos'){
  for(let i=-1;i<=1;i++){barra(x,i*20-9,w,21,'#814636');circulo(x+12,i*20,11,'#ffca7b',2)}
  if(k==='rama')oval(26,-28,23,15,'#71c037',3);
  return;
 }
 barra(x,y,w,h+5,tinta,11);barra(x+4,y+4,w-8,h-4,'#b46445',8);
 switch(k){
  case 'pupitre':
   barra(x+4,y+3,w-8,h-12,'#ffa84f');barra(-46,-19,49,31,'#fffcde',3);
   for(let j=0;j<3;j++)barra(-39,-13+7*j,34,3,'#749ecc');
   barra(14,-6,38,9,'#ee5369');break;
  case 'libros':
   for(let i=0;i<9;i++)barra(x+7+i*15,-24+i%3*4,12,48-i%3*4,['#ffcb50','#61d4d4','#fd7783'][i%3],3);
   break;
  case 'butacas':
   for(let i=-1;i<=1;i++){barra(i*46-21,-34,43,61,'#921d45');barra(i*46-19,-31,38,28,'#ff7793');barra(i*46-18,1,36,18,'#ee4268')}break;
  case 'piano':
   barra(x+2,y,w-4,h,tinta);texto('♫',0,-16,26,'#ffd558');
   for(let i=0;i<13;i++){barra(x+7+i*10,0,9,26,'#fffbe4',2);if(i%3)barra(x+3+i*10,0,7,15,tinta,1)}break;
  case 'muro':
   for(let i=0;i<4;i++)for(let j=0;j<2;j++)barra(x+4+i*34,y+4+j*18,32,16,(i+j)%2?'#ff9561':'#dd7359',3);
   break;
  case 'caja':
   for(let i of [-1,1]){g.save();g.rotate(i*.785);barra(-42,-6,84,12,'#ffc76e');g.restore()}break;
  case 'cebra':
   barra(x+4,y+3,w-8,h-5,'#fff9d9');for(let i=-3;i<=3;i++)barra(i*18-4,-26,9,49,tinta,4);
   texto('🦓',0,-30,52);break;
  default:for(let i=-1;i<=1;i++)barra(x+4,i*18-7,w-8,13,'#ffb66b',4);
 }
}
function aguaVariable(){
 const r=clima.crecida;
 for(const [a,b,c] of [[329,196,'#ffedb3'],[322,190,'#78ebe1'],[305,175,'#37c7d6'],[272,153,'#229bbe']])oval(778,501,a+r*78,b+r*58,c);
 for(let i=0;i<18;i++)barra(778+Math.sin(i*13)*226+(reducido?.matches?0:Math.sin(t+i)*13),501+Math.cos(i*7)*97,23,4,'#b8ffff98');
}
function molinillo(){
 const c=clima,n=intensidad();
 g.save();g.translate(1214,954);
 barra(-110,-31,219,69,'#241832',17);
 g.save();g.translate(-70,1);g.rotate(c.direccion*Math.PI/4);
 barra(0,-3,33,6,'#fff6aa',1);
 g.beginPath();g.moveTo(45,0);g.lineTo(28,-10);g.lineTo(28,10);g.fillStyle='#ffe664';g.fill();
 if(!reducido?.matches)g.rotate(t*n*1.85);
 for(let j=0;j<4;j++){
  g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.lineTo(7,-19);g.lineTo(-11,-19);g.closePath();g.fillStyle=j%2?'#63e6ff':'#ff7386';g.fill();
 }
 circulo(0,0,5,'#fff3b8');g.restore();
 texto(['','Suave','Medio','Fuerte','Ciclón'][n]+' · '+Math.ceil(c.proximoGiro-c.reloj)+' s',34,-10,17);
 for(let i=0;i<4;i++)barra(-18+i*27,7,23,10,i<n?['#80edc7','#8ae980','#ffcb5f','#ff6d78'][i]:'#524060',4);
 g.restore();
}
let ultimoAvisoMundo='';
function efectosMundo(){
 const c=clima;
 if(!c||modo!=='juego')return;
 if(mundo.aire)molinillo();
 if(!c.tipo){ultimoAvisoMundo='';return}
 const aviso=c.reloj<c.inicio;
 const titulo={sismo:'Terremoto · ¡Aléjate de los objetos!',lluvia:'Lluvia a la '+(c.mitad<0?'izquierda':'derecha')+(mundo.agua?' · ¡Sube el lago!':''),ciclon:'Ciclón · ¡Esquiva objetos y rayos!',ovni:'¡OVNI! Sal del círculo violeta'}[c.tipo];
 const id=c.tipo+aviso+(c.rayo?.cayo?c.rayo.cae:'');
 if(ultimoAvisoMundo!==id){
  ultimoAvisoMundo=id;
  tono(c.rayo?.cayo?[170,72,53]:c.tipo==='ovni'?[430,780,510,990]:aviso?[493,330,493]:[198,148,110],'triangle',.16,.45);
 }
 g.save();g.beginPath();g.rect(30,110,1500,790);g.clip();
 if(c.tipo==='lluvia'||c.tipo==='ciclon'){
  const izq=c.mitad===1?780:30,ancho=c.mitad?750:1500;
  g.fillStyle=aviso?'#6b81cb24':'#294b9561';g.fillRect(izq,110,ancho,790);
  if(!aviso){
   const reloj=reducido?.matches?0:t;
   g.strokeStyle='#cbf8ffc0';g.lineWidth=2.4;g.beginPath();
   for(let i=0;i<ancho*.15;i++){
    const x=izq+(i*247+reloj*(130+clima.u*112))%ancho,y=110+(i*121+reloj*710)%790;
    g.moveTo(x,y);g.lineTo(x+clima.u*10,y+17);
   }
   g.stroke();
  }
  for(const o of c.volando){
   const falta=o.sale-c.reloj;
   if(falta>0){texto('!',Math.max(57,Math.min(1500,o.x)),Math.max(138,Math.min(872,o.y)),49,'#ffdd58',6);continue}
   g.save();g.translate(o.x,o.y);circulo(0,0,33,'#ffa54894',2);
   if(!reducido?.matches)g.rotate(-falta*4);
   const escala=['arbol','pino','palma','farol'].includes(o.tipo) ? .32 : .55;
   g.scale(escala,escala);objeto(o.tipo,90,64);g.restore();
  }
  const r=c.rayo;
  if(r&&c.reloj<r.cae+.35){
   circulo(r.x,r.y,72,r.cayo?'#fff2a091':'#ff4c706b',3);
   texto('⚡',r.x,r.y,43,'#ffea4f',3);
   if(r.cayo){
    g.strokeStyle='#fff490';g.lineWidth=8;g.beginPath();g.moveTo(r.x-23,110);g.lineTo(r.x+27,r.y-94);g.lineTo(r.x-13,r.y-100);g.lineTo(r.x,r.y);g.stroke();
   }
  }
 }
 if(c.tipo==='ovni'){
  const {x,y}=c.foco;
  circulo(x,y,97,'#9b4ada66',4);
  const h=y<275?144:-144;
  g.save();g.translate(x,y);
  g.fillStyle=aviso?'#e3a9ef66':'#dfffa2ab';g.beginPath();g.moveTo(-24,h);g.lineTo(-93,0);g.lineTo(93,0);g.lineTo(24,h);g.fill();
  oval(0,h-14,38,30,'#9dfbff',4);oval(0,h-15,23,21,'#a7ed60',3);
  for(const i of [-1,1])oval(i*9,h-17,5,8,tinta);
  oval(0,h,65,17,'#9557ce',4);
  for(let i=-2;i<=2;i++)circulo(i*23,h,5,'#fff686');
  g.restore();
 }
 g.restore();
 etiqueta(titulo+(aviso?'  '+Math.ceil(c.inicio-c.reloj)+' s':''),780,heroe.y<225?861:133,540,'#fff19a');
}
function flotarOvni(p){
 const falta=p.abducido-t;
 const arriba=p.y<275?1:-1;
 g.translate(0,arriba*(reducido?.matches?0:127*(1-falta/1.65)));
 const tam=Math.min(1,.25+falta*.68);g.scale(tam,tam);avatar({...p,d:0});
}
