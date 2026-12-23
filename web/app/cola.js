// CAMBIOS AL INSTANTE
// Layout, viajes, Análisis de Frescura, inventario y bultos rotos se ven en el momento y quedan anotados en este equipo; el envío a la base va por atrás.
// Cada cambio lleva un número único y el servidor no aplica dos veces el mismo, así que reenviar después de un corte es seguro.
const COK='T24_COLA_LAYOUT',COL=/^(GUARDAR_POSICION|ELIMINAR_POSICION|MOVER_ESTIBA|ROTULO)$/,// Guardados que dejan un valor fijo: mandarlos dos veces da lo mismo, así que pueden ir por atrás. Los que crean cosas nuevas, mandan mails o arman archivos siguen esperando la respuesta.
 FIJO=/^(rbjMarcarApp|pgnEstadoApp|vpsEliminarApp|marcarDerrameFisicoEnviadoApp|reactivarDerrameApp|rdsEditarSalidaApp|fefoGuardarAjustesApp|guardarFechaCorteRoturaRedBullApp|eliminarFechaCorteRoturaRedBullApp|guardarProductoMaestroJson|stockMenuGuardarCambios|t24bCorregirApp|kxmilCmqGuardarApp|kpiFefoGuardarSemanaApp|kpiFefoGuardarDetalleApp|kpiFefoComentarioSemanaApp|RECUENTO_CERRAR|RECUENTO_ELIMINAR|VIAJE_BORRAR|actualizarAliasDispositivoAdminApp)$/,COT=/^(GUARDAR_POSICION|ELIMINAR_POSICION|MOVER_ESTIBA|ROTULO|ANALISIS|ANALISIS_ALTA|INV_LINEA|VIAJE_GUARDAR|rmGuardarBultosRotosMenu)$/,nomQ=o=>o.fn||o.t,
 // qué datos se releen después de guardar cada uno
 refQ=o=>COL.test(o.t)?['layout']:o.t==='VIAJE_GUARDAR'?(o.stock?['layout','viajes']:['viajes']):o.t==='ANALISIS'?(o.eliminar||o.total!==''&&o.total!=null?['bor','ana']:['bor']):o.t==='ANALISIS_ALTA'?['ana']:o.t==='INV_LINEA'?['inv']:o.fn==='rmGuardarBultosRotosMenu'?['rot']:(GU[nomQ(o)]||'').split(' ').filter(f=>FU[f]&&(EST0[kF(f,FU[f][2]?0:o.d)]||(NEC[vista]||'').split(/[ +]/).includes(f))),
 lotQ=o=>COL.test(o.t)&&o.t!=='ROTULO'?'L':o.t==='ROTULO'?'R'+o.rotulo+o.deposito:o.t==='ANALISIS'?'A'+o.d:o.oid,CODIAS=4;
const leeQ=()=>{try{return JSON.parse(localStorage.getItem(COK)||'[]')}catch(e){return[]}},escQ=L=>{try{localStorage.setItem(COK,JSON.stringify(L));return true}catch(e){return false}},sacaQ=I=>escQ(leeQ().filter(o=>!I.has(o.oid)));
let enV=new Set,rotU=new Set,enQ=0,errQ='',FALQ=[],layT=[0,0];
// El layout que llega de la base ya trae lo confirmado antes de pedirlo: esos cambios dejan de superponerse
const limQ=d=>{const n=OPS.length;OPS=OPS.filter(o=>!(o.q&&COL.test(o.t)&&o.d===d&&o.ok&&o.ok<=layT[d]));return n!==OPS.length};
const layQ0=FU.layout[1];FU.layout[1]=async(d,f)=>{const t=Date.now(),v=await layQ0(d,f);layT[d]=t;limQ(d);return v};
const opQ0=op;
op=async function(L,msg){L=[].concat(L);if(!L.length)return;const rap=esAdm(USU)&&L.every(o=>(COT.test(nomQ(o))||FIJO.test(nomQ(o)))&&!o.fin&&!o.sig&&!o.inf);
 if(!rap){if(leeQ().length){avisar('Terminando de guardar lo anterior…');await Promise.race([mandaQ(),pausa(45000)]);if(leeQ().length)return avisa('Falta guardar lo anterior',`Hay ${leeQ().length} cambios sin mandar${navigator.onLine?'':' porque no hay señal'}. Se mandan solos; probá de nuevo en un momento.`)}return opQ0(L,msg)}
 const g=Date.now()+'_'+gop++,N0=L.map(({lim,...o},i)=>({...o,d:dep,g,oid:'APPN_'+g+'_'+i,ts0:Date.now()+i,q:1,srv:1}));
 try{for(const o of N0)if(COL.test(o.t))await arma(o)}catch(e){return avisa('No se pudo hacer',`${OPT[N0[0].t](N0[0])}\n\n${e.av||e.message}`)}
 if(!escQ([...leeQ(),...N0]))return opQ0(L,msg);// sin lugar para anotarlo, se guarda como siempre, esperando
 {/* otra corrección de la misma rotura reemplaza a la que todavía no salió */const Y=new Set(N0.filter(o=>o.fn==='rmGuardarBultosRotosMenu').map(o=>o.p.cambios[0].id));if(Y.size){const viejas=leeQ().filter(o=>o.fn==='rmGuardarBultosRotosMenu'&&Y.has(o.p.cambios[0].id)&&!N0.some(n=>n.oid===o.oid)&&!enV.has(o.oid));if(viejas.length){const I=new Set(viejas.map(o=>o.oid));sacaQ(I);OPS=OPS.filter(o=>!I.has(o.oid))}}}
 OPS.push(...N0);reaplica(dep);L.forEach(x=>x.lim&&x.lim());cierra();redib();cartQ(msg&&msg!=='Hecho'?msg:N0[0].t==='ROTULO'?(N0[0].rotulo?'Falta rótulo':'Rótulo puesto'):N0[0].t==='VIAJE_GUARDAR'?'Viaje':'Cambio');linea();mandaQ()};
// Cartel chico: «guardando…» 3 segundos como mucho y sin tapar nada. Si tarda más, sigue por atrás y arriba queda «Guardando 1».
let caT,caE;function cartQ(t,ok){if(!caE){caE=document.createElement('div');caE.className='gqc';caE.setAttribute('role','status');if('popover'in caE)caE.popover='manual';document.body.append(caE)}caE.innerHTML=`<p class="${ok?'ok':''}"><i></i>${esH(t)}${ok?'':' · guardando…'}</p>`;caE._t=ok?'':t;try{if(caE.showPopover){caE.hidePopover();caE.showPopover()}}catch(e){}caE.classList.add('v1');clearTimeout(caT);caT=setTimeout(()=>{caE.classList.remove('v1');caE._t='';try{caE.hidePopover()}catch(e){}},ok?1400:3000)}
document.head.insertAdjacentHTML('beforeend','<style>.gqc{position:fixed;inset:calc(10px + env(safe-area-inset-top)) 0 auto 0;margin:0 auto;border:0;padding:0;background:none;width:max-content;max-width:calc(100vw - 24px);z-index:98;pointer-events:none;display:none}.gqc.v1{display:block}.gqc p{display:flex;gap:10px;align-items:center;background:#0f2a21;border:1px solid #3ddbb0;color:#f1fbf7;border-radius:99px;padding:10px 18px;font:650 14px Inter,sans-serif;box-shadow:0 8px 26px #0009}.gqc i{width:14px;height:14px;flex:none;border-radius:50%;border:2.5px solid #3ddbb0;border-right-color:transparent;animation:gnd .8s linear infinite}.gqc .ok i{animation:none;border-color:#3ddbb0;background:#3ddbb0}</style>');
function mandaQ(){if(enQ)return enQ;return enQ=(navigator.locks?navigator.locks.request('t24-cola',mandaQ1):mandaQ1()).catch(e=>console.warn('cola',e)).finally(()=>{enQ=0;linea()})}
async function mandaQ1(){let solo=0;const D=new Map;
 for(let Q;(Q=leeQ()).length&&USU;){if(!navigator.onLine){errQ='Sin conexión';break}
  const viejo=Q.filter(o=>Date.now()-o.ts0>CODIAS*DIA);if(viejo.length){viejo.forEach(o=>fallaQ(o,`Quedó sin mandar hace más de ${CODIAS} días. Por seguridad no se aplicó.`,D));continue}
  const kl=lotQ(Q[0]),B=[];for(const o of Q){if(lotQ(o)!==kl||B.length>=(solo?1:30))break;B.push(o)}
  const I=enV=new Set(B.map(o=>o.oid));linea();
  try{if(COL.test(B[0].t)){const r=kl[0]==='R',C=[];for(const o of B)C.push(...await arma(o));const a=C[0].args,args=r?[{...a[0],lineas:C.flatMap(c=>c.args[0].lineas)}]:[C.flatMap(c=>c.args[0]),a[1]];await manG(C[0].fn,args)}
   else if(B[0].t==='ANALISIS')for(const[fn,args]of(await armaAN(B)).varios)await manG(fn,args);
   else if(B[0].fn==='rmGuardarBultosRotosMenu')await mandaRot(B[0]);
   else{if(B[0].t==='INV_LINEA'&&!INV[B[0].d].length)await trae('inv',B[0].d);const Q9=[];for(const c of await arma(B[0]))Q9.push(await manG(c.fn,typeof c.args==='function'?c.args(Q9):c.args))}
   errQ='';sacaQ(I);const t=Date.now();OPS.forEach(o=>{if(I.has(o.oid))o.ok=t});B.forEach(o=>refQ(o).forEach(f=>D.set(f+(FU[f][2]?'':o.d),[f,o.d])));if(solo)solo--;if(caE&&caE._t&&!leeQ().length)cartQ(caE._t+' · guardado',1)}
  catch(e){const m=e.av||e.message||'';if(e.r&&SIGUE[e.r.status]){const o=B[0];sacaQ(I);OPS=OPS.filter(x=>x.oid!==o.oid);reaplica(o.d);SIGUE[e.r.status](e.r,o);continue}
   if(e.duda){errQ='Con demora';if(!navigator.onLine)break;await pausa(5000);if(++mandaQ.n>5){mandaQ.n=0;break}continue}// no contestó: se reintenta con el mismo número
   if(!e.r&&!e.av&&++mandaQ.n<=3){await pausa(3000);continue}
   if(/sesi[oó]n|dispositivo/i.test(m)){errQ='Sin sesión';avisa('No se pudo mandar',`${m}\n\nTus cambios quedan guardados en este equipo. Cerrá sesión, volvé a entrar y se mandan solos.`);break}
   if(/lock|bloqueo del script|tiempo de espera|demasiad|simult|eliminaci[oó]n administrativa en curso/i.test(m)&&++mandaQ.n<=8){await pausa(3000);continue}
   if(B.length>1){const id=(m.match(/ID (APPN_\w+)/)||[])[1],x=id&&B.find(o=>o.oid===id);if(x)fallaQ(x,m,D);else solo=B.length;continue}
   fallaQ(B[0],m,D);if(solo)solo--}
  mandaQ.n=0}
 enV=new Set;const T9=Date.now(),mal=new Set;await Promise.all([...D.values()].map(async([f,d])=>{const x=FU[f][2]?0:d;await trae(f,x,1);if(EST0[kF(f,x)]?.er)mal.add(f);else if(f==='rot')rotU.clear()}));
 // Recién cuando llegó todo lo que mira ese cambio, se deja de superponer
 const n9=OPS.length;[0,1].forEach(limQ);OPS=OPS.filter(o=>!(o.q&&o.ok&&o.ok<=T9&&!COL.test(o.t)&&refQ(o).every(f=>!mal.has(f))));if(n9!==OPS.length){[0,1].forEach(reaplica);guardaOps()}D.forEach(([f,d])=>pide(f,FU[f][2]?0:d));
 avisaQ()}
mandaQ.n=0;
// Rotura: el servidor compara la fila con la que se vio. Si se corrige dos veces seguidas, o se cortó la respuesta, primero se relee.
async function mandaRot(o){const c={...o.p.cambios[0]},busca=()=>ROT[o.d].find(r=>r.id===c.id),rel=async()=>{await trae('rot',0,1);if(EST0.rot.er)throw new Error(EST0.rot.er);rotU.clear()};if(rotU.has(c.id))await rel();
 const x=busca();if(x&&x.fi)c.firma=x.fi;try{await manG(o.fn,[{cambios:[c]}])}catch(e){if(!/cambi[oó] desde|ya no existe/i.test(e.message))throw e;await rel();const y=busca();if(!y||y.c!==c.codigo)throw e;if(String(c.bultosRotos)!==(y.bc0?String(y.b0):'')){c.firma=y.fi;await manG(o.fn,[{cambios:[c]}])}}rotU.add(c.id)}
function fallaQ(o,m,D){sacaQ(new Set([o.oid]));OPS=OPS.filter(x=>x.oid!==o.oid);reaplica(o.d);refQ(o).forEach(f=>D.set(f+(FU[f][2]?'':o.d),[f,o.d]));FALQ.push([o,m.replace(/^Lote cancelado[^:]*: ID \S+: /,'').replace(/^ID \S+: /,'')])}
function avisaQ(){if(!FALQ.length)return;if($('.dlg[open]')||$('.ov'))return void setTimeout(avisaQ,1500);const F1=FALQ;FALQ=[];redib();const vj=F1.filter(x=>x[0].t==='VIAJE_GUARDAR');if(vj.length){/* un viaje no se tira: se puede mandar otra vez tal como se cargó */FALQ=[...F1.filter(x=>x[0].t!=='VIAJE_GUARDAR'),...vj.slice(1)];const[o,m]=vj[0];return pregunta('El viaje no se guardó',`${OPT[o.t](o)}\n\n${m}\n\n${o.viaje.rows.map(r=>`${r.codigo}: ${r.pallets} pallets, ${r.bultos} bultos`).slice(0,14).join('\n')}\n\nPodés mandarlo de nuevo como lo cargaste.`,'Mandar de nuevo','Descartar').then(s=>{if(s){const{oid,g,ts0,ok,no,q,srv,d,...x}=o,d0=dep;dep=d;const r=op(x,'Viaje');dep=d0;return r}}).then(()=>{if(FALQ.length)avisaQ();else redib()})}avisa(F1.length===1?'Un cambio no se guardó':F1.length+' cambios no se guardaron',F1.map(([o,m])=>OPT[o.t](o)+'\n'+m).join('\n\n')+'\n\nLa pantalla vuelve a mostrar lo que hay en la base.')}
// Lo que quedó sin mandar al cerrar sigue acá: se ve igual y se manda al abrir. Las otras pestañas lo ven también.
function sumaQ(){const Q=leeQ(),I=new Set(Q.map(o=>o.oid)),Y=new Set(OPS.map(o=>o.oid));let c=0;Q.forEach(o=>{if(!Y.has(o.oid)){OPS.push(o);c=1}});OPS.forEach(o=>{if(o.q&&!o.ok&&!I.has(o.oid)){o.ok=Date.now();c=1}});if(c)[0,1].forEach(d=>{if(LAY[d].length)reaplica(d)});return c}
sumaQ();addEventListener('storage',e=>{if(String(e.key).endsWith(COK)&&sumaQ()){pide();if(!leeQ().length)setTimeout(()=>{const Z=new Map;OPS.filter(o=>o.q&&o.ok).forEach(o=>refQ(o).forEach(f=>Z.set(f+(FU[f][2]?'':o.d),[f,FU[f][2]?0:o.d])));Z.forEach(([f,d])=>trae(f,d,1).then(()=>{OPS=OPS.filter(o=>!(o.q&&o.ok&&refQ(o).includes(f)));reaplica(d);pide()}))},300)}});
addEventListener('online',()=>{if(leeQ().length)mandaQ()});setInterval(()=>{if(USU&&navigator.onLine&&!enQ&&leeQ().length)mandaQ()},8000);
const lin0=linea;linea=function(){lin0();const n=leeQ().length,e=$('#linea');if(e&&n)e.textContent=!navigator.onLine?`${n} sin mandar`:errQ==='Sin sesión'?`${n} sin mandar`:`Guardando ${n}`};
const sal0=salir;salir=async function(){if(leeQ().length){avisar('Terminando de guardar…');await Promise.race([mandaQ(),pausa(20000)]);if(leeQ().length&&!confirm(`Hay ${leeQ().length} cambios sin mandar. Quedan en este equipo y se mandan cuando vuelvas a entrar. ¿Cerrar sesión igual?`))return}return sal0()};
