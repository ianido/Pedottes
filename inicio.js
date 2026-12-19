// Ilustraciones de la portada y de las tarjetas.
const sprites=datos.figuras.map(f=>f[0]);
const img=(i,h)=>'<img height="'+h+'" src="'+sprites[i]+'" alt="">';
const names=['Nico','Luna','Leo','Rosa','Policía'],order=[0,2,1,3,1];
const pics={
cup:'<path d="M30 24H9Q9 57 42 56M70 24H91Q91 57 58 56" fill="none" stroke="#ffab37" stroke-width="10"/><path d="M45 60H55V78H45Z" fill="#ffb631"/><path d="M23 14H77Q76 66 50 66Q24 66 23 14Z" fill="#ffcd35"/><path d="M29 18Q31 48 39 50" stroke="#fff58f" stroke-width="6"/><path d="M50 21L55 32L67 33L58 41L60 53L50 47L40 53L42 41L33 33L45 32Z" fill="#ff8333"/><path d="M37 75H63L70 87H30Z" fill="#ffa928"/><rect x="23" y="85" width="54" height="8" rx="3" fill="#7653ab"/>',
book:'<path d="M6 23Q24 15 50 27Q75 15 94 23V82Q70 76 50 87Q30 76 6 82Z" fill="#6364d2"/><path d="M10 16Q31 10 50 22Q74 10 90 16V74Q70 68 50 80Q27 68 10 74Z" fill="#fff9d9"/><path d="M50 22V78M19 31L40 34M19 43L40 46M19 55L37 57" fill="none" stroke="#796ebf"/><text x="59" y="59" fill="#ee6144" stroke="none" font-size="40">?</text>',
flag:'<path d="M23 90H76L71 80H28Z" fill="#65c966"/><path d="M35 79V11" stroke-width="7"/><path d="M35 13Q51 4 62 13T91 14V51Q73 60 62 51T35 51Z" fill="#ff6553"/><path d="M57 15L57 36L37 34M57 36L74 40L74 53" fill="white" stroke="none"/><circle cx="35" cy="10" r="6" fill="#ffdd47"/>',
party:'<path d="M10 89L29 30L71 72Z" fill="#ffce38"/><path d="M20 59L42 80M26 42L58 74" stroke="#ff6b87" stroke-width="8"/><ellipse cx="50" cy="50" rx="30" ry="10" transform="rotate(45 50 50)" fill="#68368c"/><path d="M48 42Q50 9 61 18T77 6M56 53Q80 30 92 44" stroke="#26c4c6" stroke-width="6" fill="none"/><circle cx="83" cy="23" r="6" fill="#ff6679"/><circle cx="28" cy="12" r="5" fill="#fd6b8b"/><circle cx="85" cy="66" r="5" fill="#ffce38"/>',
math:'<rect x="17" y="5" width="66" height="90" rx="12" fill="#62c9e8"/><rect x="26" y="14" width="48" height="25" rx="4" fill="#fff7cd"/><g fill="#fff"><rect x="27" y="49" width="18" height="14" rx="4"/><rect x="54" y="49" width="18" height="14" rx="4"/><rect x="27" y="70" width="18" height="14" rx="4"/><rect x="54" y="70" width="18" height="14" rx="4" fill="#ff7583"/></g><text x="35" y="34" font-size="20" stroke="none" fill="#27234a">3+5</text>',
earth:'<circle cx="50" cy="50" r="42" fill="#48c9fa"/><path d="M22 19L32 33L30 48L47 54L53 67L37 88L32 64L11 51Q8 33 22 19M57 9L47 27L65 30L48 44L71 64L90 44Q86 14 57 9" fill="#9df266" stroke-width="2"/>',
bulb:'<path d="M35 70Q35 63 24 49A32 32 0 1 1 76 49Q65 62 65 70Z" fill="#ffda46"/><rect x="34" y="70" width="32" height="12" rx="6" fill="#6ce3ff"/><rect x="40" y="82" width="20" height="9" rx="5" fill="#ab8bd8"/><text x="37" y="53" font-size="42" stroke="none" fill="#aa543c">?</text>'};
function icon(k,h){return '<svg height="'+h+'" viewBox="0 0 100 100" stroke="#302244" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+pics[k]+'</svg>'}
function art(k,h){return '<div class="art">'+(k==='solo'?img(0,h):k==='multi'?img(2,h*.9)+img(1,h*.9):icon(k,h))+'</div>'}
function park(){
let svg='<svg class="world" viewBox="0 0 1280 768"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#69d9ff"/><stop offset="1" stop-color="#fffacb"/></linearGradient></defs><rect width="1280" height="768" fill="url(#sky)"/><circle cx="627" cy="130" r="81" fill="#fff8b1"/>';
for(let [x,y] of [[41,100],[355,65],[658,257],[934,62],[1198,272]])svg+='<g fill="white" opacity=".92" transform="translate('+x+' '+y+')"><rect x="-104" width="206" height="40" rx="20"/><circle r="45"/><circle cx="48" r="32"/><circle cx="-52" r="26"/></g>';
svg+='<path d="M0 390Q120 240 308 385Q500 240 665 385Q980 202 1280 348V768H0" fill="#79c5a0"/><path d="M0 431Q280 330 649 433T1280 380V768H0" fill="#a7df70"/><ellipse cx="440" cy="485" rx="508" ry="63" fill="#55d9ea"/><path d="M0 512Q470 589 786 491T1280 491V768H0" fill="#8bd451"/><path d="M0 660Q361 578 720 673T1280 643V768H0" fill="#71c555"/>';
for(let [x,y,s] of [[34,504,1.4],[175,429,.51],[677,441,.84],[763,448,1.2],[1210,485,1.5]])svg+='<g transform="translate('+x+' '+y+') scale('+s+')" stroke="#275849" stroke-width="4"><rect x="-16" y="-92" width="32" height="94" rx="8" fill="#a46138"/><g fill="#4fb65a"><circle cx="-35" cy="-94" r="47"/><circle cx="35" cy="-94" r="47"/><circle cy="-141" r="54" fill="#7ad549"/></g><circle cx="-26" cy="-107" r="9" fill="#ff7457"/><circle cx="31" cy="-131" r="9" fill="#ff7457"/></g>';
for(let i=0;i<48;i++)svg+='<text x="'+(i*191%1270)+'" y="'+(565+i*43%211)+'" fill="'+(i%2?'#ffedad':'#fff')+'" font-size="'+(16+i%6*3)+'">✿</text>';
return svg+'</svg>'}
const keys=['solo','multi','cup','book'],labels=['Un jugador','Multijugador','Récords','Cómo jugar'],descs=['A tu ritmo, en 11 salas','Crea una partida o únete','Los mejores puntajes','Controles y poderes'],colors=['#bef767','#68dff6','#ffcc56','#ff99c1'];


const pasosMenu={
 accion:['Amigos','Multijugador','Hasta cuatro jugadores por partida.',[
  ['crear','flag','Crear partida','Recibe un código y compártelo con tus amigos.'],
  ['unir','multi','Unirse','Entra con el código de cinco cifras.']]],
 reglas:['Modo','¿Equipo o rivales?','El anfitrión elige para todos.',[
  ['equipo','multi','Colaborativo','Sumen impactos y ayúdense a superar cada sala.'],
  ['duelo','cup','Competitivo','90 segundos por sala. Gana quien consiga más puntos.']]],
 fiestero:['Partida','Elige tu aventura','Recorre las 11 salas de Pedottes.',[
  ['no','flag','Clásico','Pasa de una sala a la siguiente sin minijuegos.'],
  ['si','party','Fiesta','Juega 3 minijuegos entre salas y gana vidas extra.']]],
 codigo:['Código','¿Cuál es el código?','Escribe las cinco cifras que comparte el anfitrión.'],
 personajes:['Personaje','¿Quién vas a ser?','Elige un apodo. Evita poner tu nombre real.'],
 curso:['Preguntas','¿Qué preguntas quieres?','Tienes 30 segundos para responder en el cofre o en la cárcel.',[
  ['cuentas','math','Cuentas','Sumas y restas con dos y tres cifras.'],
  ['mixto','earth','Variadas','Cuentas, animales y cultura general.'],
  ['reto','bulb','Difíciles','Lógica, inglés y retos de cultura.']]]
};
let etapaMenu=0;
function rutaMenu(){
 const varios=elemento('tipo').value==='multi';
 return [...(varios?elemento('accion').value==='crear'?['accion','reglas','fiestero']:['accion','codigo']:['fiestero']),'personajes','curso'];
}
function montarInicio(){
 formulario.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('pick')&&e.target.getAttribute('aria-pressed')==='true'){e.preventDefault();formulario.requestSubmit()}});
 const ajustar=()=>elemento('pantalla').style.transform='scale('+Math.min(innerWidth/1280,innerHeight/768)+')';
 ajustar();window.addEventListener('resize',ajustar);
 elemento('casa').innerHTML=park()+'<div class="bHome"><h1>PEDOTTES!</h1><div class="group">'+img(5,119)+img(2,220)+img(0,254)+img(1,213)+img(4,126)+'</div><button class="ribbon" id="marcaPortada">'+icon('cup',38)+'<span></span></button><div class="sign"><h2>¿Cómo quieres jugar?</h2>'+
 keys.map((k,i)=>'<button class="road" id="'+(i===3?'abrirManual':k)+'" style="--c:'+colors[i]+'">'+art(k,69)+'<span><b>'+labels[i]+'</b><small>'+descs[i]+'</small></span><i>›</i></button>').join('')+'</div>'+
 '<footer id="version">por Israel G. <a href="https://github.com/ianido/Pedottes" target="_blank" rel="noopener noreferrer">GitHub ↗</a><span>Pedottes · 2.3.1</span></footer></div>';
 for(const id of ['solo','multi'])elemento(id).onclick=()=>{
  elemento('tipo').value=id;etapaMenu=0;opciones();abrirMenu(false);mostrarPaso();
 };
 elemento('cup').onclick=elemento('marcaPortada').onclick=()=>{abrirMenu(true);verTabla()};
 for(const b of document.querySelectorAll('#inicio .close'))b.onclick=inicioMenu;
 elemento('retroceso').onclick=()=>{if(!etapaMenu)return inicioMenu();etapaMenu--;mostrarPaso()};
 elemento('codigo').oninput=()=>{elemento('codigo').value=elemento('codigo').value.replace(/\D/g,'');avisoNombre.textContent=''};
}
function abrirMenu(tabla){
 elemento('casa').inert=true;elemento('fondoMenu').hidden=false;formulario.hidden=tabla;
 elemento('tabla').hidden=!tabla;avisoNombre.textContent='';
 if(tabla)elemento('tabla').querySelector('.close').focus();
}
function inicioMenu(){
 elemento('casa').inert=false;elemento('fondoMenu').hidden=true;avisoNombre.textContent='';
 elemento('publicar').checked=false;
 elemento('codigo').value='';
 const top=marcasLocales().sort((a,b)=>b.pts-a.pts)[0];
 elemento('marcaPortada').querySelector('span').textContent=top?'Récord local · '+top.apodo+' · '+top.pts+' pts':'¿Quién logrará el primer récord?';
}
function mostrarPaso(){
 const ruta=rutaMenu(),id=ruta[etapaMenu], [,pregunta,detalle,lista]=pasosMenu[id];
 avisoNombre.textContent='';
 elemento('pasos').innerHTML=ruta.map((k,i)=>'<span class="'+(i===etapaMenu?'current':'')+'">'+(i+1)+'　'+pasosMenu[k][0]+'</span>').join('');
 elemento('tituloPaso').textContent=pregunta;elemento('explica').textContent=detalle;
 elemento('personajes').hidden=id!=='personajes';elemento('codigo').hidden=id!=='codigo';
 elemento('consentir').hidden=id!=='curso'||!servidorListo;
 elemento('siguientePaso').textContent=id==='curso'?'¡A jugar!':'Siguiente　›';
 const grupo=elemento('tarjetas');grupo.hidden=!lista;grupo.replaceChildren();
 if(lista)for(const [valor,dibujo,etiqueta,info] of lista){
  const b=document.createElement('button');b.type='button';b.className='pick';
  b.setAttribute('aria-pressed',elemento(id).value===valor);
  b.innerHTML=art(dibujo,114)+'<b>'+etiqueta+'</b><small>'+info+'</small>';
  b.onclick=()=>{elemento(id).value=valor;mostrarPaso()};grupo.append(b);
 }
 if(tactil){campo.blur();elemento('codigo').blur()}
 else if(id==='codigo')elemento('codigo').focus();
 else if(id==='personajes')campo.focus();
 else grupo.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
function continuarMenu(){
 const id=rutaMenu()[etapaMenu];
 if(id==='codigo'&&!validarModo())return false;
 if(id==='personajes'&&!nombreValido(campo.value.normalize('NFC').trim().replace(/\s+/gu,' '))){
  avisoNombre.textContent='Escribe un apodo de hasta 16 letras.';campo.focus();return false;
 }
 if(id==='curso')return true;
 etapaMenu++;mostrarPaso();return false;
}
const modalidades=['Individual','Colaborativo','Competitivo'];
let servidorListo=false,publicarMarca=false,marcaAnterior='',tipoTabla=0,remota=false,consulta=0;
const claveMarcas='pedottes.marcas.v1';
function marcasLocales(){
 try{const a=JSON.parse(localStorage.getItem(claveMarcas));if(Array.isArray(a))return a.filter(m=>m&&nombreValido(m.apodo)&&Number.isInteger(m.pts)&&order[m.perfil]!=null)}catch{}
 return [];
}
async function leerServidor(tipo){
 const r=await fetch('/api/records?modo='+tipo,{signal:AbortSignal.timeout(4500)});
 if(!r.ok)throw Error();
 const a=await r.json();if(!Array.isArray(a))throw Error();return a;
}
if(elemento('pantalla')&&location.protocol==='https:')leerServidor(0).then(()=>{servidorListo=true}).catch(()=>{});
function iniciarMarca(){
 marcaAnterior='';publicarMarca=servidorListo&&elemento('publicar')?.checked;
}
function registrarMarca(forzar=false){
 if(!jugador||!heroe.tantos||!forzar&&!['resumen','reintento','victoria','derrota'].includes(modo))return;
 const id=codigo?(competitivo?2:1):0;
 const marca={apodo:jugador,modo:id,perfil,pts:codigo?heroe.tantos:puntos,sala:sala+1};
 const json=JSON.stringify(marca);if(marcaAnterior===json)return;marcaAnterior=json;
 const lista=marcasLocales(),prev=lista.find(m=>m.modo===id&&m.apodo===jugador);
 if(!prev||prev.pts<marca.pts){
  const grupo=lista.filter(m=>m.modo===id&&m!==prev).concat(marca).sort((a,b)=>b.pts-a.pts).slice(0,10);
  try{localStorage.setItem(claveMarcas,JSON.stringify([...lista.filter(m=>m.modo!==id),...grupo]))}catch{}
 }
 if(publicarMarca)fetch('/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:json,keepalive:true}).catch(()=>{});
}
async function verTabla(){
 const turno=++consulta,filas=elemento('filasTabla'),nota=elemento('notaTabla');
 function tabs(id,lista,valor,cambio){
  const grupo=elemento(id);grupo.replaceChildren();
  lista.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s;b.setAttribute('aria-pressed',i===valor);b.onclick=()=>{cambio(i);verTabla()};grupo.append(b)});
 }
 tabs('modosTabla',modalidades,tipoTabla,i=>tipoTabla=i);
 tabs('origenTabla',servidorListo?['Este navegador','Mundial']:['Este navegador'],Number(remota),i=>remota=!!i);
 filas.textContent='Cargando…';nota.textContent='Mejor puntuación de cada apodo · Top 5';
 let lista;
 try{lista=remota?await leerServidor(tipoTabla):marcasLocales().filter(m=>m.modo===tipoTabla)}
 catch{if(turno===consulta)filas.textContent='Sin conexión. Consulta tus récords locales.';return}
 if(turno!==consulta)return;
 filas.replaceChildren();
 if(!lista.length)filas.textContent='¡Juega para conseguir el primer récord!';
 lista.slice(0,5).forEach((m,i)=>{
  const row=document.createElement('div');row.className='line'+(i?'':' first');
  row.innerHTML='<i>0'+(i+1)+'</i>'+img(order[m.perfil],46)+'<span><b></b><small></small></span><strong></strong>';
  row.querySelector('b').textContent=m.apodo;row.querySelector('small').textContent='Sala '+m.sala;
  row.querySelector('strong').textContent=m.pts+' pts';filas.append(row);
 });
}
