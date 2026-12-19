const crearVecinos=lista=>lista.map(([x,y],tipo)=>({x,y,tipo,d:0,rumbo:tipo%4,cambio:1+Math.random(),dir:1,enojo:false,objetivo:null,toques:0,caza:false,alerta:0,recalcular:0,pasos:[],mordida:0}));
const vecinos=crearVecinos(inicio);
let heroe={x:245,y:499,dir:1,d:0,escudo:0};
const rumbos=[[1,0],[0,1],[-1,0],[0,-1]];
let dx=0,dy=-1;
function libre(x,y,r){
 if(!(x>=30+r&&x<=1530-r&&y>=110+r&&y<=900-r))return false;
 for(let i=0;i<muebles.length;i++){
  const m=muebles[i];
  if(x>m[0]-r&&x<m[0]+m[2]+r&&y>m[1]-r&&y<m[1]+m[3]+r)return false;
 }
 return true;
}
// Todos conservan su espacio al caer. Solo la planificación de una persecución
// puede apuntar al centro del niño, el desplazamiento real nunca lo invade.
const separacion=43.2;
function invade(q,p,x,y,objetivo){
 return q!==p&&q!==objetivo&&!q.reto&&(x-q.x)**2+(y-q.y)**2<separacion**2;
}
function bloqueador(p,x,y,objetivo){
 const primero=anfitrion||heroe;
 if(invade(primero,p,x,y,objetivo))return primero;
 for(let i=0;i<extras.length;i++)if(invade(extras[i],p,x,y,objetivo))return extras[i];
 for(let i=0;i<vecinos.length;i++)if(invade(vecinos[i],p,x,y,objetivo))return vecinos[i];
}
function transitable(p,x,y,objetivo){
 return !(mundo?.agua&&p?.tipo!=null&&dentroAgua(x,y))&&libre(x,y,18)&&!bloqueador(p,x,y,objetivo);
}
function mover(p,u,v){
 const x=p.x+u,y=p.y+v;
 if(transitable(p,x,p.y))p.x=x;
 if(transitable(p,p.x,y))p.y=y;
 if(u)p.dir=Math.sign(u);
 if(p.x===x&&p.y===y)return true;
 // Deslizar al niño por el borde cuando empuja de lado a otro personaje.
 if(p===heroe&&(!u||!v)){
  const q=bloqueador(p,x,y);
  if(q){
   const a=p.x-q.x,b=p.y-q.y;
   const giro=Math.sign(a*v-b*u);
   const k=giro*Math.hypot(u,v)/separacion;
   const nx=p.x-b*k,ny=p.y+a*k;
   if(transitable(p,nx,ny)){p.x=nx;p.y=ny}
  }
 }
 return false;
}
const distancia=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let ventiladores=[];
function colocar(sitios){
 muebles=mundo?mundo.objetos.map(a=>a.slice(0,4)):sala===4?parque.slice():sala===3?feria.slice():[datos.muebles,datos.Arcade,datos.Taller][sala].map(([x,y,w,h],i)=>
  sala===2&&i===0?[x,y,w,h]:[x+w*.05,y+h*.05,w*.9,h*.9]).concat(ala);
 muebles.push([1380,110,150,120]);
 ventiladores=(mundo?.aire?[]:sitios).map(([x,y,dir])=>{
  muebles.push([x-23.4,y-23.4,46.8,46.8]);
  return {x,y,dir,activo:true,angulo:0,visitante:null,largo:322};
 });
 // La corriente se corta al llegar al primer mueble o pared.
 for(const f of ventiladores){
  for(let d=24;d<=348;d+=3){
   if(!libre(f.x+f.dir*d,f.y,0)){f.largo=d-23.4;break}
  }
 }
}
function distribuir(){
 if(mundo?.aire)return colocar([]);
 const opciones=mundo?[[395,389,1],[980,620,-1],[1122,389,-1]]:datos.Sitios[sala];
 const primero=opciones[Math.floor(Math.random()*opciones.length)];
 const otros=opciones.filter(a=>Math.hypot(a[0]-primero[0],a[1]-primero[1])>=290);
 const sitios=[primero];
 if(otros.length&&Math.random()<.6)sitios.push(otros[Math.floor(Math.random()*otros.length)]);
 colocar(sitios);
}
function cercano(p){
 return ventiladores.length===0?null:ventiladores.reduce((a,b)=>distancia(p,a)<distancia(p,b)?a:b);
}
const cerca=(p,f= cercano(p))=>!!f&&distancia(p,f)<=78;
function tocar(p,fan=cercano(p)){
 if(activo(1)||p.reto||p.d||!cerca(p,fan))return;
 fan.activo=!fan.activo;
 fan.visitante=null;
 eructo();
}
// Cuadrícula reutilizable de 16 px con margen exterior (tablero de 1560 × 1000).
// Cada búsqueda vuelve a comprobar los obstáculos y los jugadores en movimiento.
const columnasRuta=100,colaRuta=new Uint16Array(columnasRuta*64);
const padresRuta=new Int16Array(colaRuta.length);
const saltosRuta=[1,columnasRuta,-1,-columnasRuta];
function ruta(p,destino=cercano(p),radio=62){
 if(!destino)return [];
 const cx=Math.floor(p.x/16),cy=Math.floor(p.y/16),inicio=cy*columnasRuta+cx;
 const baseX=p.x-cx*16,baseY=p.y-cy*16;
 padresRuta.fill(-1);
 padresRuta[inicio]=inicio;colaRuta[0]=inicio;
 let fin=1;
 for(let i=0;i<fin;i++){
  const a=colaRuta[i],x=baseX+(a%columnasRuta)*16,y=baseY+Math.floor(a/columnasRuta)*16;
  if((x-destino.x)**2+(y-destino.y)**2<=radio*radio){
   const camino=[];
   for(let b=a;b!==inicio;b=padresRuta[b]){
    camino.push({x:baseX+(b%columnasRuta)*16,y:baseY+Math.floor(b/columnasRuta)*16});
   }
   return camino;
  }
  for(let j=0;j<4;j++){
   const k=a+saltosRuta[j];
   if(padresRuta[k]!==-1)continue;
   const u=rumbos[j][0]*8,v=rumbos[j][1]*8;
   if(!transitable(p,x+2*u,y+2*v,destino)){padresRuta[k]=-2;continue}
   // Un segmento bloqueado aún permite llegar a la casilla desde otro lado.
   if(!transitable(p,x+u,y+v,destino))continue;
   padresRuta[k]=a;colaRuta[fin++]=k;
  }
 }
 return [];
}
function visitar(p,fan=cercano(p)){
 if(!fan||activo(1))return;
 const camino=ruta(p,fan);
 if(camino.length)fan.visitante={p,camino};
}
function caminar(p,dt){
 if(enLago(p)){
  // Si la orilla los alcanza, los vecinos vuelven a terreno seco.
  const a=Math.atan2(p.y-lago.y,p.x-lago.x);
  const x=p.x+Math.cos(a)*dt*84,y=p.y+Math.sin(a)*dt*84;
  if(libre(x,y,18)&&!bloqueador(p,x,y)){p.x=x;p.y=y}
  return;
 }
 const s=(p.tipo>=3?99:74)*dt;
 const fan=ventiladores.find(f=>f.visitante?.p===p);
 if(fan){
  const camino=fan.visitante.camino,a=camino.at(-1);
  if(!a){fan.visitante=null;return}
  const l=distancia(a,p),k=l?Math.min(1,s/l):0;
  if(!mover(p,(a.x-p.x)*k,(a.y-p.y)*k)){
   fan.visitante=null;
   if(cerca(p,fan))tocar(p,fan);
   else visitar(p,fan);
   return;
  }
  if(l<=s)camino.pop();
  if(!camino.length){
   // Completar la ruta aunque el evento impida cambiar el interruptor.
   fan.visitante=null;
   tocar(p,fan);
   p.rumbo=Math.abs(p.x-fan.x)>Math.abs(p.y-fan.y)?(p.x>fan.x?0:2):(p.y>fan.y?1:3);
   p.cambio=1;
  }
  return;
 }
 const [a,b]=rumbos[p.rumbo];
 p.cambio-=dt;
 if(!mover(p,a*s,b*s)||p.cambio<=0){
  const opciones=[0,1,2,3].filter(i=>i!==p.rumbo&&transitable(p,p.x+rumbos[i][0]*8,p.y+rumbos[i][1]*8));
  p.rumbo=opciones[Math.floor(Math.random()*opciones.length)]??(p.rumbo+2)%4;
  p.cambio=.65+Math.random()*2.6;
  // Al elegir destino, solo una persona a la vez puede ir a tocarlo.
  if(p.tipo<3&&!p.enojo&&Math.random()<.045){
   const libres=ventiladores.filter(f=>!f.visitante&&distancia(p,f)>180);
   if(libres.length)visitar(p,libres[Math.floor(Math.random()*libres.length)]);
  }
 }
}

// El aire acelera la nube lateralmente. Fuera del chorro conserva inercia.
function desplazar(n,dt){
 if(n.poder==='refresco'){
  n.vida-=dt;n.radio=Math.min(n.legendario?300:175,n.radio+385*dt);
  return n.vida>0;
 }
 if(n.chancleta)guiar(n,dt);
 const x=n.x,y=n.y;
 let fuerza=0;
 for(const f of ventiladores){
  const x=(n.x-f.x)*f.dir-23.4,y=n.y-f.y;
  if(f.activo&&x>0&&x<f.largo&&Math.abs(y)<33)
   fuerza+=f.dir*Math.cos(Math.PI*y/66);
 }
 if(fuerza)n.vientoUsado=true;
 if(mundo?.aire)soplar(n,dt);
 else if(fuerza)n.viento+=(Math.sign(fuerza)*Viento-n.viento)*(1-Math.exp(-7*Math.abs(fuerza)*dt));
 else n.viento*=Math.exp(-2.4*dt);
 const rapidez=n.rival?185:n.poder==='chile'?Caida*1.7:
  n.poder==='brocoli'?Math.max(0,n.vida-3)*160:Caida;
 n.x+=(n.u*rapidez+n.viento)*dt;n.y+=(n.v*rapidez+(n.vertical||0))*dt;
 n.vida-=dt;
 return n.vida>0&&(libre(n.x,n.y,radioNube(n))||rebotar(n,x,y));
}
function apuntar(p){
 const l=distancia(p,heroe);
 if(l<85||l>440||heroe.escudo||heroe.d)return;
 for(let i=0;i<l;i+=6){
  if(!libre(p.x+(heroe.x-p.x)*i/l,p.y+(heroe.y-p.y)*i/l,10))return;
 }
 p.objetivo={x:p.x,y:p.y,u:(heroe.x-p.x)/l,v:(heroe.y-p.y)/l,viento:0,vida:2.7,rival:true};
 p.dir=Math.sign(p.objetivo.u)||1;
 p.aviso=sala===0?datos.Aviso:1+Math.random()*.8;reaccion(p,2);
 p.enojo=false;
}
function calmar(p){
 p.toques=0;p.caza=false;p.alerta=0;p.pasos=[];p.recalcular=0;
}
const radioPeste=84,avisoPeste=2,expansion=.55;
let charco=null,proximoCharco=Infinity;
function peste(dt){
 if(sala!==1||modo!=='juego'){charco=null;return}
 if(!charco){
  if(t<proximoCharco||heroe.d||heroe.escudo)return;
  const candidatos=vecinos.filter(p=>p.tipo<3&&!p.d&&!p.objetivo&&!p.enojo&&
    !ventiladores.some(f=>f.visitante?.p===p)&&libre(p.x+28*p.dir,p.y+17,23));
  if(!candidatos.length){proximoCharco=t+1;return}
  const p=candidatos[Math.floor(Math.random()*candidatos.length)];
  charco={x:p.x+28*p.dir,y:p.y+17,p,edad:0,radio:0,tocado:false};
  eructo();return;
 }
 const c=charco;
 c.edad+=dt;
 if(c.edad<avisoPeste)return;
 if(!c.radio)tono([150,350,80],'triangle',.19,.42);
 const anterior=c.radio;
 c.radio=radioPeste*Math.min(1,(c.edad-avisoPeste)/expansion);
 c.afectados??=[];
 for(const q of equipo()){
  const d=distancia(c,q);
  if(!c.afectados.includes(q.numero)&&d>=anterior&&d<=c.radio){
   c.afectados.push(q.numero);conJugador(q,()=>tumbar(2));
  }
 }
 if(c.radio>=radioPeste){
  charco=null;proximoCharco=t+10+Math.random()*6;
 }
}
function tumbar(duracion=datos.CaidaNino,causante=null){
 if(heroe.reto||heroe.d||heroe.escudo||modo!=='juego')return;
 patin=null;heroe.d=heroe.duracion=duracion;sonido(false);
 if(!competitivo)caidas++;
 if(--heroe.vidas>0)return;
 if(!codigo){modo='reintento';return}
 if(equipo().length>1&&equipo().every(p=>p.vidas<=0)){cerrarSala('derrota');return}
 heroe.causante=causante;
 esperarRescate(heroe);
}
function esperarRescate(p){
 p.recuperando=true;p.d=p.duracion=datos.Recuperacion;
 p.patin=p.mov=p.aparicion=null;p.escudo=0;
 if(p===heroe)patin=null;
}
let jefe=null,personas=0,pendientes=0,anuncio=0;
function reiniciarJefe(){
 explosiones=[];
 jefe=null;personas=pendientes=anuncio=0;
}
function entrada(dt){
 if(sala!==2||jefe||!pendientes||modo!=='juego')return;
 if(!anuncio){
  anuncio=1.6;
  tono([190,240,190,310],'triangle',.2,.55);
 }
 anuncio=Math.max(.001,anuncio-dt);
 if(anuncio>.001||heroe.d)return;
 // Si alguien tapa el umbral, buscar espacio a sus lados sin empujarlo.
 const y=[211,157,265].find(y=>transitable(null,717,y));
 if(!y)return;
 pendientes--;anuncio=0;destellar();
 jefe={jefe:true,agente:++turno%2===0&&equipo().some(q=>!policia(q)),x:717,y,tipo:6,dir:-1,d:0,pasos:[],recalcular:0,entrada:.4,alerta:.55,brillo:t};
 vecinos.push(jefe);
}
function huir(p=jefe,autor){
 const indice=vecinos.indexOf(p);
 if(indice<0)return;
 vecinos.splice(indice,1);
 if(autor!=null){explotarJefe(p);soltarComida(p)}
 if(sala!==4||autor!=null)premiar(p,autor);
 jefe=jefes()[0]||null;if(!jefe)pararMusica();
 if(modo!=='juego')pendientes=0;
 if(autor==null)tono([600,900,1300],'sine',.15,.27);
}
function perseguir(p,dt){
 if(p.alerta>0){
  p.alerta=Math.max(0,p.alerta-dt);

  return;
 }
 if(heroe.d||heroe.escudo||heroe.reto||enLago(heroe))return;
 if(distancia(p,heroe)<=separacion+2){
  if(p.agente){encerrar(heroe);huir(p);return}
  if(p.jefe){p.pasos=[];p.recalcular=0}
  else {calmar(p);p.mordida=t+.85}
  tumbar();return;
 }
 // Se vuelve a buscar el camino cuando cambia la posición del niño.
 p.recalcular-=dt;
 if(p.recalcular<=0){
  p.pasos=ruta(p,heroe,24);p.recalcular=.34;
 }
 const a=p.pasos.at(-1);
 if(!a)return;
 const l=distancia(a,p),s=(p.patines?236:p.jefe?182:153)*dt,k=Math.min(1,s/l);
 if(!mover(p,(a.x-p.x)*k,(a.y-p.y)*k)){p.pasos=[];return}
 if(l<=s)p.pasos.pop();
}
// Guardar el camino real de las patas para que los cuadritos rodeen obstáculos.
let rastro=null,patin=null,siguienteRastro=Infinity;
function limpiarRastro(){
 rastro=patin=null;siguienteRastro=sala===1?t+4:Infinity;
}
function huellas(){
 if(sala!==1||modo!=='juego')return;
 if(rastro&&t>=rastro.fin)rastro=null;
 for(const p of vecinos){
  if(p.tipo!==3&&p.tipo!==4)continue;
  p.historia??=[];
  if(!p.historia.length||distancia(p,p.historia.at(-1))>=17){
   p.historia.push({x:p.x,y:p.y});
   if(p.historia.length>8)p.historia.shift();
  }
 }
 if(rastro||t<siguienteRastro)return;
 const candidatos=vecinos.filter(p=>!p.d&&!p.caza&&p.historia?.length>=6);
 if(!candidatos.length)return;
 const p=candidatos[Math.floor(Math.random()*candidatos.length)];
 rastro={tiles:p.historia.slice(0,-1),fin:t+7,encima:false};
 siguienteRastro=t+11+Math.random()*5;
}
function resbalar(x,y){
 if(!rastro)return;
 const pisa=rastro.tiles.some(c=>Math.abs(c.x-heroe.x)<=15&&Math.abs(c.y-heroe.y)<=15);
 const u=heroe.x-x,v=heroe.y-y,l=Math.hypot(u,v);
 rastro.pisadas??={};
 if(pisa&&!rastro.pisadas[heroe.numero]&&!patin&&l>.0001){
  patin={u:u/l,v:v/l,fin:t+1};
  tono([420,740,185],'sine',.1,.31);
 }
 rastro.pisadas[heroe.numero]=pisa;
}
function orientar(){
 if(heroe.wc||heroe.d||heroe.reto||patin)return 0;
 if(marcha.u||marcha.v){
  dx=marcha.u;dy=marcha.v;
  if(Math.abs(dx)>.02)heroe.dir=Math.sign(dx);
  return Infinity;
 }
 const pulsa=(a,b)=>teclas.has(a)||teclas.has(b);
 const u=pulsa('ArrowRight','KeyD')-pulsa('ArrowLeft','KeyA');
 const v=pulsa('ArrowDown','KeyS')-pulsa('ArrowUp','KeyW');
 if(u||v){
  puntero.usar=false;
  const l=Math.hypot(u,v);dx=u/l;dy=v/l;
  if(u)heroe.dir=Math.sign(u);
  return Infinity;
 }
 if(!puntero.dentro||(!puntero.usar&&!teclas.has('KeyF')))return 0;
 const l=distancia(puntero,heroe);
 if(l<=5)return 0;
 dx=(puntero.x-heroe.x)/l;dy=(puntero.y-heroe.y)/l;
 if(Math.abs(dx)>.02)heroe.dir=Math.sign(dx);
 return teclas.has('KeyF')?l-5:0;
}
// Los vecinos del taller pueden eructar aunque el jugador nunca dispare.
let hipo=null,proximoHipo=Infinity;
const alcanceHipo=106;
function eructosTaller(){
 if(sala!==2||modo!=='juego'||jefe||anuncio||pendientes||heroe.d||heroe.escudo){
  hipo=null;proximoHipo=Math.max(proximoHipo,t+4);return;
 }
 if(hipo){
  if(hipo.p.d){hipo=null;proximoHipo=t+6;return}
  if(t>=hipo.fin){
   if(!hipo.sono){
    hipo.sono=true;eructo();
    for(const q of equipo())if(distancia(hipo.p,q)<=alcanceHipo)conJugador(q,()=>tumbar());
   }
   if(t>hipo.fin+.32){hipo=null;proximoHipo=t+10+Math.random()*6}
  }
  return;
 }
 if(t<proximoHipo)return;
 const opciones=vecinos.filter(p=>p.tipo<3&&!p.d&&!p.objetivo&&!p.enojo&&
  !ventiladores.some(f=>f.visitante?.p===p));
 if(!opciones.length){proximoHipo=t+1;return}
 opciones.sort((a,b)=>distancia(a,heroe)-distancia(b,heroe));
 hipo={p:opciones[0],fin:t+1.8,sono:false};
 tono([190,340,290],'sine',.14,.23);
}
function lugarLejano(p){
 const lugares=[];
 for(let y=165;y<860;y+=65)for(let x=90;x<1490;x+=65){
  if(!tierra(x,y)||!transitable(p,x,y))continue;
  const sitio={x,y};
  if(vecinos.some(v=>distancia(v,sitio)<95))continue;
  if(!p&&ventiladores.some(f=>Math.abs(f.x-x)<105&&Math.abs(f.y-y)<115))continue;
  if(!p&&corazones.some(c=>distancia(c,sitio)<80))continue;
  const margen=Math.min(p?distancia(p,sitio):Infinity,...equipo().filter(q=>q!==p).map(q=>distancia(q,sitio)));
  lugares.push({x,y,margen});
 }
 lugares.sort((a,b)=>b.margen-a.margen);
 if(!lugares.length)return;
 const {x,y}=lugares[Math.floor(Math.random()*Math.ceil(lugares.length*.12))];
 return {x,y};
}
function reaparecer(p){
 Object.assign(p,{vidas:p.recuperando?3:Math.max(1,p.vidas),recuperando:false,causante:null,escudo:2,d:0,mov:null});
 const sitio=lugarLejano(p);
 p.nado=0;
 if(!sitio&&mundo?.agua)posicion(p);
 if(sitio)Object.assign(p,sitio,{aparicion:{...sitio,inicio:t}});
}
function puedeDonar(p,q){
 return p!==q&&q.recuperando&&!p.d&&!p.reto&&p.vidas>=2&&q.causante!==p.numero;
}
const radioRescate=separacion+10;
function avisoRescate(){tono([440,660,990],'triangle',.2,.4)}
function recogerYReanimar(){
 const grupo=equipo();
 const participaron=new Set();
 for(const p of equipo()){
  if(p.d||p.reto||p.wc)continue;
  for(let i=corazones.length-1;i>=0;i--){
   if(distancia(p,corazones[i])>36)continue;
   corazones.splice(i,1);p.vidas++;tono([520,660,880],'sine',.22,.35);
  }
  if(!codigo||participaron.has(p))continue;
  const q=grupo.find(q=>puedeDonar(p,q)&&!participaron.has(q)&&
   distancia(p,q)<=radioRescate&&visible(p,q));
  if(!q)continue;
  participaron.add(p);participaron.add(q);
  Object.assign(q,{vidas:1,d:0,recuperando:false,causante:null,escudo:2,mov:null,aparicion:{x:q.x,y:q.y,inicio:t}});
  if(enLago(q)){reaparecer(q);q.vidas=1}
  p.ficha.rescates=(p.ficha.rescates||0)+1;
  p.vidas--;
  p.donacion={inicio:t,deltaVida:-1};q.donacion={inicio:t,deltaVida:1};
  avisoRescate();
 }
}
function avanzar(dt){
 t+=dt;
 if(modo==='mini'){pasoMini(dt);return}
 while(explosiones.length&&t-explosiones[0].inicio>=duracionPum)explosiones.shift();
 if(modo!=='juego'&&modo!=='puerta')return;
 caducarCorazones();
 for(const fan of ventiladores)if(fan.activo)fan.angulo+=dt*6;
 if(codigo)registrarPosiciones();
 for(const p of equipo())if(p.recuperando){
  p.d-=dt;
  if(p.d<=1e-8){reaparecer(p);p.escudo+=dt}
 }
 for(const p of equipo())if(p.reto)revisarReto(p);
 if(competitivo&&equipo().length<2)return;
 if(competitivo&&modo==='juego'){
  restante=Math.max(0,restante-dt);
  if(restante<1e-8){restante=0;completar();if(modo==='victoria')return}
 }
 if(!competitivo&&modo==='juego'&&impactos>=meta()){
  completar();
  return;
 }
 if(heroe.reto&&equipo().length===1)return;
 if(modo==='juego'){actividadMundo(dt);if(modo!=='juego')return;actividadExtra(dt)}
 const antesComida=botines.length?equipo().filter(p=>!p.d&&!p.reto).map(p=>[p,{x:p.x,y:p.y}]):null;
 if(heroe.d&&!heroe.recuperando){
  heroe.d=Math.max(0,heroe.d-dt);
  if(!heroe.d)reaparecer(heroe);
 }else if(!heroe.wc&&!heroe.reto&&!heroe.recuperando){
  heroe.escudo=Math.max(0,heroe.escudo-dt);
  const x=heroe.x,y=heroe.y;
  if(patin&&t>=patin.fin)patin=null;
  if(patin){
   const u=patin.u*Paso*dt,v=patin.v*Paso*dt;
   if(transitable(heroe,x+u,y+v)){heroe.x+=u;heroe.y+=v}
  }else{
   const paso=Math.min(velocidad(heroe)*dt,orientar());
   if(paso>0)mover(heroe,dx*paso,dy*paso);
  }
  resbalar(x,y);
  espera-=dt;
  procesarDisparo();
 }
 moverInvitados(dt);
 if(activo(2))deslizar();
 if(mundo?.agua&&modo==='juego')actividadLago(dt);
 if(modo==='derrota'||modo==='reintento')return;
 recogerYReanimar();
 recogerComida(antesComida);
 for(const p of equipo())agenteHumano(p);
 if(competitivo&&modo==='puerta'){
  if(equipo().every(enSalida)){
   cerrarSala('resumen');
  }
  return;
 }
 if(modo==='puerta'&&!equipo().some(p=>p.recuperando)&&equipo().some(p=>!p.d&&!p.reto&&p.x>=1498&&Math.abs(p.y-722)<58)){cerrarSala('resumen');return}
 if(sala===4&&modo==='juego')actividadParque(dt);
 doble(dt);
 entrada(dt);
 for(const p of [...vecinos]){
  if(!p.d&&modo==='juego'&&(p.pelea>t||p.mira))continue;
  if(modo==='juego'&&(p.jefe||p.caza||p.enojo)){
   const objetivo=p.agente?objetivoPolicia(p):masCercano(p);
   if(!objetivo)continue;
   conJugador(objetivo,()=>{
    if(p.jefe){if(p.entrada>0)p.entrada=Math.max(0,p.entrada-dt);else rival(p,dt)}
    else if(!p.d&&p.caza)perseguir(p,dt);
    else if(!p.d&&p.enojo&&!vecinos.some(q=>q.objetivo)&&!nubes.some(n=>n.rival))apuntar(p);
   });
   if(modo==='derrota')return;
   if(p.jefe||(!p.d&&p.caza)||modo==='reintento')continue;
  }
  if(p.d>0){
   p.d=Math.max(0,p.d-dt);
   if(!p.d&&(p.enojo||p.caza))avisar(p);
   continue;
  }
  if(hipo?.p===p)continue;
  if(charco?.p===p&&charco.edad<.42)continue;
  if(p.caza)continue;
  if(p.objetivo){
   p.aviso-=dt;
   if(p.aviso<=0){nubes.push(p.objetivo);p.objetivo=null;sonido(false)}
  }else caminar(p,dt);
 }
 for(let i=nubes.length-1;i>=0;i--){
  const n=nubes[i];
  let blanco=null,p=null,bloqueada=false;
  let vuelo=dt+(n.adelanto||0);
  if(n.adelanto)delete n.adelanto;
  while(vuelo>1e-8){
   const paso=Math.min(.01,vuelo);vuelo-=paso;
   if(!desplazar(n,paso)){bloqueada=true;break}
   if(n.rival)break;
   const registro=vuelo>1e-8?historial.find(r=>r.t>=t-vuelo-.005):null;
   const toca=(q,radio)=>{
    const lugar=registro?registro.cuerpos.get(q):q;
    return puedeAlcanzar(n,q,lugar,radio);
   };
   if(competitivo)blanco=equipo().find(q=>q.numero!==n.autor&&!q.d&&!q.reto&&!q.escudo&&toca(q,28));
   if(blanco)break;
   p=vecinos.find(q=>!q.d&&!q.entrada&&toca(q,33));
   if(p)break;
  }
  if(bloqueada){nubes.splice(i,1);continue}
  if(n.rival){
   const victima=equipo().find(q=>!q.reto&&distancia(q,n)<18+radioNube(n));
   if(victima){
    conJugador(victima,()=>tumbar());if(modo==='reintento'||modo==='derrota')return;
    nubes.splice(i,1);
   }
   continue;
  }
  if(blanco){
    registrarImpacto(n,blanco);
    const hielo=n.poder==='helado';
    conJugador(blanco,()=>tumbar(datos.CaidaNino+(hielo?1.5:0),n.autor));
    if(hielo&&!blanco.recuperando)blanco.hielo=t+blanco.d;
    anotar(equipo().find(q=>q.numero===n.autor),true);
    consumirNube(n,i,blanco);continue;
  }
  if(p){
   if(p.aerosol>t){consumirNube(n,i,p);continue}
   registrarImpacto(n,p);p.mira=0;p.pelea=0;
   if(p.jefe){
    consumirNube(n,i,p);huir(p,n.autor);
    if(modo!=='juego')return;
    continue;
   }
   for(const fan of ventiladores)if(fan.visitante?.p===p)fan.visitante=null;
   p.d=Duracion+(n.poder==='helado'?1.5:0);
   p.hielo=n.poder==='helado'?t+p.d:0;
   p.objetivo=null;p.enojo=p.tipo<2;
   if(p.tipo===3||p.tipo===4){
    p.mordida=0;
    if(p.caza)calmar(p);
    else if(++p.toques>=2){p.caza=true;p.alerta=1.2}
   }
   if(p.tipo<3)reaccion(p,impactos%2);
   consumirNube(n,i,p);premiar(p,n.autor);if(modo!=='juego')return;
  }
 }
 huellas();peste(dt);eructosTaller();
}
