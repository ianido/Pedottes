// El anfitrión simula el mundo. Los invitados solo envían controles y respuestas.
let codigo='',invitado=false,peer=null,canal=null,ultimoEnvio=0,ultimoEstado=0;
const enlaces=new Map();
const elemento=id=>document.querySelector('#'+id);
function opciones(){
 const multi=elemento('tipo').value==='multi';
 elemento('ayuda').textContent=perfil===4?'Toca para capturar. Solo disparas con comida.':multi?'Comparte el código solo con amigos. Verán tu apodo.':'Elige un personaje y prueba sus disfraces con las flechas.';
}
function validarModo(){
 if(elemento('tipo')?.value==='multi'&&elemento('accion').value==='unir'&&!/^\d{5}$/.test(elemento('codigo').value)){
  avisoNombre.textContent='Escribe los cinco dígitos de la partida.';return false;
 }
 return true;
}
function salir(mensaje=''){
 if(modo!=='inicio')registrarMarca(true);
 const previo=peer;peer=null;previo?.destroy();canal=null;enlaces.clear();
 entradas.length=0;competitivo=false;codigo='';invitado=false;extras.length=0;pedirNombre();avisoNombre.textContent=mensaje;
}
function enviar(datos){if(canal?.open)transmitir(canal,datos)}
function masCercano(p){
 return equipo().filter(q=>!q.reto&&(!policia(q)||equipo().length===1)).sort((a,b)=>distancia(a,p)-distancia(b,p))[0];
}
function conJugador(p,fn){
 if(p===heroe)return fn();
 anfitrion=heroe;const hielo=patin;heroe=p;patin=p.patin||null;
 try{fn()}finally{p.patin=patin;heroe=anfitrion;anfitrion=null;patin=hielo}
}
function moverInvitados(dt){
 for(const p of extras){
  if(p.wc||p.reto||p.recuperando||modo==='mini'&&p.d)continue;
  if(p.d){p.d=Math.max(0,p.d-dt);if(!p.d)reaparecer(p);continue}
  p.escudo=Math.max(0,p.escudo-dt);p.espera-=dt;
  if(p.patin&&t>=p.patin.fin)p.patin=null;
  const m=p.patin||p.mov;
  if(m&&(p.patin||t-p.orden<.3)){
   const paso=Math.min(velocidad(p)*dt,m.resto??Infinity);
   const x=p.x,y=p.y;
   mover(p,m.u*paso,m.v*paso);
   if(m.resto!=null)m.resto-=paso;
   if(rastro)conJugador(p,()=>resbalar(x,y));
  }
 }
}
function orden(p,o,ms=0){
 if(!o||typeof o!=='object')return;
 if(p.reto){if(Number.isInteger(o.resultado))resolver(p,o.resultado);return}
 if(p.d)return;
 if(o.tocar&&t-(p.ultimoToque??-1)>.35){ocupar(p);p.ultimoToque=t}
 if(p.wc||p.reto)return;
 if(o.especial)legendario(p);
 const a=o.tiro||o.mov;
 if(!Array.isArray(a)||a.length<2||!Number.isFinite(a[0])||!Number.isFinite(a[1]))return;
 const l=Math.hypot(a[0],a[1])||1,u=a[0]/l,v=a[1]/l;
 if(o.tiro){
  if((!policia(p)||poderDe(p))&&p.espera<=0&&modo==='juego'){
   p.espera=recargaDe(p);lanzar(p,u,v,ms/1000);
  }
 }else{p.mov={u,v,resto:Math.max(0,Math.min(1500,Number(a[2])||0))};p.orden=t;if(Number.isSafeInteger(o.seq))p.seq=o.seq}
}
function aceptar(c){
 let p=null;
 c.on('data',o=>{
  if(p){if(!medir(c,o))orden(p,o,compensacion(c));return}
  if(!nombreValido(o?.nombre)||!Number.isInteger(o?.perfil)||o.perfil<0||o.perfil>4)return;
  if(!['juego','puerta'].includes(modo)||extras.length>=3||equipo().some(q=>policia(q)&&o.perfil===4)){
   c.send({error:'La partida está llena o ya tiene policía.'});return;
  }
  p={ficha:nuevaFicha(),vidas:3,recuperando:false,nombre:o.nombre,tantos:0,aciertos:0,perfil:o.perfil,numero:[2,3,4].find(i=>!extras.some(q=>q.numero===i)),d:0,escudo:2,dir:1,espera:0};
  prepararMision(p,o);posicion(p);extras.push(p);if(competitivo)reaparecer(p);enlaces.set(c,p);
  avisarEntrada(p);
  for(const otro of enlaces.keys())if(otro.open)transmitir(otro,{entrada:{nombre:p.nombre,perfil:p.perfil}});
 });
 function quitar(){if(enlaces.delete(c)){
  for(const q of equipo())if(q.causante===p.numero)q.causante=null;
  extras.splice(extras.indexOf(p),1);
  for(let i=nubes.length-1;i>=0;i--)if(nubes[i].autor===p.numero)nubes.splice(i,1);
 }}
 c.on('close',quitar);c.on('error',quitar);
}
// Cada canal fiable y ordenado conserva su propia última foto enviada.
// Se redondea únicamente la copia de red, nunca las coordenadas de la simulación.
const omitir=new Set(['padre','pasos','visitante','historia','frase','hasta','mov','rumbo','cambio','recalcular','toques','orden','ultimoToque','espera','pisadas']);
function foto(){
 const filtrar=(k,v)=>omitir.has(k)?undefined:typeof v==='number'?Math.round(v*1000)/1000:v;
 return JSON.parse(JSON.stringify({plano,clima,aventura,inicioResumen,cocodrilos,corazones,botines,explosiones,estallidos,competitivo,restante,sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,
  vecinos,nubes,ventiladores,charco,hipo,rastro,jugadores:equipo()},filtrar));
}
const bases=new WeakMap(),listas=['jugadores','vecinos','nubes','ventiladores'];
let baseRecibida=null;
function cambios(a,b){
 const delta={};
 for(const k of Object.keys(b)){
  const v=b[k];
  if(v!==a[k]&&(typeof v!=='object'||JSON.stringify(v)!==JSON.stringify(a[k])))delta[k]=v;
 }
 for(const k of Object.keys(a))if(!Object.hasOwn(b,k))delta[k]=null;
 return delta;
}
function paquete(base,estado){
 if(!base||base.sala!==estado.sala||base.modo!==estado.modo||Math.floor(base.t)!==Math.floor(estado.t))return {estado};
 const delta={},filas=[];
 for(const grupo of listas){
  const a=base[grupo],b=estado[grupo];
  if(a.length!==b.length){delta[grupo]=b;continue}
  b.forEach((p,i)=>{
   const d=cambios(a[i],p);
   if(Object.keys(d).length)filas.push([grupo,i,d]);
  });
 }
 for(const k of Object.keys(estado))if(!listas.includes(k)&&JSON.stringify(base[k])!==JSON.stringify(estado[k]))delta[k]=estado[k];
 return {delta,filas};
}
function reconstruir(base,o){
 if(o.estado)return o.estado;
 if(!base||!o.delta||!Array.isArray(o.filas))return null;
 const s={...base,...o.delta};
 for(const k of listas)if(!o.delta[k])s[k]=base[k].slice();
 for(const [k,i,d] of o.filas){
  if(!listas.includes(k)||!Number.isInteger(i)||!s[k][i])return null;
  s[k][i]={...s[k][i],...d};
 }
 return s;
}
// Predicción local. El anfitrión confirma la orden y cuánto tiempo la aplicó.
let secuencia=0,movimientos=[],andando=false;
function predecir(m,dt){
 let pasos=Math.min(m.resto,velocidad(heroe)*dt);
 while(pasos>0){
  const paso=Math.min(pasos,Paso*.01);
  mover(heroe,m.u*paso,m.v*paso);pasos-=paso;
 }
}
function reconciliar(seq,aplicado){
 movimientos=movimientos.filter(m=>m.seq>=seq);
 for(const m of movimientos)predecir(m,Math.max(0,m.dt-(m.seq===seq?aplicado:0)));
}
function recibir(o){
 if(o.entrada){avisarEntrada(o.entrada);return}
 if(o.error)return salir('La sala está llena o el policía ya está elegido.');
 baseRecibida=reconstruir(baseRecibida,o);
 if(!baseRecibida)return;
 // El dibujo añade frases y la predicción mueve al jugador. Aislar la base.
 const s=structuredClone(baseRecibida);
 if(!s||!Array.isArray(s.jugadores)||!Array.isArray(s.vecinos)||!Array.isArray(s.nubes)||!Array.isArray(s.ventiladores)||!['juego','puerta','reintento','victoria','mini','resumen','derrota'].includes(s.modo)||!Number.isInteger(s.sala)||s.sala<0||s.sala>ultimaSala||s.sala>=5&&!Object.hasOwn(destinos,s.plano?.tema))return;
 const yo=s.jugadores.find(p=>p.numero===o.numero);
 if(!yo)return;
 if(s.modo==='mini'&&yo.quemado>s.t&&heroe.quemado!==yo.quemado)sonido(false);
 if(s.modo==='mini'&&s.aventura.mini.ganadores&&!aventura.mini?.ganadores)aplausos();
 if(ultimoEstado&&s.modo==='puerta'&&modo!=='puerta'||s.modo==='victoria'&&modo!=='victoria')aplausos();
 for(let i=0;i<s.vecinos.length;i++){
  const p=s.vecinos[i],prev=vecinos[i];
  if(!prev)continue;
  if(p.pelea>s.t&&prev.pelea!==p.pelea&&p.sonidoPelea)sonarPelea(p.sonidoPelea);
  if(p.mira&&!prev.mira)grunido(p);
  // Conservar el instante enviado por el anfitrión para reconocer el mismo
  // aviso en las siguientes fotos, incluso cuando llegue la foto completa.
  if(p.brillo!=null&&prev.brillo!==p.brillo&&s.t-p.brillo<.85)reproducirAviso(p);
  if(p.tipo<3&&p.d&&!prev.d)reaccion(p,s.puntos%20?1:0);
  else if(p.objetivo&&!prev.objetivo)reaccion(p,2);
  else if(prev.hasta>s.t){p.frase=prev.frase;p.hasta=prev.hasta}
 }

 if(ultimoEstado&&s.sala===sala&&modo===s.modo){
  const ms=performance.now();
  for(const p of s.jugadores)if(p!==yo)interpolar(p,extras.find(q=>q.numero===p.numero),ms);
  s.vecinos.forEach((p,i)=>interpolar(p,vecinos[i],ms));
 }
 const reinicio=!ultimoEstado||s.sala!==sala||modo!==s.modo||yo.d||yo.reto||heroe.reto||yo.patin||yo.aparicion?.inicio!==heroe.aparicion?.inicio;
 if(reinicio){movimientos=[];andando=false;espera=0}
 if(!ultimoEstado||s.sala!==sala||modo!==s.modo) {
  if(!ultimoEstado||s.sala!==sala){reiniciarMusica();contado=0}
  sala=s.sala;montarPlano(s.plano);colocar(s.ventiladores.map(f=>[f.x,f.y,f.dir]));if(s.modo==='mini')muebles=[];
 }
 if(!ultimoEstado){portada.hidden=true;campo.blur();avisoNombre.textContent=''}
 if(!!yo.reto!==!!heroe.reto){teclas.clear();respuesta=errorReto=''}
 if(!yo.reto)errorReto='';
 if(ultimoEstado&&s.jugadores.some(p=>p.poder&&p.poder.fin>s.t&&
  equipo().find(q=>q.numero===p.numero)?.poder?.id!==p.poder.id))sonidoComida();
 const nuevos=(s.explosiones||[]).filter(e=>s.t-e.inicio<.5&&!explosiones.some(prev=>prev.id===e.id));
 if(ultimoEstado)for(const e of nuevos)victoriaJefe(e);
 if(ultimoEstado&&!nuevos.length&&s.puntos>puntos)sonido(true);
 if(s.jugadores.some(p=>p.donacion?.deltaVida===1&&s.t-p.donacion.inicio<.4&&
  equipo().find(q=>q.numero===p.numero)?.donacion?.inicio!==p.donacion.inicio))avisoRescate();
 if(s.clima&&s.modo!=='mini'&&s.clima.quitados.length&&(!clima||s.clima.quitados.length!==clima.quitados.length||s.modo!==modo||!ultimoEstado)){clima=s.clima;actualizarSolidos()}
 clima=s.clima;
 ({aventura,inicioResumen,cocodrilos=[],corazones,botines=[],explosiones=[],estallidos=[],competitivo,restante,sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,ventiladores,charco,hipo,rastro}=s);
 Object.assign(heroe,{aparicion:null},yo,{reto:yo.reto||null});
 extras.splice(0,extras.length,...s.jugadores.filter(p=>p!==yo));
 vecinos.splice(0,vecinos.length,...s.vecinos);nubes.splice(0,nubes.length,...s.nubes);
 if(!reinicio)reconciliar(yo.seq||0,o.aplicado||0);
 jefe=jefes()[0]||null;ultimoEstado=performance.now();
}
function controles(dt){
 espera-=dt;
 if(modo!=='juego'&&modo!=='puerta'&&modo!=='mini')return;
 if(heroe.wc||heroe.d||heroe.reto||heroe.patin||competitivo&&!extras.length)return;
 const l=Math.min(1500,orientar());
 if(teclas.has('Space'))disparar();
 const ahora=performance.now(),anterior=movimientos.at(-1);
 if(!!l!==andando||l&&(!anterior||ahora-ultimoEnvio>=32||Math.abs(dx-anterior.u)+Math.abs(dy-anterior.v)>.25)){
  andando=!!l;ultimoEnvio=ahora;
  movimientos.push({seq:++secuencia,u:dx,v:dy,resto:l,dt:0});
  enviar({mov:[dx,dy,l],seq:secuencia});
  if(movimientos.length>10)movimientos.shift();
 }
 if(l){
  const m=movimientos.at(-1);
  const resto=Math.max(0,m.resto-velocidad(heroe)*m.dt);
  predecir({...m,resto},dt);m.dt+=dt;
 }
}
function sincronizar(){
 if(invitado&&ultimoEstado&&performance.now()-ultimoEstado>30000)return salir('Se perdió la conexión.');
 if(!enlaces.size||performance.now()-ultimoEnvio<50)return;
 ultimoEnvio=performance.now();
 const estado=foto();
 for(const [c,p] of enlaces){
  if(!c.open||c.dataChannel?.bufferedAmount>8192)continue;
  const aplicado=Math.round(Math.min(.3,t-(p.orden??t))*1000)/1000;
  transmitir(c,{...paquete(bases.get(c),estado),numero:p.numero,aplicado});
  bases.set(c,estado);
 }
}
function conectar(intentos=0){
 const unir=elemento('accion').value==='unir';
 codigo=unir?elemento('codigo').value:String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000);
 competitivo=!unir&&elemento('reglas').value==='duelo';
 const id='pedottes-v11-'+codigo;
 const actual=peer=new Peer(unir?undefined:id,{secure:true});
 ultimoEstado=0;baseRecibida=null;movimientos=[];andando=false;
 const fallo=()=>{if(peer===actual)salir('No se pudo conectar. Verifica la red y el código e inténtalo de nuevo.')};
 const limite=setTimeout(()=>{if(peer===actual&&(!actual.open||unir&&!ultimoEstado))fallo()},18000);
 actual.on('error',e=>{
  if(peer!==actual)return;
  if(e.type==='unavailable-id'&&!unir&&intentos<4){peer=null;actual.destroy();conectar(intentos+1)}
  else if(!enlaces.size)fallo();
 });
 actual.on('connection',c=>unir?c.close():aceptar(c));
 actual.on('open',()=>{
  if(peer!==actual)return;
  if(!unir){clearTimeout(limite);portada.hidden=true;avisoNombre.textContent='';iniciar(0);return}
  invitado=true;
  canal=actual.connect(id,{serialization:'json',reliable:true});
  canal.on('open',()=>enviar({perfil,nombre:jugador,...preferencias()}));
  canal.on('data',o=>{if(peer===actual&&!medir(canal,o))recibir(o)});
  canal.on('close',()=>{if(peer===actual)salir(ultimoEstado?'El anfitrión salió o se perdió la conexión.':'No se pudo conectar a la partida.')});canal.on('error',fallo);
 });
}
function comenzar(){
 if(elemento('tipo')?.value!=='multi'){iniciar(0);return}
 portada.hidden=false;elemento('fondoMenu').hidden=true;elemento('casa').inert=true;avisoNombre.textContent='Conectando…';
 if(peer)return;
 if(window.Peer)return conectar();
 const s=document.createElement('script');
 s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
 s.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
 s.crossOrigin='anonymous';
 s.onload=()=>{if(!peer&&modo==='inicio'&&elemento('tipo').value==='multi')conectar()};
 s.onerror=()=>salir('Multijugador sin conexión. Puedes jugar en modo individual.');
 document.head.append(s);
}
if(elemento('tipo'))elemento('tipo').onchange=elemento('accion').onchange=opciones;

// Interpolar solo el dibujo. Las colisiones usan siempre el estado de la simulación.
const transiciones=new WeakMap();
const intervaloVisual=55;
function visual(p,ahora=performance.now()){
 const a=transiciones.get(p);
 if(!a)return p;
 const f=Math.max(0,Math.min(1,(ahora-a.ms)/intervaloVisual));
 return {x:a.x+(p.x-a.x)*f,y:a.y+(p.y-a.y)*f};
}
function interpolar(p,prev,ms){
 if(!prev||p.tipo!==prev.tipo||p.d||prev.d||p.reto||prev.reto||
    p.aparicion?.inicio!==prev.aparicion?.inicio||distancia(p,prev)>60)return;
 const {x,y}=visual(prev,ms);
 transiciones.set(p,{x,y,ms});
}
const historial=[];
function registrarPosiciones(){
 const cuerpos=new Map();
 for(const q of [...equipo(),...vecinos]){
  if(!q.d&&!q.reto&&!q.escudo&&!q.entrada)cuerpos.set(q,{x:q.x,y:q.y});
 }
 historial.push({t,cuerpos});
 while(historial.length&&historial[0].t<t-.22)historial.shift();
}
// La nube nace en la posición validada del tirador. Recupera como máximo
// 150 ms de vuelo, en pasos cortos contra las posiciones de ese instante.
function compensacion(c){
 return Math.min(150,(medidas.get(c)?.rtt||0)/2);
}
const medidas=new WeakMap(),codificador=new TextEncoder();
let mostrarRed=false;
const red={inicio:performance.now(),entrada:0,salida:0,cuadros:0,fps:0,sube:0,baja:0};
function transmitir(c,o){
 red.salida+=codificador.encode(JSON.stringify(o)).length;
 c.send(o);
}
function medir(c,o){
 red.entrada+=codificador.encode(JSON.stringify(o)).length;
 if(Number.isFinite(o?.ping)){transmitir(c,{pong:o.ping});return true}
 if(Number.isFinite(o?.pong)){
  const m=medidas.get(c);
  if(m&&m.enviado===o.pong&&m.pendiente){
   const ms=performance.now()-m.enviado;
   m.rtt=m.rtt==null?ms:.75*m.rtt+.25*ms;m.pendiente=false;
  }
  return true;
 }
 return false;
}
function diagnostico(){
 const ahora=performance.now(),lapso=ahora-red.inicio;
 const canales=invitado?[canal]:[...enlaces.keys()];
 for(const c of canales){
  if(!c?.open)continue;
  let m=medidas.get(c);
  if(!m){m={enviado:-Infinity};medidas.set(c,m)}
  if(ahora-m.enviado>=1000){
   m.enviado=ahora;m.pendiente=true;transmitir(c,{ping:ahora});
  }
 }
 red.cuadros++;
 if(lapso>=1000){
  red.fps=Math.round(red.cuadros*1000/lapso);
  rendimientoFeria(red.fps,lapso);
  red.sube=red.salida/lapso;red.baja=red.entrada/lapso;
  red.entrada=red.salida=red.cuadros=0;red.inicio=ahora;
 }
 if(!mostrarRed)return;
 const lista=canales.filter(c=>c?.open);
 const lineas=[
  'F3   •   '+(invitado?'Invitado':codigo?'Anfitrión':'Individual')+'   •   '+red.fps+' FPS'+(sala===3?'   •   '+canvas.width+'×'+canvas.height:''),
  'Audio   '+estadoAudio()+'   •   R para reiniciar',
  'JSON  ↑ '+red.sube.toFixed(1)+'   ↓ '+red.baja.toFixed(1)+' kB/s',
  invitado?'Última foto hace '+Math.round(ahora-ultimoEstado)+' ms   •   Suavizado '+intervaloVisual+' ms':'Historial de posiciones   '+historial.length+' muestras',
  ...lista.map(c=>{
   const ms=medidas.get(c)?.rtt;
   return (invitado?'Host':'J'+enlaces.get(c).numero)+'   Ping '+(ms==null?'…':Math.round(ms)+' ms')+'   •   '+(invitado?'Cola '+c.dataChannel.bufferedAmount+' B':'Compensa '+Math.round(compensacion(c))+' ms');
  })
 ];
 const y=heroe.recuperando&&heroe.y>=450?340:119;
 barra(49,y,460,25+lineas.length*30,'#20152eea',14);
 lineas.forEach((s,i)=>texto(s,279,y+28+i*30,18,i?'white':'#ffdf74'));
}
