
// movimientos-producto-descargar-excel — botón ⬇️ Descargar Excel en Movimientos de producto.
// Elegís qué bajar (la búsqueda actual, el período vigente o el histórico), el depósito (Campana, Escobar 2 o los dos,
// en una sola hoja con la columna DEPÓSITO) y, para el histórico, el rango de fechas. El Excel lo arma el servidor.
function movExcelInstalar_(n){
 const ref=document.getElementById('btnActualizarMovimientosWeb');
 if(!ref){if((n||0)<60)setTimeout(function(){movExcelInstalar_((n||0)+1);},500);return;}
 if(document.getElementById('btnMovDescargarExcel'))return;
 const fila=ref.closest('.row');if(!fila)return;
 const col=document.createElement('div');col.className='col-12';
 col.innerHTML='<button id="btnMovDescargarExcel" type="button" class="btn btn-outline-success fw-bold w-100" onclick="movExcelAbrir_()">⬇️ Descargar Excel</button>';
 fila.appendChild(col);
}

function movExcelModal_(){
 let m=document.getElementById('modalMovExcel');if(m)return m;
 const hoy=new Date(),haceUnAnio=new Date(hoy.getFullYear()-1,hoy.getMonth(),hoy.getDate()),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 m=document.createElement('div');m.id='modalMovExcel';m.className='modal fade';m.tabIndex=-1;
 m.innerHTML='<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header bg-dark text-white"><h5 class="modal-title fw-bold mb-0">⬇️ Descargar movimientos en Excel</h5><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div><div class="modal-body">'+
  '<div class="fw-bold small mb-1">Qué bajar</div>'+
  '<div class="form-check"><input class="form-check-input" type="radio" name="movExcelAlcance" id="movExcelA1" value="BUSQUEDA" checked><label class="form-check-label" for="movExcelA1"><b>La búsqueda actual</b> <span class="small text-muted">· con los filtros del buscador (códigos, categoría, usuario, Red Bull, fechas)</span></label></div>'+
  '<div class="form-check"><input class="form-check-input" type="radio" name="movExcelAlcance" id="movExcelA2" value="VIGENTE"><label class="form-check-label" for="movExcelA2"><b>Período vigente</b> <span class="small text-muted">· todo lo que consulta esta pantalla</span></label></div>'+
  '<div class="form-check mb-3"><input class="form-check-input" type="radio" name="movExcelAlcance" id="movExcelA3" value="HISTORICO"><label class="form-check-label" for="movExcelA3"><b>Histórico</b> <span class="small text-muted">· desde 2020, por rango de fechas</span></label></div>'+
  '<div class="row g-2 mb-2"><div class="col-12"><label class="form-label small fw-bold mb-1">Depósito</label><select id="movExcelDep" class="form-select form-select-sm"><option value="TODOS">Campana + Escobar 2 (una hoja, columna DEPÓSITO)</option><option value="CAMPANA">Campana</option><option value="ESCOBAR 2">Escobar 2</option></select></div></div>'+
  '<div id="movExcelRango" class="row g-2 d-none"><div class="col-6"><label class="form-label small fw-bold mb-1">Desde</label><input id="movExcelDesde" type="date" class="form-control form-control-sm" value="'+iso(haceUnAnio)+'"></div><div class="col-6"><label class="form-label small fw-bold mb-1">Hasta</label><input id="movExcelHasta" type="date" class="form-control form-control-sm" value="'+iso(hoy)+'"></div><div class="col-12"><label class="form-check small m-0"><input id="movExcelHistCod" type="checkbox" class="form-check-input"> Solo los códigos escritos en el buscador</label><div class="form-text">En el histórico se filtra por depósito, código y fechas. Máximo 200.000 movimientos por descarga.</div></div></div>'+
  '<div id="movExcelEstado" class="small mt-3 d-none"></div>'+
  '</div><div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button id="movExcelBtn" type="button" class="btn btn-success fw-bold" onclick="movExcelGenerar_()">⬇️ Descargar</button></div></div></div>';
 document.body.appendChild(m);
 m.querySelectorAll('input[name="movExcelAlcance"]').forEach(function(r){r.addEventListener('change',function(){document.getElementById('movExcelRango').classList.toggle('d-none',movExcelAlcance_()!=='HISTORICO');});});
 return m;
}

function movExcelAlcance_(){const r=document.querySelector('input[name="movExcelAlcance"]:checked');return r?r.value:'BUSQUEDA';}

function movExcelAbrir_(){
 const m=movExcelModal_(),dep=String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'').toUpperCase(),sel=document.getElementById('movExcelDep');
 if(sel&&(dep==='CAMPANA'||dep==='ESCOBAR 2')&&!sel.dataset.tocado){sel.value=dep;}
 if(sel&&!sel.dataset.hook){sel.dataset.hook='1';sel.addEventListener('change',function(){sel.dataset.tocado='1';});}
 const e=document.getElementById('movExcelEstado');if(e){e.className='small mt-3 d-none';e.textContent='';}
 bootstrap.Modal.getOrCreateInstance(m).show();
}

function movExcelFiltrosBuscador_(){
 const v=id=>String(document.getElementById(id)?.value||'').trim();
 return{codigos:v('movFiltroSku'),categoria:v('movFiltroCategoria')||'TODAS',usuario:v('movFiltroUsuario')||'TODOS',filtroEspecial:v('movFiltroEspecial'),desde:v('movFiltroDesde'),hasta:v('movFiltroHasta')};
}

function movExcelBajar_(b64,mime,nombre){
 if(typeof movIeDescargarBase64_==='function')return movIeDescargarBase64_(b64,mime,nombre);
 const bin=atob(b64),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 const url=URL.createObjectURL(new Blob([bytes],{type:mime})),a=document.createElement('a');a.href=url;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},4000);
}

function movExcelGenerar_(){
 const alcance=movExcelAlcance_(),dep=String(document.getElementById('movExcelDep')?.value||'TODOS'),e=document.getElementById('movExcelEstado'),btn=document.getElementById('movExcelBtn');
 const aviso=(t,tipo)=>{if(e){e.className='small mt-3 alert alert-'+(tipo||'light')+' border py-2 mb-0';e.textContent=t;}};
 const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 if(!ctx||!ctx.sessionToken)return aviso('Falta la sesión para descargar. Volvé a ingresar.','danger');
 if(typeof google==='undefined'||!google.script?.run)return aviso('Necesitás conexión para descargar.','warning');
 let filtros={};
 if(alcance==='BUSQUEDA'){
  filtros=movExcelFiltrosBuscador_();
  const algo=filtros.codigos.replace(/\D/g,'')||(filtros.categoria!=='TODAS')||(filtros.usuario!=='TODOS')||filtros.filtroEspecial||filtros.desde||filtros.hasta;
  if(!algo)return aviso('El buscador no tiene filtros. Cargá alguno o elegí "Período vigente".','warning');
 }else if(alcance==='HISTORICO'){
  filtros={desde:String(document.getElementById('movExcelDesde')?.value||''),hasta:String(document.getElementById('movExcelHasta')?.value||''),codigos:document.getElementById('movExcelHistCod')?.checked?String(document.getElementById('movFiltroSku')?.value||''):''};
  if(!filtros.desde||!filtros.hasta)return aviso('Elegí fecha desde y hasta.','warning');
  if(filtros.desde>filtros.hasta)return aviso('La fecha desde es posterior a la fecha hasta.','warning');
 }
 if(btn){btn.disabled=true;btn.textContent='Preparando...';}
 aviso('Armando el Excel en el servidor. Con muchos movimientos puede tardar un par de minutos.','info');
 const fin=()=>{if(btn){btn.disabled=false;btn.textContent='⬇️ Descargar';}};
 google.script.run.withSuccessHandler(function(r){
  fin();
  if(!r||r.status!=='OK'||!r.base64)return aviso(r&&r.message||'No se pudo generar el Excel.','danger');
  try{movExcelBajar_(r.base64,r.mimeType,r.nombreArchivo);aviso('Descargado: '+r.nombreArchivo+' · '+Number(r.filas||0).toLocaleString('es-AR')+' movimientos.','success');}
  catch(x){aviso('No se pudo abrir el Excel: '+String(x&&x.message||x),'danger');}
 }).withFailureHandler(function(x){fin();aviso('Error al generar el Excel: '+String(x&&x.message||x),'danger');})
 .movExcelDescargarApp({ctx:ctx,alcance:alcance,deposito:dep,filtros:filtros});
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){movExcelInstalar_(0);});else movExcelInstalar_(0);

