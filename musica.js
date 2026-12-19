// Cada dígito es un grado sobre el acorde, cada columna una corchea.
// El punto deja silencio y el guion alarga la nota anterior.
const mayor=[0,2,4,5,7,9,11],menor=[0,2,3,5,7,8,10];
const canciones=[
 // La casa: rebote de marimba con swing.
 {bpm:116,raiz:60,escala:mayor,swing:.15,
  acordes:['00553340','33140014','51243040','05321440'],
  frases:['0.24-2.1','0-2.4.5.','4.2.1012','4--.2.1.','7.654.2.','4-5.7-4.','2.321.20','0---.4.2',
          '2-1.0.24','5.4.2--.','4.57-654','2--.101.','7-4.5.4.','2.4.210.','0.1.2345','4--.0-..']},
 // Arcade: arpegios y respuestas cortas.
 {bpm:138,raiz:57,escala:menor,swing:0,
  acordes:['00553240','53046040','23054140','06532340'],
  frases:['047.427.','2.4.75.4','0.247.97','4--.201.','4.47.574','2-4.2.10','024.4.21','0--.7.4.',
          '72.474.2','4.56-7.4','0-0.24.7','5.421-..','7.997.54','2.254.20','4.2.1012','0-.4.7..']},
 // Taller: pizzicato y una respuesta de flauta.
 {bpm:121,raiz:62,escala:menor,swing:.08,
  acordes:['00335440','53400144','23056440','05364140'],
  frases:['0.0.24.2','1-2.0...','4.5.4-21','2--.10..','7-6.54.2','4.2.1-0.','2.0.234.','0---..4.',
          '4-2.4.57','6.5.42..','2-3.21.0','4--.4...','7.54-2.1','2.1.02.4','4-5.421.','0--.0...']},
 // Feria: bajo alternado y acordes a contratiempo.
 {bpm:130,raiz:59,escala:mayor,swing:.12,
  acordes:['00440040','33001440','52143540','03402540'],
  frases:['4.4.5.4.','2-0.2.4.','7.6.54.2','4--.21..','0.24-5.7','4.2.4-..','2.1.0.12','0---4.2.',
          '7-5.4.24','5.4.21.0','4.5.7-9.','7--.54..','2.4.2.10','4.2.45.7','4-321.2.','0-.0-...']},
 // Patinódromo: bajo sincopado y melodía de ida y vuelta.
 {bpm:146,raiz:60,escala:menor,swing:0,
  acordes:['05603240','35046140','21506340','06351440'],
  frases:['0-24.72.','4.45-42.','2.4.57.4','0--.2.10','7.54.245','4-2.1.20','0.27.654','2--.0.4.',
          '4.7.9-75','4.2.421.','0-24.245','7--.4.5.','2.4.54.2','7.654.20','2-4.2.10','0---.7..']},
 // Parque: melodía saltarina con silencios para oír el agua.
 {bpm:124,raiz:62,escala:mayor,swing:.11,
  acordes:['03405340','53140040','32054140','04351240'],
  frases:['0.2.45.4','2-4.21..','7.5.42.0','1--.2.4.','5.4.2-10','4-5.7.9.','7-542.1.','0--..4.2',
          '4.24.75.','2.4.214.','7-9.75.4','5--.4.2.','0.24-7.5','4-2.10..','2.4.51.2','0---..7.']}
];
// Variaciones propias para las cinco etapas generadas.
[119,128,114,134,142].forEach((bpm,i)=>{
 const base=canciones[i],frases=base.frases.map((f,j)=>base.frases[(j*5+i+1)%16]);
 canciones.push({...base,bpm,raiz:base.raiz+3,frases,acordes:[...base.acordes].reverse()});
});
// Ocho secciones de ocho compases. El puente reduce la percusión.
const arreglo=[
 [0,'01234567'],[1,'89abcdef'],[2,'4589cd23'],[0,'ab67ef01'],
 [1,'cdef2389'],[3,'054ba967'],[2,'89cd45ab'],[3,'0123edef']
];
let pista=null,nota=0,proxima=0,pasoJefe=0;
function pararMusica(){
 pista?.disconnect();pista=null;proxima=0;
}
function reiniciarMusica(){pararMusica();nota=0}
function compasMusical(c,paso,demora){
 const i=paso%8,barra=Math.floor(paso/8),parte=Math.floor(barra/8),j=barra%8;
 const [armonia,orden]=arreglo[parte];
 const acorde=Number(c.acordes[armonia][j]);
 const frase=c.frases[parseInt(orden[j],16)];
 const escala=c.escala;
 const hz=grado=>{
  const n=c.raiz+12*Math.floor(grado/7)+escala[(grado+70)%7];
  return 440*2**((n-69)/12);
 };
 const pulso=30/c.bpm;
 const suave=parte===4,remate=j===7;
 const base=acorde>3?acorde-7:acorde;
 const tocar=(f,tipo,vol,largo,ataque=1,extra=0)=>
  tono([f*ataque,f,f*.999],tipo,vol,largo,demora+extra,pista);
 // El solista alterna láminas, silbidos, octavas y notas de adorno.
 if(/\d/.test(frase[i])){
  let largo=1;
  while(frase[i+largo]==='-')largo++;
  const grado=base+Number(frase[i]);
  const f=hz(grado),duracion=pulso*(largo-(suave?.05:.16));
  const flauta=suave||parte===2||parte===5;
  tocar(f,flauta?'sine':'triangle',.069,duracion,i===0?.99:1);
  if(!suave) tocar(f*(sala===0?3:2),'sine',.019,Math.min(.18,duracion));
  if((parte===3||parte===6)&&i%4===0)tocar(hz(grado-2),'triangle',.029,duracion);
  if(parte===7&&i===0&&j%2)tocar(f*2,'sine',.021,.12,1.03,pulso*.52);
 }
 // Cambiar el patrón de bajo y el registro del acompañamiento en cada sección.
 const ritmo=['04','036','025','046','0','035','0246','0346'][parte];
 if(ritmo.includes(i)){
  const b=hz(acorde-14+(i===4||i===5?4:0));
  tocar(b,'sine',.105,pulso*(suave?4:2.1),1.05);
 }
 if(!suave&&(i===1||i===5||parte===6&&i===7)){
  for(const grado of [2,4])tocar(hz(base+grado-7),'triangle',.027,pulso*1.3);
 }
 if((suave||parte===2||parte===5)&&frase[i]==='.'){
  tocar(hz(base+[0,2,4,2][i%4]),'sine',.034,pulso*1.6);
 }
 if(!suave){
  if(i===0||i===4)tono([145,68,46],'sine',.084,.116,demora,pista);
  if(i===2||i===6)tono([340,172,102],'triangle',.032,.085,demora,pista);
  if(i%2&&parte!==0)tono([3350,2010,1650],'sine',.011,.045,demora,pista);
  if(remate&&i>=5)tono([300,253,211,159].map(v=>v*(1-(i-5)*.17)),'triangle',.052,.106,demora,pista);
 }
 return pulso*(i%2?1-c.swing:1+c.swing);
}
// Persecución: ostinato de semicorcheas, golpes dobles y llamadas de metales.
// El tema de la sala conserva su posición mientras suena esta pista.
const bajosJefe=[0,0,1,0,5,3,1,-1,0,3,5,7,8,5,1,-1];
const llamadaJefe=[[12,15,19,18],[19,18,15,13],[12,19,24,22],[20,19,15,11]];
function persecucion(paso,demora){
 const i=paso%16,compas=Math.floor(paso/16),parte=Math.floor(compas/4);
 const raiz=73.416*2**(bajosJefe[compas]/12);
 const pulso=15/(168+parte*4);
 const golpe=(f,v,l,tipo='triangle')=>tono([f*1.035,f,f*.99],tipo,v,l,demora,pista);
 if(i%2===0||parte===3){
  const grados=[0,7,12,7,0,7,13,12];
  const f=raiz*2**(grados[Math.floor(i/2)]/12);
  golpe(f,.142,.16);golpe(f*2,.043,.105,'sine');
 }
 if(i===0||i===3||i===8||i===11)tono([172,82,51],'sine',.16,.15,demora,pista);
 if(i===4||i===12||compas%4===3&&i>=13)tono([440,184,112],'triangle',.078,.105,demora,pista);
 if(i%2)tono([3200,1800,1200],'sine',.017,.048,demora,pista);
 if([0,6,10,14].includes(i)&&(compas%2||i<10)){
  const grado=llamadaJefe[parte][[0,6,10,14].indexOf(i)];
  const f=raiz*2**(grado/12);
  golpe(f,.093,.33);golpe(f*1.5,.028,.24,'sawtooth');
 }
 return pulso;
}
function musica(){
 if(mudo||!conMusica||!bus||modo!=='juego'){
  if(pista)pararMusica();
  return;
 }
 const peligro=!!(anuncio||jefe);
 if(pista&&pista.peligro!==peligro)pararMusica();
 if(!pista){
  pista=audio.createGain();pista.connect(bus);pista.peligro=peligro;
  if(peligro)pasoJefe=0;
 }
 const volumen=canalSirena ? .35 : 1;
 if(pista.volumen!==volumen){
  pista.gain.setTargetAtTime?.(volumen,audio.currentTime,.04);
  pista.volumen=volumen;
 }
 // Programar en el reloj de audio para mantener el ritmo entre fotogramas.
 const ahora=audio.currentTime;
 if(proxima<ahora)proxima=ahora;
 while(proxima<ahora+.1){
  if(peligro){
   proxima+=persecucion(pasoJefe,proxima-ahora);
   pasoJefe=(pasoJefe+1)%256;
  }else{
   proxima+=compasMusical(canciones[sala],nota,proxima-ahora);
   nota=(nota+1)%512;
  }
 }
}
