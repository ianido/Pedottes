const fs=require('node:fs'),assert=require('node:assert/strict');
const fuente=fs.readFileSync('index.html','utf8').split('<script>')[1].split('let anterior')[0];
const canvas={getContext:()=>({})};
const probar=new Function('assert','window','Image','document',fuente+`
let semilla=77;Math.random=()=>((semilla=semilla*16807%2147483647)/2147483647);
const introducir=nombre=>{campo.value=nombre;formulario.onsubmit({preventDefault(){}})};
assert(modo==='inicio'&&!jugador);
for(const code of ['KeyM','KeyF','Space','ArrowRight','KeyE','KeyS','Enter']){
 onkeydown({code,preventDefault(){assert.fail('Control capturado al escribir')}});
}
assert(!mudo&&!teclas.size&&!nubes.length);
for(const entrada of ['','     ','<script>','123','abcdefghijklmnopqrstuvwxyz']){
 introducir(entrada);assert(!jugador&&modo==='inicio');
}
introducir(' Cometa ');assert.equal(jugador,'Cometa');assert(portada.hidden);
colocar([[411,362,1]]);const fan=ventiladores[0];
const paso=n=>{for(let i=0;i<n;i++)avanzar(.01)};
function comprobarResumen(){
 assert.equal(modo,'resumen');
 assert(t-inicioResumen<.3);inicioResumen=t;
 const inicial=sala,antes=puntos;
 pulsar('Enter',1);assert(!puedeAvanzar());
 paso(50);assert(faseResumen().base>0&&faseResumen().base<1&&!faseResumen().bonus);
 paso(70);assert(faseResumen().base===1&&faseResumen().bonus>0&&faseResumen().bonus<1);
 paso(44);assert(faseResumen().pulso>0);
 reducido.matches=true;assert.equal(faseResumen().pulso,0);reducido.matches=false;
 paso(20);assert(!faseResumen().contando&&faseResumen().segundos===5);
 for(let i=5;i>0;i--){assert.equal(faseResumen().segundos,i);paso(99);pulsar('Enter',1)}
 assert.equal(modo,'resumen');assert.equal(puntos,antes);assert(puedeAvanzar());
 invitado=true;pulsar('Enter',1);assert.equal(modo,'resumen');invitado=false;
 pulsar('Enter',1);assert.equal(sala,inicial+1);
}
function pulsar(code,n){
 onkeydown({code,preventDefault(){}});paso(n);onkeyup({code});
}
for(const k of ['ArrowRight','ArrowDown','KeyA','KeyW'])pulsar(k,10);
assert(Math.abs(heroe.x-245)<.01&&Math.abs(heroe.y-499)<.01);
pulsar('KeyM',1);assert(mudo);pulsar('KeyM',1);assert(!mudo);
const recorridos=vecinos.map(p=>[new Set(),new Set()]);
for(let i=0;i<3000;i++){
 avanzar(.01);
 vecinos.forEach((p,j)=>{
  assert(libre(p.x,p.y,18));recorridos[j][0].add(p.x);recorridos[j][1].add(p.y)
 });
}
assert(recorridos.every(r=>r.every(s=>s.size>1)));
fan.visitante=null;fan.activo=true;const p=vecinos[2];vecinos.splice(0,6,p);
Object.assign(p,{x:210,y:148,rumbo:0,cambio:3});
Object.assign(heroe,{x:210,y:330});
pulsar('Space',1);assert.equal(nubes.length,1);paso(25);
assert.equal(nubes.length,0);assert.equal(puntos,0);
pulsar('ArrowUp',40);assert(heroe.y>=290);
Object.assign(heroe,{x:250,y:470});
Object.assign(p,{x:250,y:375,rumbo:1,cambio:3});
pulsar('Space',22);assert(p.d>2.8);assert.equal(puntos,10);
const y=p.y;paso(270);assert.equal(y,p.y);paso(40);assert.equal(p.d,0);assert.notEqual(y,p.y);
vecinos.length=0;

pulsar('KeyE',1);assert(fan.activo);
Object.assign(heroe,{x:350,y:393});
pulsar('KeyE',1);assert(!fan.activo);
paso(6000);assert(!fan.activo);
Object.assign(heroe,{x:600,y:450});pulsar('Space',30);
assert.equal(nubes[0].x,600);nubes.length=0;
for(let i=0;i<3;i++){
 const [x,y]=inicio[i];
 const persona={tipo:i,x,y,d:0,rumbo:0,cambio:2};
 vecinos.push(persona);
 const antes=fan.activo;
 visitar(persona);assert(fan.visitante);
 for(let j=0;j<2000&&fan.visitante;j++){
  assert.equal(fan.activo,antes);paso(1);assert(libre(persona.x,persona.y,18));
 }
 assert(cerca(persona));assert.notEqual(fan.activo,antes);vecinos.pop();
}
pulsar('Space',17);
const nube=nubes[0];assert(nube.viento<10);
paso(5);const inicial=nube.viento;assert(inicial>0&&inicial<100);
paso(9);assert(nube.viento>inicial&&nube.viento<Viento);
paso(8);assert(nube.x>625&&nube.y<329);
const salida=nube.viento;paso(5);assert(nube.viento>0&&nube.viento<salida);
nubes.length=0;
Object.assign(heroe,{x:245,y:460});
Object.assign(p,{tipo:0,x:245,y:320,rumbo:1,cambio:2});
vecinos.push(p);
pulsar('Space',40);assert(p.enojo&&p.d);
paso(310);assert(p.objetivo&&p.aviso>0);assert.equal(nubes.length,0);
paso(120);assert(nubes[0].rival);paso(75);assert(heroe.d>0);
pulsar('KeyA',10);assert.equal(heroe.x,245);pulsar('Space',1);assert(!nubes.length);
paso(145);assert(!heroe.d&&heroe.escudo);
nubes.push({...heroe,u:1,v:0,viento:0,vida:1,rival:true});paso(1);assert(!heroe.d);
assert(heroe.aparicion&&distancia(heroe,{x:245,y:460})>300);
Object.assign(heroe,{x:245,y:460,escudo:0});
Object.assign(p,{x:245,y:320,enojo:true});
paso(1);assert(p.objetivo);pulsar('KeyA',27);paso(192);assert(!heroe.d);
nubes.length=0;
Object.assign(heroe,{x:210,y:320});
Object.assign(p,{x:210,y:144,enojo:true});
apuntar(p);assert(!p.objetivo);
nubes.push({x:p.x,y:p.y,u:0,v:1,viento:0,vida:2,rival:true});
paso(45);assert(!nubes.length&&!heroe.d);

iniciar(0);
function acertar(){
 const v=vecinos[3]; vecinos.forEach(q=>q.d=2);
 Object.assign(v,{d:0,x:207,y:360,rumbo:1,cambio:2});
 Object.assign(heroe,{x:207,y:450});
 espera=0;dx=0;dy=-1;
 pulsar('Space',18);assert(v.d>0);
}
Object.assign(heroe,{x:940,y:720});paso(2);assert.equal(sala,0);
for(let i=0;i<6;i++)acertar();
assert.equal(modo,'puerta');assert.equal(puntos,60);
pulsar('Space',5);assert.equal(nubes.length,0);
Object.assign(heroe,{x:1450,y:720});pulsar('ArrowRight',23);
const extraMision=heroe.hecha?30:0;comprobarResumen();assert.equal(sala,1);assert.equal(impactos,0);assert.equal(caidas,0);
assert(libre(heroe.x,heroe.y,18));
for(const v of vecinos){assert(libre(v.x,v.y,18));assert(ruta(v).length)}
assert(!libre(510,666,10));assert(!libre(111,188,10));
acertar();
for(let i=1;i<=3;i++){
 nubes.push({...heroe,u:1,v:0,viento:0,vida:1,rival:true});
 paso(1);assert.equal(caidas,i);paso(360);
}
assert.equal(modo,'reintento');pulsar('Enter',1);
assert.equal(sala,1);assert.equal(caidas,0);assert.equal(puntos,140+extraMision);
for(let i=0;i<8;i++)acertar();
assert.equal(modo,'puerta');assert.equal(puntos,220+extraMision);
Object.assign(heroe,{x:1453,y:722});pulsar('ArrowRight',24);
comprobarResumen();assert.equal(sala,2);assert(puntos>=140);
for(const v of [heroe,...vecinos])assert(libre(v.x,v.y,18));
function blanco(tipo){
 const v=vecinos[tipo];
 Object.assign(v,{x:316,y:342,rumbo:2,cambio:1,d:0});
 Object.assign(heroe,{x:316,y:431});dx=0;dy=-1;espera=0;
 pulsar('Space',22);assert(v.d>0);
}
blanco(5);assert.equal(personas,0);
blanco(0);assert.equal(personas,1);assert(!pendientes);
blanco(0);assert.equal(pendientes,1);assert(anuncio&&!jefe);
paso(180);assert(jefe);const primero=jefe;
for(let i=0;i<4;i++)premiar(vecinos[0]);
assert.equal(pendientes,2);assert.equal(vecinos.filter(v=>v.tipo===6).length,1);
vecinos.splice(0,6);
Object.assign(heroe,{x:526,y:809});
let rodea=false;
for(let i=0;i<1400&&!heroe.d;i++){
 paso(1);assert(jefe===primero);assert(libre(jefe.x,jefe.y,18));
 assert(distancia(heroe,jefe)>=separacion);
 if(jefe.y>540&&jefe.y<629&&jefe.x>630)rodea=true;
}
assert(rodea&&heroe.d&&caidas===1);
paso(161);assert(heroe.escudo&&caidas===1);
function espantar(){
 Object.assign(heroe,{x:500,y:791});Object.assign(jefe,{x:500,y:719,alerta:.5});
 dx=0;dy=-1;espera=0;pulsar('Space',18);assert(!jefe);
}
espantar();assert.equal(impactos,1);paso(210);
assert(jefe&&jefe!==primero);espantar();paso(210);espantar();
assert.equal(modo,'puerta');assert.equal(impactos,3);assert(!pendientes&&!jefe);
Object.assign(heroe,{x:1500,y:721});paso(1);comprobarResumen();assert.equal(sala,3);
for(let ronda=0;ronda<2;ronda++){
 paso(190);assert.equal(jefes().length,2);assert(jefes().some(p=>p.lanza));
 const lanzador=jefes().find(p=>p.lanza);
 Object.assign(lanzador,{x:580,y:680,recarga:0});Object.assign(heroe,{x:580,y:803,d:0,escudo:0});
 rival(lanzador,.01);assert(lanzador.objetivo);rival(lanzador,2);assert(nubes.at(-1).rival);
 huir(lanzador);huir(jefe);
}
assert.equal(modo,'puerta');
Object.assign(heroe,{x:1500,y:721});paso(1);comprobarResumen();assert.equal(sala,4);
for(let i=0;i<meta();i++)premiar(vecinos[0],1);
assert.equal(modo,'puerta');Object.assign(heroe,{x:1500,y:721});paso(1);comprobarResumen();assert.equal(sala,5);
for(let i=0;i<meta();i++)premiar(vecinos[0],1);
for(let i=6;i<=10;i++){
 assert.equal(modo,'puerta');Object.assign(heroe,{x:1500,y:721});paso(1);comprobarResumen();assert.equal(sala,i);
 for(let j=0;j<meta();j++)premiar(vecinos[0],1);
}
assert.equal(modo,'victoria');

assert.equal(jugador,'Cometa');pulsar('Enter',1);assert.equal(modo,'inicio');assert(!jugador&&!campo.value);introducir('Rayo Azul');assert.equal(jugador,'Rayo Azul');assert.equal(sala,0);assert.equal(puntos,0);
for(const tipo of [3,4,5]){
 iniciar(0);
 const mascota=vecinos[tipo];vecinos.splice(0,6,mascota);
 function impacto(){
  Object.assign(mascota,{x:211,y:360,rumbo:1,cambio:3});
  Object.assign(heroe,{x:211,y:465});dx=0;dy=-1;
  pulsar('Space',19);assert(mascota.d>0);
 }
 impacto();assert(!mascota.caza);paso(305);impacto();
 if(tipo===5){assert(!mascota.caza);continue}
 assert(mascota.caza);paso(305);assert(mascota.alerta>0);
 const antes=mascota.y;paso(75);assert.equal(mascota.y,antes);
 paso(55);assert(mascota.y>antes);
 pulsar('Space',25);assert(mascota.d&&!mascota.caza&&!mascota.toques);
 paso(310);assert(!mascota.d&&!mascota.caza);
 impacto();paso(310);impacto();paso(305);
 Object.assign(mascota,{x:210,y:148});
 Object.assign(heroe,{x:210,y:357});
 let rodeo=false;
 for(let i=0;i<850&&!heroe.d;i++){
  paso(1);assert(libre(mascota.x,mascota.y,18));
  if(mascota.x<79||mascota.x>338)rodeo=true;
 }
 assert(rodeo&&heroe.d&&caidas===1&&!mascota.caza);
 paso(155);assert(heroe.escudo&&caidas===1);
 mascota.caza=true;premiar();assert.equal(modo,'puerta');assert(!mascota.caza);
 paso(350);assert.equal(caidas,1);
 iniciar(1);assert(vecinos.every(v=>!v.caza&&!v.toques));
 const perseguidor=vecinos[tipo];
 Object.assign(perseguidor,{x:575,y:545,caza:true});
 for(let i=0;i<700&&!heroe.d;i++){paso(1);assert(libre(perseguidor.x,perseguidor.y,18))}
 assert(heroe.d&&caidas===1);
}
iniciar(0);
let puntosGuia=0,barras=0,avisos=0;
Object.assign(g,{measureText:()=>({width:120}),beginPath(){},fill(){},roundRect(){},stroke(){},
 arc(){puntosGuia++},fillRect(){barras++},fillText(s){if(s==='¡ESQUIVA!')avisos++}});
for(const nivel of [0,1]){
 iniciar(nivel);colocar([datos.Sitios[nivel][2]]);puntosGuia=barras=avisos=0;
 const rival=vecinos[0],tiempos=new Set();
 Object.assign(rival,{x:225,y:328});Object.assign(heroe,{x:225,y:451});
 for(let i=0;i<20;i++){
  apuntar(rival);assert(rival.aviso>=1&&rival.aviso<=1.8);tiempos.add(rival.aviso);
 }
 alertas();assert.equal(avisos,1);
 if(nivel===0){assert(puntosGuia>0&&barras===1);assert.deepEqual([...tiempos],[1.4])}
 else {assert(!puntosGuia&&!barras);assert(tiempos.size>1)}
}
iniciar(0);proximoCharco=t;paso(150);assert(!charco);
function prepararPeste(r){
 iniciar(1);assert(proximoCharco>=t+6&&proximoCharco<=t+9);
 vecinos.length=1;Object.assign(vecinos[0],{x:469,y:470,dir:1,rumbo:2,cambio:3});
 proximoCharco=t;paso(1);assert(charco&&charco.p.tipo<3);
 Object.assign(heroe,{x:charco.x+r,y:charco.y});
}
for(const r of [0,44,84,85,115]){
 prepararPeste(r);
 const {x,y}=charco;
 paso(195);assert(charco.x===x&&charco.y===y&&charco.p.x!==x-28);
 assert.equal(caidas,0);paso(62);assert(!charco);assert(proximoCharco>t+9);
 assert.equal(caidas,r<=84?1:0);
 if(r<=84){assert(heroe.d>1.3&&heroe.d<=2);paso(202);assert(heroe.escudo&&!heroe.d&&caidas===1)}
}
prepararPeste(20);heroe.escudo=3;paso(270);assert(!caidas&&!charco);
prepararPeste(20);caidas=2;heroe.vidas=1;paso(225);assert.equal(modo,'reintento');
pulsar('Enter',1);assert(!charco&&!caidas&&sala===1&&proximoCharco>t+5);
prepararPeste(20);impactos=7;premiar();paso(310);assert(!charco&&!caidas&&modo==='puerta');
iniciar(0);impactos=5;premiar();proximoCharco=t;paso(300);assert(!charco&&!caidas&&modo==='puerta');
iniciar(0);
for(const nivel of [0,1]){
 iniciar(nivel);
 const grupo=[heroe,...vecinos];
 const recorrido=grupo.map(()=>0);
 function sinCruces(){
  for(let i=0;i<grupo.length;i++){
   assert(libre(grupo[i].x,grupo[i].y,18));
   for(let j=0;j<i;j++)assert(distancia(grupo[i],grupo[j])>=separacion-1e-6);
  }
 }
 for(let i=0;i<9000;i++){
  if(i%58===0){
   teclas.clear();teclas.add(['KeyA','KeyD','KeyW','KeyS'][Math.floor(Math.random()*4)]);
  }
  if(i%520===0)vecinos[(i/520)%6].d=2.2;
  const antes=grupo.map(p=>({x:p.x,y:p.y}));
  paso(1);sinCruces();
  grupo.forEach((p,j)=>recorrido[j]+=distancia(p,antes[j]));
 }
 assert(recorrido.every(r=>r>1400));
 iniciar(nivel);
 colocar([datos.Sitios[nivel][2]]);const dormido=vecinos[3];vecinos.splice(0,6,dormido);
 Object.assign(heroe,{x:210,y:435});Object.assign(dormido,{x:210,y:370,d:3});
 pulsar('KeyW',44);assert(heroe.y>=413&&heroe.y<418);
 pulsar('KeyD',25);pulsar('KeyW',47);assert(heroe.y<320);
 Object.assign(heroe,{x:210,y:435,d:1});
 Object.assign(dormido,{d:0,rumbo:1,cambio:2});
 paso(45);assert(distancia(heroe,dormido)>=separacion&&dormido.y<heroe.y);
 iniciar(nivel);
 colocar([datos.Sitios[nivel][2]]);const humano=vecinos[0],animal=vecinos[4];
 vecinos.splice(0,6,humano,animal);
 Object.assign(humano,{x:207,y:372,rumbo:0,cambio:1});
 Object.assign(animal,{x:273,y:372,rumbo:2,cambio:1});
 for(let j=0;j<180;j++){paso(1);assert(distancia(humano,animal)>=separacion)}
 assert(distancia(humano,animal)>52);
}
iniciar(0);
iniciar(0);vecinos.length=0;
canvas.style={};
canvas.getBoundingClientRect=()=>({left:213,top:68,width:975,height:625});
const apuntarRaton=(x,y)=>canvas.onmousemove({clientX:213+.625*x,clientY:68+.625*y});
apuntarRaton(275,459);paso(10);
assert.equal(heroe.x,245);assert.equal(heroe.y,499);
assert(Math.abs(dx-.6)<1e-8&&Math.abs(dy+.8)<1e-8);
pulsar('Space',1);assert.equal(nubes[0].u,.6);assert.equal(nubes[0].v,-.8);
pulsar('KeyF',5);const parada={...heroe};paso(22);
assert(distancia(heroe,parada)===0&&heroe.x>245&&heroe.y<499);
pulsar('KeyF',80);assert(distancia(puntero,heroe)<5.01);
const llegada={...heroe};pulsar('KeyF',150);assert(distancia(llegada,heroe)<.001);
onkeydown({code:'KeyD',preventDefault(){}});
apuntarRaton(100,360);paso(5);onkeyup({code:'KeyD'});paso(5);
assert(dx===1&&dy===0&&heroe.x>llegada.x);
pulsar('Space',1);assert(nubes.at(-1).u===1);
apuntarRaton(265,403);assert(dx<0&&dy<0);
canvas.onmouseleave();const fuera={...heroe};pulsar('KeyF',10);assert.equal(distancia(fuera,heroe),0);
iniciar(0);
iniciar(0);vecinos.length=0;
const clic=(x,y,button=0)=>canvas.onclick({button,clientX:213+.625*x,clientY:68+.625*y});
for(const estado of ['inicio','reintento','victoria','puerta']){
 modo=estado;clic(350,421);assert.equal(nubes.length,0)
}
modo='juego';clic(350,421,2);clic(500,940);clic(700,52);clic(20,408);
clic(939,46);assert(mudo);clic(939,46);assert(!mudo&&!nubes.length);
heroe.d=1;clic(500,500);assert(!nubes.length);heroe.d=0;
clic(275,459);assert.equal(nubes.length,1);
assert.equal(nubes[0].u,.6);assert.equal(nubes[0].v,-.8);
clic(160,500);pulsar('Space',1);assert.equal(nubes.length,1);
paso(35);nubes.length=0;
onkeydown({code:'KeyD',preventDefault(){}});
clic(145,499);assert.equal(nubes[0].u,-1);assert.equal(nubes[0].v,0);
paso(5);assert(heroe.x>245&&dx===1);
onkeyup({code:'KeyD'});paso(32);nubes.length=0;
pulsar('KeyF',5);assert(!nubes.length);pulsar('Space',1);assert.equal(nubes.length,1);
clic(360,480);assert.equal(nubes.length,1);
canvas.onmouseleave();
let combinaciones=0;
for(let nivel=0;nivel<6;nivel++){
 const sitios=datos.Sitios[nivel];
 for(let i=0;i<sitios.length;i++)for(let j=i;j<sitios.length;j++){
  const a=sitios[i],b=sitios[j];
  if(j!==i&&Math.hypot(a[0]-b[0],a[1]-b[1])<290)continue;
  iniciar(nivel);colocar(i===j?[a]:[a,b]);combinaciones++;
  const ubicacion=JSON.stringify(ventiladores.map(f=>[f.x,f.y]));
  for(const v of [heroe,...vecinos])assert(libre(v.x,v.y,18));
  for(const f of ventiladores){
   const base=muebles.slice(0,-ventiladores.length);
   assert(!base.some(([x,y,w,h])=>f.x>x-26&&f.x<x+w+26&&f.y>y-26&&f.y<y+h+26));
   assert(f.largo>85,'corriente corta '+[nivel,i,j,f.x,f.largo]);
   assert(ruta(heroe,f,75).length);
   assert(vecinos.slice(0,3).some(v=>ruta(v,f,75).length));
   const n={x:f.x+f.dir*40,y:f.y,viento:0,u:0,v:0,vida:1};
   desplazar(n,.01);assert(n.viento*f.dir>0);
  }
  const destino=nivel===2?{x:717,y:211}:{x:1505,y:722};
  assert(ruta(heroe,destino,23).length,'puerta '+[nivel,i,j]);
  const elegida=ventiladores.at(-1);
  Object.assign(heroe,ruta(heroe,elegida,65)[0]);pulsar('KeyE',1);
  assert(!elegida.activo&&ventiladores[0].activo===(i!==j));
  paso(10);assert.equal(ubicacion,JSON.stringify(ventiladores.map(f=>[f.x,f.y])));
 }
}
console.log('Distribuciones verificadas:',combinaciones);
for(const raton of [false,true]){
 iniciar(1);vecinos.length=0;
 Object.assign(heroe,{x:370,y:805});
 rastro={tiles:[{x:405,y:805}],encima:false,fin:t+7};
 if(raton)apuntarRaton(672,805);
 pulsar(raton?'KeyF':'KeyD',12);assert(patin&&patin.u===1);
 apuntarRaton(120,150);pulsar('KeyW',80);
 assert(heroe.x>580&&heroe.y===805&&patin&&!caidas);
 paso(25);assert(!patin&&!caidas);pulsar('KeyA',6);assert(dx===-1);
 paso(650);assert(!rastro);
}
iniciar(1);paso(475);assert(rastro&&rastro.tiles.length>=5);
iniciar(1);assert(!patin&&!rastro);
vecinos.length=0;Object.assign(heroe,{x:500,y:791});
rastro={tiles:[{x:500,y:750}],encima:false,fin:t+7};
pulsar('KeyW',145);assert(heroe.y>=740&&!patin&&!caidas);
impactos=7;premiar();assert(!rastro&&!patin);
for(const distanciaInicial of [70,120,55]){
 iniciar(2);vecinos.length=1;const v=vecinos[0];
 Object.assign(v,{x:500,y:440,rumbo:1,cambio:2});
 Object.assign(heroe,{x:500+distanciaInicial,y:440});
 proximoHipo=t;paso(1);assert(hipo&&!personas&&!nubes.length);
 if(distanciaInicial===55)pulsar('KeyD',55);
 paso(185);assert.equal(caidas,distanciaInicial===70?1:0);
}
iniciar(2);paso(812);assert(hipo||proximoHipo>t||heroe.d);
pendientes=1;paso(10);assert(!hipo);
iniciar(0);
let sonidos=0,desconectado=false,cancelada=false,habla='';
const nodo=()=>({connect(destino){return destino},disconnect(){desconectado=true},start(){sonidos++},stop(){},
 gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},
 playbackRate:{},frequency:{setValueCurveAtTime(){}}});
audio={createGain:nodo,createOscillator:nodo,currentTime:0,sampleRate:44100,
 createBuffer(){return {getChannelData:()=>new Float32Array(100)}},createBufferSource:nodo};
window.AudioContext=true;
voz.cancel=()=>cancelada=true;voz.speak=f=>habla=f.text;
activar();sonido(false);const a=ultimoPedo;sonido(false);assert.notEqual(a,ultimoPedo);
eructo();aplausos();assert.equal(sonidos,62);
reaccion(vecinos[0],2);assert.equal(habla,vecinos[0].frase);
pulsar('KeyM',1);assert(mudo&&desconectado&&cancelada);
habla='';paso(115);reaccion(vecinos[0],0);assert(!habla);
eructo();aplausos();sonido(false);assert.equal(sonidos,62);
pulsar('KeyM',1);sonido(true);assert.equal(sonidos,63);
iniciar(2);pendientes=1;paso(205);
assert(jefe);caidas=2;heroe.vidas=1;pendientes=2;
Object.assign(jefe,{x:525,y:764,alerta:0});paso(1);
assert.equal(modo,'reintento');pulsar('Enter',1);
assert(sala===2&&puntos===140&&!jefe&&!anuncio&&!pendientes&&!caidas&&!personas);
const sonidosAntes=sonidos;
avisar(vecinos[3]);assert.equal(sonidos,sonidosAntes+2);const marca=ultimoDestello;
paso(20);avisar(vecinos[4]);assert.equal(sonidos,sonidosAntes+6);assert.equal(ultimoDestello,marca);
paso(201);avisar(vecinos[0]);assert(ultimoDestello>marca);
reducido.matches=true;paso(205);const fijo=ultimoDestello;avisar(vecinos[0]);assert.equal(fijo,ultimoDestello);
reducido.matches=false;
pendientes=1;paso(2);musica();assert(pista);
silencio();const sinAudio=sonidos;
musica();avisar(vecinos[4]);assert(!pista&&sonidos===sinAudio);
silencio();musica();assert(pista);paso(208);assert(jefe);
huir();assert(!pista);
pendientes=1;paso(2);musica();assert(pista);iniciar(2);assert(!pista);
voz.getVoices=()=>[{localService:true,lang:'en-US'}];habla='';
const antesVoz=sonidos;reaccion(vecinos[1],1);assert(!habla&&sonidos===antesVoz+2);
voz.getVoices=()=>[{localService:false,lang:'es-ES'}];window.navigator={onLine:true};paso(120);
reaccion(vecinos[1],1);assert.equal(habla,'¡Ay, no!');
pedirNombre();introducir('Cometa');
const variantes=new Set(),usadas=new Set();
voz.getVoices=()=>[{localService:false,lang:'es-ES'},{localService:false,lang:'es-US'}];
voz.speak=f=>{assert(!f.text.includes('Cometa'));assert.equal(f.pitch,1);assert.equal(f.rate,1);usadas.add(f.lang)};
for(let i=0;i<36;i++){
 t+=2;const v=vecinos[i%2];reaccion(v,2);variantes.add(v.frase);
}
assert.equal(usadas.size,2);assert.equal(variantes.size,3);
voz.getVoices=()=>[{localService:false,lang:'es-US'},{localService:true,lang:'es-MX'}];
let oyoNombre=false;
voz.speak=f=>{assert.equal(f.lang,'es-MX');if(f.text.includes('Cometa'))oyoNombre=true};
for(let i=0;i<24;i++){t+=2;reaccion(vecinos[0],2)}
assert(oyoNombre);
const tipos=new Set();
for(let i=0;i<2000;i++){
 const {a,b,suma}=operacion();
 assert(a>=10&&b>=10&&a<=999&&b<=999&&String(a).length===String(b).length);
 assert(suma?a%10+b%10>=10:a>b&&a%10<b%10);
 tipos.add(String(suma)+String(a).length);
}
assert.equal(tipos.size,4);
perfil=0;iniciar(2);turno=1;pendientes=1;paso(210);assert(jefe.agente);
Object.assign(jefe,{x:525,y:764,alerta:0});paso(1);
assert(heroe.reto&&caidas===0&&!jefe);
const reto=heroe.reto;
assert(!resolver(heroe,-1));assert(heroe.reto);
assert(resolver(heroe,reto.suma?reto.a+reto.b:reto.a-reto.b));
assert(heroe.escudo>0&&!heroe.reto);
codigo='12345';competitivo=true;iniciar(0);const poli={ficha:nuevaFicha(),vidas:3,tantos:0,aciertos:0,perfil:4,numero:2,x:289,y:499,d:0,escudo:0,espera:0};
extras.push(poli);orden(poli,{tiro:[1,0]});assert(!nubes.length);
paso(1);assert(heroe.reto&&heroe.x>1380);
assert.equal(foto().jugadores[0].nombre,jugador);
assert(!foto().vecinos.some(v=>v.frase));
assert.equal(poli.tantos,30);
restante=.01;paso(1);assert.equal(modo,'puerta');
assert(!heroe.reto&&libre(heroe.x,heroe.y,18)&&!heroe.ficha.preguntas);
codigo='';competitivo=false;extras.length=0;perfil=4;iniciar(0);disparar();assert(!nubes.length);
Object.assign(vecinos[0],{x:289,y:499});paso(1);assert(impactos===1);
perfil=0;iniciar(0);

codigo='12345';iniciar(0);
const azul={ficha:nuevaFicha(),vidas:3,perfil:1,numero:2,nombre:'Azul',x:320,y:499,d:0,escudo:0,espera:0};
extras.push(azul);
assert.equal(meta(),18);
vecinos.length=0;disparar(1,0);paso(25);assert(!azul.d);
for(let i=0;i<18;i++)premiar({tipo:1},1+i%2);
assert.equal(modo,'puerta');assert.equal(puntos,180);
for(let i=1;i<=3;i++){iniciar(i);assert.equal(meta(),[18,24,9,12][i])}
for(let i=0;i<6;i++){
 doble(2);assert.equal(jefes().length,2);for(const j of jefes())huir(j,1);
}
assert.equal(modo,'puerta');
competitivo=true;iniciar(0);vecinos.length=0;
Object.assign(azul,{x:320,y:499,escudo:0});
disparar(1,0);paso(22);assert(azul.d&&heroe.tantos===30&&heroe.aciertos===1);
premiar({tipo:0},2);assert.equal(azul.tantos,10);assert.equal(azul.aciertos,0);
paso(160);assert(azul.aparicion&&azul.escudo&&distancia(azul,heroe)>500);
Object.assign(azul,{x:320,y:499,escudo:0});orden(azul,{tiro:[-1,0]});paso(25);
assert(heroe.d&&azul.tantos===40&&impactos===2&&!caidas);
paso(8792);assert.equal(modo,'juego');paso(1);assert.equal(modo,'puerta');
for(let i=0;i<10;i++){
 assert.equal(sala,i);
 if(i){assert.equal(tiempo(),'1:30');restante=.01;paso(1)}
 Object.assign(heroe,{x:1450,y:720});paso(1);assert.equal(sala,i);
 Object.assign(azul,{x:1450,y:775});paso(1);comprobarResumen();
}
assert.equal(sala,10);restante=.01;paso(1);assert.equal(modo,'victoria');assert.equal(azul.tantos,120);
iniciar(0);assert.equal(azul.tantos,0);
extras.pop();paso(20);assert.equal(restante,90);extras.push(azul);
const bytes=x=>Buffer.byteLength(JSON.stringify(x));
let bruto=0,comprimido=0,base=null,recibida=null;
for(let i=0;i<200;i++){
 if(i%17===0){espera=0;disparar(1,0)}
 paso(5);
 const estado=foto(),envio=paquete(base,estado);
 const anterior={sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,vecinos,nubes,ventiladores,charco,hipo,rastro,jugadores:equipo()};
 bruto+=bytes({estado:JSON.parse(JSON.stringify(anterior,(k,v)=>['padre','pasos','visitante','historia','frase','hasta','mov','nombre','tantos','aciertos','aparicion','autor','patin'].includes(k)?undefined:v)),numero:2});
 comprimido+=bytes({...envio,numero:2,aplicado:0});
 recibida=reconstruir(recibida,JSON.parse(JSON.stringify(envio)));
 assert.deepEqual(JSON.parse(JSON.stringify(recibida,(k,v)=>v===null?undefined:v)),JSON.parse(JSON.stringify(estado,(k,v)=>v===null?undefined:v)));
 base=estado;
}
assert(comprimido<bruto*.6);console.log('200 mensajes JSON en bytes, antes y después',bruto,comprimido);
iniciar(0);teclas.add('KeyD');const inicioX=heroe.x;
controles(.02);assert(heroe.x>inicioX);
heroe.x=inicioX;reconciliar(secuencia,.02);assert.equal(heroe.x,inicioX);

competitivo=false;iniciar(0);vecinos.length=0;colocar([[411,362,1]]);
sumar(49);assert.equal(corazones.length,0);sumar(1);
assert.equal(corazones.length,1);assert(equipo().every(q=>distancia(q,corazones[0])>250));
assert(libre(corazones[0].x,corazones[0].y,18));
Object.assign(heroe,corazones[0]);paso(2);assert.equal(heroe.vidas,4);assert(!corazones.length);
Object.assign(heroe,{x:245,y:499,vidas:1});Object.assign(azul,{x:289,y:499,vidas:3});
tumbar();assert.equal(heroe.d,15);assert(heroe.recuperando);
paso(1);assert.equal(heroe.vidas,1);assert.equal(azul.vidas,2);assert(heroe.escudo&&!heroe.d);
Object.assign(azul,{vidas:1,escudo:0});conJugador(azul,()=>tumbar());paso(1499);
assert(azul.recuperando&&heroe.vidas===1&&azul.d>0);
paso(1);assert(azul.vidas===3&&Math.abs(azul.escudo-2)<1e-6&&distancia(azul,heroe)>300);
competitivo=true;iniciar(0);vecinos.length=0;colocar([[411,362,1]]);
Object.assign(azul,{x:289,y:499,vidas:1,escudo:0});conJugador(azul,()=>tumbar());
paso(10);assert(!azul.recuperando&&heroe.vidas===2&&azul.vidas===1);
const remoto={x:30,y:60};interpolar(remoto,{x:10,y:60},100);
assert.equal(visual(remoto,127.5).x,20);assert.equal(visual(remoto,160).x,30);
const salto={x:310,y:60};interpolar(salto,remoto,180);assert.equal(visual(salto,180).x,310);
const conexion={};medidas.set(conexion,{rtt:800});assert.equal(compensacion(conexion),150);
medidas.set(conexion,{rtt:180});assert.equal(compensacion(conexion),90);
function tiroRetrasado(){
 iniciar(0);vecinos.length=0;colocar([[411,362,1]]);
 Object.assign(azul,{x:245,y:499,escudo:0});Object.assign(heroe,{x:313,y:499});
 paso(20);heroe.y+=42;
 orden(azul,{tiro:[1,0]},150);paso(1);
}
tiroRetrasado();assert(heroe.d&&azul.tantos===30);
iniciar(0);vecinos.length=0;colocar([[411,362,1]]);
Object.assign(azul,{x:245,y:499,escudo:0});Object.assign(heroe,{x:313,y:499,escudo:2});
paso(20);orden(azul,{tiro:[1,0]},150);paso(1);assert(!heroe.d&&!azul.tantos);
nubes.length=0;azul.espera=0;muebles.push([278,455,12,95]);heroe.escudo=0;
paso(20);orden(azul,{tiro:[1,0]},150);paso(1);assert(!heroe.d&&!nubes.length);
onkeydown({code:'F3',preventDefault(){}});assert(mostrarRed);
onkeydown({code:'F3',preventDefault(){}});assert(!mostrarRed);

for(const [aciertos,bono] of [[0,0],[50,0],[51,10],[69,10],[70,20],[80,30],[90,40],[100,80]])
 assert.equal(bonificacion({aciertos,tiros:100}),bono);
assert.equal(bonificacion(nuevaFicha()),0);
for(const tipo of [0,3,4])registrarImpacto({autor:1},{tipo});
assert(heroe.ficha.gente===1&&heroe.ficha.gatos===1&&heroe.ficha.perros===1);
for(const duelo of [true,false]){
 competitivo=duelo;iniciar(0);azul.escudo=0;azul.vidas=heroe.vidas=1;
 tumbar();assert.equal(heroe.d,15);assert.equal(modo,'juego');
 conJugador(azul,()=>tumbar());assert.equal(modo,'derrota');paso(1600);
 assert(heroe.vidas===0&&azul.vidas===0&&modo==='derrota');
}
for(let nivel=0;nivel<11;nivel++){
 iniciar(nivel);const antes=sonidos;musica();assert(pista&&sonidos>antes);
 onkeydown({code:'KeyB',preventDefault(){}});assert(!conMusica&&!pista&&!mudo);
 onkeydown({code:'KeyB',preventDefault(){}});assert(conMusica);
}
assert.equal(new Set(canciones.map(c=>c.bpm)).size,11);
for(const [nivel,c] of canciones.entries()){
 iniciar(nivel);musica();
 assert(c.frases.every(f=>f.length===8&&/^[0-9.-]+$/.test(f)));
 const frases=new Set();let duracion=0;
 for(let i=0;i<512;i++){
  const [armonia,orden]=arreglo[Math.floor(i/64)],j=Math.floor(i/8)%8;
  frases.add(c.acordes[armonia][j]+orden[j]);
  duracion+=compasMusical(c,i,0);
 }
 assert(frases.size>=26&&duracion>100&&Math.abs(duracion-15360/c.bpm)<.001);
 const indice=nota;pararMusica();assert.equal(nota,indice);
 audio.currentTime+=.35;musica();assert(nota>indice);
}
console.log('OK música de 64 compases por sala, sin reinicio al retirarse el jefe');
iniciar(4);Object.assign(heroe,{x:480,y:370});
Object.assign(vecinos[0],{x:350,y:370});proximoTiro=t;actividadParque(.01);
assert(vecinos[0].objetivo&&vecinos[0].objetivo.rival);
const felino=vecinos[3];Object.assign(felino,{x:550,y:370});
actividadParque(.01);assert(felino.mira&&!felino.caza);
heroe.x=180;actividadParque(.01);assert(!felino.mira&&!felino.caza);
heroe.x=480;actividadParque(1.3);assert(felino.caza);
for(const [a,b,tipo] of [[3,3,'gatos'],[4,4,'perros'],[3,4,'mixta']]){
 iniciar(4);vecinos.splice(0,5);
 Object.assign(vecinos[0],{x:200,y:420,tipo:a});Object.assign(vecinos[1],{x:265,y:420,tipo:b});
 const antes=sonidos;proximaPelea=t;actividadParque(.01);
 assert(vecinos.every(q=>q.pelea>t)&&vecinos[0].sonidoPelea===tipo&&sonidos>antes);
}
proximaPatrulla=t;paso(1);assert(jefe.patines&&jefe.agente);
const elegidos=new Set();
for(let i=0;i<64;i++){jefe.busca=null;const q=objetivoPolicia(jefe);elegidos.add(q.numero);assert.equal(objetivoPolicia(jefe),q)}
assert.equal(elegidos.size,2);
const antesAlarma=sonidos;
actualizarSirena();assert.equal(sonidos,antesAlarma+8);assert(canalSirena);
actualizarSirena();assert.equal(sonidos,antesAlarma+8);
musica();assert.equal(pista.volumen,.35);
audio.currentTime+=2.26;const repeticion=sonidos;actualizarSirena();assert.equal(sonidos,repeticion+8);
silencio();actualizarSirena();assert(!canalSirena&&!pista&&sonidos===repeticion+8);
silencio();conMusica=false;actualizarSirena();musica();assert(canalSirena&&!pista);
conMusica=true;const buscado=jefe.busca;jefe.busca=null;
actualizarSirena();musica();assert(!canalSirena&&pista.volumen===1);jefe.busca=buscado;
assert(!dibujarJefe.toString().includes('hue-rotate'));
console.log('OK sirena, repetición, volumen de música y silencio');
const perseguido=objetivoPolicia(jefe);perseguido.escudo=0;encerrar(perseguido);
assert(objetivoPolicia(jefe)!==perseguido&&equipo().filter(p=>p.reto).length===1);
avisarEntrada({nombre:'Nube',perfil:2});assert.equal(entradas.at(-1).nombre,'Nube');
iniciar(0);cerrarSala('resumen');
clic(780,760);assert.equal(modo,'resumen');paso(684);clic(780,760);assert.equal(modo,'resumen');
paso(1);clic(720,620);assert.equal(modo,'resumen');clic(780,760);assert.equal(sala,1);

for(const duelo of [true,false])for(const donaHost of [true,false]){
 competitivo=duelo;codigo='12345';iniciar(0);vecinos.length=0;colocar([[411,362,1]]);
 Object.assign(azul,{x:310,y:499,escudo:0,vidas:1});heroe.vidas=1;
 const donante=donaHost?heroe:azul,receptor=donaHost?azul:heroe;
 conJugador(receptor,()=>tumbar());
 paso(1);assert(receptor.recuperando);
 if(donaHost)pulsar('KeyD',60);else for(let i=0;i<6;i++){orden(azul,{mov:[-1,0,500]});paso(10)}
 assert.equal(receptor.vidas,0);assert(receptor.recuperando&&donante.vidas===1);
 donante.vidas=2;paso(1);
 assert.equal(receptor.vidas,1);assert(!receptor.recuperando&&donante.vidas===1);
 assert.deepEqual(foto().jugadores.map(p=>p.donacion.deltaVida).sort(),[-1,1]);
}
for(const disparaHost of [true,false]){
 competitivo=true;iniciar(0);vecinos.length=0;colocar([[411,362,1]]);
 Object.assign(azul,{x:290,y:499,escudo:0});
 const autor=disparaHost?heroe:azul,victima=disparaHost?azul:heroe;
 victima.vidas=1;
 if(disparaHost)disparar(1,0);else orden(azul,{tiro:[-1,0]});
 paso(50);
 assert(victima.recuperando&&victima.causante===autor.numero&&autor.vidas===3);
 assert(!puedeDonar(autor,victima));
 const tercero={ficha:nuevaFicha(),numero:3,x:victima.x,y:545,vidas:2,d:0,perfil:2,escudo:0,espera:0};
 extras.push(tercero);paso(1);extras.pop();
 assert(!victima.recuperando&&victima.vidas===1&&tercero.vidas===1&&!victima.causante);
 victima.escudo=0;conJugador(victima,()=>tumbar());paso(1);
 assert(!victima.recuperando&&autor.vidas===2);
}
iniciar(3);musica();const pausa=nota,normal=pista;
doble(.1);musica();assert(pista!==normal&&pista.peligro&&pasoJefe>0);
audio.currentTime+=.18;musica();assert.equal(nota,pausa);
doble(2);musica();assert(jefes().length===2&&pista.peligro);
huir(jefe);musica();assert(pista.peligro);
huir(jefe);musica();assert(!pista.peligro&&nota>pausa);
console.log('OK rescate por contacto en ambos sentidos protegiendo la última vida, bloqueo del atacante y música de persecución');
competitivo=false;iniciar(0);vecinos.length=0;
crearCorazon();paso(500);crearCorazon();paso(999);
assert.equal(corazones.length,2);const antesPop=foto();
Object.assign(heroe,{x:corazones[0].x,y:corazones[0].y});paso(1);
assert.equal(heroe.vidas,3);assert.equal(corazones.length,1);assert.equal(estallidos.length,1);
const despuesPop=foto(),copiaPop=reconstruir(antesPop,paquete(antesPop,despuesPop));
assert.deepEqual(copiaPop.estallidos,despuesPop.estallidos);assert.deepEqual(copiaPop.corazones,despuesPop.corazones);
paso(50);assert(!estallidos.length);
cerrarSala('resumen');paso(800);iniciar(1);vecinos.length=0;
assert(Math.abs(corazones[0].vence-t-4.5)<1e-6);
paso(449);Object.assign(heroe,{x:corazones[0].x,y:corazones[0].y});
recogerYReanimar();paso(2);assert(heroe.vidas===4&&!corazones.length&&!estallidos.length);
console.log('OK corazones individuales de 15 s, recogida, explosión sin daño, sincronización y cambio de sala');
for(const rol of ['solo','host','guest']){
 codigo=rol==='solo'?'':'12345';invitado=rol==='guest';iniciar(0);
 botonSalir.onclick();assert(dialogoSalida.open);
 if(rol==='host')assert(elemento('detalleSalida').textContent.includes('para todos'));
 elemento('volver').onclick();assert(!dialogoSalida.open&&modo==='juego');
 onkeydown({code:'Escape',preventDefault(){}});assert(dialogoSalida.open);
 elemento('confirmarSalida').onclick();
 assert(!dialogoSalida.open&&botonSalir.hidden&&modo==='inicio'&&!codigo&&!invitado);
}
// Primer contacto en el mismo paso. El invitado entra en el radio antes que el anfitrión.
codigo="12345";extras.push(azul);competitivo=true;iniciar(3);doble(2);const [botA,botB]=jefes();
huir(botA,1);huir(botB,2);huir(botB,2);
assert.equal(botines.length,2);assert(botines.every(c=>menu.includes(c.tipo)));
botines.length=0;vecinos.length=0;
soltarComida({x:800,y:460});
const tipoComida=botines[0].tipo,conPremio=foto();
Object.assign(heroe,{x:763,y:460});Object.assign(azul,{x:837,y:460});
recogerComida([[heroe,{x:760,y:460}],[azul,{x:839,y:460}]]);
assert(!poderDe(heroe)&&poderDe(azul)===tipoComida&&!botines.length);
const ganadorRed=reconstruir(conPremio,paquete(conPremio,foto()));
assert(!ganadorRed.botines.length&&ganadorRed.jugadores[1].poder.tipo===tipoComida);
paso(999);assert(poderDe(azul));paso(1);assert(!poderDe(azul));
function probarComida(tipo){
 iniciar(0);vecinos.length=0;colocar([[411,362,1]]);Object.assign(azul,{x:760,y:445,escudo:0});
 Object.assign(heroe,{x:240,y:405,poder:{tipo,fin:t+10,id:200}});disparar(1,0);
}
probarComida('chile');paso(10);assert(nubes[0].x>290);
probarComida('frijoles');assert(nubes.length===3&&heroe.ficha.tiros===3&&nubes[1].v*nubes[2].v<0);
probarComida('ajo');muebles.push([289,347,22,93]);paso(15);assert(nubes[0].u<0&&nubes[0].rebotes===2);
probarComida('refresco');Object.assign(azul,{x:157,y:405});
vecinos.push(...crearVecinos([[338,405],[242,310]]));paso(38);
assert(azul.d&&vecinos.every(v=>v.d)&&heroe.ficha.aciertos===1&&heroe.ficha.gente===2);
probarComida('refresco');Object.assign(azul,{x:335,y:405});muebles.push([289,347,22,93]);paso(58);
assert(!azul.d&&!nubes.length);
probarComida('helado');Object.assign(azul,{x:301,y:405});paso(12);assert(azul.hielo>t&&azul.d>2.8);
probarComida('brocoli');Object.assign(azul,{x:303,y:441});paso(18);assert(azul.d&&nubes.length===1);
paso(260);assert(nubes.length===1&&heroe.ficha.aciertos===1);
iniciar(0);azul.perfil=4;azul.poder={tipo:'frijoles',fin:t+10};orden(azul,{tiro:[1,0]});
assert(nubes.length===3&&nubes.every(n=>n.estrella));azul.perfil=1;
iniciar(0);assert(!poderDe(azul)&&!botines.length);
console.log('OK seis comidas, dos jefes, recogida exclusiva, red, 10 s, escudos, cobertura y precisión');
extras.length=0;codigo='';competitivo=false;iniciar(3);activar();doble(2);
const [calabaza,rosa]=jefes();
const antesJefes=foto();
huir(calabaza,1);huir(rosa,1);huir(rosa,1);
assert.equal(explosiones.length,2);assert(explosiones[1].rosa&&!explosiones[0].rosa);
const doblePum=foto();paso(110);assert(!explosiones.length);invitado=true;
recibir({estado:antesJefes,numero:1});
const tonosJefe=sonidos;
recibir({...paquete(antesJefes,doblePum),numero:1});
assert.equal(sonidos-tonosJefe,12);
recibir({estado:doblePum,numero:1});assert.equal(sonidos-tonosJefe,12);
assert.equal(explosiones.length,2);invitado=false;
iniciar(2);turno=1;pendientes=1;paso(210);assert(jefe.agente);
huir(jefe);assert(!explosiones.length&&!botines.length);
console.log('OK explosiones simultáneas, sonido único por jefe, limpieza y retirada sin victoria');
iniciar(0);activar();invitado=true;codigo='23456';
const escena=foto();escena.vecinos[0].brillo=escena.t+.02;
const inicioRed=escena.t,sonidosIniciales=sonidos;
let fotoAnterior=null;
for(let cuadro=1;cuadro<=40;cuadro++){
 const actual=structuredClone(escena);
 actual.t=inicioRed+cuadro*.05;
 recibir({...paquete(fotoAnterior,actual),numero:1});fotoAnterior=actual;
}
console.log('Tonos de una alerta en 40 actualizaciones:',sonidos-sonidosIniciales);
assert.equal(sonidos-sonidosIniciales,1);
assert.equal(vecinos[0].brillo,escena.vecinos[0].brillo);
escena.t=inicioRed+2.1;escena.vecinos[0].brillo=escena.t;
recibir({estado:escena,numero:1});assert.equal(sonidos-sonidosIniciales,2);
invitado=false;
iniciar(0);codigo='23456';
const previoAudio=audio;let cierres=0,pausas=0;
window.AudioContext=globalThis.AudioContext=class {
 constructor(){this.state='running';this.currentTime=0}
 createGain(){return nodo()}
 close(){cierres++;this.state='closed';return Promise.resolve()}
 resume(){pausas++;this.state='running';return Promise.resolve()}
};
onkeydown({code:'KeyR',preventDefault(){}});assert(audio!==previoAudio&&bus);
assert.equal(codigo,'23456');assert.equal(modo,'juego');
audio.state='suspended';vigilarAudio();assert.equal(pausas,1);
audio.close();vigilarAudio();assert.equal(audio.state,'running');
const congelado=audio;ultimoReinicio=-Infinity;vigilarAudio(marcaAudio+2000);
assert(audio!==congelado&&cierres===2);
fraseActiva={};limiteVoz=performance.now()-1;cancelada=false;vigilarAudio();
assert(cancelada&&!fraseActiva);
silencio();vigilarAudio();assert(!bus&&mudo);
invitado=false;codigo='';competitivo=false;extras.length=0;perfil=0;iniciar(5);
assert.equal(escalaNube,.8);assert.equal(radioNube({}),8);
assert(!puedeAlcanzar({x:778,y:405,poder:'brocoli'},heroe,{x:778,y:450},28));
assert(puedeAlcanzar({x:778,y:405,poder:'brocoli'},heroe,{x:778,y:447},28));
assert(!enLago(heroe)&&vecinos.every(p=>!enLago(p)));
Object.assign(heroe,{x:778,y:501});assert.equal(velocidad(heroe),Paso*.6);
paso(299);assert(!cocodrilos.length);paso(1);assert.equal(cocodrilos.length,1);
const reptil=cocodrilos[0],antesCoco=distancia(reptil,heroe);
assert(enLago(reptil)&&antesCoco>125);
paso(1);assert(antesCoco-distancia(reptil,heroe)>velocidad(heroe)*.01);
assert.equal(foto().cocodrilos[0].objetivo,1);
heroe.x=411;paso(1);assert(!cocodrilos.length&&!heroe.nado);
Object.assign(heroe,{x:778,y:501});cocodrilos.push({...nuevoCoco(heroe),x:780,y:501});
paso(1);assert.equal(heroe.vidas,2);assert(heroe.d);paso(168);assert(!enLago(heroe));
for(let i=0;i<100;i++){reaparecer(heroe);assert(tierra(heroe.x,heroe.y)&&libre(heroe.x,heroe.y,18))}
aventura.abuela=t;actividadExtra(.01);assert(jefe.abuela);
jefe.proxima=t;abuela(jefe,.01);assert(nubes.some(n=>n.chancleta)&&jefe.aerosol>t);
for(let i=0;i<6;i++){
 iniciar(i);assert(aventura.wc&&aventura.cofre);assert(tierra(aventura.wc.x,aventura.wc.y));
 vecinos.length=0;Object.assign(heroe,aventura.wc);ocupar(heroe);assert(heroe.wc);
 paso(390);assert.equal(heroe.carga,5);paso(112);assert(!heroe.wc&&patin);
 Object.assign(heroe,aventura.cofre);ocupar(heroe);assert(heroe.reto.cofre);
 assert(resolver(heroe,solucion(heroe.reto)));assert(heroe.cofreListo&&poderDe(heroe));
}
iniciar(0);vecinos.length=0;heroe.carga=5;legendario(heroe);paso(199);assert(!nubes.length);
paso(3);assert(nubes[0].legendario&&heroe.carga===0);
for(let i=0;i<6;i++){
 empezarEvento(i);assert(activo(i));
 if(i===3)assert.equal(vecinos.length,3);
 if(i===5)assert.equal(corazones.length,4);
 finEvento();assert(!vecinos.length&&!activo(i));
}
heroe.mision=0;heroe.ficha.gente=3;avanceMision(heroe);assert(heroe.hecha);
cerrarSala('resumen');assert.equal(heroe.ficha.bono,30);
for(const nivel of [0,2,4]){
 codigo='54321';extras.splice(0,extras.length,azul);iniciar(nivel);
 aventura.fiestero=true;cerrarSala('resumen');paso(690);siguiente();
 assert.equal(modo,'mini');assert.equal(foto().aventura.mini.tipo,nivel/2);
 const vidasPrevias=heroe.vidas;heroe.tantosMini=99;
 if(nivel===2){
  const m=aventura.mini;
  for(let i=0;i<1999;i++){
   Object.assign(heroe,{x:m.x,y:m.y});
   Object.assign(azul,{x:65,y:141});paso(1);
  }
  assert(!azul.vidas&&heroe.vidas===vidasPrevias&&heroe.tantosMini===104);
 }else paso(1999);
 assert.equal(modo,'mini');paso(255);assert.equal(sala,nivel+1);assert.equal(heroe.vidas,vidasPrevias+1);
}
Object.assign(heroe,{x:780,y:500});Object.assign(azul,{x:825,y:500,d:15,vidas:0,recuperando:true});
recogerYReanimar();assert(!enLago(azul)&&azul.vidas===1);
console.log('OK parque, 100 reapariciones, rescate en lago, cocodrilo, abuela, tamaño, baño, cofre, misiones, eventos, Q y tres minijuegos');
codigo='';extras.length=0;competitivo=false;iniciar(0);iniciar(6);
assert.equal(new Set(itinerario).size,5);
assert(precios.slice(0,4).every(v=>!v)&&precios[4]===50);
for(const tema of Object.keys(destinos)){
 for(let r=0;r<10;r++){
  itinerario=[tema];iniciar(tema==='parque'?5:6);
  assert.deepEqual(mundo, generarMundo(foto().plano));
  assert.equal(ventiladores.length===0,!!mundo.aire);
  for(const p of [...vecinos,heroe])assert(libre(p.x,p.y,18),tema+' inicio '+p.x);
  assert(aventura.cofre&&aventura.wc);
  if(mundo.agua)assert(!dentroAgua(aventura.wc.x,aventura.wc.y,110));
  if(r<3){
   for(const z of [{x:1502,y:720},aventura.wc,aventura.cofre,...ventiladores])assert(ruta(heroe,z,65).length,tema+' ruta');
  }
  if(!mundo.aire){
   for(const tipo of ['ciclon','lluvia','ovni'])assert(!provocar(tipo));
   assert(!clima.direccion&&!llueve(heroe));
  }else{
   const anterior=clima.direccion;
   actividadMundo(9.99);assert.equal(clima.direccion,anterior);actividadMundo(.01);
   assert.notEqual(clima.direccion,anterior);
   assert.equal(foto().clima.direccion,clima.direccion);assert.equal(foto().clima.proximoGiro,20);
   const nube={x:110,y:800,u:0,v:0,vida:2,viento:0};
   desplazar(nube,.01);assert(nube.viento*clima.u+nube.vertical*clima.v>0);
  }
 }
}
itinerario=['escuela','bosque','zoo'];iniciar(6);
const [sx,sy,sw,sh]=mundo.objetos[0];Object.assign(heroe,{x:sx+sw+25,y:sy+sh/2});
provocar('sismo');actividadMundo(1);assert(!heroe.d);actividadMundo(1.21);assert(heroe.d&&heroe.vidas===2);
iniciar(7);provocar('lluvia');clima.mitad=-1;
actividadMundo(2.21);assert(velocidad({x:150,y:400})<Paso&&velocidad({x:1210,y:400})===Paso);
assert(!enLago({x:1140,y:501}));actividadMundo(6);assert(enLago({x:1140,y:501}));
for(let i=0;i<80;i++){reaparecer(heroe);assert(!enLago(heroe))}
actividadMundo(5);actividadMundo(8);assert(!clima.crecida&&!enLago({x:1140,y:501}));
iniciar(7);provocar('ciclon');const solidos=muebles.length;actividadMundo(2.21);assert.equal(muebles.length,solidos-1);
assert(clima.rayo&&!clima.rayo.cayo&&clima.volando.length===1);
const volador=clima.volando[0];volador.sale=0;Object.assign(heroe,{x:volador.x,y:volador.y});
actividadMundo(.01);assert(heroe.d&&heroe.vidas===2);actividadMundo(1);
assert(mundo.carga.includes(clima.volando[0].tipo));
iniciar(7);provocar('ciclon');actividadMundo(2.21);clima.volando=[];actividadMundo(1.56);
assert(clima.rayo.cayo&&heroe.vidas===2);
iniciar(8);provocar('ovni');actividadMundo(2.21);assert(heroe.abducido>t&&heroe.vidas===3);
const origenOvni={x:heroe.x,y:heroe.y};paso(170);assert(!heroe.d&&distancia(origenOvni,heroe)>300);
console.log('OK 60 mapas, rutas, disfraces, red, viento, lluvia parcial, crecida, 80 reapariciones, sismo, ciclón, objetos, rayos y OVNI');
codigo='42424';extras.splice(0,extras.length,azul);competitivo=false;iniciar(0);
Object.assign(heroe,{x:600,y:500});Object.assign(azul,{x:960,y:500});
const gallina={x:780,y:500};for(let i=0;i<30;i++)correrPollo(gallina,.01);
assert(Math.abs(gallina.y-500)>24);
Object.assign(heroe,{x:gallina.x,y:gallina.y,tantosMini:0});correrPollo(gallina,.01);
assert(heroe.tantosMini===1&&equipo().every(q=>distancia(q,gallina)>120));
iniciar(2);aventura.fiestero=true;cerrarSala('resumen');paso(690);siguiente();
paso(376);assert(heroe.vidas===2&&azul.vidas===2&&heroe.d&&azul.d);
paso(80);assert(!heroe.d&&!azul.d);
for(const p of equipo())Object.assign(p,{x:66,y:133,vidas:1});
paso(300);assert.equal(modo,'derrota');
console.log('OK pollo huye entre perseguidores, captura, lava, zona segura, caída y derrota');
// El plazo sigue corriendo también cuando no hay más jugadores en la simulación.
codigo='';competitivo=false;extras.length=0;perfil=0;iniciar(0);
encerrar(heroe);const limiteCelda=heroe.reto.vence;
paso(1500);assert(!resolver(heroe,-1));assert.equal(heroe.reto.vence,limiteCelda);
paso(1499);assert(heroe.reto);paso(1);
assert(!heroe.reto&&heroe.vidas===3&&libre(heroe.x,heroe.y,18)&&!heroe.ficha.preguntas);
iniciar(0);Object.assign(heroe,aventura.cofre);ocupar(heroe);
const correctaCofre=solucion(heroe.reto);paso(2999);
assert(heroe.reto&&heroe.reto.cofre);paso(1);ocupar(heroe);
assert(!heroe.reto&&heroe.cofreListo&&!poderDe(heroe)&&!resolver(heroe,correctaCofre));
iniciar(0);Object.assign(heroe,aventura.cofre);ocupar(heroe);paso(2999);
assert(resolver(heroe,solucion(heroe.reto))&&poderDe(heroe)&&heroe.ficha.preguntas===1);
codigo='52416';extras.push(azul);iniciar(0);vecinos.length=0;aventura.proximo=Infinity;
azul.escudo=0;encerrar(azul);paso(500);Object.assign(heroe,aventura.cofre);ocupar(heroe);
paso(2500);assert(!azul.reto&&heroe.reto);paso(500);assert(!heroe.reto&&!heroe.poder);
for(const duelo of [false,true]){
 competitivo=duelo;iniciar(0);vecinos.length=0;
 const preso=duelo?heroe:azul,cliente=duelo?azul:heroe;
 preso.escudo=0;encerrar(preso);Object.assign(cliente,aventura.cofre);ocupar(cliente);
 const estadoRetos=foto();assert(estadoRetos.jugadores.every(q=>Math.abs(q.reto.vence-estadoRetos.t-30)<.002));
 const tarde=solucion(cliente.reto);
 if(duelo){restante=.01;paso(1)}else{impactos=meta()-1;premiar({tipo:0},1)}
 assert.equal(modo,'puerta');assert(!cliente.reto&&!preso.reto&&libre(preso.x,preso.y,18));
 assert(!resolver(cliente,tarde)&&!cliente.poder&&!cliente.ficha.preguntas&&!preso.ficha.preguntas);
 assert(foto().jugadores.every(q=>!q.reto));
}
console.log('OK 30 s independientes, acierto antes del límite, error, vencimiento, puerta inmediata en ambos modos y respuesta tardía');
// Reproducción con anfitrión y dos invitados. El vecino ya va hacia el
// interruptor cuando el evento obliga a mantener encendido el ventilador.
codigo='12345';competitivo=true;extras.splice(0,extras.length,azul,poli);
for(const encendido of [false,true]){
 iniciar(0);colocar([[411,334,1]]);vecinos.splice(1);
 const vecino=vecinos[0],f=ventiladores[0];
 Object.assign(vecino,{x:307,y:334});f.activo=encendido;
 visitar(vecino,f);assert.equal(f.visitante.camino.length,3);
 empezarEvento(1);assert(f.activo);paso(80);
 assert(!f.visitante&&f.activo&&activo(1));assert.equal(foto().jugadores.length,3);
 const x=vecino.x;paso(10);assert.notEqual(vecino.x,x);
 f.visitante={p:vecino,camino:[]};paso(1);assert(!f.visitante);
 visitar(vecino,f);assert(!f.visitante);
 vecinos.length=0;paso(612);assert(!activo(1));assert.equal(f.activo,encendido);
 Object.assign(heroe,{x:350,y:334});tocar(heroe,f);assert.equal(f.activo,!encendido);
}
console.log('OK tres jugadores, llegada a un ventilador bloqueado, ruta agotada y restauración del interruptor');
{
 iniciar(3);doble(2);assert.equal(equipo().length,3);
 const [uno,dos]=jefes();
 const a=ruta(uno,heroe,24),copia=JSON.stringify(a);
 assert(a.length&&ruta(dos,azul,24).length);
 assert.equal(JSON.stringify(a),copia);
 for(const jefe of [uno,dos]){
  let previo=jefe;
  for(const paso of ruta(jefe,heroe,24).reverse()){
   assert.equal(distancia(previo,paso),16);
   assert(transitable(jefe,paso.x,paso.y,heroe));
   assert(transitable(jefe,(previo.x+paso.x)/2,(previo.y+paso.y)/2,heroe));
   previo=paso;
  }
  assert(distancia(previo,heroe)<=24);
 }
 let fondos=0,copias=0,escala;
 document.createElement=()=>({getContext:()=>({drawImage(){fondos++}})});
 Object.assign(g,{strokeText(){},setTransform(v){escala=v},drawImage(im){assert.equal(im,fondoFeria);copias++}});
 Object.assign(window,{innerWidth:975,innerHeight:625,devicePixelRatio:1});
 ajustarLienzo();paisaje();ajustarLienzo();paisaje();
 assert.equal(fondos,1);assert.equal(copias,1);assert.equal(escala,.7);
 assert.equal(canvas.width,1092);assert.equal(canvas.height,700);
 apuntarRaton(660,400);assert.equal(puntero.x,660);assert.equal(puntero.y,400);
 window.devicePixelRatio=2;ajustarLienzo();paisaje();assert.equal(fondos,2);assert.equal(escala,1);
 rendimientoFeria(22,1000);rendimientoFeria(1,8000);
 rendimientoFeria(33,1000);ajustarLienzo();assert.equal(escala,1);
 rendimientoFeria(29,1000);ajustarLienzo();assert.equal(escala,.8);
 for(let i=0;i<8;i++)rendimientoFeria(58,1000);
 ajustarLienzo();assert.equal(escala,.9);
 window.devicePixelRatio=1;ajustarLienzo();paisaje();assert.equal(fondos,3);
 iniciar(4);ajustarLienzo();assert.equal(canvas.width,1560);assert.equal(canvas.height,1000);
 assert.equal(fondoFeria,null);assert.equal(escala,1);
 console.log('OK feria con tres jugadores, dos rutas independientes, fondo reutilizado, puntero y resolución al cambiar de sala');
}
{
 perfil=0;iniciar(0);vecinos.length=0;colocar([]);
 const simular=m=>{
  m.el={firstElementChild:{style:{}},classList:{add(){},remove(){}},
   getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),setPointerCapture(){}};
  montarPalanca(m);
  return m.el;
 };
 const izq=simular(marcha),der=simular(miraMovil);
 const dedo=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0,preventDefault(){}});
 Object.assign(heroe,{x:245,y:330,escudo:0});
 extras.splice(0,extras.length,{numero:2,x:120,y:330});
 vecinos.push({x:245,y:404});
 izq.onpointerdown(dedo(1,80,50));der.onpointerdown(dedo(2,50,20));
 assert.equal(orientar(),Infinity);assert.equal(dx,1);
 procesarDisparo();assert.equal(nubes.at(-1).v,-1);
 der.onpointercancel(dedo(2));assert.equal(miraMovil.dedo,null);
 assert.equal(marcha.dedo,1);izq.onpointerup(dedo(1));assert.equal(orientar(),0);
 der.onpointerdown(dedo(3,50,50));assert.equal(tiroTactil().u,-1);
 competitivo=false;assert.equal(tiroTactil().v,1);
 competitivo=true;extras[0].escudo=1;assert.equal(tiroTactil().v,1);
 extras[0].escudo=0;muebles.push([185,300,14,60]);assert.equal(tiroTactil().v,1);
 asistencia=false;assert.equal(tiroTactil().u,1);
 espera=0;der.onpointerup(dedo(3));assert.equal(nubes.at(-1).u,1);
 assert.equal(miraMovil.dedo,null);
 console.log('OK dos dedos, disparo independiente, cancelación, asistencia, manual, aliados, escudos y cobertura');
}
{
 const previo=audio;
 let disparosDirectos=0,pausados=0;
 window.Audio=class {
  constructor(src){assert(src.startsWith('data:audio/wav;base64,UklGR'))}
  play(){disparosDirectos++;return Promise.resolve()}
  pause(){pausados++}
 };
 audio=null;mudo=false;sonido(false);eructo();assert.equal(disparosDirectos,2);
 silencio();sonido(false);assert.equal(disparosDirectos,2);assert.equal(pausados,2);
 audio=previo;delete window.Audio;
 console.log('OK efectos WAV y silencio sin Web Audio');
}
console.log('OK R, audio suspendido, cerrado y congelado, voz bloqueada y silencio');
console.log('OK salir, cancelar y Esc en individual, anfitrión e invitado');
console.log('OK animación, cuenta de cinco segundos, bloqueo de Enter y clic escalado');
console.log('OK Game Over, bonos, música, animales, patrulla, cárcel, bienvenida y 15 s de recuperación');
console.log('OK corazones, donación, espera, interpolación, compensación, cobertura, escudo y F3');
console.log('OK equipo, duelo, tiros en ambas direcciones, reaparición, cuenta atrás, puertas, red y predicción');
console.log('OK policía, cárcel, operaciones, clic izquierdo, cadencia, menús, nombres, privacidad, ratón escalado, F, teclado, Calabú, música, destellos, voces, controles, viento, rutas, cobertura, esquiva, puertas, once salas, tres caídas, reintento, victoria, reinicio, guías y tiempos por sala, persecución, calma, mordida, salida segura, colisiones mutuas, charco fijo, radio, escudo, limpieza y audio simulado');
`);
global.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
const controles={canvas,'#salir':{blur(){}},'#salida':{open:false,showModal(){this.open=true},close(){this.open=false}},'#detalleSalida':{},'#volver':{},'#confirmarSalida':{},'#inicio':{},'#aviso':{},'#nombre':{focus(){},blur(){}},form:{}};
probar(assert,{matchMedia:()=>({matches:false}),speechSynthesis:{getVoices:()=>[{localService:true,lang:'es-ES'}],cancel(){}}},class {},{querySelector:s=>controles[s],querySelectorAll:()=>[]});

// Contrato de la API sin escribir datos en la tabla pública.
async function probarRecords(){
 const api=require('./api/records.js');
 const req={method:'GET',query:{modo:'0'},headers:{'content-type':'application/json',host:'prueba.local',origin:'https://prueba.local'}};
 const res={setHeader(){},status(s){this.s=s;return this},end(){return this.s},json(a){this.a=a;return this.s}};
 const env={...process.env},original=global.fetch;
 try{
  for(const k of ['UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','KV_REST_API_URL','KV_REST_API_TOKEN'])delete process.env[k];
  assert.equal(await api(req,res),503);
  process.env.UPSTASH_REDIS_REST_URL='https://prueba.local';process.env.UPSTASH_REDIS_REST_TOKEN='prueba';
  let registro;
  global.fetch=async(url,o)=>{
   const comando=JSON.parse(o.body);
   if(comando[0]==='EVAL')registro=[comando.at(-1),comando.at(-2)];
   return {ok:true,json:async()=>({result:comando[0]==='EVAL'?1:registro})};
  };
  const post={...req,method:'POST',body:{modo:0,apodo:'Sol',perfil:2,sala:11,pts:380}};
  assert.equal(await api({...post,body:{...post.body,apodo:'<hola>'}},res),400);
  assert.equal(await api(post,res),204);
  assert.equal(await api(req,res),200);
  assert.deepEqual(res.a,[{apodo:'Sol',perfil:2,sala:11,pts:380}]);
  console.log('OK API de récords con almacenamiento simulado y sin credenciales');
 }finally{process.env=env;global.fetch=original}
}
probarRecords().catch(e=>{console.error(e);process.exitCode=1});
