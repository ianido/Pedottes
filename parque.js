// Estadísticas por sala. Solo el anfitrión contabiliza tiros válidos e impactos.
const nuevaFicha=()=>({tiros:0,aciertos:0,gente:0,gatos:0,perros:0,capturas:0,puntos:0,bono:0});
function registrarImpacto(n,blanco){
 const f=equipo().find(p=>p.numero===n.autor)?.ficha;
 if(!f)return;
 const autor=equipo().find(p=>p.numero===n.autor);
 if(!n.legendario)autor.carga=Math.min(5,(autor.carga||0)+1);
 if(!n.acerto){f.aciertos++;n.acerto=true}
 if(blanco.tipo<3)f.gente++;
 if(blanco.tipo===3)f.gatos++;
 if(blanco.tipo===4)f.perros++;
 avanceMision(autor,n);
}
const precision=f=>f.tiros?100*f.aciertos/f.tiros:0;
function bonificacion(f){
 const a=precision(f);
 return a===100?80:a>=90?40:a>=80?30:a>=70?20:a>50?10:0;
}
// El anfitrión comparte el instante inicial. Solo el dibujo interpola los puntos.
let inicioResumen=0;
const duracionConteo=1.85,esperaResumen=5;
function faseResumen(){
 const edad=modo==='resumen'?Math.max(0,t-inicioResumen):duracionConteo;
 const curva=x=>1-(1-Math.min(1,Math.max(0,x)))**2;
 const base=curva(edad/1.05),bonus=curva((edad-1.05)/.5);
 const pulso=reducido?.matches?0:Math.sin(Math.PI*Math.min(1,Math.max(0,(edad-1.55)/.30)));
 const faltan=Math.max(0,duracionConteo+esperaResumen-edad-1e-8);
 return {base,bonus,pulso,contando:edad+1e-8<duracionConteo,segundos:Math.ceil(faltan),faltan};
}
function puedeAvanzar(){
 return modo==='resumen'&&!invitado&&faseResumen().segundos===0;
}
const sobreAvance=(x,y)=>x>=389&&x<=1171&&y>=735&&y<=797;
function cerrarSala(fin){
 if(modo!=='puerta'&&modo!=='juego')return;
 if(fin==='resumen')inicioResumen=t;
 modo=fin;teclas.clear();pararMusica();
 if(fin==='derrota'){fiesta=-10;tono([370,294,220,165],'triangle',.16,.72);return}
 for(const p of equipo()){
  const f=p.ficha;
  avanceMision(p);f.bono=bonificacion(f)+(p.hecha?30:0);p.tantos+=f.bono;
  if(fin==='resumen')sumar(f.bono);else puntos+=f.bono;
 }
}
function dibujarResumen(){
 const fin=modo!=='resumen',perdio=modo==='derrota'||modo==='reintento';
 const lista=equipo().slice().sort((a,b)=>b.ficha.puntos+b.ficha.bono-a.ficha.puntos-a.ficha.bono);
 const fase=faseResumen();
 const cifras=f=>Math.floor(f.puntos*fase.base)+Math.floor(f.bono*fase.bonus);
 const acumulado=puntos-lista.reduce((resto,p)=>resto+p.ficha.puntos+p.ficha.bono-cifras(p.ficha),0);
 const mejor=lista[0].ficha.puntos+lista[0].ficha.bono;
 g.fillStyle='#191231bc';g.fillRect(0,0,1560,1000);
 barra(105,154,1350,684,'#ffce49',36);barra(112,161,1336,670,tinta,32);
 texto(fin?'GAME OVER':'¡Sala '+(sala+1)+' completada!',780,225,52,'#ffdb58');
 const campeones=lista.filter(p=>p.tantos===Math.max(...lista.map(q=>q.tantos)));
 texto(perdio?'Se acabaron las vidas • Sala '+(sala+1):fin&&competitivo?
  (campeones.length>1?'Empate final':'¡Gana '+campeones[0].nombre+'!')+'   •   '+campeones[0].tantos+' puntos':
  (fin?'¡Once salas superadas!   •   ':'')+acumulado+' puntos acumulados',780,287,26+4*fase.pulso,'#adf8ee');
 const columnas=[273,447,555,648,749,852,953,1068,1190,1320];
 ['Jugador','Personas','Perros','Gatos','Capturas','Tiros','Aciertos','Precisión','Bono','Puntos'].forEach((v,i)=>texto(v,columnas[i],357,20,'#ded3fb'));
 lista.forEach((p,i)=>{
  const f=p.ficha,total=f.puntos+f.bono,lider=total===mejor&&total>0&&fase.bonus===1,y=405+i*67;
  barra(149,y-26,1262,63,lider?'#705339':'#483457',14);
  if(lider)texto('★',176,y,24+10*fase.pulso,'#ffdd57');
  const valores=[p.nombre,f.gente,f.perros,f.gatos,f.capturas,f.tiros,f.aciertos,f.tiros?Math.floor(precision(f))+' %':'—','+'+Math.floor(f.bono*fase.bonus),cifras(f)];
  valores.forEach((v,j)=>{
   const tam=j===0?(p.nombre.length>11?15:20):j===9?25+10*fase.pulso:23;
   texto(v,columnas[j],y-6,tam,j===8&&f.bono?'#b4fa82':lider?'#ffed98':'white');
  });
  texto('✦ '+medalla(p)+'     •     '+tareas[p.mision]+(p.hecha?'   ✓ +30':'   —'),780,y+21,16,'#aef6ef');
 });
 texto('★ Mejor puntuación de la sala     •     Más de 50 % da bono     •     100 % duplica el bono máximo',780,684,21,'#ffdb75');
 if(!fin&&!puedeAvanzar()){
  const mensaje=fase.contando?'Sumando puntos…':fase.segundos?'Siguiente sala en '+fase.segundos+' s':'Espera al anfitrión';
  barra(389,735,782,62,'#594a70',22);
  texto(mensaje,780,765,26,'#fff4ce');
  if(!fase.contando){
   barra(423,787,714,6,'#30243d',3);
   barra(423,787,714*(1-fase.faltan/esperaResumen),6,'#ffce49',3);
  }
  return;
 }
 barra(389,735,782,62,'#acf473',22);
 texto(tactil?(!fin?'Ir a la sala '+(sala+2):modo==='reintento'?'Reintentar sala':'Volver al inicio'):!fin?'Ir a la sala '+(sala+2)+'   •   Clic o Enter':modo==='reintento'?'ENTER   Reintentar sala':'ENTER   Volver al inicio',780,767,26,tinta);
}
const entradas=[];
function avisarEntrada(p){
 if(nombreValido(p.nombre)&&Number.isInteger(p.perfil)&&p.perfil>=0&&p.perfil<5)
  entradas.push({nombre:p.nombre,perfil:p.perfil});
}
function bienvenida(){
 const p=entradas[0];
 if(!p)return;
 p.inicio??=performance.now();
 if(performance.now()-p.inicio>2600){entradas.shift();return}
 barra(499,115,562,104,'#ffce49',25);barra(505,121,550,92,tinta,20);
 g.save();g.translate(570,177);avatar({...p,dir:1,d:0});g.restore();
 texto('Se unió '+p.nombre,820,167,28,'#fff4a7');
}
const parque=[[190,240,225,72],[575,416,380,86],[1000,222,218,76],[280,636,162,76],[1030,590,190,81]];
const patinadores=[[260,390],[630,242],[1280,510],[425,535],[953,766],[550,563],[1070,810]];
let proximaPatrulla,proximoTiro,proximaPelea;
function reiniciarParque(){
 proximaPatrulla=t+7;proximoTiro=t+2.6;proximaPelea=t+4;pararSirena();
}
function pistaPatines(){
 barra(66,144,1427,718,'#596dcd',225);barra(84,162,1391,682,'#b8f9f4',205);
 barra(100,178,1359,650,'#7584de',192);barra(197,275,1165,456,'#85e1de',136);
 for(let i=0;i<10;i++){
  texto('➜',320+i*100,218,34,'#d6e6ff');
  texto('⬅',320+i*100,779,30,'#d6e6ff');
 }
 texto('★  CLUB  ★',770,564,42,'#4286b5');
}
function objetivoPolicia(p){
 const opciones=equipo().filter(q=>!policia(q)&&!q.d&&!q.reto);
 let q=opciones.find(q=>q.numero===p.busca);
 if(!q&&opciones.length){
  q=opciones[Math.floor(Math.random()*opciones.length)];
  p.busca=q.numero;p.pasos=[];p.recalcular=0;
 }
 if(!q)p.busca=null;
 return q;
}
function baliza(p){
 if(p.patines)for(const x of [-12,12]){
  barra(x-8,13,18,6,'#ffbc54');circulo(x-5,21,4,'#b3ebff',2);circulo(x+6,21,4,'#b3ebff',2);
 }
 if(!p.busca||modo!=='juego')return;
 const par=reducido?.matches||Math.floor(t*4)%2===0;
 barra(-19,-52,38,14,tinta,6);
 barra(-16,-50,15,10,par?'#ff536a':'#973447',4);
 barra(1,-50,15,10,!par||reducido?.matches?'#6cf4ff':'#2f68af',4);
}
// La sirena se reproduce en cada navegador, incluso con la música desactivada.
// El reloj de audio mantiene la cadencia aunque se retrasen los cuadros de vídeo.
let canalSirena=null,siguienteSirena=0,objetivoSirena=null;
function pararSirena(){
 canalSirena?.disconnect();canalSirena=null;
 objetivoSirena=null;siguienteSirena=0;
}
function actualizarSirena(){
 const objetivo=modo==='juego'&&jefe?.agente&&jefe.busca;
 if(!objetivo||!bus||mudo){
  if(canalSirena)pararSirena();
  return;
 }
 if(objetivo!==objetivoSirena){
  pararSirena();objetivoSirena=objetivo;
  canalSirena=audio.createGain();canalSirena.connect(bus);
 }
 if(audio.currentTime<siguienteSirena)return;
 siguienteSirena=audio.currentTime+2.25;
 for(let i=0;i<4;i++){
  const f=i%2?615:855;
  tono([f*.94,f,f,f],'sine',.21,.35,i*.255,canalSirena);
  tono([f*1.88,f*2,f*2],'triangle',.043,.29,i*.255,canalSirena);
 }
}
function grunido(p){
 tono(p.tipo===3?[390,270,395,264,199]:[117,95,126,91,108,68],'sawtooth',.047,.55);
}
function sonarPelea(tipo){
 for(let i=0;i<4;i++){
  const gato=tipo==='gatos'||tipo==='mixta'&&i%2===0;
  tono(gato?[380,680+i*54,910,630,311]:[165,305,228,122,89],'triangle',.16,gato?.39:.2,.17*i);
  tono(gato?[740,1130,854,482]:[105,80,116,65],'sawtooth',.047,.23,.17*i);
 }
}
function visible(a,b){
 const d=distancia(a,b);
 for(let i=8;i<d;i+=8)if(!libre(a.x+(b.x-a.x)*i/d,a.y+(b.y-a.y)*i/d,6))return false;
 return true;
}

function actividadParque(dt){
 if(t>=proximaPatrulla&&!jefes().length&&equipo().some(q=>!policia(q))){
  const agente={tipo:6,jefe:true,agente:true,patines:true,x:1320,y:185,dir:-1,d:0,alerta:1.25,entrada:.45,pasos:[],recalcular:0,brillo:t};
  if(!transitable(agente,agente.x,agente.y))posicion(agente);
  vecinos.push(agente);jefe=agente;proximaPatrulla=t+15;destellar();
 }
 if(t>=proximoTiro){
  proximoTiro=t+.7;
  for(const v of vecinos.filter(p=>p.tipo<3&&!p.d&&!p.objetivo)){
   const q=masCercano(v);
   if(!q||q.d)continue;
   conJugador(q,()=>apuntar(v));
   if(v.objetivo){
    for(const f of ventiladores)if(f.visitante?.p===v)f.visitante=null;
    avisar(v);proximoTiro=t+3+Math.random()*2;break;
   }
  }
 }
 const libres=vecinos.filter(p=>(p.tipo===3||p.tipo===4)&&!p.d&&!p.caza&&!(p.pelea>t));
 if(t>=proximaPelea){
  const pares=[];
  for(const [i,p] of libres.entries())for(const q of libres.slice(i+1))
   if(!p.mira&&!q.mira&&distancia(p,q)<145&&visible(p,q))pares.push([p,q]);
  if(pares.length){
   const [p,q]=pares[Math.floor(Math.random()*pares.length)];
   p.pelea=q.pelea=t+1.65;
   p.sonidoPelea=p.tipo===q.tipo?(p.tipo===3?'gatos':'perros'):'mixta';
   q.sonidoPelea=null;sonarPelea(p.sonidoPelea);
   p.dir=Math.sign(q.x-p.x)||1;q.dir=-p.dir;proximaPelea=t+6;
  }
 }
 for(const p of libres){
  if(p.pelea>t)continue;
  const q=equipo().find(q=>q.numero===p.mira)||masCercano(p);
  if(!q||q.d||q.reto||q.escudo||distancia(q,p)>158||!visible(p,q)){p.mira=0;continue}
  if(!p.mira){p.mira=q.numero;p.grunir=1.25;grunido(p)}
  p.dir=Math.sign(q.x-p.x)||1;
  p.grunir-=dt;
  if(p.grunir<=0){p.mira=0;p.caza=true;p.alerta=.2;avisar(p)}
 }
}
