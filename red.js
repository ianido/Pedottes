// El anfitrión simula el mundo. Los invitados solo envían controles y respuestas.
let codigo='',invitado=false,peer=null,canal=null,ultimoEnvio=0,ultimoEstado=0;
const enlaces=new Map();
const elemento=id=>document.querySelector('#'+id);
function opciones(){
 const multi=elemento('tipo').value==='multi';
 elemento('accion').hidden=!multi;
 elemento('codigo').hidden=!multi||elemento('accion').value!=='unir';
 elemento('ayuda').textContent=multi?'Hasta 4 jugadores. Conexión directa entre equipos. Comparte el código solo con personas de confianza.':perfil===4?'Toca a los vecinos y jefes para atraparlos.':'Elige tu personaje y completa las cuatro salas.';
}
function validarModo(){
 if(elemento('codigo')&&!elemento('codigo').hidden&&!/^\d{5}$/.test(elemento('codigo').value)){
  avisoNombre.textContent='Escribe los cinco dígitos de la partida.';return false;
 }
 return true;
}
function salir(mensaje=''){
 const previo=peer;peer=null;previo?.destroy();canal=null;enlaces.clear();
 codigo='';invitado=false;extras.length=0;pedirNombre();avisoNombre.textContent=mensaje;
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
  if(p.d){p.d=Math.max(0,p.d-dt);if(!p.d)p.escudo=2;continue}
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
   p.espera=Recarga;nubes.push({x:p.x,y:p.y,u,v,viento:0,vida:2.5});sonido(false);
  }
 }else{p.mov={u,v,resto:Math.max(0,Math.min(1500,Number(a[2])||0))};p.orden=t}
}
function aceptar(c){
 let p=null;
 c.on('data',o=>{
  if(p){orden(p,o);return}
  if(!Number.isInteger(o?.perfil)||o.perfil<0||o.perfil>4)return;
  if(extras.length>=3||equipo().some(q=>policia(q)&&o.perfil===4)){
   c.send({error:'La partida está llena o ya tiene policía.'});return;
  }
  p={perfil:o.perfil,numero:[2,3,4].find(i=>!extras.some(q=>q.numero===i)),d:0,escudo:2,dir:1,espera:0};
  posicion(p);extras.push(p);enlaces.set(c,p);
 });
 function quitar(){if(enlaces.delete(c))extras.splice(extras.indexOf(p),1)}
 c.on('close',quitar);c.on('error',quitar);
}
function foto(){
 // Excluir rutas, conexiones, apodos y frases personalizadas.
 const sinDatos=(k,v)=>['padre','pasos','visitante','historia','frase','hasta','mov'].includes(k)?undefined:v;
 return JSON.parse(JSON.stringify({sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,
  vecinos,nubes,ventiladores,charco,hipo,rastro,jugadores:equipo()},sinDatos));
}
function recibir(o){
 if(o.error)return salir('La sala está llena o el policía ya está elegido.');
 const s=o.estado;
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

 if(!ultimoEstado){portada.hidden=true;campo.blur();avisoNombre.textContent=''}
 if(yo.reto&&!heroe.reto){teclas.clear();respuesta=errorReto=''}
 if(!yo.reto)errorReto='';
 if(ultimoEstado&&s.puntos>puntos)sonido(true);
 ({sala,t,caidas,impactos,puntos,modo,fiesta,personas,pendientes,anuncio,ola,ventiladores,charco,hipo,rastro}=s);
 Object.assign(heroe,yo,{reto:yo.reto||null});
 extras.splice(0,extras.length,...s.jugadores.filter(p=>p!==yo));
 vecinos.splice(0,vecinos.length,...s.vecinos);nubes.splice(0,nubes.length,...s.nubes);
 jefe=jefes()[0]||null;ultimoEstado=performance.now();
}
function controles(dt){
 espera-=dt;
 if(modo!=='juego'&&modo!=='puerta')return;
 const l=orientar();
 if(teclas.has('Space'))disparar();
 if(performance.now()-ultimoEnvio>32){
  enviar({mov:[dx,dy,Math.min(1500,l)]});ultimoEnvio=performance.now();
 }
}
function sincronizar(){
 if(invitado&&ultimoEstado&&performance.now()-ultimoEstado>30000)return salir('Se perdió la conexión.');
 if(!enlaces.size||performance.now()-ultimoEnvio<50)return;
 ultimoEnvio=performance.now();
 const estado=foto();
 for(const [c,p] of enlaces)if(c.open&&c.dataChannel?.bufferedAmount<65536)c.send({estado,numero:p.numero});
}
function conectar(intentos=0){
 const unir=elemento('accion').value==='unir';
 codigo=unir?elemento('codigo').value:String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000);
 const id='pedottes-v4-'+codigo;
 const actual=peer=new Peer(unir?undefined:id,{secure:true});
 ultimoEstado=0;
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
  canal.on('open',()=>enviar({perfil}));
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
