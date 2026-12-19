// La marcha usa el mismo vector que el teclado. El disparo conserva su propio rumbo.
const mandos=elemento('mandos');
const tactil=!!mandos&&(window.navigator.maxTouchPoints>0||window.matchMedia('(pointer: coarse)').matches);
const palanca=id=>({el:elemento(id),dedo:null,u:0,v:0});
const marcha=palanca('andar'),miraMovil=palanca('lanzador');
let asistencia=true,ultimoModo='',inicioToque=0,tiroEnToque=false;
function soltar(m){
 if(m.dedo===null)return;
 m.dedo=null;m.u=m.v=0;
 m.el.firstElementChild.style.transform='';
 m.el.classList.remove('pulsada');
}
function soltarMandos(){soltar(marcha);soltar(miraMovil)}
function tiroTactil(){
 if(miraMovil.dedo!==null){
  if(miraMovil.u||miraMovil.v)return miraMovil;
  if(asistencia){
   // En duelo los rivales tienen prioridad. Nunca elegir a un compañero.
   const grupos=competitivo?[extras,vecinos]:[vecinos];
   for(const grupo of grupos){
    let objetivo=null,mejor=Caida*2.5;
    for(const q of grupo){
     if(q.d||q.entrada||q.reto||q.escudo||q.wc||q.recuperando)continue;
     const d=distancia(q,heroe);
     if(d>0&&d<mejor&&visible(heroe,q)){objetivo=q;mejor=d}
    }
    if(objetivo)return {u:(objetivo.x-heroe.x)/mejor,v:(objetivo.y-heroe.y)/mejor};
   }
  }
 }
 return {u:dx,v:dy};
}
function fuegoMovil(){
 if(espera>0)return;
 const {u,v}=tiroTactil();
 disparar(u,v);tiroEnToque=true;
}
function procesarDisparo(){
 if(miraMovil.dedo!==null){
  // Dar tiempo a arrastrar antes de interpretar un toque en el centro.
  if(miraMovil.u||miraMovil.v||performance.now()-inicioToque>105)fuegoMovil();
 }else if(teclas.has('Space'))disparar();
}
function montarPalanca(m){
 const el=m.el;
 function moverDedo(e){
  if(e.pointerId!==m.dedo)return;
  const x=e.clientX-m.x,y=e.clientY-m.y,d=Math.hypot(x,y);
  const k=d>m.radio*(m===miraMovil ? .56 : .3)?1/d:0,escala=Math.min(d,m.radio)*k;
  m.u=x*k;m.v=y*k;
  el.firstElementChild.style.transform='translate('+x*escala+'px,'+y*escala+'px)';
 }
 el.onpointerdown=e=>{
  if(m.dedo!==null||e.button!==0||dialogoSalida.open||heroe.reto)return;
  e.preventDefault();activar();puntero.usar=puntero.dentro=false;
  const r=el.getBoundingClientRect();
  m.dedo=e.pointerId;m.x=r.left+r.width/2;m.y=r.top+r.height/2;m.radio=r.width*.32;
  el.setPointerCapture(e.pointerId);el.classList.add('pulsada');
  if(m===miraMovil){inicioToque=performance.now();tiroEnToque=false}
  moverDedo(e);
 };
 el.onpointermove=moverDedo;
 el.onpointerup=e=>{
  if(e.pointerId!==m.dedo)return;
  if(m===miraMovil&&!tiroEnToque)fuegoMovil();
  soltar(m);
 };
 el.onpointercancel=el.onlostpointercapture=e=>{if(m.dedo===e.pointerId)soltar(m)};
}
const independiente=()=>window.navigator.standalone||window.matchMedia('(display-mode: standalone)').matches;
const esIOS=()=>/iPhone|iPad|iPod/.test(window.navigator.userAgent)||window.navigator.platform==='MacIntel'&&window.navigator.maxTouchPoints>1;
async function ampliarPantalla(explicar=false){
 if(document.fullscreenElement||independiente())return;
 if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
  try{await document.documentElement.requestFullscreen({navigationUI:'hide'});return}catch{}
 }
 if(!explicar)return;
 soltarMandos();
 elemento('explicaPantalla').textContent=esIOS()?
  'En Safari, toca Compartir y luego Añadir a pantalla de inicio. Activa «Abrir como app web» si aparece. Abre Pedottes desde su icono al terminar esta partida.':
  'El navegador no permitió la pantalla completa. Prueba a añadir Pedottes a la pantalla de inicio desde el menú del navegador y abre el icono después de la partida.';
 elemento('ayudaPantalla').showModal();
}
function accionCercana(){
 if(heroe.wc)return 'Salir WC';
 if(cerca(heroe))return activo(1)?'':cercano(heroe).activo?'Apagar':'Encender';
 const cercaDe=q=>q&&distancia(heroe,q)<75&&visible(heroe,q);
 if(cercaDe(aventura.wc))return 'Baño';
 if(!heroe.cofreListo&&cercaDe(aventura.cofre))return 'Cofre';
 return '';
}
function actualizarMandos(){
 const reto=!!heroe.reto&&modo==='juego';
 if(audioAnterior!==mudo||musicaAnterior!==conMusica)reflejarAudio();
 const jugar=modo==='juego'||modo==='puerta'||modo==='mini';
 const libre=jugar&&!reto&&!heroe.d&&!heroe.wc&&!dialogoSalida.open;
 const lanzar=libre&&modo==='juego'&&(!policia(heroe)||poderDe(heroe));
 if(!libre||ultimoModo!==modo)soltarMandos();
 if(!lanzar)soltar(miraMovil);
 ultimoModo=modo;
 mandos.hidden=!jugar;
 marcha.el.hidden=!libre;miraMovil.el.hidden=!lanzar;
 elemento('numeros').hidden=!reto;
 elemento('asistencia').hidden=!lanzar;
 elemento('superTiro').hidden=!(lanzar&&heroe.carga>=5&&!policia(heroe));
 const uso=modo==='juego'&&!reto&&!heroe.d?accionCercana():'';
 const boton=elemento('usar');
 boton.hidden=!uso;if(boton.textContent!==uso)boton.textContent=uso;
}
let audioAnterior,musicaAnterior;
function reflejarAudio(){
 audioAnterior=mudo;musicaAnterior=conMusica;
 elemento('musicaTactil').setAttribute('aria-pressed',String(conMusica&&!mudo));
 elemento('audioTactil').textContent=mudo?'🔇':'🔊';
}
if(tactil){
 document.body.classList.add('tactil');
 elemento('girar').hidden=false;
 montarPalanca(marcha);montarPalanca(miraMovil);
 // Safari puede reservar el doble toque aunque los eventos de puntero ya se manejen.
 // Cancelar sólo en las palancas, que nunca dependen del clic sintetizado.
 for(const m of [marcha,miraMovil]){
  const impedirZoom=e=>{if(e.cancelable)e.preventDefault()};
  m.el.addEventListener('touchend',impedirZoom,{passive:false});
  m.el.addEventListener('dblclick',impedirZoom);
 }
 // En iOS el final del toque también cuenta como gesto para reanudar Web Audio.
 document.addEventListener('touchend',()=>{
  if(modo==='inicio'||mudo)return;
  if(estadoAudio()==='Sin avance')reiniciarAudio(true);
  else if(estadoAudio()!=='Activo')activar();
 },{capture:true,passive:true});
 window.addEventListener('pageshow',()=>{if(modo!=='inicio'&&!mudo)activar()});
 window.addEventListener('resize',soltarMandos);
 document.addEventListener('visibilitychange',soltarMandos);
 mandos.oncontextmenu=e=>e.preventDefault();
 const asist=elemento('asistencia');
 try{asistencia=localStorage.getItem('pedottes.auto')!=='no'}catch{}
 function reflejar(){
  asist.textContent=asistencia?'◎ Auto':'◎ Manual';
  asist.setAttribute('aria-pressed',String(asistencia));
  reflejarAudio();
 }
 asist.onclick=()=>{
  asistencia=!asistencia;reflejar();
  try{localStorage.setItem('pedottes.auto',asistencia?'si':'no')}catch{}
 };
 elemento('pistaIOS').hidden=!esIOS()||independiente();
 elemento('ampliar').hidden=!!independiente();
 elemento('ampliar').onclick=()=>document.fullscreenElement?document.exitFullscreen():ampliarPantalla(true);
 elemento('cerrarPantalla').onclick=()=>elemento('ayudaPantalla').close();
 elemento('usar').onclick=()=>invitado?enviar({tocar:true}):ocupar(heroe);
 elemento('superTiro').onclick=()=>invitado?enviar({especial:true}):legendario(heroe);
 elemento('musicaTactil').onclick=()=>{conMusica=!conMusica;pararMusica();activar();reflejar()};
 elemento('audioTactil').onclick=()=>{
  if(!mudo&&audio&&estadoAudio()!=='Activo')reiniciarAudio(true);
  else silencio();
  if(!mudo&&bus)tono([523,784],'sine',.12,.2);
  reflejar();
 };
 reflejar();
 for(const key of ['1','2','3','4','5','6','7','8','9','Backspace','0','Enter']){
  const b=document.createElement('button');
  b.textContent=key==='Enter'?'✓':key==='Backspace'?'⌫':key;
  b.onclick=()=>{if(heroe.reto)contestar({key,preventDefault(){}})};
  elemento('numeros').append(b);
 }
}
