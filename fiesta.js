// Sonidos sintetizados localmente. El bus se desconecta al silenciar para
// que tampoco se oigan aplausos ya programados al volver a activar el audio.
let bus,ultimoPedo=-1,ultimaVoz=-5;
const voz=window.speechSynthesis;
voz?.getVoices();
// El audio es local. Nunca reiniciar la sesión WebRTC para cambiar el dispositivo.
let fraseActiva=null,limiteVoz=0,relojAudio=0,marcaAudio=0,ultimoReinicio=-Infinity;
let avisoAudio=0,proximoIntento=0;
function cancelarVoz(){
 fraseActiva=null;limiteVoz=0;voz?.cancel();
}
function desconectarAudio(){
 pararSirena();pararMusica();bus?.disconnect();bus=null;
 for(const clip of audioDirecto)clip?.pause();
 cancelarVoz();ultimaVoz=-5;
 if(mudo||modo==='inicio')sesionSonora('auto');
}
// Solicitar la sesión multimedia durante la partida y devolverla al silenciar o salir.
function sesionSonora(tipo){
 try{
  const sesion=window.navigator?.audioSession;
  if(tactil&&sesion&&sesion.type!==tipo)sesion.type=tipo;
 }catch{} // La API es opcional.
}
function activar(){
 const Contexto=window.AudioContext||window.webkitAudioContext;
 if(mudo||!Contexto)return;
 sesionSonora('playback');
 if(audio?.state==='closed'){desconectarAudio();audio=null}
 if(!audio){
  try{audio=new Contexto()}catch{return}
  proximoIntento=0;
 }
 if(!bus){
  bus=audio.createGain();bus.connect(audio.destination);
  marcaAudio=performance.now();relojAudio=audio.currentTime;
 }
 if(audio.state==='suspended'||audio.state==='interrupted'){
  proximoIntento=performance.now()+1500;
  audio.resume().catch(()=>{});
 }
}
function reiniciarAudio(manual=false){
 const ahora=performance.now();
 if(ahora-ultimoReinicio<(manual?500:10000))return;
 ultimoReinicio=ahora;
 desconectarAudio();
 const anterior=audio;audio=null;clips.length=0;
 if(anterior&&anterior.state!=='closed')anterior.close?.().catch(()=>{});
 activar();
 if(manual)avisoAudio=ahora+2200;
}
function vigilarAudio(ahora=performance.now()){
 if(fraseActiva&&ahora>=limiteVoz)cancelarVoz();
 if(mudo||modo==='inicio'||document.hidden||!audio)return;
 if(relojAudio!==audio.currentTime){relojAudio=audio.currentTime;marcaAudio=ahora}
 if(audio.state==='closed'){activar();return}
 if(audio.state==='running'&&ahora-marcaAudio>1800){
  reiniciarAudio();return;
 }
 if((audio.state==='suspended'||audio.state==='interrupted')&&ahora>=proximoIntento){
  desconectarAudio();activar();
 }
}
function estadoAudio(){
 if(mudo)return 'Silenciado';
 if(!audio||audio.state!=='running')return 'En pausa';
 return performance.now()-marcaAudio>1800?'Sin avance':'Activo';
}
function silencio(){
 mudo=!mudo;
 if(mudo)desconectarAudio();else activar();
}
function tono(frecuencias,tipo,vol,duracion,retraso=0,destino=bus){
 if(mudo||!bus)return;
 const o=audio.createOscillator(),v=audio.createGain(),a=audio.currentTime+retraso;
 o.connect(v).connect(destino);
 o.type=tipo;
 o.frequency.setValueCurveAtTime(frecuencias,a,duracion);
 v.gain.setValueAtTime(.001,a);
 v.gain.linearRampToValueAtTime(vol,a+.015);
 v.gain.exponentialRampToValueAtTime(.001,a+duracion);
 o.start(a);o.stop(a+duracion+.01);
}
const pedos=[
 [139,81,120,63,98,55,89,45,58,38],[80,53,88,69,110,91,156,127,211],
 [184,170,105,137,89,100,59],[68,68,112,70,110,66,107,44,51,36]
];
const clips=[],audioDirecto=[];
function grabacion(i,respaldo){
 if(mudo)return false;
 // Un navegador sin Web Audio todavía puede reproducir los dos WAV directamente.
 if(!audio&&window.Audio){
  try{
   const clip=audioDirecto[i]??=new window.Audio('data:audio/wav;base64,'+datos.sonidos[i]);
   clip.currentTime=0;
   clip.play()?.catch(()=>{});
   return true;
  }catch{return false}
 }
 if(!audio?.decodeAudioData||!bus)return false;
 if(!clips[i]){
  try{
   const bytes=Uint8Array.from(atob(datos.sonidos[i]),c=>c.charCodeAt(0));
   clips[i]=audio.decodeAudioData(bytes.buffer).catch(()=>null);
  }catch{return false}
 }
 const salida=bus;
 clips[i].then(b=>{
  if(mudo||bus!==salida)return;
  if(!b)return respaldo();
  const fuente=audio.createBufferSource(),v=audio.createGain();
  fuente.buffer=b;fuente.playbackRate.value=.9+Math.random()*.35;
  v.gain.value=.45;fuente.connect(v).connect(salida);fuente.start();
 });
 return true;
}
function sonido(acierto){
 if(acierto)return tono([550,720,930,1100],'sine',.15,.29);
 if(!grabacion(0,pedoSintetico))pedoSintetico();
}
function pedoSintetico(){
 ultimoPedo=(ultimoPedo+1+Math.floor(Math.random()*3))%4;
 tono(pedos[ultimoPedo],ultimoPedo%2?'triangle':'sawtooth',ultimoPedo%2?.17:.075,.25+.048*ultimoPedo);
}
let variante=0;
function eructo(){
 if(!grabacion(1,eructoSintetico))eructoSintetico();
}
function eructoSintetico(){
 variante=(variante+1)%4;
 if(variante===1){
  tono([110,132,196,131,87,66,80,51],'sawtooth',.075,.46);
  tono([350,280,182,104],'triangle',.14,.35);
  return;
 }
 if(variante===2){
  for(const r of [0,.19])tono([86,127,181,152,90,60],'square',.055,.21,r);
  return;
 }
 if(variante===3){
  tono([65,120,90,133,113,148,96,107,64],'sawtooth',.08,.57);
  tono([141,260,180,220,120],'triangle',.15,.5);
  return;
 }
 tono([94,118,165,158,119,87,61,53],'square',.047,.32);
 tono([225,305,258,129],'triangle',.09,.25,.05);
}
function aplausos(){
 if(!bus||mudo)return;
 [392,494,587,784].forEach((f,i)=>tono([f,f],'triangle',.25,.53,.13*i));
 const ruido=audio.createBuffer(1,Math.floor(audio.sampleRate*.09),audio.sampleRate);
 const muestras=ruido.getChannelData(0);
 for(let i=0;i<muestras.length;i++)muestras[i]=(Math.random()*2-1)*Math.exp(-5*i/muestras.length);
 for(let i=0;i<54;i++){
  const a=audio.createBufferSource(),v=audio.createGain();
  a.buffer=ruido;a.playbackRate.value=.65+Math.random()*.7;
  v.gain.value=.16;a.connect(v).connect(bus);a.start(audio.currentTime+.18+i*.026+Math.random()*.09);
 }
}
const frases=['¡Uy, qué peste!','¡Ay, no!','¡Me vengaré!'];
function reaccion(p,i,anuncioVoz){
 // Un nombre nunca se entrega a motores de voz remotos.
 const personal=i===2&&jugador.length>0&&Math.random()<.55;
 const amenaza=personal&&Math.random()<.5?'¡Ahora verás':'¡Ya vas a ver';
 p.frase=personal?amenaza+', '+jugador+'!':frases[i];
 if(anuncioVoz)p.frase=anuncioVoz;
 p.hasta=t+(personal?2:1.25);
 if(mudo||!bus||t-ultimaVoz<1.1||voz?.speaking)return;
 if(!voz){ultimaVoz=t;balbuceo(i);return}
 const disponibles=voz.getVoices().filter(v=>/^es(-|$)/i.test(v.lang));
 const preferencia=v=>({'es-mx':0,'es-us':1,'es-es':2}[v.lang.toLowerCase()]??3);
 disponibles.sort((a,b)=>preferencia(a)-preferencia(b));
 const locales=disponibles.filter(v=>v.localService===true);
 const remotas=disponibles.filter(v=>!v.localService);
 const elegida=locales[0]||(window.navigator?.onLine&&remotas[p.tipo%remotas.length]);
 ultimaVoz=t;
 if(!elegida){balbuceo(i);return}
 const frase=new SpeechSynthesisUtterance(elegida.localService===true?p.frase:(anuncioVoz||frases[i]));
 frase.voice=elegida;frase.lang=elegida.lang;
 frase.volume=.9;frase.rate=1;frase.pitch=1;
 const inicio=t;
 fraseActiva=frase;limiteVoz=performance.now()+4200;
 frase.onend=()=>{if(fraseActiva===frase)fraseActiva=null};
 frase.onerror=()=>{
  if(fraseActiva!==frase)return;
  fraseActiva=null;
  if(!mudo&&t-inicio<2)balbuceo(i);
 };
 try{voz.speak(frase)}catch{frase.onerror()}
}
function balbuceo(i){
 tono([[410,690,330],[640,420,270],[280,180,320]][i],'triangle',.17,.27);
 tono([420,210],'sine',.09,.19,.21);
}
const reducido=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let conMusica=true;
/*MUSICA*/
let ultimoDestello=-10;
function destellar(){
 if(!reducido?.matches&&t-ultimoDestello>=2)ultimoDestello=t;
}
function velo(){
 if(reducido?.matches||modo!=='juego')return;
 const edad=t-ultimoDestello;
 const entrada=jefe?t-jefe.brillo:Infinity;
 const pulso=entrada>=0&&entrada<.62;
 g.save();
 if(pulso||edad>=0&&edad<.32){
  g.globalAlpha=pulso ? .21*Math.sin(Math.PI*entrada/.62):.14*Math.sin(Math.PI*edad/.32);
  g.fillStyle=pulso?'#ff365b':'#ff8657';g.fillRect(0,0,1560,1000);
 }
 if(jefe||anuncio){
  g.globalAlpha=.26+.38*(.5+.5*Math.cos(t*3.5));
  g.lineWidth=15;g.strokeStyle='#ff345f';g.strokeRect(27,103,1506,805);
 }
 g.restore();
}
function avisar(p){
 p.brillo=t;reproducirAviso(p);
}
function reproducirAviso(p){
 destellar();
 if(p.tipo===3){
  tono([470,672,780,730,635,490,390,325],'triangle',.21,.69);
  tono([940,1344,1560,1460,1270,980,780,650],'sine',.057,.66);
 }else if(p.tipo===4){
  for(const r of [0,.22]){
   tono([190,350,299,234,136,97],'sawtooth',.068,.17,r);
   tono([386,695,572,402,265,205],'triangle',.14,.19,r);
  }
 }else tono([530,340,620],'triangle',.17,.24);
}
function halo(p){
 const edad=t-p.brillo;
 if(!(edad>=0&&edad<.85))return;
 g.save();
 g.globalAlpha=reducido?.matches ? .72:Math.sin(Math.PI*edad/.85);
 g.strokeStyle='#ff9c34';g.lineWidth=6;
 g.beginPath();g.arc(0,-7,reducido?.matches?39:36+edad*13,0,2*Math.PI);g.stroke();
 texto('!',30,-38,31,'#ffdc46',5);g.restore();
}
function puertaJefe(){
 const abierto=anuncio>0||jefe?.entrada;
 barra(731,128,36,166,tinta);
 barra(737,134,24,154,abierto?'#ffba46':'#aa6e44');
 if(anuncio)etiqueta('¡VIENE CALABÚ!',812,332,211,'#ffe66c');
 if(jefe)etiqueta(jefe.agente?'¡Cuidado, policía!':'¡Lánzale una nube!',832,332,222,'#caff6c');

}
function calabu(p){
 // Colores directos para evitar un filtro de lienzo por cada forma del jefe.
 const rosa=p.lanza;
 g.translate(p.entrada*105,0);
 const paso=reducido?.matches?0:Math.sin(t*14)*3;
 circulo(0,14,21,'#45265e55');
 for(const i of [-1,1]){
  barra(i*10-8,11+i*paso,16,11,tinta);
  g.save();g.translate(i*23,4);g.rotate(i*(.85+paso*.06));
  barra(-6,-28,12,25,tinta);barra(-4,-26,8,22,'#83eff7');
  barra(-10,-9,20,7,'#ffeb4b');barra(-4,-2,8,14,rosa?'#f7aa43':'#ec58a0');
  circulo(0,4,6,rosa?'#4269d3':'#783fb1',2);g.restore();
 }
 barra(-19,-13,38,30,tinta);barra(-16,-12,32,26,rosa?'#3068b8':'#934ce3');
 texto('★',0,7,14,'#fff16d');
 g.translate(0,-22-Math.abs(paso));
 barra(-4,-30,9,15,rosa?'#399abb':'#33853d');
 for(const i of [-1,1,0])circulo(12*i,0,17,rosa?'#e03586':'#ff892b',3);
 circulo(0,0,17,rosa?'#ff70ae':'#ffa233');
 for(const i of [-1,1]){
  circulo(i*11,-1,6,tinta);circulo(i*11-1,-3,2,'white');
  g.save();g.translate(i*12,-11);g.rotate(-i*.38);
  barra(-11,-4,22,8,tinta);barra(-10,-3,20,6,rosa?'#83f4f3':'#96ed43');g.restore();
 }
 barra(-8,7,16,8,tinta);barra(-4,7,5,4,'white');
}
// La sala se reinicia desde su puntuación de entrada.
let sala=0,impactos=0,caidas=0,modo='juego',fiesta=-10;
let competitivo=false,restante=0,baseSala=0;
const meta=()=>datos.Metas[sala]*(codigo&&!competitivo?3:1);
const enSalida=p=>!p.d&&!p.reto&&p.x>=1360&&Math.abs(p.y-722)<=82;
const tiempo=()=>Math.floor(Math.ceil(restante)/60)+':'+String(Math.ceil(restante)%60).padStart(2,'0');
function anotar(p,duelo){
 if(!p)return;
 const valor=Premio*(duelo?3:1);
 p.tantos+=valor;p.ficha.puntos+=valor;sumar(valor);
 if(duelo){p.aciertos++;impactos++}
 sonido(true);
}
// Una señal por jefe. Cada navegador construye las partículas localmente.
let explosiones=[],secuenciaJefe=0;
const duracionPum=1.05;
function victoriaJefe(e){
 const tonoBase=e.rosa?587:e.agente?494:523;
 tono([200,95,57,39],'sine',.31,.31);
 tono([360,183,73],'triangle',.11,.18);
 [1,1.25,1.5,2].forEach((k,i)=>{
  const f=tonoBase*k;
  tono([f*.96,f,f],'triangle',.135,.29,.075+i*.075);
 });
}
function explotarJefe(p){
 const e={id:++secuenciaJefe,x:p.x,y:p.y-18,inicio:t,rosa:!!p.lanza,agente:!!p.agente};
 explosiones.push(e);victoriaJefe(e);
}
function dibujarExplosiones(){
 if(!explosiones.length)return;
 g.save();g.beginPath();g.rect(30,110,1500,790);g.clip();
 for(const e of explosiones){
  const edad=Math.max(0,t-e.inicio),k=edad/duracionPum;
  if(k>=1)continue;
  const acento=e.rosa?'#ff559b':e.agente?'#6feaff':'#ff8b38';
  const colores=[acento,'#fff07b','#72ffe1','#ff84cb','#fff6cf'];
  const quieto=reducido?.matches;
  const radio=quieto?60:18+72*(1-(1-Math.min(1,edad/.29))**3);
  g.save();g.translate(e.x,e.y);
  if(edad<.5){
   g.globalAlpha=1-edad*2;
   g.beginPath();g.arc(0,0,radio*1.29,0,Math.PI*2);
   g.strokeStyle='#fff4bc';g.lineWidth=8;g.stroke();
   g.beginPath();
   for(let i=0;i<24;i++){
    const a=i*Math.PI/12,r=radio*(i%2 ? .64 : 1);
    g.lineTo(Math.cos(a)*r,Math.sin(a)*r);
   }
   g.closePath();g.lineWidth=5;g.strokeStyle=tinta;g.stroke();g.fillStyle=acento;g.fill();
  }
  if(!quieto){
   g.globalAlpha=Math.min(1,(1-k)*2);
   for(let i=0;i<28;i++){
    const a=i*2.4+e.id,r=(98+i%6*18)*(1-(1-k)**3);
    g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r-88*k+182*k*k);
    g.rotate(a+6*k);
    if(i%4===0)texto('★',0,0,25,colores[i%5],3);
    else {g.fillStyle=colores[i%5];g.fillRect(-4,-8,8,16)}
    g.restore();
   }
  }
  g.restore();
  g.save();g.globalAlpha=Math.min(1,(1-k)*4);
  g.translate(Math.max(122,Math.min(1438,e.x)),Math.max(159,e.y-(quieto?0:70*k)));
  if(!quieto)g.rotate(-.12);
  const tam=quieto?41:42+14*Math.sin(Math.PI*Math.min(1,edad/.3));
  texto('¡PUM!',0,4,tam,acento,10);texto('¡PUM!',0,0,tam,'#fff39a',5);
  g.restore();
 }
 g.restore();
}
let corazones=[],estallidos=[],ultimoPop=-1;
function sumar(valor){
 const antes=Math.floor(puntos/datos.PuntosCorazon);
 puntos+=valor;
 for(let i=antes;i<Math.floor(puntos/datos.PuntosCorazon);i++)crearCorazon();
}
function crearCorazon(duracion=datos.DuracionCorazon){
 const sitio=lugarLejano(null);
 if(sitio&&duracion>0)corazones.push({...sitio,vence:t+duracion});
}
function caducarCorazones(){
 for(let i=estallidos.length-1;i>=0;i--)if(t-estallidos[i].inicio>=.48)estallidos.splice(i,1);
 for(let i=corazones.length-1;i>=0;i--){
  const c=corazones[i];
  if(t+1e-8<c.vence)continue;
  corazones.splice(i,1);
  estallidos.push({x:c.x,y:c.y,inicio:t});
 }
}
function dibujarCorazones(){
 if(modo!=='juego'&&modo!=='puerta')return;
 for(const c of corazones){
  const falta=c.vence-t;
  const y=c.y+(reducido?.matches?0:4*Math.sin(t*4));
  circulo(c.x,y,23,'#fff3bb',3);
  texto('♥',c.x,y+2,35,'#ff3766',3);
  if(falta<=3)etiqueta(Math.max(1,Math.ceil(falta))+' s',c.x,y-39,52,'#ffdf68');
  else texto('✦',c.x+16,y-16,21,'#ffef71',3);
 }
 for(const e of estallidos){
  const k=Math.min(1,Math.max(0,(t-e.inicio)/.48));
  if(e.inicio>ultimoPop+.09){ultimoPop=e.inicio;tono([380,810,135],'triangle',.12,.17)}
  g.save();g.globalAlpha=1-k;
  texto('✹',e.x,e.y,reducido?.matches?42:40+40*k,'#ffe667',3);
  if(!reducido?.matches)for(let i=0;i<10;i++){
   const a=i*Math.PI/5,r=(18+52*k)*(i%2 ? .8 : 1);
   circulo(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r+16*k*k,6-4*k,i%2?'#ff4973':'#ffdb59',2);
  }
  g.restore();
 }
}
function iniciar(n){
 historial.length=0;
 const avanzarSala=n===sala+1&&modo==='resumen';
 botines=[];cocodrilos=[];
 for(const p of equipo()){
  p.abducido=0;p.hielo=0;p.esperaJabon=0;p.nado=0;p.mordisco=0;
  if(avanzarSala&&p.poder&&p.poder.fin>inicioResumen)p.poder.fin+=t-inicioResumen;
  else p.poder=null;
 }
 reiniciarParque();
 const pendientesVida=avanzarSala?corazones.map(c=>c.vence-inicioResumen):[];
 estallidos=[];ultimoPop=-1;
 corazones=[];
 for(const p of equipo()){
  p.vidas=avanzarSala?(codigo?Math.max(1,p.vidas):Math.max(3,p.vidas)):3;
  p.recuperando=false;p.ficha=nuevaFicha();
 }
 if(!n&&modo!=='reintento')baseSala=0;
 else if(avanzarSala)baseSala=puntos;
 else if(n!==sala)baseSala=datos.Metas.slice(0,n).reduce((s,m)=>s+m*Premio,0);
 restante=datos.SegundosCompetitivo;
 reiniciarMusica();ultimoDestello=-10;reiniciarJefe();hipo=null;proximoHipo=n===2?t+5+Math.random()*3:Infinity;charco=null;proximoCharco=n===1?t+6+Math.random()*3:Infinity;
 prepararMundo(n,n===sala&&modo==='reintento');
 sala=n;limpiarRastro();impactos=0;caidas=0;fiesta=-10;modo='juego';
 puntos=baseSala;
 puntero.usar=false;teclas.clear();nubes.length=0;espera=0;dx=0;dy=-1;
 Object.assign(heroe,{x:n?525:245,y:n?808:499,d:0,escudo:0,dir:1});

 distribuir();
 vecinos.splice(0,vecinos.length,...crearVecinos(n>=6?campistas:[inicio,datos.Invitados,datos.Artesanos,finalistas,patinadores,excursionistas][n]));
 if(n===4){vecinos[5].tipo=3;vecinos[6].tipo=4}
 prepararEquipo();nuevaAventura();
 for(const resto of pendientesVida)crearCorazon(resto);
 cancelarVoz();ultimaVoz=-5;
 if(mudo||modo==='inicio')sesionSonora('auto');
}
function premiar(p,autor){
 if(competitivo){
  if(sala===2&&p.tipo<3&&++personas%2===0)pendientes++;
  anotar(equipo().find(q=>q.numero===autor),false);return;
 }
 if(impactos>=meta())return;
 const autorReal=equipo().find(q=>q.numero===autor);
 if(autorReal){autorReal.ficha.puntos+=Premio;autorReal.tantos+=Premio}
 if((sala===2||sala===3)&&!p?.jefe){
  sumar(Premio);
  if(sala===2&&p.tipo<3&&++personas%2===0)pendientes++;
  sonido(true);return;
 }
 impactos++;sumar(Premio);
 if(impactos<meta()){sonido(true);return}
 completar();
}
function completar(){
 for(const p of equipo())if(p.reto)cerrarReto(p);
 limpiarRastro();hipo=null;charco=null;finEvento();for(const p of equipo())p.wc=p.superFin=0;modo='puerta';fiesta=t;aplausos();
 cocodrilos=[];
 if(sala===ultimaSala)cerrarSala('victoria');
 nubes.length=0;
 for(const p of vecinos){p.objetivo=null;p.enojo=false;calmar(p);p.mordida=0}
}
function barra(x,y,w,h,color,r=9){
 g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function tablero(){
 texto('PEDOTTES!',120,31,33,'#ffda43');
 texto(sala>=6?(sala+1)+' • '+mundo.nombre:['1 • LA CASA','2 • SALÓN ARCADE','3 • EL TALLER','4 • LA FERIA','5 • PATINÓDROMO','6 • EL PARQUE'][sala],120,68,19);
 const abierta=modo==='puerta';
 if(competitivo){
  const lista=equipo().sort((a,b)=>a.numero-b.numero);
  lista.forEach((p,i)=>{
   const x=411+344*(i%2),y=27+37*Math.floor(i/2);
   texto(p.nombre+'  '+p.vidas+'♥  '+p.tantos+' pts  '+p.aciertos+'★',x,y,16,p===heroe?'#ffe372':'#bcfaff');
  });
 }else{
 if(sala===2||sala===3){
  texto((sala===2?'Encuentros   ':'Espanta a los jefes   ')+impactos+' / '+meta(),430,23,21,'#ffe372');
  texto(sala===3?'¡Cuidado con las nubes rosas!':'Personas  '+(personas%2)+' / 2   •   En espera  '+pendientes,430,49,16);
 }else texto(abierta?'¡Cruza la puerta verde!':('Travesuras  '+impactos+' / '+meta()+' impactos'),430,28,21,abierta?'#99ffae':'white');
 for(let i=0;i<meta();i++){
  const a=344/meta();
  barra(258+a*i,sala>=2?67:51,a-5,sala>=2?11:22,i<impactos?'#b2f553':'#69577c',6);
 }
 texto('VIDAS',681,24,17,'#ffd868');
 texto('♥ × '+heroe.vidas,681,58,28,'#ff7997');
 texto(puntos,822,33,32);texto('PUNTOS',822,68,15,'#ffdf78');
 }
 if(!tactil)for(const [x,tecla,accion] of [[114,'WASD / ↑↓←→','Mover'],[335,'RATÓN + F','Apuntar / avanzar'],[558,'CLIC / ESPACIO','Lanzar'],[747,'E','Usar'],[869,'M','Sonido'],[993,'R','Reiniciar audio']]){
  texto(tecla,x,943,21,'#ffda43');texto(accion,x,975,x===993?15:18);
 }
 if(sala===2)puertaJefe();
 if(sala<ultimaSala||competitivo){
  if(competitivo&&abierta){
   barra(1360,640,170,164,'#64ff9977',14);
   etiqueta(equipo().filter(enSalida).length+' / '+equipo().length,1446,818,105,'#abffab');
  }
  g.save();g.translate(560,0);
  barra(912,656,76,132,tinta);
  barra(919,663,69,118,abierta?'#6df994':'#b88164');
  if(abierta){
   texto('➜',950+5*Math.sin(t*6),721,45,tinta);
   etiqueta(sala===ultimaSala?'META':'SALA '+(sala+2),909,636,102,'#baffae');
  }else{
   if(competitivo)etiqueta(tiempo(),909,636,105,'#ffdc56');
   barra(936,699,29,34,tinta,14);barra(941,705,19,22,'#b88164');
   barra(931,716,39,28,'#ffdc4c',5);circulo(950,728,4,tinta);
  }
  g.restore();
 }
}
function final(){
 if(['victoria','derrota','resumen','reintento'].includes(modo))dibujarResumen();
 const edad=t-fiesta;
 if(edad<3)for(let i=0;i<155;i++){
  const y=edad*(405+i%8*26)-i%17*37;
  g.save();g.translate((i*151)%1560+22*Math.sin(i+edad*5),y);g.rotate(edad*6+i);
  g.fillStyle=['#fc6d97','#ffda30','#62f8cd','#afa0ff'][i%4];g.fillRect(-5,-9,10,18);g.restore();
 }
}
