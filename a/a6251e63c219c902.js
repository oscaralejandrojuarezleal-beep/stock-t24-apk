
// ingreso-rotura-fotos-ip — Rotura en INGRESO (precarga y manual).
// 1) Checkbox ROTURA + pallets: van bloqueados a PRI (lo arma ingresos-egresos-enviar-registro).
// 2) Con la rotura marcada se habilitan fotos (cámara o galería).
// 3) Al guardar el ingreso con fotos se registra el Incidente IP (mismo histórico) y sale el mismo mail.
//    Las fotos quedan en la app sólo hasta que el mail sale; después se borran. No se guardan en Drive.
//    Si pesan mucho, el mail sale en partes y cada uno dice "Parte X de N".
// 4) Rotura sin fotos: se pregunta si cargar fotos o guardar sin mandar el mail.
(function(){
'use strict';
const MAX_FOTOS=12;
const LIMITE_PARTE=8*1024*1024; // bytes de fotos por mail
const LADO_MAX=1600,CALIDAD=0.72;
const IDB='T24_ROTURA_IP_COLA',STORE='envios';
const TIPOS=[['ROTURA TRANSPORTE','Transporte'],['ORIGEN','Origen'],['FRESCURA','Frescura']];
const caja=()=>document.getElementById('contenedorGridItems');
const form=()=>document.getElementById('movFormularioOperacionLog');
const esIngreso=()=>String(document.getElementById('cmbTipoMov')?.value||'').toUpperCase()==='INGRESO';
const modo=()=>String(form()?.dataset.modoIngreso||'').toUpperCase();
const enIngreso=()=>esIngreso()&&(modo()==='MANUAL'||modo()==='PRECARGA');
const num=v=>Math.max(0,Number(String(v||0).replace(',','.'))||0);
const val=(f,s)=>String(f.querySelector(s)?.value||'').trim();

/* ---------------- Interfaz por fila ---------------- */
function filaCantidades(f){return f.querySelector('.txtLogChepItem')?.closest('.row')||null;}
function bloqueManual(){
 const d=document.createElement('div');d.className='t24v3-rotura';
 d.innerHTML='<label class="d-flex align-items-center gap-2"><input type="checkbox" class="form-check-input m-0 t24v3-rot-check">⚠️ HUBO ROTURA</label>'+
 '<input type="number" class="form-control form-control-sm t24v3-rot-plt" min="0" step="1" value="0" inputmode="numeric" aria-label="Pallets con rotura" title="Pallets dañados: van bloqueados a PRI y se descuentan de la cantidad sana." disabled>';
 const ck=d.querySelector('.t24v3-rot-check'),qt=d.querySelector('.t24v3-rot-plt');
 ck.addEventListener('change',function(){
  const f=d.closest('.card-item-logistica');
  qt.disabled=!ck.checked;
  if(!ck.checked)qt.value='0';else{if(!(Number(qt.value)>0))qt.value='1';qt.focus();qt.select();}
  refrescarSugerencia(f);
 });
 qt.addEventListener('change',function(){
  const f=d.closest('.card-item-logistica'),max=num(val(f,'.txtLogPalletsItem')),n=Number(qt.value);
  if(!Number.isInteger(n)||n<0||n>max){
   aviso('Cantidad de rotura inválida','Los pallets con rotura deben ser enteros, entre 1 y '+max+'.');qt.focus();return;
  }
  refrescarSugerencia(f);
 });
 return d;
}
function refrescarSugerencia(f){
 if(!f)return;
 try{if(typeof movNuevoUiActualizarResumen_==='function')movNuevoUiActualizarResumen_(f);}catch(e){}
 try{if(f._movNuevoModo==='SUGERIDO'&&typeof movUiProgramarSugerencia_==='function')movUiProgramarSugerencia_(f,30);}catch(e){}
}
function asegurar(f){
 if(!enIngreso())return;
 const fila=filaCantidades(f);if(!fila)return;
 let panel=f.querySelector(':scope>.ingrot-panel');
 const manual=modo()==='MANUAL';
 if(!panel){
  panel=document.createElement('div');panel.className='ingrot-panel';
  panel.innerHTML='<div class="ingrot-cab"></div><div class="ingrot-cuerpo" hidden>'+
   '<div class="ingrot-tipo" role="group" aria-label="Tipo de incidente"></div>'+
   '<div class="ingrot-botones"><button type="button" data-src="cam">📷 Sacar foto</button><button type="button" data-src="gal">🖼️ Adjuntar imagen</button></div>'+
   '<input type="file" accept="image/*" capture="environment" class="d-none ingrot-in-cam" hidden>'+
   '<input type="file" accept="image/*" multiple class="d-none ingrot-in-gal" hidden>'+
   '<div class="ingrot-fotos"></div><div class="ingrot-estado"></div></div>';
  const tipo=panel.querySelector('.ingrot-tipo');
  TIPOS.forEach(function(t,i){const b=document.createElement('button');b.type='button';b.dataset.tipo=t[0];b.textContent=t[1];b.setAttribute('aria-pressed',String(i===0));b.onclick=function(){f._ingRotTipo=t[0];tipo.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};tipo.appendChild(b);});
  f._ingRotTipo=f._ingRotTipo||TIPOS[0][0];
  panel.querySelector('[data-src=cam]').onclick=()=>panel.querySelector('.ingrot-in-cam').click();
  panel.querySelector('[data-src=gal]').onclick=()=>panel.querySelector('.ingrot-in-gal').click();
  panel.querySelectorAll('input[type=file]').forEach(function(inp){inp.addEventListener('change',function(){agregarFotos(f,Array.from(inp.files||[]));inp.value='';});});
  fila.after(panel);
  if(fila.style.order)panel.style.order=fila.style.order;
 }
 panel.classList.toggle('manual',manual);
 const cab=panel.querySelector('.ingrot-cab');
 if(manual&&!f.querySelector('.t24v3-rot-check')){
  cab.appendChild(bloqueManual());
  const ayuda=document.createElement('small');ayuda.textContent='Los pallets rotos van bloqueados a PRI. Con fotos sale el mail de Incidente IP.';cab.appendChild(ayuda);
 }
 const ck=f.querySelector('.t24v3-rot-check');
 const marcada=ck?.checked===true;
 // Ingreso manual sin stock: la rotura no puede ir a PRI. Se ofrece activar el stock desde acá.
 let st=panel.querySelector('.ingrot-stock');
 if(!st){
  st=document.createElement('div');st.className='ingrot-stock';
  st.innerHTML='<span>Este ingreso manual <b>no toca stock</b>: la rotura queda anotada pero no va a PRI.</span><button type="button">Activar stock (sumar al Layout y rotura a PRI)</button>';
  st.querySelector('button').onclick=function(){const sw=document.getElementById('movManualMueveStock');if(sw){sw.checked=true;sw.dispatchEvent(new Event('change',{bubbles:true}));}todo();};
  panel.querySelector('.ingrot-cab').after(st);
 }
 const sinStock=manual&&document.getElementById('movManualMueveStock')?.checked!==true;
 st.hidden=!(marcada&&sinStock);
 panel.hidden=!manual&&!marcada;
 panel.querySelector('.ingrot-cuerpo').hidden=!marcada;
 pintarFotos(f);
}
function pintarFotos(f){
 const panel=f.querySelector(':scope>.ingrot-panel');if(!panel)return;
 const fotos=f._ingRotFotos||[],cont=panel.querySelector('.ingrot-fotos'),est=panel.querySelector('.ingrot-estado');
 if(cont._n!==fotos.length||cont._ids!==fotos.map(x=>x.id).join()){
  cont._n=fotos.length;cont._ids=fotos.map(x=>x.id).join();
  cont.replaceChildren(...fotos.map(function(x){
   const d=document.createElement('div');d.className='ingrot-foto';
   const img=document.createElement('img');img.src=x.dataUrl;img.alt='Foto rotura';
   const b=document.createElement('button');b.type='button';b.textContent='×';b.title='Quitar foto';
   b.onclick=function(){f._ingRotFotos=(f._ingRotFotos||[]).filter(y=>y.id!==x.id);pintarFotos(f);};
   d.append(img,b);return d;
  }));
 }
 if(est._ocupado)return;
 const kb=fotos.reduce((a,x)=>a+x.bytes,0);
 const clase='ingrot-estado '+(fotos.length?'ok':'falta');if(est.className!==clase)est.className=clase;
 const texto=fotos.length?('✓ '+fotos.length+' foto'+(fotos.length===1?'':'s')+' · '+tam(kb)+(kb>LIMITE_PARTE?' · el mail saldrá en '+partir(fotos).length+' partes':'')):'Sin fotos: sin fotos no sale el mail de Incidente IP.';
 if(est.textContent!==texto)est.textContent=texto;
}
function tam(b){return b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';}
async function agregarFotos(f,archivos){
 const panel=f.querySelector(':scope>.ingrot-panel'),est=panel?.querySelector('.ingrot-estado');
 f._ingRotFotos=f._ingRotFotos||[];
 const libres=MAX_FOTOS-f._ingRotFotos.length;
 if(libres<=0)return aviso('Máximo de fotos','Podés adjuntar hasta '+MAX_FOTOS+' fotos por código.');
 const lista=archivos.filter(a=>/^image\//i.test(a.type||'')||/\.(jpe?g|png|webp|heic|heif)$/i.test(a.name||'')).slice(0,libres);
 if(est){est._ocupado=true;est.className='ingrot-estado';est.textContent='Procesando '+lista.length+' foto(s)…';}
 for(const a of lista){
  try{const dataUrl=await comprimir(a);f._ingRotFotos.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),nombre:String(a.name||'foto.jpg').replace(/\.[^.]+$/,'')+'.jpg',dataUrl,bytes:Math.round((dataUrl.length-dataUrl.indexOf(',')-1)*0.75)});}
  catch(e){console.warn('Foto no procesada',e);}
 }
 if(est)est._ocupado=false;
 if(archivos.length>lista.length&&libres<archivos.length)aviso('Máximo de fotos','Se tomaron '+lista.length+' foto(s). El máximo es '+MAX_FOTOS+' por código.');
 pintarFotos(f);
}
function comprimir(archivo){
 return new Promise(function(ok,mal){
  const url=URL.createObjectURL(archivo),img=new Image();
  img.onload=function(){
   try{
    let w=img.naturalWidth,h=img.naturalHeight;const k=Math.min(1,LADO_MAX/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
    URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',CALIDAD));
   }catch(e){URL.revokeObjectURL(url);mal(e);}
  };
  img.onerror=function(){URL.revokeObjectURL(url);
   const r=new FileReader();r.onload=()=>ok(String(r.result||''));r.onerror=mal;r.readAsDataURL(archivo);};
  img.src=url;
 });
}
function partir(fotos){
 const partes=[];let actual=[],peso=0;
 fotos.forEach(function(x){if(actual.length&&peso+x.bytes>LIMITE_PARTE){partes.push(actual);actual=[];peso=0;}actual.push(x);peso+=x.bytes;});
 if(actual.length)partes.push(actual);
 return partes;
}

/* ---------------- Avisos ---------------- */
function aviso(titulo,mensaje){
 if(typeof movT24ModalAlertaCentro_==='function'){try{return movT24ModalAlertaCentro_({titulo,mensaje});}catch(e){}}
 return dialogo(titulo,'<p>'+esc(mensaje)+'</p>',[['Entendido','pri','ok']]);
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function dialogo(titulo,html,botones){
 return new Promise(function(fin){
  const m=document.createElement('div');m.className='ingrot-mask';
  m.innerHTML='<div class="ingrot-dlg" role="dialog" aria-modal="true"><h3></h3><div class="ingrot-txt"></div><div class="ingrot-acc"></div></div>';
  m.querySelector('h3').textContent=titulo;m.querySelector('.ingrot-txt').innerHTML=html;
  const acc=m.querySelector('.ingrot-acc');
  botones.forEach(function(b){const x=document.createElement('button');x.type='button';x.textContent=b[0];if(b[1])x.className=b[1];x.onclick=function(){m.remove();fin(b[2]);};acc.appendChild(x);});
  document.body.appendChild(m);acc.querySelector('button')?.focus();
 });
}
let toastT=null;
function toast(texto,clase,ms){
 let t=document.getElementById('ingRotToast');
 if(!t){t=document.createElement('div');t.id='ingRotToast';document.body.appendChild(t);}
 t.className='ingrot-toast '+(clase||'');t.textContent=texto;t.hidden=false;
 clearTimeout(toastT);if(ms)toastT=setTimeout(()=>{t.hidden=true;},ms);
}

/* ---------------- Al guardar el ingreso ---------------- */
// Se llama antes de la confirmación. Devuelve null para frenar el guardado, o la lista de roturas.
window.ingRotPreparar_=async function(bloques){
 if(!esIngreso())return [];
 const lista=[];
 (bloques||[]).forEach(function(f){
  const ck=f.querySelector('.t24v3-rot-check');
  if(ck?.checked!==true)return;
  const pallets=Number(f.querySelector('.t24v3-rot-plt')?.value)||0;if(pallets<1)return;
  lista.push({f,codigo:val(f,'.txtLogCodigoItem'),pallets,fotos:(f._ingRotFotos||[]).slice(),tipo:f._ingRotTipo||TIPOS[0][0]});
 });
 const sinFotos=lista.filter(x=>!x.fotos.length);
 if(sinFotos.length){
  const r=await dialogo('Rotura sin fotos',
   '<p>Marcaste rotura pero no cargaste fotos en:</p><ul>'+sinFotos.map(x=>'<li>Código <b>'+esc(x.codigo)+'</b> · '+x.pallets+' pallet'+(x.pallets===1?'':'s')+'</li>').join('')+'</ul>'+
   '<p>Sin fotos <b>no sale el mail de Incidente IP</b>. Los pallets igual van bloqueados a PRI.</p>',
   [['📷 Cargar fotos','pri','fotos'],['Guardar sin mandar el mail','','sinmail']]);
  if(r==='fotos'){
   const f=sinFotos[0].f;asegurar(f);
   const p=f.querySelector(':scope>.ingrot-panel');
   if(p){p.hidden=false;p.querySelector('.ingrot-cuerpo').hidden=false;p.scrollIntoView({behavior:'smooth',block:'center'});p.querySelector('[data-src=cam]')?.focus();}
   return null;
  }
  sinFotos.forEach(x=>{x.sinMail=true;});
 }
 return lista;
};
// Se llama cuando la DT ya quedó guardada en local: arma el informe IP y lo pone en la cola.
window.ingRotEncolar_=function(cab,lista){
 cab=cab||{};
 const envios=(lista||[]).filter(x=>!x.sinMail&&x.fotos.length).map(function(x){
  const f=x.f,tieneLote=f.querySelector('.chkTieneLoteItem')?.checked===true;
  const partes=partir(x.fotos);
  return {
   envioId:'INGROT_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8)+'_'+x.codigo,
   creado:Date.now(),
   datos:{
    deposito:cab.deposito||'',fechaIncidente:fechaTxt(cab.fechaMovimiento),tipoResponsabilidad:x.tipo,
    origen:cab.origenDestino||'',dt:cab.dt||'',ol:cab.ol||'',patente:cab.patente||'',
    codigo:x.codigo,descripcion:String(f.querySelector('.lblDescripItem')?.textContent||'').replace(/^\s*(?:Descripción:|📦)\s*/i,'').trim(),
    vencimiento:val(f,'.txtLogVtoItem'),lote:tieneLote?val(f,'.txtLogLoteItem'):'',
    nave:val(f,'.cmbNaveMovimientoItem'),cantidadPallets:x.pallets,
    usuario:cab.usuario||(typeof logViajeUsuarioActual_==='function'?logViajeUsuarioActual_():''),
    origenCarga:'INGRESO '+(modo()||''),fotosTotal:x.fotos.length
   },
   partes:partes.map(p=>p.map(y=>({nombre:y.nombre,dataUrl:y.dataUrl,bytes:y.bytes}))),
   enviadas:[]
  };
 });
 // Liberar las fotos de las filas: desde acá viven sólo en la cola temporal.
 (lista||[]).forEach(x=>{x.f._ingRotFotos=[];});
 if(!envios.length)return;
 Promise.all(envios.map(colaGuardar)).catch(e=>console.warn('Cola de roturas en memoria',e)).finally(procesarCola);
};
function fechaTxt(v){
 const t=String(v||'').trim();let m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);
 if(m)return m[3]+'/'+m[2]+'/'+m[1];
 m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
 if(m)return m[1].padStart(2,'0')+'/'+m[2].padStart(2,'0')+'/'+(m[3].length===2?'20'+m[3]:m[3]);
 const d=new Date();return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
}

/* ---------------- Cola temporal (IndexedDB) ---------------- */
const memoria=new Map();
let dbP=null;
function db(){
 if(dbP)return dbP;
 dbP=new Promise(function(ok,mal){
  try{const r=indexedDB.open(IDB,1);r.onupgradeneeded=()=>{r.result.createObjectStore(STORE,{keyPath:'envioId'});};r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error);}
  catch(e){mal(e);}
 });
 dbP.catch(()=>{dbP=null;});
 return dbP;
}
async function tx(modoTx,fn){const d=await db();return new Promise(function(ok,mal){const t=d.transaction(STORE,modoTx),s=t.objectStore(STORE);const r=fn(s);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>mal(t.error);});}
async function colaGuardar(e){memoria.set(e.envioId,e);try{await tx('readwrite',s=>s.put(e));}catch(err){console.warn('Rotura IP: sin IndexedDB, queda en memoria',err);}}
async function colaBorrar(id){memoria.delete(id);try{await tx('readwrite',s=>s.delete(id));}catch(e){}}
async function colaLeer(){
 let lista=[];try{lista=(await tx('readonly',s=>s.getAll()))||[];}catch(e){}
 const ids=new Set(lista.map(x=>x.envioId));memoria.forEach((v,k)=>{if(!ids.has(k))lista.push(v);});
 return lista.sort((a,b)=>a.creado-b.creado);
}
let procesando=false;
async function procesarCola(){
 if(procesando)return;procesando=true;
 try{
  const lista=await colaLeer();
  for(const e of lista){
   const n=e.partes.length;
   for(let i=0;i<n;i++){
    if(e.enviadas.includes(i+1))continue;
    toast('📤 Enviando Incidente IP · código '+e.datos.codigo+(n>1?' · parte '+(i+1)+' de '+n:'')+'…','',0);
    let r=null;
    try{r=await llamar({envioId:e.envioId,parte:i+1,partes:n,datos:e.datos,fotos:e.partes[i]});}
    catch(err){r={status:'ERROR',message:String(err&&err.message||err)};}
    if(!r||r.status!=='OK'){
     toast('⚠️ El Incidente IP del código '+e.datos.codigo+' quedó pendiente. Se reintenta solo. '+(r&&r.message?'('+r.message+')':''),'warn',9000);
     return;
    }
    e.enviadas.push(i+1);
    if(e.enviadas.length<n){e.partes[i]=[];await colaGuardar(e);}
   }
   await colaBorrar(e.envioId); // fotos borradas de la app
   toast('✅ Incidente IP enviado · código '+e.datos.codigo+(n>1?' · '+n+' partes':'')+'. Fotos borradas del equipo.','ok',6000);
  }
 }finally{procesando=false;}
}
function llamar(req){
 return new Promise(function(ok,mal){
  if(!(window.google&&google.script&&google.script.run))return mal(new Error('Sin conexión con el servidor'));
  google.script.run.withSuccessHandler(ok).withFailureHandler(mal).ingRotIPEnviarParte(req);
 });
}
setInterval(function(){if(navigator.onLine!==false)procesarCola();},120000);
window.addEventListener('online',()=>setTimeout(procesarCola,1500));
setTimeout(procesarCola,8000);

/* ---------------- Enganche con la pantalla ---------------- */
let pend=false;
function todo(){
 if(pend)return;pend=true;
 requestAnimationFrame(function(){pend=false;if(!enIngreso())return;(caja()?.querySelectorAll('.card-item-logistica')||[]).forEach(asegurar);});
}
let obs=null,observada=null;
function observar(){
 const c=caja();if(!c||observada===c)return;observada=c;
 if(obs)obs.disconnect();obs=new MutationObserver(todo);obs.observe(c,{childList:true,subtree:true});todo();
}
document.addEventListener('shown.bs.modal',function(e){if(e.target.id==='modalIngresoManualLog'||e.target.id==='modalIngresoPrecargaLog'){observar();todo();}});
document.addEventListener('change',function(e){if(e.target.id==='movManualMueveStock'||e.target.closest?.('#contenedorGridItems .card-item-logistica'))todo();},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observar);else observar();
})();

