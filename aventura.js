// Las decisiones de partida las toma el anfitrión. Cada navegador guarda solo puntos.
let aventura={},anunciado='',saldo=0,contado=0;
const trajes=['Sin disfraz','Dinosaurio','Astronauta','Ninja','Pirata','Robot','Unicornio','Abuelo','Pollo gigante'];
const precios=[0,0,0,0,50,120,220,350,500];
const tintes=['','#88ef61','#c8edff','#bf96ff','#ff9898','#98ffff','#ffa7f4','#ffde82','#fff080'];
function tienda(){
 try{saldo=Number(localStorage.getItem('pedottes.estrellas'))||saldo}catch{}
 const lista=elemento('disfraz');
 if(!lista)return;
 const moverTraje=paso=>{
  const libres=precios.filter(p=>p<=saldo).length;
  const i=(Number(lista.value)+paso+libres)%libres;
  lista.value=i;
  elemento('trajeActual').textContent=trajes[i];
 };
 moverTraje(0);
 elemento('anteriorTraje').onclick=()=>moverTraje(-1);
 elemento('otroTraje').onclick=()=>moverTraje(1);
 const siguiente=precios.find(p=>p>saldo);
 elemento('pistaTraje').textContent=siguiente?'Juega para desbloquear más. Faltan '+(siguiente-saldo)+' pts.':'¡Tienes todos los disfraces!';
 elemento('saldo').textContent=saldo+' pts de vestuario';
}
let ultimoTraje=-1;
function probarVestuario(){
 const traje=preferencias().traje;
 if(ultimoTraje===traje)return;
 ultimoTraje=traje;
 document.querySelectorAll('#equipo canvas').forEach((im,i)=>{
  // Reutilizar el dibujo del juego antes de pintar el fondo del menú.
  g.clearRect(0,0,200,220);g.save();g.translate(100,147);g.scale(2,2);
  avatar({perfil:i,dir:1,d:0,traje});g.restore();
  const ctx=im.getContext('2d');ctx.clearRect(0,0,200,220);
  ctx.drawImage(canvas,0,0,200,220,0,0,200,220);
 });
}
function contabilizar(){
 if(!heroe.ficha)return;
 const valor=heroe.ficha.puntos+heroe.ficha.bono;
 if(valor<=contado)return;
 saldo+=valor-contado;contado=valor;
 try{localStorage.setItem('pedottes.estrellas',String(saldo))}catch{}
}
const preferencias=()=>({traje:Number(elemento('disfraz')?.value)||0,curso:elemento('curso')?.value||'cuentas'});
function vestir(p){
 if(!p.traje||p.d)return;
 const c=tintes[p.traje];
 barra(-13,0,26,13,c,4);
 for(const x of [-12,12])circulo(x,4,5,c,1);
 g.save();if(policia(p))g.translate(0,-14);
 switch(p.traje){
  case 1:
   for(let i=-1;i<=1;i++)circulo(i*11,-40+Math.abs(i)*3,6,'#ff9d43',2);
   barra(-20,-39,40,15,c);for(const x of [-11,11])circulo(x,-33,5,'white',2);
   for(const x of [-11,11])circulo(x+p.dir,-33,2,tinta);
   break;
  case 2:
   circulo(0,-16,25,'#8bebff44');g.beginPath();g.arc(0,-16,24,0,Math.PI*2);
   g.strokeStyle='white';g.lineWidth=4;g.stroke();
   for(const x of [-25,25])barra(x-4,-21,8,16,'#7ab8fb');
   break;
  case 3:
   barra(-21,-35,42,16,'#383553');barra(-21,-11,42,10,'#383553');
   barra(-20,-27,40,6,c);barra(-32*p.dir-8,-24,20,6,c);
   break;
  case 4:
   barra(-22,-33,44,9,tinta);barra(-15,-44,30,16,tinta);
   texto('★',0,-36,16,'#ffdb5a');circulo(-8,-16,6,tinta);break;
  case 5:
   barra(-2,-48,4,15,tinta);circulo(0,-49,5,'#ff6373',2);
   barra(-21,-37,42,13,'#90b4cc',3);for(const x of [-23,23])barra(x-4,-24,8,18,c,3);
   for(const x of [-10,0,10])circulo(x,-30,3,c);break;
  case 6:
   for(let i=0;i<5;i++)circulo(-16+i*8,-31,7,['#ff92bd','#ffd85a','#baf884','#75dcff','#bda1ff'][i],1);
   for(let i=0;i<6;i++)barra(i-6,-37-3*i,12-2*i,4,i%2?'#fff5d7':'#ffa9d2');break;
  case 7:
   for(const x of [-17,17])circulo(x,-25,9,'#ebe5e7',2);
   for(const x of [-9,9])circulo(x,-15,7,'#a5f7ff55',2);
   for(const x of [-5,5])circulo(x,-7,5,'white');break;
  case 8:
   for(const x of [-7,0,7])circulo(x,-39,6,'#ff5256',2);
   barra(-22,-38,44,15,c);barra(-8,-29,16,8,'#ff9244');
   for(const x of [-12,12])circulo(x,-32,3,tinta);
 }
 g.restore();
}
const temas=[
 [['¿Cuál es un mamífero?','Delfín','Tiburón','Rana',1],['¿Dónde está México?','África','América','Europa',2],['¿Qué significa «green»?','Rojo','Azul','Verde',3],['¿Qué sigue?  3, 6, 9…','10','11','12',3],['¿Qué planeta habitamos?','Marte','Tierra','Venus',2],['¿Qué animal pone huevos?','Gallina','Gato','Vaca',1]],
 [['¿Qué río pasa por París?','Sena','Támesis','Danubio',1],['¿Qué sigue?  2, 6, 12, 20…','26','28','30',3],['¿Qué animal es un marsupial?','Panda','Koala','Nutria',2],['Pasado de «go» en inglés','Goes','Gone','Went',3],['¿Quién pintó el Guernica?','Picasso','Dalí','Monet',1],['¿Cuánto es 15 % de 240?','24','36','48',2]]
];
const elegir=a=>a[Math.floor(Math.random()*a.length)];
function pregunta(p){
 if(p.curso==='cuentas'||!p.curso||Math.random()<.25)return operacion();
 const [titulo,...resto]=elegir(temas[Number(p.curso==='reto')]);
 return {titulo,correcta:resto.pop(),opciones:resto};
}
const solucion=q=>q.correcta??(q.suma?q.a+q.b:q.a-q.b);
const tareas=['3 personas','2 mascotas','30 s sin caer','3 tiros con acierto','1 impacto con viento','1 rescate','2 capturas'];
function prepararMision(p,o){
 const opciones=policia(p)?[2,6]:[0,1,2,3,4];
 if(codigo&&!competitivo)opciones.push(5);
 Object.assign(p,{curso:['mixto','reto'].includes(o.curso)?o.curso:'cuentas',
  traje:Number.isInteger(o.traje)&&trajes[o.traje]?o.traje:0,mision:elegir(opciones),carga:0,
  wc:0,superFin:0,intocableDesde:t,hecha:false,racha:0,aciertoPrevio:0,cofreListo:false});
}
function nuevaAventura(){
 contado=0;anunciado='';
 for(const p of equipo())prepararMision(p,p===heroe?preferencias():p);
 const sitio=(otro)=>{
  const libres=[];
  for(let x=135;x<1350;x+=110)for(let y=202;y<850;y+=103){
   const q={x,y};
   if(libre(x,y,47)&&(!mundo?.agua||!dentroAgua(x,y,115))&&(!otro||distancia(q,otro)>390)&&
    equipo().every(p=>distancia(p,q)>145)&&ventiladores.every(f=>distancia(f,q)>160))libres.push(q);
  }
  return elegir(libres);
 };
 const wc=sitio();
 aventura={wc,cofre:sitio(wc),fiestero:elemento('fiestero')?.value==='si',proximo:t+25+Math.random()*15,abuela:t+5};
}
function avanceMision(p,n){
 const f=p.ficha;
 if(n){
  if(n.vientoUsado)f.viento=true;
  if(n.turno&&p.aciertoPrevio!==n.turno){
   p.racha=p.aciertoPrevio===n.turno-1?p.racha+1:1;p.aciertoPrevio=n.turno;
  }
 }
 if([f.gente>=3,f.gatos+f.perros>=2,t-p.intocableDesde>=30,p.racha>=3,f.viento,f.rescates,f.capturas>=2][p.mision])p.hecha=true;
}
function medalla(p){
 const f=p.ficha;
 return f.rescates?'Ángel del equipo':f.preguntas?'Cerebrito':f.capturas?'Superagente':f.viento?'Domavientos':
 f.gatos+f.perros>f.gente?'Encantamascotas':precision(f)>=80?'Puntería de oro':f.gente?'Rey del caos':'Explorador';
}
function ocupar(p){
 if(modo!=='juego'||p.d||p.reto)return;
 if(p.wc){vaciar(p);return}
 if(ventiladores.length&&cerca(p))return tocar(p);
 const cercaDe=q=>q&&distancia(q,p)<75&&visible(p,q);
 if(cercaDe(aventura.wc)){
  const dentro=equipo().find(q=>q.wc);
  if(dentro){aventura.golpe=t+.7;tono([180,120],'square',.08,.16);return}
  if(!transitable(p,aventura.wc.x,aventura.wc.y)){aventura.golpe=t+.7;return}
  Object.assign(p,aventura.wc,{wc:t+5,escudo:5.1,mov:null,patin:null,superFin:0});
  if(p===heroe)patin=null;
 }else if(!p.cofreListo&&cercaDe(aventura.cofre)){
  p.reto={...pregunta(p),cofre:true};p.mov=null;
  if(p===heroe){teclas.clear();respuesta=errorReto=''}
 }else tocar(p);
}
function vaciar(p){
 const sale=t>=p.wc;
 p.wc=0;p.escudo=1;
 if(!sale)return;
 const [u,v]=rumbos.find(([x,y])=>transitable(p,p.x+x*55,p.y+y*55))||[0,-1];
 p.patin={u,v,fin:t+.7};if(p===heroe)patin=p.patin;
 tono([620,190,340,90],'sine',.19,.48);
}
function legendario(p){
 if(modo!=='juego'||p.d||p.reto||p.wc||p.carga<5||p.superFin||policia(p))return;
 p.superFin=t+2;p.carga=0;tono([120,260,420],'triangle',.15,.7);
}
const eventos=['Apagón','Ventiladores a tope','Suelo enjabonado','Invasión de gatos','Gravedad cero','Lluvia de corazones'];
const activo=i=>modo==='juego'&&aventura.evento===i&&t<aventura.fin;
function empezarEvento(i){
 Object.assign(aventura,{evento:i,fin:t+7,proximo:t+25+Math.random()*15});
 if(i===1)for(const f of ventiladores){f.previo=f.activo;f.activo=true}
 if(i===3)for(let j=0;j<3;j++){
  const q=lugarLejano();if(!q)break;
  vecinos.push({...crearVecinos([[q.x,q.y]])[0],tipo:3,intruso:true});
 }
 if(i===5)for(let j=0;j<4;j++)crearCorazon();
}
function finEvento(){
 for(const f of ventiladores){
  if(f.previo!=null){f.activo=f.previo;delete f.previo}
  if(f.visitante?.p.intruso)f.visitante=null;
 }
 for(let i=vecinos.length-1;i>=0;i--)if(vecinos[i].intruso)vecinos.splice(i,1);
 aventura.evento=null;
}
function actividadExtra(dt){
 if(t>=aventura.fin&&aventura.evento!=null)finEvento();
 if(t>=aventura.proximo&&!clima?.tipo)empezarEvento(elegir(mundo?.aire?[0,2,3,4,5]:[0,1,2,3,4,5]));
 for(const p of equipo()){
  if(p.d||p.reto){if(p.d)p.intocableDesde=t;p.superFin=0;continue}
  avanceMision(p);
  if(p.wc){
   p.carga=Math.min(5,p.carga+dt*1.4);
   if(t>=p.wc)vaciar(p);
  }
  if(p.superFin&&t>=p.superFin){
   p.superFin=0;p.ficha.tiros++;
   nubes.push({x:p.x,y:p.y,autor:p.numero,radio:0,poder:'refresco',legendario:true,vida:.85});
   for(const v of vecinos)if(v.caza&&distancia(v,p)<300&&visible(v,p))calmar(v);
   sonido(false);
  }
 }
 if(sala===5&&t>=aventura.abuela&&!jefe){
  const a={tipo:6,jefe:true,abuela:true,d:0,dir:-1,entrada:1.8,alerta:0,brillo:t,pasos:[],recalcular:0,proxima:t+3,x:1150,y:800};
  if(!transitable(a,a.x,a.y))posicion(a);
  vecinos.push(a);jefe=a;aventura.abuela=t+16;aventura.aviso=t+2;
 }
}
function abuela(p,dt){
 if(t>=p.proxima){

  p.proxima=t+4.5;p.aerosol=t+1.2;
  nubes.push({x:p.x,y:p.y,u:0,v:0,vida:3,viento:0,rival:true,chancleta:heroe.numero});
  reaccion(p,2);
 }
 if(heroe.nado)return;
 perseguir(p,dt);
}
function guiar(n,dt){
 const destino=equipo().find(q=>q.numero===n.chancleta);
 if(!destino)return;
 const angulo=Math.atan2(destino.y-n.y,destino.x-n.x);
 n.giro??=angulo;
 const giro=Math.atan2(Math.sin(angulo-n.giro),Math.cos(angulo-n.giro));
 n.giro+=Math.sign(giro)*Math.min(Math.abs(giro),dt*1.55);
 n.u=Math.cos(n.giro);n.v=Math.sin(n.giro);
}
function deslizar(){
 for(const p of equipo()){
  if(p.d||p.reto||p.wc||p.nado||t<(p.esperaJabon||0))continue;
  const v=p===heroe?(orientar()?{u:dx,v:dy}:null):p.mov;
  if(!v||!Math.hypot(v.u,v.v)||p!==heroe&&t-p.orden>.3)continue;
  p.patin={u:v.u,v:v.v,fin:t+.55};p.esperaJabon=t+1.3;
  if(p===heroe)patin=p.patin;
 }
}
function dibujarAbuela(p){
 if(p.aerosol>t)circulo(0,-14,46,'#88eaffad',3);
 barra(-23,-7,46,32,'#69296f');barra(-20,-6,40,28,'#ea6aa7');
 for(const x of [-10,0,10])circulo(x,12,3,'#fff0b5');
 g.save();g.rotate(-.29);barra(25,-47,6,61,'#734330');barra(18,7,21,18,'#f8aa45');g.restore();
 circulo(0,-20,23,'#ffbd90',3);
 for(let i=0;i<=6;i++)circulo(23*Math.cos(i*.52),-23-20*Math.sin(i*.52),10,'#f8f6ff',2);
 for(const x of [-11,11]){
  circulo(x,-21,8,'#e5ffff',2);circulo(x+2*p.dir,-21,3,tinta);
 }
 barra(-5,-10,10,4,tinta);
 if(p.entrada>0)texto('!',0,-68,39,'#ff7587',4);
}
function decorarExtra(){
 if(modo!=='juego'||!aventura.wc)return;
 const w=aventura.wc,c=aventura.cofre;
 barra(w.x-32,w.y-33,64,67,tinta,12);barra(w.x-28,w.y-29,56,59,'#55d3db');
 barra(w.x-21,w.y-21,42,44,'#fff3d4');texto('WC',w.x,w.y,21,tinta);
 if(!heroe.cofreListo){
  barra(c.x-30,c.y-22,60,46,tinta,12);barra(c.x-26,c.y-18,52,38,'#c36642');
  barra(c.x-26,c.y-3,52,7,'#ffd54a');circulo(c.x,c.y,14,'#ffda4e',3);texto('?',c.x,c.y,19,tinta);
 }
}
function avisosExtra(){
 if(modo!=='juego'||!aventura.wc)return;
 if(activo(0)){
  g.save();g.fillStyle='#120e32b5';g.beginPath();g.rect(30,110,1500,790);g.moveTo(heroe.x+195,heroe.y);
  g.arc(heroe.x,heroe.y,195,0,Math.PI*2);g.fill('evenodd');g.restore();
 }
 const {wc,cofre,evento}=aventura;
 if((evento!=null&&activo(evento))||aventura.aviso>t){
  const s=aventura.aviso>t?'¡La abuela se quitó la chancleta!':eventos[evento];
  if(anunciado!==s){anunciado=s;reaccion({tipo:0},1,s)}
  etiqueta(s,780,132,410,'#ffcf5e');
 }else anunciado='';
 const dentro=equipo().find(q=>q.wc);
 if(dentro||distancia(heroe,wc)<75)etiqueta(aventura.golpe>t?'¡Toc, toc!':heroe.wc?'E • Salir '+Math.ceil(heroe.wc-t)+' s':dentro?'E • Llamar':'E • Baño',wc.x,wc.y-58,147,'#99faff');
 if(!heroe.cofreListo&&distancia(heroe,cofre)<75)etiqueta('E • Pregunta',cofre.x,cofre.y-50,148,'#ffdd60');
 for(const p of equipo())if(p.superFin){
  const radio=42+Math.max(0,2-p.superFin+t)*14;
  g.beginPath();g.arc(p.x,p.y,radio,0,Math.PI*2);g.strokeStyle='#ffd230';g.lineWidth=6;g.stroke();
  etiqueta('¡PUM! '+Math.ceil(p.superFin-t),p.x,p.y-91,120,'#ffda43');
 }
 const y=heroe.y<230&&heroe.x<450?876:137;
 etiqueta((heroe.hecha?'✓ +30  ':'Misión   ')+tareas[heroe.mision],190,y,293,heroe.hecha?'#c4ff87':'#fff7cf');
 if(!policia(heroe))etiqueta(heroe.carga>=5?'Q   ¡Legendario!':'Q   '+Math.floor(heroe.carga)+' / 5',190,y===137?178:835,184,heroe.carga>=5?'#bfff6b':'#ffdc59');
}
// Intermedios de fiesta. Los jugadores conservan vidas, puntos y poderes de su sala.
const juegosCortos=['¡Atrapa al pollo!','¡El suelo es lava!','¡Pasa la patata!'];
function siguiente(){
 if(!puedeAvanzar())return;
 if(!aventura.fiestero||sala%2||sala>4)return iniciar(sala+1);
 modo='mini';teclas.clear();patin=rastro=jefe=null;
 vecinos.length=nubes.length=0;muebles=[];ventiladores=[];
 const tipo=sala===4&&equipo().length===1?0:sala/2;
 aventura.mini={tipo,fin:t+20,cambio:t+(tipo===1?3.75:3),x:780,y:510,portador:1,pase:t+.8};
 for(const p of equipo())Object.assign(p,{x:280+320*(p.numero-1),y:745,d:0,patin:null,mov:null,escudo:0,tantosMini:0,aparicion:null});
}
// Probar rutas cortas y largas. Penalizar tanto a los perseguidores como a las esquinas.
function correrPollo(m,dt){
 const grupo=equipo(),solo=grupo.length===1;
 const distanciaMinima=q=>Math.min(...grupo.map(p=>distancia(p,q)));
 const d=distanciaMinima(m);
 if(d<54){
  const cerca=grupo.filter(p=>distancia(p,m)<54).sort((a,b)=>distancia(a,m)-distancia(b,m));
  cerca[0].tantosMini++;
  let mejor=-1,sitio;
  for(let i=0;i<24;i++){
   const q={x:185+Math.random()*1190,y:230+Math.random()*540};
   const margen=distanciaMinima(q);
   if(margen>mejor){mejor=margen;sitio=q}
   if(margen>400)break;
  }
  Object.assign(m,sitio,{vx:0,vy:0,decidir:0,salto:t});sonidoComida();return;
 }
 if(!m.decidir||t>=m.decidir){
  m.decidir=t+(solo ? .29 : .15);
  let mejor=-Infinity;
  const velocidad=solo?151:197;
  const carrera=d<220&&Math.sin(t*4.5)>.36?1.19:1;
  const fase=Math.random()*.26;
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12+fase,u=Math.cos(a),v=Math.sin(a);
   let valor=((m.vx||0)*u+(m.vy||0)*v)*.16+Math.random()*(solo?55:14);
   for(const radio of [74,175]){
    const q={x:m.x+u*radio,y:m.y+v*radio};
    const borde=Math.min(q.x-76,1484-q.x,q.y-165,840-q.y);
    valor+=Math.min(85,borde)*(borde<0?3:.53);
    valor+=Math.min(430,distanciaMinima(q));
    for(const p of grupo)valor-=7200/(distancia(q,p)+25);
   }
   if(valor>mejor){mejor=valor;m.ux=u*velocidad*carrera;m.uy=v*velocidad*carrera}
  }
 }
 const giro=1-Math.exp(-dt*10);
 m.vx=(m.vx||0)*(1-giro)+m.ux*giro;m.vy=(m.vy||0)*(1-giro)+m.uy*giro;
 m.x=Math.max(75,Math.min(1485,m.x+m.vx*dt));m.y=Math.max(162,Math.min(841,m.y+m.vy*dt));
}
function rondaLava(m){
 for(const p of equipo()){
  if(!p.vidas)continue;
  if(distancia(p,m)<=175){p.tantosMini++;continue}
  p.vidas--;p.quemado=t+1.28;p.d=p.duracion=.78;p.mov=null;
  if(!p.vidas)p.d=30;
  if(p===heroe)sonido(false);
 }
 if(equipo().every(p=>!p.vidas)){
  modo=codigo?'derrota':'reintento';teclas.clear();return;
 }
 m.cambio+=3.75;
 // El próximo círculo debe quedar al alcance incluso tras la caída.
 m.ultimoCentro={x:m.x,y:m.y,hasta:t+.59};
 const jugando=equipo().filter(p=>p.vidas>0);
 let sitio={x:780,y:510},mejor=Infinity;
 for(let i=0;i<36;i++){
  const q={x:240+Math.random()*1080,y:305+Math.random()*395};
  const coste=Math.max(...jugando.map(p=>distancia(q,p)))+Math.max(0,360-distancia(m,q))*2;
  if(coste<mejor){mejor=coste;sitio=q}
  if(coste<675&&distancia(m,q)>350)break;
 }
 Object.assign(m,sitio);tono([330,440,660],'triangle',.15,.26);
}
function pasoMini(dt){
 const m=aventura.mini;
 if(t>=m.fin){
  if(!m.ganadores){
   const max=Math.max(...equipo().filter(p=>p.vidas).map(p=>p.tantosMini));
   m.ganadores=equipo().filter(p=>p.vidas&&max>0&&p.tantosMini===max).map(p=>p.numero);
   aplausos();
  }
  if(t>=m.fin+2.5){
   for(const p of equipo())if(m.ganadores.includes(p.numero))p.vidas++;
   modo='resumen';iniciar(sala+1);
  }
  return;
 }
 if(m.tipo===1)for(const p of equipo())if(p.d&&p.vidas)p.d=Math.max(0,p.d-dt);
 const paso=Math.min(orientar(),Paso*dt);
 if(paso)mover(heroe,dx*paso,dy*paso);
 moverInvitados(dt);
 if(m.tipo===0){
  correrPollo(m,dt);
 }else if(m.tipo===1){
  if(t>=m.cambio)rondaLava(m);
 }else{
  const a=equipo().find(q=>q.numero===m.portador)||heroe;
  const b=equipo().find(q=>q!==a&&distancia(q,a)<54);
  if(b&&t>=m.pase){m.portador=b.numero;m.pase=t+1;sonido(false)}
  if(t>=m.cambio){for(const p of equipo())if(p!==a)p.tantosMini++;m.cambio+=3}
 }
}
function pintarMini(){
 const m=aventura.mini;
 g.fillStyle='#322242';g.fillRect(0,0,1560,1000);
 barra(30,110,1500,790,m.tipo===1?'#df5545':'#347596',22);
 for(let x=80;x<1500;x+=90)for(let y=155;y<890;y+=90)circulo(x,y,7,'#ffffff24');
 circulo(939,46,30,mudo?'#b13b5d':'#367595');texto(mudo?'×':'♫',939,46,34);
 texto(juegosCortos[m.tipo],310,52,39,'#ffdc57');
 texto(Math.max(0,Math.ceil(m.fin-t))+' s',780,51,42);
 texto(codigo,1180,54,24);
 if(m.tipo===1){
  const queda=Math.min(m.cambio,m.fin)-t;
  if(m.ultimoCentro?.hasta>t){
   const {x,y,hasta}=m.ultimoCentro;
   g.save();g.globalAlpha=(hasta-t)*1.2;circulo(x,y,175,'#873848',5);
   texto('0',x,y,62,'#ffd96c');g.restore();
  }
  circulo(m.x,m.y,175,'#86efaf',6);
  g.beginPath();g.arc(m.x,m.y,160,-Math.PI/2,-Math.PI/2+Math.max(0,queda)*2*Math.PI/3.75);
  g.strokeStyle=queda<1?'#f54a3b':'#2e995e';g.lineWidth=10;g.stroke();
  texto(m.cambio<m.fin?Math.max(0,Math.ceil(queda)):'✓',m.x,m.y,62,tinta);
 }
 if(!m.tipo){
  g.save();g.translate(m.x,m.y);g.scale(m.vx<0?-1:1,1);
  oval(0,19,28,7,'#14264066');
  const brinco=reducido?.matches?0:Math.sin(t*24)*4;
  for(const i of [-1,1])barra(i*10-5,14+i*brinco,14,7,'#ff9c31');
  g.translate(0,-Math.abs(brinco));circulo(-21,-7,11,'#ffbd56',3);
  circulo(8,-25,12,'#ff6473',3);circulo(0,0,23,'#fffbdc',3);
  oval(-12,0,13,8,'#ffdb7b',2);circulo(10,-7,4,tinta);barra(17,-2,17,9,'#ff9a29');g.restore();
 }
 for(const p of equipo()){
  const pos=visual(p);g.save();g.translate(pos.x,pos.y);avatar(p);g.restore();
  if(m.tipo===2&&p.numero===m.portador)etiqueta('¡Patata!',pos.x,pos.y-78,132,'#ffbd6b');
  if(m.tipo===1&&(p.quemado>t||!p.vidas))etiqueta(p.vidas?'¡Ay!  −1 ♥':'Fuera de la prueba',pos.x,pos.y-72,200,'#ffcf55');
  texto(p.nombre+(m.tipo===1?'  ♥ '+p.vidas:'')+'  ★ '+p.tantosMini,pos.x,pos.y+44,21,'white',4);
 }
 texto(['Toca al pollo tantas veces como puedas','¡Entra al círculo verde antes del cero o pierdes una vida!','Toca a otro para pasarle la patata. Cada 3 s puntúan quienes estén libres.'][m.tipo],780,950,26);
 if(m.ganadores)etiqueta(m.ganadores.length?'♥ +1    '+equipo().filter(p=>m.ganadores.includes(p.numero)).map(p=>p.nombre).join('  •  '):'¡Buen intento!',780,458,1210,'#ffde59');
}
