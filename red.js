// El anfitrión simula el mundo. Los invitados solo envían controles y respuestas.
let codigo='',invitado=false,peer=null,canal=null,ultimoEnvio=0,ultimoEstado=0;
const enlaces=new Map();
const elemento=id=>document.querySelector('#'+id);
function opciones(){
 const multi=elemento('tipo').value==='multi';
 elemento('accion').hidden=!multi;
 elemento('reglas').hidden=!multi||elemento('accion').value!=='crear';
 elemento('codigo').hidden=!multi||elemento('accion').value!=='unir';
 elemento('ayuda').textContent=multi?'Hasta 4 jugadores. Verán tu nombre en la partida. Usa un apodo y comparte el código solo con amigos.':perfil===4?'Toca a los vecinos y jefes para atraparlos.':'Elige tu personaje y completa las cuatro salas.';
}
function validarModo(){
 if(elemento('codigo')&&!elemento('codigo').hidden&&!/^\d{5}$/.test(elemento('codigo').value)){
  avisoNombre.textContent='Escribe los cinco dígitos de la partida.';return false;
 }
 return true;
}
function salir(mensaje=''){
 const previo=peer;peer=null;previo?.destroy();canal=null;enlaces.clear();
 competitivo=false;codigo='';invitado=false;extras.length=0;pedirNombre();avisoNombre.textContent=mensaje;
}
function enviar(datos){if(canal?.open)canal.send(datos)}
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
  if(p.reto)continue;
  if(p.d){p.d=Math.max(0,p.d-dt);if(!p.d)reaparecer(p);continue}
  p.escudo=Math.max(0,p.escudo-dt);p.espera-=dt;
  if(p.patin&&t>=p.patin.fin)p.patin=null;
  const m=p.patin||p.mov;
  if(m&&(p.patin||t-p.orden<.3)){
   const paso=Math.min(Paso*dt,m.resto??Infinity);
   const x=p.x,y=p.y;
   mover(p,m.u*paso,m.v*paso);
   if(m.resto!=null)m.resto-=paso;
   if(rastro)conJugador(p,()=>resbalar(x,y));
  }
 }
}
function orden(p,o){
 if(!o||typeof o!=='object')return;
 if(p.reto){if(Number.isInteger(o.resultado))resolver(p,o.resultado);return}
 if(p.d)return;
 if(o.tocar&&t-(p.ultimoToque??-1)>.35){tocar(p);p.ultimoToque=t}
 const a=o.tiro||o.mov;
 if(!Array.isArray(a)||a.length<2||!Number.isFinite(a[0])||!Number.isFinite(a[1]))return;
 const l=Math.hypot(a[0],a[1])||1,u=a[0]/l,v=a[1]/l;
 if(o.tiro){
  if(!policia(p)&&p.espera<=0&&modo==='juego'){
   p.espera=Recarga;nubes.push({autor:p.numero,x:p.x,y:p.y,u,v,viento:0,vida:2.5});sonido(false);
  }
 }else{p.mov={u,v,resto:Math.max(0,Math.min(1500,Number(a[2])||0))};p.orden=t;if(Number.isSafeInteger(o.seq))p.seq=o.seq}
}
function aceptar(c){
 let p=null;
 c.on('data',o=>{
  if(p){orden(p,o);return}
  if(!nombreValido(o?.nombre)||!Number.isInteger(o?.perfil)||o.perfil<0||o.perfil>4)return;
  if(extras.length>=3||equipo().some(q=>policia(q)&&o.perfil===4)){
   c.send({error:'La partida está llena o ya tiene policía.'});return;
  }
  p={nombre:o.nombre,tantos:0,aciertos:0,perfil:o.perfil,numero:[2,3,4].find(i=>!extras.some(q=>q.numero===i)),d:0,escudo:2,dir:1,espera:0};
  posicion(p);extras.push(p);if(competitivo)reaparecer(p);enlaces.set(c,p);
 });
 function quitar(){if(enlaces.delete(c)){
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
 return JSON.parse(JSON.stringify({competitivo,restante,sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,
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
 let pasos=Math.min(m.resto,Paso*dt);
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
 if(o.error)return salir('La sala está llena o el policía ya está elegido.');
 baseRecibida=reconstruir(baseRecibida,o);
 if(!baseRecibida)return;
 // El dibujo añade frases y la predicción mueve al jugador. Aislar la base.
 const s=structuredClone(baseRecibida);
 if(!s||!Array.isArray(s.jugadores)||!Array.isArray(s.vecinos)||!Array.isArray(s.nubes)||!Array.isArray(s.ventiladores)||!['juego','puerta','reintento','victoria'].includes(s.modo)||![0,1,2,3].includes(s.sala))return;
 const yo=s.jugadores.find(p=>p.numero===o.numero);
 if(!yo)return;
 if(ultimoEstado&&s.modo==='puerta'&&modo!=='puerta'||s.modo==='victoria'&&modo!=='victoria')aplausos();
 for(let i=0;i<s.vecinos.length;i++){
  const p=s.vecinos[i],prev=vecinos[i];
  if(!prev)continue;
  if(p.brillo!=null&&prev.brillo!==p.brillo)avisar(p);
  if(p.tipo<3&&p.d&&!prev.d)reaccion(p,s.puntos%20?1:0);
  else if(p.objetivo&&!prev.objetivo)reaccion(p,2);
  else if(prev.hasta>s.t){p.frase=prev.frase;p.hasta=prev.hasta}
 }

 const reinicio=!ultimoEstado||s.sala!==sala||modo!==s.modo||yo.d||yo.reto||yo.patin||yo.aparicion?.inicio!==heroe.aparicion?.inicio;
 if(reinicio){movimientos=[];andando=false;espera=0}
 if(!ultimoEstado||s.sala!==sala||modo!==s.modo) {
  sala=s.sala;colocar(s.ventiladores.map(f=>[f.x,f.y,f.dir]));
 }
 if(!ultimoEstado){portada.hidden=true;campo.blur();avisoNombre.textContent=''}
 if(yo.reto&&!heroe.reto){teclas.clear();respuesta=errorReto=''}
 if(!yo.reto)errorReto='';
 if(ultimoEstado&&s.puntos>puntos)sonido(true);
 ({competitivo,restante,sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,ventiladores,charco,hipo,rastro}=s);
 Object.assign(heroe,{aparicion:null},yo,{reto:yo.reto||null});
 extras.splice(0,extras.length,...s.jugadores.filter(p=>p!==yo));
 vecinos.splice(0,vecinos.length,...s.vecinos);nubes.splice(0,nubes.length,...s.nubes);
 if(!reinicio)reconciliar(yo.seq||0,o.aplicado||0);
 jefe=jefes()[0]||null;ultimoEstado=performance.now();
}
function controles(dt){
 espera-=dt;
 if(modo!=='juego'&&modo!=='puerta')return;
 if(heroe.d||heroe.reto||heroe.patin||competitivo&&!extras.length)return;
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
  const resto=Math.max(0,m.resto-Paso*m.dt);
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
  c.send({...paquete(bases.get(c),estado),numero:p.numero,aplicado});
  bases.set(c,estado);
 }
}
function conectar(intentos=0){
 const unir=elemento('accion').value==='unir';
 codigo=unir?elemento('codigo').value:String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000);
 competitivo=!unir&&elemento('reglas').value==='duelo';
 const id='pedottes-v5-'+codigo;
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
  canal.on('open',()=>enviar({perfil,nombre:jugador}));
  canal.on('data',o=>{if(peer===actual)recibir(o)});
  canal.on('close',fallo);canal.on('error',fallo);
 });
}
function comenzar(){
 if(elemento('tipo')?.value!=='multi'){iniciar(0);return}
 portada.hidden=false;avisoNombre.textContent='Conectando…';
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
