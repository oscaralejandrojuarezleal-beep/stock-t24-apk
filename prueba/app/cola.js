// CAMBIOS DEL LAYOUT AL INSTANTE
// Agregar, editar, quitar, mover y rótulos se ven en el momento y quedan anotados en este equipo; el envío a la base va por atrás.
// Cada cambio lleva un número único y el servidor no aplica dos veces el mismo, así que reenviar después de un corte es seguro.
const COK='T24_COLA_LAYOUT',COT=/^(GUARDAR_POSICION|ELIMINAR_POSICION|MOVER_ESTIBA|ROTULO)$/,CODIAS=4;
const leeQ=()=>{try{return JSON.parse(localStorage.getItem(COK)||'[]')}catch(e){return[]}},escQ=L=>{try{localStorage.setItem(COK,JSON.stringify(L));return true}catch(e){return false}},sacaQ=I=>escQ(leeQ().filter(o=>!I.has(o.oid)));
let enQ=0,errQ='',FALQ=[],layT=[0,0];
// El layout que llega de la base ya trae lo confirmado antes de pedirlo: esos cambios dejan de superponerse
const limQ=d=>{const n=OPS.length;OPS=OPS.filter(o=>!(o.q&&o.d===d&&o.ok&&o.ok<=layT[d]));return n!==OPS.length};
const layQ0=FU.layout[1];FU.layout[1]=async(d,f)=>{const t=Date.now(),v=await layQ0(d,f);layT[d]=t;limQ(d);return v};
const opQ0=op;
op=async function(L,msg){L=[].concat(L);if(!L.length)return;const rap=esAdm(USU)&&L.every(o=>COT.test(o.t)&&!o.fin&&!o.sig&&!o.inf);
 if(!rap){if(leeQ().length){avisar('Terminando de guardar lo anterior…');await Promise.race([mandaQ(),pausa(45000)]);if(leeQ().length)return avisa('Falta guardar lo anterior',`Hay ${leeQ().length} cambios del Layout sin mandar${navigator.onLine?'':' porque no hay señal'}. Se mandan solos; probá de nuevo en un momento.`)}return opQ0(L,msg)}
 const g=Date.now()+'_'+gop++,N0=L.map(({lim,...o},i)=>({...o,d:dep,g,oid:'APPN_'+g+'_'+i,ts0:Date.now()+i,q:1,srv:1}));
 try{for(const o of N0)await arma(o)}catch(e){return avisa('No se pudo hacer',`${OPT[N0[0].t](N0[0])}\n\n${e.av||e.message}`)}
 if(!escQ([...leeQ(),...N0]))return opQ0(L,msg);// sin lugar para anotarlo, se guarda como siempre, esperando
 OPS.push(...N0);reaplica(dep);L.forEach(x=>x.lim&&x.lim());cierra();redib();avisar(msg&&msg!=='Hecho'?msg:N0[0].t==='ROTULO'?(N0[0].rotulo?'Marcado: falta rótulo':'Rótulo puesto'):'Listo');linea();mandaQ()};
function mandaQ(){if(enQ)return enQ;return enQ=(navigator.locks?navigator.locks.request('t24-cola',mandaQ1):mandaQ1()).catch(e=>console.warn('cola',e)).finally(()=>{enQ=0;linea()})}
async function mandaQ1(){let solo=0;const D=new Set;
 for(let Q;(Q=leeQ()).length&&USU;){if(!navigator.onLine){errQ='Sin conexión';break}
  const viejo=Q.filter(o=>Date.now()-o.ts0>CODIAS*DIA);if(viejo.length){viejo.forEach(o=>fallaQ(o,`Quedó sin mandar hace más de ${CODIAS} días. Por seguridad no se aplicó.`,D));continue}
  const r=Q[0].t==='ROTULO',B=[];for(const o of Q){if((o.t==='ROTULO')!==r||r&&(o.rotulo!==Q[0].rotulo||o.deposito!==Q[0].deposito)||B.length>=(solo?1:30))break;B.push(o)}
  const I=new Set(B.map(o=>o.oid));linea();
  try{const C=[];for(const o of B)C.push(...await arma(o));const a=C[0].args,args=r?[{...a[0],lineas:C.flatMap(c=>c.args[0].lineas)}]:[C.flatMap(c=>c.args[0]),a[1]];
   await manG(C[0].fn,args);errQ='';sacaQ(I);const t=Date.now();OPS.forEach(o=>{if(I.has(o.oid))o.ok=t});B.forEach(o=>D.add(o.d));if(solo)solo--}
  catch(e){const m=e.av||e.message||'';
   if(e.duda){errQ='Con demora';if(!navigator.onLine)break;await pausa(5000);if(++mandaQ.n>5){mandaQ.n=0;break}continue}// no contestó: se reintenta con el mismo número
   if(!e.r&&!e.av&&++mandaQ.n<=3){await pausa(3000);continue}
   if(/sesi[oó]n|dispositivo/i.test(m)){errQ='Sin sesión';avisa('No se pudo mandar',`${m}\n\nTus cambios del Layout quedan guardados en este equipo. Cerrá sesión, volvé a entrar y se mandan solos.`);break}
   if(/lock|bloqueo del script|tiempo de espera|demasiad|simult/i.test(m)&&++mandaQ.n<=8){await pausa(3000);continue}
   if(B.length>1){const id=(m.match(/ID (APPN_\w+)/)||[])[1],x=id&&B.find(o=>o.oid===id);if(x)fallaQ(x,m,D);else solo=B.length;continue}
   fallaQ(B[0],m,D);if(solo)solo--}
  mandaQ.n=0}
 for(const d of D){await trae('layout',d,1);if(!EST0['layout|'+d]?.er&&limQ(d)){reaplica(d);guardaOps()}pide('layout',d)}
 avisaQ()}
mandaQ.n=0;
function fallaQ(o,m,D){sacaQ(new Set([o.oid]));OPS=OPS.filter(x=>x.oid!==o.oid);reaplica(o.d);D.add(o.d);FALQ.push([o,m.replace(/^Lote cancelado[^:]*: ID \S+: /,'').replace(/^ID \S+: /,'')])}
function avisaQ(){if(!FALQ.length)return;if($('.dlg[open]')||$('.ov'))return void setTimeout(avisaQ,1500);const F1=FALQ;FALQ=[];redib();avisa(F1.length===1?'Un cambio no se guardó':F1.length+' cambios no se guardaron',F1.map(([o,m])=>OPT[o.t](o)+'\n'+m).join('\n\n')+'\n\nLa pantalla vuelve a mostrar lo que hay en la base.')}
// Lo que quedó sin mandar al cerrar sigue acá: se ve igual y se manda al abrir. Las otras pestañas lo ven también.
function sumaQ(){const Q=leeQ(),I=new Set(Q.map(o=>o.oid)),Y=new Set(OPS.map(o=>o.oid));let c=0;Q.forEach(o=>{if(!Y.has(o.oid)){OPS.push(o);c=1}});OPS.forEach(o=>{if(o.q&&!o.ok&&!I.has(o.oid)){o.ok=Date.now();c=1}});if(c)[0,1].forEach(d=>{if(LAY[d].length)reaplica(d)});return c}
sumaQ();addEventListener('storage',e=>{if(String(e.key).endsWith(COK)&&sumaQ()){pide('layout',dep);if(!leeQ().length)setTimeout(()=>trae('layout',dep,1),300)}});
addEventListener('online',()=>{if(leeQ().length)mandaQ()});setInterval(()=>{if(USU&&navigator.onLine&&!enQ&&leeQ().length)mandaQ()},8000);
const lin0=linea;linea=function(){lin0();const n=leeQ().length,e=$('#linea');if(e&&n)e.textContent=!navigator.onLine?`${n} sin mandar`:errQ==='Sin sesión'?`${n} sin mandar`:`Guardando ${n}`};
const sal0=salir;salir=async function(){if(leeQ().length){avisar('Terminando de guardar…');await Promise.race([mandaQ(),pausa(20000)]);if(leeQ().length&&!confirm(`Hay ${leeQ().length} cambios del Layout sin mandar. Quedan en este equipo y se mandan cuando vuelvas a entrar. ¿Cerrar sesión igual?`))return}return sal0()};
