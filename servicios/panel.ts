import { randomBytes } from 'node:crypto';
import { cabeceras } from './datos.ts';

export function pagina(privado = false, error = '', status = 200) {
  const nonce = randomBytes(18).toString('base64');
  const acceso = `<section class="entrada"><h1>Administración</h1><p>Acceso exclusivo para administradores de Pedottes.</p>
<strong>${error}</strong>
<a href="/api/admin?login=google">Entrar con Google</a><a href="/api/admin?login=microsoft">Entrar con Microsoft</a></section>`;
  const panel = `<button id="salir">Cerrar sesión</button><h1>Servidores</h1>
<p id="resumen" role="status">Consultando el directorio…</p>
<div id="lista"></div>
<section><h2 id="titulo">Añadir servidor</h2>
<form><label>Número<input type="number" min="1" max="9" required name="id"></label>
<label>Nombre<input required maxlength="24" name="nombre"></label>
<label>Región<input maxlength="24" name="region" placeholder="Ej. Virginia"></label>
<label>Salas simultáneas<input type="number" min="1" max="5" required name="limite" value="1"></label>
<label class="ancho">Dirección de Render<input required name="host" placeholder="mi-servidor.onrender.com"></label>
<label class="ancho">Clave de Render · PILOTO_CLAVE<input type="password" name="clave" minlength="24" maxlength="128" autocomplete="off"></label>
<label class="ancho">Estado<select name="estado"><option value="activo">Activo</option><option value="pausa">Mantenimiento · solo unirse</option><option value="apagado">Fuera del directorio</option></select></label>
<p class="ancho">El número identifica al servidor en la primera cifra del código. Las partidas en curso continúan al cambiar el estado.</p>
<div class="ancho"><button class="ok">Guardar</button> <button type="button" id="nuevo">Nuevo</button><p id="aviso" role="status"></p></div></form></section>
<script nonce="${nonce}">
const el=id=>document.getElementById(id),form=document.querySelector('form'),campo=k=>form.elements.namedItem(k);
let nodos=[],pendiente=false,inicial=true;
async function enviar(m){
 const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m)});
 if(r.status===403){location.replace('/admin');throw Error('Sesión caducada')}
 if(r.status===204)return;
 const d=await r.json();if(!r.ok)throw Error(d.error||'No se pudo guardar. Revisa la configuración.');return d;
}
function editar(n){
 form.reset();const existe=!!n;
 n=n||{id:[1,2,3,4,5,6,7,8,9].find(i=>!nodos.some(s=>s.id===i))||'',nombre:nodos.length?'':'Piloto',host:nodos.length?'':'pedottes-piloto.onrender.com',region:'',limite:1,estado:'activo'};
 for(const k of ['id','host','nombre','region','limite','estado'])campo(k).value=n[k];
 campo('id').readOnly=campo('host').readOnly=existe;
 campo('clave').required=!existe;campo('clave').placeholder=existe?'En blanco para conservar la actual':'Entre 24 y 128 caracteres';
 el('titulo').textContent=existe?'Editar · '+n.nombre:'Añadir servidor';
 el('aviso').textContent='';
}
function linea(c,t,s){const e=document.createElement(t);e.textContent=s;c.append(e);return e}
async function cargar(){
 if(pendiente||document.hidden)return;pendiente=true;
 try{
 nodos=await enviar({op:'estado'});
 if(inicial){editar();inicial=false}
 el('lista').replaceChildren();
 el('resumen').textContent=nodos.length+' de 9 servidores · '+nodos.reduce((a,n)=>a+(n.pulso?.jugadores||0),0)+' jugadores · '+new Date().toLocaleTimeString();
 for(const n of nodos){
 const c=document.createElement('section'),p=n.pulso;
 linea(c,'button','Editar').onclick=()=>{editar(n);campo('nombre').focus()};
 linea(c,'h2',n.id+' · '+n.nombre+' · '+n.estado);
 linea(c,'p',n.host+'  '+n.region);
 if(!p)linea(c,'strong',n.estado==='apagado'?'Sondeo desactivado':'Sin respuesta o clave incorrecta');
 else{
 linea(c,'b',p.salas+'/'+n.limite+' salas · '+p.jugadores+' jugadores · '+p.ms+' ms desde Vercel');
 linea(c,'p',p.cpu+'% CPU · '+p.hz+' Hz · '+p.memoria+' MB · salida estimada '+p.kb+' kB/s · '+(p.bytes/1e6).toFixed(1)+' MB desde el arranque');
 for(const s of p.partidas)linea(c,'div',s.codigo+' · '+(s.duelo?'Competitivo':'Colaborativo')+' · '+s.jugadores+' jugadores · '+(s.espera?'En espera':'Nivel '+s.nivel));
 }
 el('lista').append(c);
 }
 }catch{el('resumen').textContent='No se pudo actualizar el directorio.'}finally{pendiente=false}
}
el('nuevo').onclick=()=>editar();
el('salir').onclick=async()=>{await enviar({op:'salir'});location.replace('/admin')};
form.onsubmit=async e=>{
 e.preventDefault();const b=form.querySelector('button');b.disabled=true;el('aviso').textContent='Comprobando…';
 const m=Object.fromEntries(new FormData(form));campo('clave').value='';
 try{await enviar({...m,op:'guardar',id:Number(m.id),limite:Number(m.limite)});
 await cargar();editar(m);el('aviso').textContent='Servidor guardado.'}
 catch(e){el('aviso').textContent=e.message}finally{b.disabled=false}
};
cargar();setInterval(cargar,15000);document.addEventListener('visibilitychange',cargar);
</script>`;
  return new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pedottes · Administración</title><style nonce="${nonce}">
*{box-sizing:border-box}body{background:#211936;color:#fff;font:16px/1.5 system-ui;margin:0}main{width:min(94%,820px);margin:4vh auto}header{color:#ffdf56;font-size:24px;font-weight:1000}h1,h2{margin:.5em 0}h2{font-size:1.2rem}p{color:#ded0f8;overflow-wrap:anywhere}
section{padding:1.4rem;border-radius:20px;background:#382953;margin:16px 0;border:1px solid #594675}
.entrada{max-width:450px;margin:12vh auto}button,input,select,a{padding:.7rem 1rem;border:0;border-radius:10px;color:#211936;font:inherit}
button,a{cursor:pointer;background:#78def5;font-weight:750;text-align:center;text-decoration:none}
a{display:block;margin:12px auto}.ok,a:first-of-type{background:#bcfa71}#lista button,#salir{float:right}
form{display:grid;grid-template-columns:1fr 1fr;gap:14px}input,select{display:block;margin-top:5px;width:100%}input:read-only{background:#ded5ec}label{min-width:0}.ancho{grid-column:1/-1}strong,#aviso{color:#ffcf87}header a{display:inline;background:none;color:white;font-size:16px}
</style><main><header>¡PEDOTTES! <a href="/">Volver al juego</a></header>${privado ? panel : acceso}</main></html>`,
    {
      status,
      headers: {
        ...cabeceras,
        'content-type': 'text/html; charset=utf-8',
        'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
      },
    },
  );
}
