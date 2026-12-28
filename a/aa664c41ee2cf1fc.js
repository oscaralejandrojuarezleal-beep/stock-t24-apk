
// ingresos-egresos-historico — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function inicializarHistoricoIngresosEgresosV0_(){const fecha=document.getElementById("histMovFecha"),c=document.getElementById("contenedorHistoricoMovimientos");if(!fecha)return;if(!fecha.value.trim())fecha.value=movIeFechaHoyTexto_();if(typeof t24HistDiaAbrirLocal_==="function"&&t24HistDiaAbrirLocal_())return;if(c)c.innerHTML='<div class="text-muted small py-2">Sincronizando movimientos...</div>';}

function inicializarHistoricoIngresosEgresos(){
   const fecha=document.getElementById('histMovFecha');if(fecha&&!String(fecha.value||'').trim())fecha.value=t24HistDiaHoy_();
   if(t24HistDiaAbrirLocal_()){
    if(typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,50);
    try{const u=window.usuarioActivo||{},esAdmin=String(u.rol||u.clave||u.usuario||'').trim().toUpperCase()==='ADMIN';if(esAdmin&&typeof histMovAdminRefrescarSolicitudes_==='function')histMovAdminRefrescarSolicitudes_();}catch(e){}
    return;
   }
   return inicializarHistoricoIngresosEgresosV0_.apply(this,arguments);
  }

function histMovDetalleHtml_(rows){return(rows||[]).map(function(r){var cant=(Number(r.pallets)||0)+" plt"+(Number(r.bultos)?(" + "+r.bultos+" b"):"");return'<div class="border-top px-2 py-2"><div class="d-flex align-items-center gap-2 flex-wrap"><b>'+escaparHtmlLogistica_(r.codigo||"-")+'</b><span class="text-truncate flex-grow-1">'+escaparHtmlLogistica_(r.descripcion||"")+'</span><span class="text-nowrap">Nave '+escaparHtmlLogistica_(r.nave||"-")+'</span><span class="text-nowrap">Vto '+escaparHtmlLogistica_(r.vencimiento||"-")+'</span><span class="fw-bold text-nowrap">'+escaparHtmlLogistica_(cant)+'</span><span class="text-nowrap">CHEP '+escaparHtmlLogistica_(r.chep===""?"-":r.chep)+'</span></div></div>';}).join("");}

function histMovToggleDt_(id,key){var e=document.getElementById(id);if(!e)return;if(!e.dataset.cargado){e.innerHTML=histMovDetalleHtml_(HIST_MOV_GRUPOS_[key]||[]);e.dataset.cargado="1";}e.classList.toggle("d-none");}

function renderHistoricoIngresosEgresos(rows){var c=document.getElementById("contenedorHistoricoMovimientos");if(!c)return;rows=Array.isArray(rows)?rows:[];var ctrl={},ultEdit={};rows.forEach(function(r){var v=String(r.viajeId||"").trim(),o=String(r.observaciones||"").trim().toUpperCase(),a=String(r.accionLayout||"").trim().toUpperCase(),f=Number(r.filaHistorico)||0;if(v&&(o==="CONTROL_CERRADO"||o==="CONTROL_ABIERTO"))ctrl[v]=true;if(v&&a.indexOf("EDICION_HISTORICA_")===0&&o.indexOf("EDICION_HISTORICA|")===0&&(!ultEdit[v]||f>ultEdit[v].fila))ultEdit[v]={fila:f,snap:o};});rows=rows.filter(function(r){var v=String(r.viajeId||"").trim(),o=String(r.observaciones||"").trim().toUpperCase(),a=String(r.accionLayout||"").trim().toUpperCase();if(v&&ultEdit[v])return a.indexOf("EDICION_HISTORICA_")===0&&o===ultEdit[v].snap;return!(v&&ctrl[v]&&o==="PRE_DESPACHO_BASE");});HIST_MOV_LISTA_=rows.slice();HIST_MOV_ROWS_={};HIST_MOV_GRUPOS_={};if(!rows.length){c.innerHTML='<div class="alert alert-info small mb-0">No se encontraron movimientos con esos filtros.</div>';return;}var orden=[],resumen={};rows.forEach(function(r){var id=String(r.filaHistorico||"");HIST_MOV_ROWS_[id]=r;var dt=String(r.dt||"-"),viajeId=String(r.viajeId||"").trim(),key=viajeId?("V|"+viajeId):("D|"+dt+"|"+String(r.fecha||"")+"|"+String(r.tipo||"")+"|"+String(r.patente||"")+"|"+String(r.origenDestino||""));if(!HIST_MOV_GRUPOS_[key]){HIST_MOV_GRUPOS_[key]=[];orden.push(key);resumen[key]={dt:dt,tipo:r.tipo||"",patente:r.patente||"",fecha:r.fecha||"",pallets:0,bultos:0,codigos:{},naves:{}};}HIST_MOV_GRUPOS_[key].push(r);var g=resumen[key];g.pallets+=Number(r.pallets)||0;g.bultos+=Number(r.bultos)||0;if(r.codigo)g.codigos[String(r.codigo)]=true;if(r.nave)g.naves[String(r.nave)]=true;});c.innerHTML=orden.map(function(key,idx){var g=resumen[key],detalleId="histDtDet_"+idx,cods=Object.keys(g.codigos).length,naves=Object.keys(g.naves).join(", "),tipo=String(g.tipo||"").toUpperCase(),k=encodeURIComponent(key);return'<div class="border rounded mb-2 bg-white shadow-sm"><div class="px-3 py-3"><div class="d-flex align-items-center gap-2 flex-wrap"><span class="badge '+(tipo==="EGRESO"?"bg-danger":"bg-success")+'">'+escaparHtmlLogistica_(g.tipo)+'</span><b class="fs-6">DT '+escaparHtmlLogistica_(g.dt)+'</b><span>'+escaparHtmlLogistica_(g.patente||"-")+'</span><span class="badge bg-light text-dark border">'+cods+' SKU</span><span class="fw-bold">'+g.pallets+' plt'+(g.bultos?(" + "+g.bultos+" b"):"")+'</span><span class="small text-muted">'+(naves?"Nave "+escaparHtmlLogistica_(naves):"")+'</span><span class="small text-muted ms-auto">'+escaparHtmlLogistica_(g.fecha||"")+'</span><button type="button" class="btn btn-outline-primary btn-sm fw-bold"onclick="histMovEditarDt_(decodeURIComponent(\''+k+'\'))">✏️</button><button type="button" class="btn btn-outline-warning btn-sm fw-bold" onclick="histMovReabrirDesdeHistorico_(decodeURIComponent(\''+k+'\'))">↩ ABRIR</button><button type="button" class="btn btn-outline-danger btn-sm fw-bold" onclick="histMovSolicitarBorradoDt_(decodeURIComponent(\''+k+'\'))">🗑</button><button type="button" class="btn btn-outline-secondary btn-sm fw-bold" onclick="histMovToggleDt_(\''+detalleId+'\',decodeURIComponent(\''+k+'\'))">▼</button></div></div><div id="'+detalleId+'" class="d-none bg-light"></div></div>';}).join("");}

function histMovReabrirDesdeHistorico_(key){
var rows=HIST_MOV_GRUPOS_[key]||[];
if(!rows.length)return;
if(rows.some(function(r){return String(r.viajeId||'').trim()!==String(rows[0].viajeId||'').trim()||String(r.dt||'').trim()!==String(rows[0].dt||'').trim();})){
movT24AvisoIE_('⚠️ El grupo contiene identificadores o DT diferentes. No se abrirá hasta verificarlo.');return;
}
var viajeId=String(rows[0].viajeId||'').trim();
if(!viajeId){HIST_MOV_DT_EDITANDO_=key;histMovReabrirViaje_();return;}
HIST_MOV_DT_EDITANDO_=key;
movT24HistoricoConfirmarEditor_(viajeId,typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():logViajeDepositoActual_(),rows[0],'ABRIR');
}

function histMovEditarDt_(key){
var rows=HIST_MOV_GRUPOS_[key]||[];
if(!rows.length)return;
if(rows.some(function(r){return String(r.viajeId||'').trim()!==String(rows[0].viajeId||'').trim()||String(r.dt||'').trim()!==String(rows[0].dt||'').trim();})){
movT24AvisoIE_('⚠️ El grupo contiene identificadores o DT diferentes. No se editará hasta verificarlo.');return;
}
var viajeId=String(rows[0].viajeId||'').trim();
if(!viajeId){movT24AvisoIE_('Este movimiento histórico es anterior al sistema de VIAJE_ID.\n\nEse registro todavía no puede editarse con el editor único hasta migrarlo a VIAJE_ID.');return;}
HIST_MOV_DT_EDITANDO_=key;
movT24HistoricoConfirmarEditor_(viajeId,typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():logViajeDepositoActual_(),rows[0],'EDITAR');
}

function histMovEtapa3OcultarTemporal_(dep,id){
 id=String(id||'').trim();
 renderHistoricoIngresosEgresos((Array.isArray(HIST_MOV_LISTA_)?HIST_MOV_LISTA_:[]).filter(r=>String(r.viajeId||'').trim()!==id));
 const caja=document.getElementById('contenedorViajesAbiertosLog');
 if(caja){
  caja.querySelectorAll('.t24-viaje-linea[data-viaje-id]').forEach(n=>{if(n.getAttribute('data-viaje-id')===id)n.remove();});
  if(!caja.querySelector('.t24-viaje-linea'))caja.innerHTML='<div class="text-muted small py-2">No hay viajes pendientes.</div>';
 }
}

function histMovEtapa3ConfirmarLocal_(dep,id,dt){
 dep=String(dep||'').trim().toUpperCase();id=String(id||'').trim();dt=String(dt||'').trim();
 if(!dep||!id)return false;
 const db=t24IELocalBase_(dep),ahora=Date.now(),clave='T24_IE_OPERATIVO_V1_'+dep;
 db.eliminados=db.eliminados||{};db.eliminadosDt=db.eliminadosDt||{};
 db.eliminados[id]={fecha:ahora,dt:dt,confirmadoJSON:true};
 if(dt)db.eliminadosDt[dt]={fecha:ahora,viajeId:id,confirmadoJSON:true};
 (db.eventos||[]).forEach(e=>{if(String(e.viajeId||'')===id){if(e.estado==='SOLO_LOCAL')e.estado='ANULADO_JSON';if(e.stock&&e.stockEstado==='PENDIENTE'){e.stockEstado='REQUIERE_CONCILIACION';e.stockMensaje='DT anulada por administrador antes de confirmar stock';}}});
 try{const raw=JSON.stringify(db);localStorage.setItem(clave,raw);if(localStorage.getItem(clave)!==raw)throw Error('No se verificó guardado local.');}
 catch(e){console.error('Confirmación visual local de anulación:',e);return false;}
 delete LOG_VIAJE_DETALLE_CACHE_[dep+'|'+id];
 logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');
 buscarHistoricoIngresosEgresos();
 if(typeof t24DTPrepararIndice_==='function')t24DTPrepararIndice_(true);
 return true;
}

function histMovSolicitarBorradoDt_(key){
 const rows=HIST_MOV_GRUPOS_[key]||[],r=rows[0];if(!r)return;
 const dep=logViajeDepositoActual_(),id=String(r.viajeId||'').trim(),dt=String(r.dt||'').replace(/\D/g,''),pat=String(r.patente||'').trim().toUpperCase(),tipo=String(r.tipo||'').trim().toUpperCase();
 if(!id||!dt||!pat||!['INGRESO','EGRESO'].includes(tipo))return movT24AvisoIE_('Falta identificar VIAJE_ID, DT, patente o tipo.');
 if(rows.some(x=>String(x.viajeId||'').trim()!==id||String(x.dt||'').replace(/\D/g,'')!==dt||String(x.patente||'').trim().toUpperCase()!==pat||String(x.tipo||'').trim().toUpperCase()!==tipo))return movT24AvisoIE_('Las líneas corresponden a viajes diferentes.');
 const admin=typeof usuarioEsAdmin_==='function'&&usuarioEsAdmin_();
 movT24ConfirmarAccion_({titulo:admin?'Anular DT':'Solicitar anulación',accion:admin?'ANULAR':'SOLICITAR APROBACIÓN',peligrosa:true,detalle:'DT: '+dt+'\nPatente: '+pat+'\nVIAJE_ID: '+id+'\nNo se modificará el stock.'}).then(ok=>{
  if(!ok)return;
  const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
  if(!ctx?.sessionToken)return movT24AvisoIE_('No hay sesión activa.');
  const claveOp=dep+'|'+id;
  window.T24_ETAPA3_EN_CURSO_=window.T24_ETAPA3_EN_CURSO_||new Set();
  if(window.T24_ETAPA3_EN_CURSO_.has(claveOp))return movT24AvisoIE_('La DT ya tiene una solicitud en proceso.');


  window.T24_ETAPA3_EN_CURSO_.add(claveOp);
  if(admin)histMovEtapa3OcultarTemporal_(dep,id);
  const finalizar=()=>window.T24_ETAPA3_EN_CURSO_.delete(claveOp);
  const recuperar=mensaje=>{finalizar();if(admin){logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');buscarHistoricoIngresosEgresos();}movT24AvisoIE_(mensaje);};
  google.script.run.withSuccessHandler(res=>{
   finalizar();
   if(!res||res.status!=='OK')return recuperar(res?.message||'No se registró la operación.');
   if(res.eliminada===true){
    if(typeof aeTrasGuardar_==='function')aeTrasGuardar_(dep,'ANULAR',{tipo:tipo,dt:dt},id);
    const guardado=histMovEtapa3ConfirmarLocal_(dep,id,dt);
    movT24AvisoIE_((res.message||'DT anulada en JSON.')+(guardado?'':' La actualización visual local se recuperará por sincronización global.'));
   }else{if(admin){logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');buscarHistoricoIngresosEgresos();}movT24AvisoIE_(res.message||'Solicitud pendiente de aprobación administrativa.');}
  }).withFailureHandler(e=>recuperar('No se confirmó la anulación. Verificá la DT antes de repetir: '+String(e?.message||e))).solicitarEliminarHistoricoDtApp({deposito:dep,viajeId:id,dt,patente:pat,tipo,filasHistorico:[],resolverFilasDesdeJSON:true,ctx});
 });
}

function limpiarHistoricoIngresosEgresos(){
const fecha=document.getElementById('histMovFecha');
if(fecha)fecha.value=movIeFechaHoyTexto_();
document.getElementById('histMovDT').value='';
document.getElementById('histMovCodigo').value='';
document.getElementById('histMovTipo').value='TODOS';
buscarHistoricoIngresosEgresos('HOY');
}

function descargarExcelIngresosEgresos(modo){
 const dep=logViajeDepositoActual_(),m=String(modo||'DIA').trim().toUpperCase();
 const e=document.getElementById('estadoHistoricoMovimientos');
 const aviso=(texto,error)=>{if(e){e.className='alert alert-'+(error?'danger':'light')+' border small py-2 mb-2';e.textContent=texto;}};
 if(m!=='DIA'&&m!=='MES')return aviso('Modo de descarga inválido.',true);
 const fecha=String(document.getElementById('histMovFecha')?.value||movIeFechaHoyTexto_()).trim();
 const fechaNormal=typeof t24HistFechaNorm_==='function'?t24HistFechaNorm_(fecha):fecha;
 if(!fechaNormal)return aviso('Elegí una fecha válida (DD/MM/AA).',true);
 const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 if(!ctx?.sessionToken)return aviso('Falta sesión para descargar el histórico.',true);
 if(window.T24_IE_EXCEL_PENDIENTE_)return aviso('Ya hay una descarga en curso.',false);
 window.T24_IE_EXCEL_PENDIENTE_=true;
 const botones=Array.from(document.querySelectorAll('button[onclick^="descargarExcelIngresosEgresos"]'));
 botones.forEach(b=>b.disabled=true);
 const terminar=()=>{window.T24_IE_EXCEL_PENDIENTE_=false;botones.forEach(b=>b.disabled=false);};
 aviso('Preparando Excel '+(m==='MES'?'mensual':'diario')+' desde JSON...',false);
 google.script.run.withSuccessHandler(r=>{
  terminar();if(!r||r.status!=='OK')return aviso(r?.message||'No se pudo generar Excel.',true);
  if(!r.base64||!r.nombreArchivo)return aviso('El servidor devolvió una descarga incompleta.',true);
  try{movIeDescargarBase64_(r.base64,r.mimeType,r.nombreArchivo);aviso('Excel descargado: '+r.nombreArchivo+' · '+(Number(r.filas)||0)+' líneas · JSON',false);}
  catch(ex){aviso('No se pudo abrir el Excel: '+String(ex?.message||ex),true);}
 }).withFailureHandler(ex=>{terminar();aviso('Error al generar Excel: '+String(ex?.message||ex),true);}).descargarIngresosEgresosExcelApp({deposito:dep,fecha:fechaNormal,modo:m,ctx});
}

function buscarHistoricoIngresosEgresos(){
 const dep=logViajeDepositoActual_();
 const dt=String(document.getElementById('histMovDT')?.value||'').trim(),codigo=String(document.getElementById('histMovCodigo')?.value||'').trim(),fecha=String(document.getElementById('histMovFecha')?.value||movIeFechaHoyTexto_()).trim(),tipo=String(document.getElementById('histMovTipo')?.value||'TODOS').trim().toUpperCase();
 const fechaNormal=typeof t24HistFechaNorm_==='function'?t24HistFechaNorm_(fecha):fecha;
 const estado=document.getElementById('estadoHistoricoMovimientos');
 const aviso=(texto,error)=>{if(estado){estado.dataset.t24LocalVisible='0';estado.className='alert alert-'+(error?'danger':'light')+' border small py-2 mb-2';estado.textContent=texto;}};
 if(!dt&&fecha&&!fechaNormal)return aviso('Fecha inválida. Usá DD/MM/AA.',true);
 const json=arguments[0]===true||(!dt&&!!(fechaNormal&&!t24IEFechaEn4Dias_(fechaNormal)));
 if(json){
  const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
  if(!ctx?.sessionToken)return aviso('Falta sesión para consultar el histórico JSON.',true);
  const firma=()=>[logViajeDepositoActual_(),String(document.getElementById('histMovDT')?.value||'').trim(),String(document.getElementById('histMovCodigo')?.value||'').trim(),String(document.getElementById('histMovFecha')?.value||'').trim(),String(document.getElementById('histMovTipo')?.value||'TODOS').trim().toUpperCase()].join('|');
  const clave=firma();if(window.T24_IE_HIST_JSON_PENDIENTE_===clave)return;
  window.T24_IE_HIST_JSON_PENDIENTE_=clave;
  const actual=()=>firma()===clave&&logViajeDepositoActual_()===dep;
  const terminar=()=>{if(window.T24_IE_HIST_JSON_PENDIENTE_===clave)window.T24_IE_HIST_JSON_PENDIENTE_='';};
  aviso('Consultando histórico JSON de '+dep+'...',false);
  google.script.run.withSuccessHandler(r=>{
   terminar();if(!actual())return;
   if(!r||r.status!=='OK')return aviso(r?.message||'No se pudo consultar el histórico.',true);
   const rows=Array.isArray(r.rows)?r.rows:[];
   renderHistoricoIngresosEgresos(rows);
   aviso(rows.length+' líneas consultadas en JSON · '+dep,false);
  }).withFailureHandler(e=>{terminar();if(actual())aviso('Error consultando JSON: '+String(e?.message||e),true);}).consultarHistoricoIngresosEgresos({deposito:dep,fecha:dt?'':fechaNormal,dt,codigo,tipo,ctx});
  return;
 }
 const db=t24IELocalBase_(dep),cache=typeof t24HistDiaLeer_==='function'?t24HistDiaLeer_(dep,fechaNormal):null;
 const claveFecha=v=>{
  const s=String(v||'').trim(),iso=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/),lat=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if(iso)return iso[3].padStart(2,'0')+'/'+iso[2].padStart(2,'0')+'/'+iso[1].slice(-2);
  if(lat)return lat[1].padStart(2,'0')+'/'+lat[2].padStart(2,'0')+'/'+lat[3].slice(-2);
  return '';
 };
 let filaLocal=-1;
 const filasViaje=v=>{
  if(!v)return [];
  const cab=Array.isArray(v.cabecera)?v.cabecera:[],id=String(v.viajeId||cab[0]||'').trim(),dtViaje=String(v.dt||cab[4]||''),tipoViaje=String(v.tipo||cab[3]||''),patente=String(v.patente||cab[6]||''),origen=String(v.origenDestino||cab[7]||'');
  if(!id||t24IELocalOculto_(db,{viajeId:id,dt:dtViaje,cabecera:cab}))return [];
  if(Array.isArray(v.lineas))return v.lineas.map(l=>{
   const a=Array.isArray(l?.datos)?l.datos:[];
   return {filaHistorico:Number(l?.filaOrigen)||filaLocal--,viajeId:id,dt:String(a[4]||dtViaje),tipo:String(a[2]||tipoViaje),patente:String(a[6]||patente),fecha:claveFecha(a[0]),origenDestino:String(a[3]||origen),estado:String(cab[2]||''),codigo:String(a[10]||''),descripcion:String(a[11]||''),vencimiento:claveFecha(a[12]),nave:String(a[17]||''),pasillo:String(a[18]||''),posicion:String(a[19]||''),pallets:Number(a[13])||0,bultos:Number(a[14])||0,chep:Number(a[22])||0,lote:String(a[23]||''),accionLayout:String(a[20]||''),observaciones:String(a[21]||'')};
  });
  return (Array.isArray(v.rows)&&v.rows.length?v.rows:(v.plan||[])).map(r=>Object.assign({},r,{filaHistorico:Number(r.filaHistorico)||Number(r.filaOrigen)||filaLocal--,viajeId:id,dt:dtViaje,tipo:tipoViaje,patente,origenDestino:origen,fecha:String(r.fecha||v.fechaMovimiento||''),estado:String(v.estado||''),observaciones:r.observaciones||'LOCAL'}));
 };
 const agrupados=new Map(),sinViaje=[];
 (cache&&Array.isArray(cache.rows)?cache.rows:[]).forEach(r=>{
  if(!r)return;
  const id=String(r.viajeId||'').trim();
  if(id){if(!t24IELocalOculto_(db,{viajeId:id,dt:r.dt})){if(!agrupados.has(id))agrupados.set(id,[]);agrupados.get(id).push(r);}}
  else sinViaje.push(r);
 });
 [...(logViajesLeerFoto7Dias_(dep)||[]),...(logViajesLeerLocal_(dep)||[])].forEach(v=>{
  const id=String(v?.viajeId||v?.cabecera?.[0]||'').trim();
  if(id&&!agrupados.has(id)){const rows=filasViaje(v);if(rows.length)agrupados.set(id,rows);}
 });
 Object.keys(db.viajes||{}).forEach(id=>{
  const v=db.viajes[id],pendiente=(db.eventos||[]).some(e=>String(e.viajeId||'')===id&&String(e.estado||'')==='SOLO_LOCAL');
  if(pendiente||!agrupados.has(id)){const rows=filasViaje(v);if(rows.length)agrupados.set(id,rows);}
 });
 const rows=sinViaje.concat(...Array.from(agrupados.values())).filter(r=>{
  if(!dt&&fechaNormal&&claveFecha(r.fecha)!==fechaNormal)return false;
  if(dt){
   if(String(r.dt||'').replace(/\D/g,'')!==dt.replace(/\D/g,''))return false;
   const id=String(r.viajeId||'').trim();
   if(!t24IEFechaEn4Dias_(claveFecha(r.fecha))&&!db.viajes?.[id])return false;
  }
  if(tipo!=='TODOS'&&String(r.tipo||'').toUpperCase()!==tipo)return false;
  if(codigo&&!String(r.codigo||'').includes(codigo))return false;
  return true;
 });
 // Sin datos en el equipo: por DT, o por fecha que no sea la de hoy, se consulta el histórico del servidor.
 const fechaHoy=typeof t24HistFechaNorm_==='function'?t24HistFechaNorm_(movIeFechaHoyTexto_()):movIeFechaHoyTexto_();
 if(!rows.length&&arguments[0]!==true&&(dt||(fechaNormal&&fechaNormal!==fechaHoy))){renderHistoricoIngresosEgresos(rows);return buscarHistoricoIngresosEgresos(true);}
 renderHistoricoIngresosEgresos(rows);
 if(!cache&&typeof t24HistDiaKey_==='function')try{localStorage.removeItem(t24HistDiaKey_(dep,fechaNormal));}catch(e){}
 if(estado){estado.dataset.t24LocalVisible='1';estado.className='alert alert-light border small py-2 mb-2';estado.textContent=rows.length+' líneas · '+(cache?'foto diaria y cambios locales':'vista local provisional hasta la foto global')+' · '+dep;}
}

async function histMovReabrirViaje_(){const filas=HIST_MOV_GRUPOS_[HIST_MOV_DT_EDITANDO_]||[],r=filas[0]||{},id=String(r.viajeId||"").trim();if(!id){movT24AvisoIE_("Falta VIAJE_ID; no se puede reabrir.");return;}const m=document.getElementById("modalEditarHistoricoDt");if(m)bootstrap.Modal.getOrCreateInstance(m).hide();t24ViajeEditorAbrirViajeId_(id,logViajeDepositoActual_(),true,false,null,'REABRIR');}

async function histMovGuardarEdicion_(){
 const fila=Number(document.getElementById('histEditFila')?.value)||0,original=HIST_MOV_ROWS_[String(fila)]||{},id=String(original.viajeId||'').trim(),m=document.getElementById('modalEditarHistoricoMov');
 if(!id)return movT24AvisoIE_('No existe VIAJE_ID. No se modificó nada.');
 if(!await movT24ConfirmarIE_('La edición antigua por fila está deshabilitada. Los cambios hechos aquí NO se guardaron.\n\n¿Abrir la DT '+String(original.dt||'')+' en el editor unificado, que protege las líneas por ID?'))return;
 if(m)bootstrap.Modal.getOrCreateInstance(m).hide();t24ViajeEditorAbrirViajeId_(id,logViajeDepositoActual_(),true);
}

