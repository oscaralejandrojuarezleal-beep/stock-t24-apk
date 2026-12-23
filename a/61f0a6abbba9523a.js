
// ingresos-egresos-historico-eliminaciones-admin — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function histMovAdminRefrescarSolicitudes_(){
 const box=document.getElementById('histAdminElimBox'),cant=document.getElementById('histAdminElimCantidad'),lista=document.getElementById('histAdminElimLista');
 if(typeof usuarioEsAdmin_==='function'&&!usuarioEsAdmin_()){if(box)box.classList.add('d-none');return;}
 const dep=logViajeDepositoActual_(),ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 if(!ctx?.sessionToken)return;
 // Las solicitudes se ven por depósito: también se avisa si hay pendientes en el otro (o en ambos si está en TODOS).
 histMovAdminAvisoOtros_(dep,ctx);
 if(dep!=='CAMPANA'&&dep!=='ESCOBAR 2'){HIST_ADMIN_SOLICITUDES_=[];HIST_ADMIN_BARRERA_=null;if(lista)lista.replaceChildren();if(cant)cant.textContent='0';return;}
 google.script.run.withSuccessHandler(r=>{
  if(!r||r.status!=='OK'){if(lista)lista.textContent=r?.message||'Error consultando solicitudes.';if(box)box.classList.remove('d-none');return;}
  if(!r.esAdmin){if(box)box.classList.add('d-none');return;}
  HIST_ADMIN_SOLICITUDES_=Array.isArray(r.solicitudes)?r.solicitudes:[];
  HIST_ADMIN_BARRERA_=r.barrera||null;
  const grupos=new Map();
  HIST_ADMIN_SOLICITUDES_.forEach(s=>{
   const k=String(s.viajeId||'LEGADO')+'|'+String(s.grupo||s.id);
   if(!grupos.has(k))grupos.set(k,{dt:s.dt,viajeId:s.viajeId,legado:!!s.legado,ids:[]});
   grupos.get(k).ids.push(String(s.id));
  });
  if(cant)cant.textContent=String(grupos.size);
  HIST_ADMIN_PROPIAS_=grupos.size+(HIST_ADMIN_BARRERA_?1:0);
  if(box)box.classList.toggle('d-none',!HIST_ADMIN_PROPIAS_&&!HIST_ADMIN_OTROS_);
  if(!lista)return;
  lista.replaceChildren();
  if(HIST_ADMIN_BARRERA_){
   const a=document.createElement('div');a.className='alert alert-danger small';
   a.textContent='Eliminación pendiente de conciliación: DT '+String(HIST_ADMIN_BARRERA_.dt||'');
   lista.appendChild(a);
  }
  grupos.forEach(g=>{
   const fila=document.createElement('div');fila.className='d-flex flex-wrap align-items-center gap-2 py-2 border-top';
   const titulo=document.createElement('b');titulo.textContent='DT '+g.dt+' · '+g.ids.length+' línea(s)';
   fila.appendChild(titulo);
   const cancelar=document.createElement('button');cancelar.type='button';cancelar.className='btn btn-outline-secondary btn-sm ms-auto';cancelar.textContent='CANCELAR SOLICITUD';
   cancelar.onclick=()=>histMovAdminAnularDt_(JSON.stringify(g.ids));
   fila.appendChild(cancelar);
   if(!g.legado){
    const aprobar=document.createElement('button');aprobar.type='button';aprobar.className='btn btn-danger btn-sm';aprobar.textContent='APROBAR DT';
    aprobar.disabled=!!HIST_ADMIN_BARRERA_;
    aprobar.onclick=()=>histMovAdminAprobarDt_(JSON.stringify(g.ids));
    fila.appendChild(aprobar);
   }
   lista.appendChild(fila);
  });
 }).withFailureHandler(e=>movT24AvisoIE_('Error de solicitudes: '+String(e?.message||e))).listarEliminacionesHistoricoAdminApp({deposito:dep,ctx});
}

function histMovAdminAprobarDt_(jsonIds){
var ids=[];try{ids=JSON.parse(jsonIds||'[]');}catch(e){}
if(!ids.length)return;var datos=HIST_ADMIN_SOLICITUDES_.filter(function(x){return ids.indexOf(String(x.id))>=0;});
if(datos.length!==ids.length||datos.some(function(x){return!x.viajeId||x.legado;})){movT24AvisoIE_("La solicitud no tiene identidad comprobable. Anulala y volvé a generarla desde la DT.");return;}
var idsViaje=[...new Set(datos.map(function(x){return String(x.viajeId);}))];
if(idsViaje.length!==1||[...new Set(datos.map(function(x){return String(x.dt);}))].length!==1){movT24AvisoIE_("Identidades diferentes. No se eliminará nada.");return;}
movT24ConfirmarAccion_({titulo:'Aprobar eliminación exacta de DT',accion:'Aprobar eliminación',peligrosa:true,detalle:'DT: '+datos[0].dt+'\nVIAJE_ID: '+idsViaje[0]+'\nLíneas solicitadas: '+datos.length+'\n\nSe verificará la DT en JSON y su copia se archivará en el JSON histórico de eliminados. Esto NO modifica el stock.'}).then(function(ok){if(ok)histMovAdminAprobar_(ids);});
}

function histMovAdminAprobar_(ids){
 const dep=logViajeDepositoActual_(),sel=(Array.isArray(ids)?ids:[]).map(String),reqs=(HIST_ADMIN_SOLICITUDES_||[]).filter(x=>sel.includes(String(x.id)));
 if(!sel.length||reqs.length!==sel.length||reqs.some(x=>!x.viajeId||x.legado)||new Set(reqs.map(x=>String(x.viajeId))).size!==1||new Set(reqs.map(x=>String(x.dt))).size!==1)return movT24AvisoIE_('Solicitud incompleta o modificada.');
 const id=String(reqs[0].viajeId),dt=String(reqs[0].dt||'');
 const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 if(!ctx?.sessionToken)return movT24AvisoIE_('Falta sesión del administrador.');
 const claveOp=dep+'|'+id;
 window.T24_ETAPA3_EN_CURSO_=window.T24_ETAPA3_EN_CURSO_||new Set();
 if(window.T24_ETAPA3_EN_CURSO_.has(claveOp))return movT24AvisoIE_('Esa DT ya tiene una operación en curso.');
 window.T24_ETAPA3_EN_CURSO_.add(claveOp);
 const anteriores=HIST_ADMIN_SOLICITUDES_.slice();
 HIST_ADMIN_SOLICITUDES_=anteriores.filter(x=>!sel.includes(String(x.id)));
 histMovEtapa3OcultarTemporal_(dep,id);
 const recuperar=mensaje=>{window.T24_ETAPA3_EN_CURSO_.delete(claveOp);HIST_ADMIN_SOLICITUDES_=anteriores;logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');buscarHistoricoIngresosEgresos();histMovAdminRefrescarSolicitudes_();movT24AvisoIE_(mensaje);};
 google.script.run.withSuccessHandler(r=>{
  window.T24_ETAPA3_EN_CURSO_.delete(claveOp);
  if(!r||r.status!=='OK')return recuperar(r?.message||'La aprobación no se confirmó.');
  const guardado=histMovEtapa3ConfirmarLocal_(dep,id,dt);
  histMovAdminRefrescarSolicitudes_();
  movT24AvisoIE_((r.message||'DT eliminada del JSON sin modificar stock.')+(guardado?'':' La visual local se recuperará mediante la sincronización global.'));
 }).withFailureHandler(e=>recuperar('No se confirmó la aprobación; verificá la DT: '+String(e?.message||e))).aprobarEliminacionHistoricoAdminApp({deposito:dep,ids:sel,ctx});
}

function histMovAdminAnularDt_(jsonIds){
 let ids=[];try{ids=JSON.parse(jsonIds||'[]').map(String);}catch(e){}
 if(!ids.length)return;
 const dep=logViajeDepositoActual_(),ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 if(!ctx?.sessionToken)return movT24AvisoIE_('Falta sesión del administrador.');
 movT24ConfirmarAccion_({titulo:'Cancelar solicitud',accion:'CANCELAR SOLICITUD',detalle:'Se cancela la solicitud administrativa. La DT permanece registrada y no se modifica stock.'}).then(ok=>{
  if(!ok)return;
  const anterior=HIST_ADMIN_SOLICITUDES_.slice();
  HIST_ADMIN_SOLICITUDES_=anterior.filter(x=>!ids.includes(String(x.id)));
  const lista=document.getElementById('histAdminElimLista');
  if(lista)lista.textContent='Cancelando solicitud...';
  google.script.run.withSuccessHandler(r=>{
   if(!r||r.status!=='OK'){
    HIST_ADMIN_SOLICITUDES_=anterior;
    movT24AvisoIE_(r?.message||'No se pudo cancelar.');
   }
   histMovAdminRefrescarSolicitudes_();
  }).withFailureHandler(e=>{
   HIST_ADMIN_SOLICITUDES_=anterior;
   histMovAdminRefrescarSolicitudes_();
   movT24AvisoIE_('Error: '+String(e?.message||e));
  }).t24DelAnularDtApp({deposito:dep,ids,ctx});
 });
}
// Solicitudes de anulación: antes se cargaban una sola vez al abrir la app (y solo si había foto del día),
// por eso una solicitud nueva no le aparecía al administrador. Ahora se refresca sola mientras se está en Ingresos/Egresos.
var HIST_ADMIN_PROPIAS_=0,HIST_ADMIN_OTROS_=0,HIST_ADMIN_TIMER_=null,HIST_ADMIN_ULTIMA_=0;

function histMovAdminAvisoOtros_(dep,ctx){
 const otros=['CAMPANA','ESCOBAR 2'].filter(d=>d!==dep),res={};let pendientes=otros.length;
 const pintar=()=>{
  const box=document.getElementById('histAdminElimBox');if(!box)return;
  let aviso=document.getElementById('histAdminElimOtros');
  if(!aviso){aviso=document.createElement('div');aviso.id='histAdminElimOtros';aviso.className='small fw-bold mt-2';const lista=document.getElementById('histAdminElimLista');box.insertBefore(aviso,lista||null);}
  const txt=Object.keys(res).filter(d=>res[d]>0).map(d=>res[d]+' en '+d);
  HIST_ADMIN_OTROS_=txt.length;
  aviso.textContent=txt.length?'También hay solicitudes pendientes '+txt.join(' y ')+'. Cambiá de depósito arriba para verlas y aprobarlas.':'';
  aviso.classList.toggle('d-none',!txt.length);
  box.classList.toggle('d-none',!HIST_ADMIN_PROPIAS_&&!HIST_ADMIN_OTROS_);
 };
 otros.forEach(d=>{
  google.script.run.withSuccessHandler(r=>{
   const g=new Set();((r&&r.status==='OK'&&Array.isArray(r.solicitudes))?r.solicitudes:[]).forEach(s=>g.add(String(s.viajeId||'LEGADO')+'|'+String(s.grupo||s.id)));
   res[d]=g.size;if(--pendientes===0)pintar();
  }).withFailureHandler(()=>{res[d]=0;if(--pendientes===0)pintar();}).listarEliminacionesHistoricoAdminApp({deposito:d,ctx});
 });
}

function histMovAdminAutoRefresco_(){
 if(HIST_ADMIN_TIMER_)return;
 const tick=()=>{
  try{
   if(typeof usuarioEsAdmin_!=='function'||!usuarioEsAdmin_())return;
   if(document.visibilityState==='hidden')return;
   if(typeof seccionActiva!=='undefined'&&String(seccionActiva)!=='ingresos')return;
   if(Date.now()-HIST_ADMIN_ULTIMA_<60000)return;
   HIST_ADMIN_ULTIMA_=Date.now();
   histMovAdminRefrescarSolicitudes_();
  }catch(e){console.warn('Solicitudes de anulación:',e);}
 };
 HIST_ADMIN_TIMER_=setInterval(tick,30000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){HIST_ADMIN_ULTIMA_=0;tick();}});
 setTimeout(tick,4000);
}
histMovAdminAutoRefresco_();

