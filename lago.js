// El borde de la elipse se comparte entre dibujo, física, predicción y reapariciones.
const lago={x:778,y:501,rx:322,ry:190};
const excursionistas=[[346,305],[721,194],[1190,394],[192,628],[641,798],[1350,807]];
const arboles=[[110,208],[331,204],[899,192],[1240,238],[1400,468],[1232,715],[485,791],[157,772],[353,581],[110,384]].map(([x,y])=>[x-30,y-21,60,42]);
let cocodrilos=[],fondoLago,proximaAgua=0,sonabaAgua=false;
function dentroAgua(x,y,margen=0){
 const extra=clima?.crecida||0;
 return ((x-lago.x)/(lago.rx+margen+78*extra))**2+((y-lago.y)/(lago.ry+margen+58*extra))**2<=1;
}
const enLago=p=>!!mundo?.agua&&modo!=='mini'&&dentroAgua(p.x,p.y);
const tierra=(x,y)=>!mundo?.agua||!dentroAgua(x,y,42);
const velocidad=p=>Paso*(enLago(p) ? .60 :1)*(llueve(p) ? .7 :1);
function nuevoCoco(p){
 let sitio;
 for(let i=0;i<20;i++){
  const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*.9;
  sitio={x:lago.x+Math.cos(a)*lago.rx*r,y:lago.y+Math.sin(a)*lago.ry*r};
  if(distancia(p,sitio)>170)break;
 }
 if(distancia(p,sitio)<135)sitio={x:lago.x+(p.x>lago.x?-225:225),y:lago.y};
 return {...sitio,objetivo:p.numero,angulo:0,inicio:t};
}
function actividadLago(dt){
 const jugadores=equipo();
 for(const p of jugadores){
  const nadando=enLago(p)&&!p.d&&!p.reto;
  p.nado=nadando?(p.nado||0)+dt:0;
  if(p.nado>=3-1e-8&&!cocodrilos.some(c=>c.objetivo===p.numero))cocodrilos.push(nuevoCoco(p));
 }
 for(let i=cocodrilos.length-1;i>=0;i--){
  const c=cocodrilos[i],p=jugadores.find(q=>q.numero===c.objetivo);
  if(!p?.nado){cocodrilos.splice(i,1);continue}
  c.angulo=Math.atan2(p.y-c.y,p.x-c.x);
  const paso=Math.min(distancia(c,p),235*dt);
  c.x+=paso*Math.cos(c.angulo);c.y+=paso*Math.sin(c.angulo);
  if(distancia(c,p)<=38&&!p.escudo){
   cocodrilos.splice(i,1);p.mordisco=t+.92;p.nado=0;
   conJugador(p,()=>tumbar(1.65));
  }
 }
}
function aguaSonora(){
 const nadando=enLago(heroe)&&!heroe.d&&!heroe.reto&&modo==='juego';
 if(!nadando||mudo||!bus){sonabaAgua=false;return}
 const ahora=audio.currentTime;
 if(sonabaAgua&&ahora<proximaAgua)return;
 proximaAgua=ahora+.49;
 const ruido=audio.createBuffer(1,Math.floor(audio.sampleRate*.35),audio.sampleRate);
 const datosAgua=ruido.getChannelData(0);
 let ola=0;
 for(let i=0;i<datosAgua.length;i++){
  ola=ola*.905+(Math.random()-.5)*.25;
  datosAgua[i]=ola*Math.sin(Math.PI*i/datosAgua.length);
 }
 const fuente=audio.createBufferSource(),v=audio.createGain();
 fuente.buffer=ruido;v.gain.value=sonabaAgua ? .24 :.48;
 fuente.connect(v).connect(bus);fuente.start();
 tono([190,440,630],'sine',.066,.115,.04);tono([260,625,860],'sine',.04,.11,.17);
 sonabaAgua=true;
}
function oval(x,y,a,b,color,borde=0){
 g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=color;g.fill();
 if(borde){g.lineWidth=borde;g.strokeStyle=tinta;g.stroke()}
}
function tronco(x,y){
 oval(x+8,y+7,57,24,'#43865488');
 barra(x-21,y-58,42,72,'#643b39');barra(x-14,y-46,27,56,'#ad653b');
 for(const [u,v,r] of [[-28,-48,33],[26,-45,37],[0,-74,42]]){
  circulo(x+u,y+v,r,'#348858',4);circulo(x+u-2,y+v-6,r-5,'#63b84e');
  oval(x+u-9,y+v-19,14,7,'#a6dc59');
 }
 for(const i of [-1,1])circulo(x+i*23,y-49,7,'#ff8263',2);
}
function dibujarParque(){
 if(!fondoLago){
  barra(16,92,1528,824,'#41734e',30);barra(30,110,1500,790,'#96d96b',24);
  for(let i=0;i<205;i++){
   const x=52+(i*379)%1451,y=136+(i*193)%741;
   oval(x,y,6,3,'#78be56');
   if(i%5===0){texto('✿',x+9,y-7,17,i%2?'#fffed0':'#ff98ac',1)}
  }
  for(const [a,b,c] of [[467,297,'#72bb57'],[458,288,'#f1bd74'],[447,277,'#ffe1a1'],[374,222,'#a9df68'],[347,211,'#ffdf89'],[331,197,'#fff0b1'],[322,190,'#77ebe4'],[303,174,'#35c7d6'],[267,150,'#22adcc']])oval(lago.x,lago.y,a,b,c);
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18;
   oval(778+412*Math.cos(a),501+247*Math.sin(a),10,5,'#eac284');
  }
  for(let i=0;i<22;i++){
   const x=45+i*64;
   barra(x,111,16,46,'#98594c',4);barra(x+3,111,10,40,'#f7c487',4);
  }
  barra(36,122,1350,12,'#b1684e',4);
  for(const [x,y,w,h] of arboles.filter((a,i)=>!clima.quitados.includes(i)))tronco(x+w/2,y+h/2);
  for(const [x,y] of [[547,424],[995,588],[855,350],[625,632]]){
   oval(x,y,21,12,'#15797d');oval(x,y-3,20,11,'#73c955');
   texto('✿',x-8,y-8,20,'#ffacc7',2);
  }
  fondoLago=document.createElement('canvas');fondoLago.width=1560;fondoLago.height=1000;
  fondoLago.getContext('2d').drawImage(canvas,0,0);
 }else g.drawImage(fondoLago,0,0);
 if(clima.crecida>0){aguaVariable();return}
 for(let i=0;i<22;i++){
  const x=778+Math.sin(i*13)*223,y=501+Math.cos(i*7)*100;
  barra(x+(reducido?.matches?0:Math.sin(t*1.5+i)*12),y,17+i%4*5,4,'#c4ffff89');
 }
}
function ondasNado(p){
 oval(0,0,29,6,'#acffffba');oval(0,-2,22,4,'#269fcf');
 for(const i of [-1,1])circulo(i*29,Math.sin(t*9)*3,4,'#e8ffff');
}
function dibujarCocodrilos(){
 for(const c of cocodrilos){
  g.save();g.translate(c.x,c.y);g.rotate(c.angulo);
  const k=reducido?.matches?0:Math.sin(t*13);
  oval(-14,0,49,19,'#b2f5f799');
  for(let i=4;i>0;i--)circulo(-17-i*8,k*i*2,14-i*2,'#3f9050',2);
  oval(-9,0,25,16,'#589f40',3);
  for(const x of [-23,-12,-1])circulo(x,0,5,'#c8ec63',1);
  oval(22,0,21,13,'#275134',2);
  for(const i of [-1,1])for(let j=0;j<4;j++)circulo(14+j*7,i*11,3,'white');
  oval(22,0,20,9+k*1.6,'#91ce49',2);
  for(const i of [-1,1]){
   circulo(8,i*9,8,'#ffffcd',2);circulo(11,i*9,3,tinta);circulo(35,i*4,2,tinta);
  }
  g.restore();
 }
 for(const p of equipo())if(p.mordisco>t)etiqueta('¡ÑAM!',p.x,p.y-62,94,'#ffdd6f');
}
function avisoLago(){
 if(!enLago(heroe)||heroe.d)return;
 const n=Math.max(0,Math.ceil(3-(heroe.nado||0)));
 etiqueta(n?'Cocodrilo en '+n+' s':'¡A la orilla!',780,177,222,n?'#ffe473':'#ff95a1');
}
