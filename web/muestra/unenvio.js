// ENVIAR EN UN TOQUE: el Análisis de Frescura y el FEFO semanal. Se hace UN pedido y el servidor hace todos los pasos seguidos.
// Sigue en segundo plano: se puede usar la app, y si se cierra, al volver a abrirla se muestra cómo terminó.
const UEK='T24_UN_ENVIO',ueG=()=>{try{localStorage.setItem(UEK,JSON.stringify(UEL.filter(x=>!x.fin||x.er)))}catch(e){}},ueX=que=>UEL.find(x=>x.que===que&&!x.fin);
let UEL=[],ueR=0;try{UEL=(JSON.parse(localStorage.getItem(UEK))||[]).filter(x=>x&&x.id&&Date.now()-x.t0<864e5)}catch(e){}
const ueS=x=>{const s=Math.round((Date.now()-x.t0)/1000);return s<60?s+' s':Math.floor(s/60)+' min '+s%60+' s'};
function uePin(){let e=$('#uev');if(!UEL.length){if(e)e.remove();clearInterval(ueR);ueR=0;return}if(!e){e=document.createElement('div');e.id='uev';e.setAttribute('role','status');document.body.append(e)}
 const h=UEL.map(x=>x.fin?`<div class="${x.er?'mal':'bien'}"><i></i><span><b>${esH(x.er?x.tm||x.tit+': no terminó':x.ok)}</b><small>${esH(x.er||x.tx||'')}</small></span>${x.er&&x.re?`<button class="b s x" data-r="${x.id}">${esH(x.re)}</button>`:''}<button class="b s" data-c="${x.id}">Cerrar</button></div>`:`<div><i></i><span><b>${esH(x.tit)}</b><small>${esH(x.paso||'Empezando')} · <time data-t="${x.id}">${ueS(x)}</time></small></span></div>`).join('');
 // si no cambió nada, solo se mueve el reloj: así no se pierde el toque sobre un botón
 const k=JSON.stringify(UEL.map(x=>[x.id,x.fin,x.er,x.paso]));if(e._k!==k){e._k=k;e.innerHTML=h;$$('[data-c]',e).forEach(b=>b.onclick=()=>ueSac(b.dataset.c));$$('[data-r]',e).forEach(b=>b.onclick=()=>{const x=UEL.find(z=>z.id===b.dataset.r);ueSac(x.id);ueRei(x)})}else UEL.forEach(x=>{const t=$(`[data-t="${x.id}"]`,e);if(t)t.textContent=ueS(x)});
 if(UEL.some(x=>!x.fin)){if(!ueR)ueR=setInterval(uePin,1000)}else{clearInterval(ueR);ueR=0}}
const ueSac=id=>{UEL=UEL.filter(x=>x.id!==id);ueG();uePin()};
// Lo que quedó sin hacer: solo el mail que falta, o todo otra vez si no se llegó a mandar nada
function ueRei(x){if(x.que==='FRESCURA')return x.falta?ueFre(x.dest,x.falta):unFre();if(x.faltaMail)return ueFef(x.d,x.s,{soloMail:true});if(dep!==x.d||vista!=='fefosem'){dep=x.d;ir('fefosem')}setTimeout(()=>feEnv(x.d),60)}
function ueFin(x,r){if(x.fin)return;x.fin=Date.now();const ok=r&&r.status==='OK',m=r&&r.message||'El servidor no contestó.';
 if(x.que==='FRESCURA'){if(ok){x.ok=m.replace(/\.$/,'');x.tx=(x.dest==='PRUEBA'?'A los destinatarios de prueba':'A la lista de Revisión')+' · tardó '+ueS(x)}else{x.er=m;x.falta=r&&r.falta||'';x.tm=(r&&r.salio||[]).length?'Frescura y Críticos: falta un mail':'Frescura y Críticos: no se mandó';x.re=x.falta?'Mandar '+(x.falta==='CRITICOS'?'Críticos':'Frescura'):'Volver a enviar'}
  if(RE&&!x.falta0)[['ana',0],['bor',0],['bor',1],['crit',0],['crit',1]].forEach(([f,d])=>FU[f]&&trae(f,FU[f][2]?0:d,1))}
 else{const d=x.d;if(r&&r.ajustesOk&&x.aj){/* si mientras tanto se corrigió otra vez, eso queda sin guardar */const L=faL(d,x.s);x.aj.forEach(([k,b,c])=>{L.g[k]={b,c};const e=L.e[k];if(e&&(e.b==null||e.b===b)&&(e.c==null||e.c===c))delete L.e[k]});faG(d,x.s)}
  if(r&&r.enviado)try{const h=new Date;localStorage.setItem(feMaK(d,x.s),D2(h.getHours())+':'+D2(h.getMinutes())+' del '+D2(h.getDate())+'/'+D2(h.getMonth()+1))}catch(e){}
  const ar=r&&r.nombreArchivo?r.nombreArchivo+(r.filas?' · '+F(r.filas)+' filas':''):'';if(ok){x.ok=`FEFO de ${DEP[d]} ${r.enviado?'enviado':'guardado'}`;x.tx=[ar,'tardó '+ueS(x)].filter(Boolean).join(' · ')}else{x.er=m;x.faltaMail=!!(r&&r.faltaMail);x.tm=`FEFO de ${DEP[d]}: ${x.faltaMail?'falta el mail':'no terminó'}`;x.re=x.faltaMail?'Mandar el mail':'Volver a intentar'}
  if(RE&&r&&r.ajustesOk)trae('evo',d,1);faPin(d)}
 delete x.aj;ueG();uePin();if(ok)setTimeout(()=>ueSac(x.id),12000)}
// Mientras corre se pregunta en qué paso va. Si se cortó la conexión, el resultado queda anotado en el servidor y se lo busca con el mismo número
async function ueMira(x,solo){let nada=0,pri=solo;while(!x.fin&&UEL.includes(x)){await new Promise(z=>setTimeout(z,pri?600:5000));pri=0;if(x.fin||!UEL.includes(x))return;if(document.hidden||!navigator.onLine)continue;let e;try{e=await serv('t24EnvioEstadoApp',{que:x.que,id:x.id})}catch(z){continue}
  if(e.estado==='LISTO')return ueFin(x,e.r);if(e.estado==='EN_CURSO'){nada=0;if(e.paso&&e.paso!==x.paso){x.paso=e.paso;ueG();uePin()}continue}
  if(e.estado==='CORTADO')return ueFin(x,{status:'ERROR',message:`Se cortó en «${e.paso||'el comienzo'}». Fijate si el mail llegó antes de repetirlo.`});
  /* desconocido: todavía no llegó, o nunca llegó */if(x.solo||solo){if(++nada>=3)return ueFin(x,{status:'ERROR',message:'El pedido no llegó al servidor. No se guardó ni se mandó nada.'})}}}
async function ueVa(x,fn,req){if(ueX(x.que))return avisar('Ya se está haciendo. Mirá el aviso de abajo');UEL=UEL.filter(z=>z.que!==x.que);
 x.id=Date.now().toString(36)+Math.random().toString(36).slice(2,10);x.t0=Date.now();UEL.push(x);ueG();uePin();
 try{const q=typeof req==='function'?await req(x):req;ueG();if(!UEL.includes(x))return;ueMira(x);const r=await T24_MANDA(fn,[{...q,id:x.id}]);ueFin(x,r)}
 catch(e){if(e.duda){x.solo=1;ueG();return}ueFin(x,e.r||{status:'ERROR',message:/no permitid/i.test(e.message)?'El servidor todavía no terminó de actualizarse. No se guardó ni se mandó nada: probá en unos minutos.':e.av||e.message||String(e)})}}
const uePue=fn=>{if(!navigator.onLine){avisa('Sin conexión','No se guardó ni se mandó nada. Volvé a intentar cuando tengas señal.');return false}if(!puedeFN(fn)){avisa('No se puede hacer','Eso lo puede hacer solo ADMIN, igual que en la clásica.');return false}return true};

// ---------- Análisis de Frescura ----------
// Primero se leen las correcciones de todos los equipos; el análisis solo se vuelve a pedir si lo que hay tiene más de un minuto
function ueFre(dest,falta){if(!RE)return avisar('Anotado, no se envió');if(!uePue('frescuraEnviarTodoApp'))return;
 ueVa({que:'FRESCURA',dest,falta0:falta||'',tit:falta?'Mandando '+(falta==='CRITICOS'?'Críticos':'Frescura'):dest==='PRUEBA'?'Enviando la prueba':'Enviando Frescura y Críticos'},'frescuraEnviarTodoApp',falta?{destino:dest,falta}:async x=>{x.paso='Juntando las correcciones';uePin();
  const a=EST0.ana,v=a&&a.v&&!a.er&&Date.now()-a.ts<6e4;await Promise.all([v?0:trae('ana',0,1),trae('bor',0,1),trae('bor',1,1)]);if([EST0.ana,...[0,1].map(d=>EST0[kF('bor',d)])].some(z=>!z||z.er))throw new Error('No se pudieron leer el análisis y sus correcciones. No se mandó nada.');return{destino:dest,cambios:camFr()}})}
function unFre(){if(ueX('FRESCURA'))return avisar('Ya se está enviando. Mirá el aviso de abajo');const n=camFr().length,A=[0,1].map(d=>anal(d).filter(x=>x.pr&&x.df).length),
 v=ventana('Enviar Frescura y Críticos',`<p style="margin-bottom:14px"><b>Los dos depósitos</b> · ${n?F(n)+(n===1?' vencimiento corregido':' vencimientos corregidos'):'sin correcciones'}</p><div class="env2"><button type="button" class="p" data-ue="REVISION"><b>Enviar a la lista de Revisión</b><span>Guarda las correcciones, arma los dos Excel con lo de este momento y los manda</span></button><button type="button" data-ue="PRUEBA"><b>Enviar una prueba</b><span>Hace lo mismo, pero va solo a los destinatarios de prueba</span></button></div><dl class="fic"><div><dt>Diferencias en Campana</dt><dd>${A[0]}</dd></div><div><dt>Diferencias en Escobar 2</dt><dd>${A[1]}</dd></div></dl><p class="nota" style="margin-top:14px">Sigue solo: podés usar otros menús mientras termina.</p>${bots([['Ver cómo queda',()=>papel(cabeza('Críticos',DEP[dep]+' · '+ff4(HOY))+tabCri(lista()),'Revisión')],['Cancelar',cierra]])}`);
 $$('[data-ue]',v).forEach(b=>b.onclick=()=>{cierra();ueFre(b.dataset.ue)})}
const ueLib=(que,f)=>()=>ueX(que)?avisar('Esperá a que termine el envío. Mirá el aviso de abajo'):f();

// ---------- FEFO semanal ----------
function ueFef(d,s,o,P=[]){if(!RE){if(P.length){const A=faArma(d);faHe(d,A,faL(d,s),P)}return avisar(o.enviar||o.soloMail?'Anotado, no se envió':'Guardado')}if(!uePue('fefoGuardarYEnviarApp'))return;
 ueVa({que:'FEFO '+DN0[d],d,s,aj:P.map(([,r,v])=>[r.k,v.b,v.c]),tit:`${o.enviar||o.soloMail?'Enviando':'Guardando'} el FEFO de ${DEP[d]}`},'fefoGuardarYEnviarApp',{deposito:DN0[d],...o,ajustes:P.length?faPay(s,P):[]})}
UEL.filter(x=>!x.fin).forEach(x=>{x.solo=1});
if(UEL.length)setTimeout(()=>{uePin();if(RE)UEL.filter(x=>!x.fin).forEach(x=>ueMira(x,1))},2500);
document.head.insertAdjacentHTML('beforeend',`<style>#uev{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:81;display:grid;gap:8px;width:max-content;max-width:calc(100vw - 24px)}#uev>div{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;padding:12px 16px;border-radius:16px;border:1px solid var(--m);background:var(--x0b1c17);color:var(--t);box-shadow:0 14px 40px rgba(0,0,0,.4)}#uev span{flex:1 1 200px;min-width:0}#uev b{font-size:15px}#uev small{display:block;color:var(--s);font-size:13px;line-height:1.35;overflow-wrap:anywhere}#uev time{font-variant-numeric:tabular-nums}#uev i{width:18px;height:18px;flex:none;border-radius:50%;border:3px solid var(--m);border-right-color:transparent;animation:gnd .8s linear infinite}#uev .bien i{animation:none;background:var(--m);border-right-color:var(--m)}#uev .mal{border-color:var(--ro)}#uev .mal i{animation:none;background:var(--ro);border-color:var(--ro)}#uev .b{margin:0}#inr~#uev{bottom:calc(172px + env(safe-area-inset-bottom))}@media(min-width:760px){#uev{bottom:22px;max-width:560px}#inr~#uev{bottom:104px}}</style>`);
