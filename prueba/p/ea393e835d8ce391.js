
// movimientos-pallets-movidos — panel "📦 Pallets movidos PT" dentro de Movimientos de producto.
// Muestra el total del mes por depósito (entradas, salidas, total) y baja el Excel con
// RESUMEN_MES, DIARIO, SEMANAL y DETALLE. Las reglas están en movimientos-pallets-movidos-servidor.
function pmovInstalar_(n){
 const ref=document.getElementById('movHistStockEstado'),det=ref&&ref.closest('details');
 if(!det){if((n||0)<60)setTimeout(function(){pmovInstalar_((n||0)+1);},500);return;}
 if(document.getElementById('pmovPanel'))return;
 const hoy=new Date(),mes=hoy.getFullYear()+'-'+String(hoy.getMonth()+1).padStart(2,'0');
 const dep=String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'').toUpperCase();
 const p=document.createElement('details');p.id='pmovPanel';p.className='border rounded bg-light p-2 mb-3';
 p.innerHTML='<summary class="small fw-bold" style="cursor:pointer;"> 📦 Pallets movidos PT </summary>'+
  '<div class="row g-2 mt-2"><div class="col-6 col-md-3"><label class="form-label small fw-bold">Mes</label><input id="pmovMes" type="month" min="2026-01" class="form-control" value="'+mes+'"></div>'+
  '<div class="col-6 col-md-3"><label class="form-label small fw-bold">Depósito</label><select id="pmovDep" class="form-select"><option value="TODOS">Campana + Escobar 2</option><option value="CAMPANA">Campana</option><option value="ESCOBAR 2">Escobar 2</option></select></div>'+
  '<div class="col-6 col-md-3 d-flex align-items-end"><button id="pmovBtnVer" type="button" class="btn btn-primary fw-bold w-100" onclick="pmovConsultar_()">🔎 Ver mes</button></div>'+
  '<div class="col-6 col-md-3 d-flex align-items-end"><button id="pmovBtnExcel" type="button" class="btn btn-outline-success fw-bold w-100" onclick="pmovExcel_()">⬇️ Excel</button></div></div>'+
  '<div class="form-text">Cuenta 101 y 601/631/641; las anulaciones (102/602/632/642) restan. Red Bull: solo salidas, agrupadas por equivalencia. Las paletas vacías (categoría PALLET, 40517 CHEP y 40506) no se cuentan; esqueletos que acompañan botellas no se duplican (hoja CONFIG_PALLETS_MOVIDOS).</div>'+
  '<div id="pmovEstado" class="small mt-2"></div><div id="pmovResultado" class="mt-2"></div>';
 det.parentNode.insertBefore(p,det.nextSibling);
 const sel=document.getElementById('pmovDep');if(sel&&(dep==='CAMPANA'||dep==='ESCOBAR 2'))sel.value=dep;
}

function pmovReq_(){
 const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 return{ctx:ctx,mes:String(document.getElementById('pmovMes')?.value||''),deposito:String(document.getElementById('pmovDep')?.value||'TODOS')};
}

function pmovAviso_(t,tipo){const e=document.getElementById('pmovEstado');if(e){e.className='small mt-2'+(t?' alert alert-'+(tipo||'light')+' border py-2 mb-0':'');e.textContent=t||'';}}

function pmovPuede_(req){
 if(!req.ctx||!req.ctx.sessionToken){pmovAviso_('Falta la sesión. Volvé a ingresar.','danger');return false;}
 if(typeof google==='undefined'||!google.script?.run){pmovAviso_('Necesitás conexión para consultar.','warning');return false;}
 if(!/^\d{4}-\d{2}$/.test(req.mes)){pmovAviso_('Elegí el mes.','warning');return false;}
 return true;
}

function pmovNum_(n){return Number(n||0).toLocaleString('es-AR',{maximumFractionDigits:2});}
function pmovEsc_(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

function pmovConsultar_(){
 const req=pmovReq_();if(!pmovPuede_(req))return;
 const btn=document.getElementById('pmovBtnVer'),out=document.getElementById('pmovResultado');
 if(btn){btn.disabled=true;btn.textContent='Calculando...';}pmovAviso_('Calculando pallets movidos del mes...','info');
 const fin=function(){if(btn){btn.disabled=false;btn.textContent='🔎 Ver mes';}};
 google.script.run.withSuccessHandler(function(r){
  fin();
  if(!r||r.status!=='OK'){pmovAviso_(r&&r.message||'No se pudo calcular.','danger');return;}
  pmovAviso_('','light');
  let h='<div class="row g-2">';
  (r.resumen||[]).forEach(function(x){
   const esTot=x.deposito==='TOTAL';
   h+='<div class="col-12 col-md-4"><div class="border rounded p-2 h-100 '+(esTot?'bg-dark text-white':'bg-white')+'"><div class="small fw-bold mb-1">'+pmovEsc_(x.deposito)+'</div>'+
    '<div class="d-flex justify-content-between small"><span>Entradas</span><b>'+pmovNum_(x.entradas)+'</b></div>'+
    '<div class="d-flex justify-content-between small"><span>Salidas</span><b>'+pmovNum_(x.salidas)+'</b></div>'+
    '<div class="d-flex justify-content-between"><span class="fw-bold">Total</span><span class="fs-5 fw-bold">'+pmovNum_(x.total)+'</span></div>'+
    '<div class="small '+(esTot?'text-white-50':'text-muted')+'">Redondeando cada renglón: '+pmovNum_(x.totalR)+'</div></div></div>';
  });
  h+='</div>';
  if((r.semanas||[]).length){
   h+='<div class="table-responsive mt-2"><table class="table table-sm table-bordered small mb-1 bg-white"><thead class="table-light"><tr><th>Semana</th><th>Depósito</th><th class="text-end">Entradas</th><th class="text-end">Salidas</th><th class="text-end">Total</th></tr></thead><tbody>';
   r.semanas.forEach(function(s){h+='<tr><td>'+pmovEsc_(s.semana)+' <span class="text-muted">('+pmovEsc_(s.desde)+'–'+pmovEsc_(s.hasta)+')</span></td><td>'+pmovEsc_(s.deposito)+'</td><td class="text-end">'+pmovNum_(s.entradas)+'</td><td class="text-end">'+pmovNum_(s.salidas)+'</td><td class="text-end fw-bold">'+pmovNum_(s.total)+'</td></tr>';});
   h+='</tbody></table></div>';
  }
  if((r.excluidos||[]).length){h+='<div class="small text-muted">No contados: '+r.excluidos.map(function(e){return pmovEsc_(e.motivo)+' ('+e.renglones+')';}).join(' · ')+'</div>';}
  if(out)out.innerHTML=h;
 }).withFailureHandler(function(x){fin();pmovAviso_('Error: '+String(x&&x.message||x),'danger');}).movPalletsMovidosApp(req);
}

function pmovExcel_(){
 const req=pmovReq_();if(!pmovPuede_(req))return;
 const btn=document.getElementById('pmovBtnExcel');
 if(btn){btn.disabled=true;btn.textContent='Preparando...';}pmovAviso_('Armando el Excel (diario, semanal, cierre del mes y detalle)...','info');
 const fin=function(){if(btn){btn.disabled=false;btn.textContent='⬇️ Excel';}};
 google.script.run.withSuccessHandler(function(r){
  fin();
  if(!r||r.status!=='OK'||!r.base64){pmovAviso_(r&&r.message||'No se pudo generar el Excel.','danger');return;}
  try{
   if(typeof movIeDescargarBase64_==='function')movIeDescargarBase64_(r.base64,r.mimeType,r.nombreArchivo);
   else{const bin=atob(r.base64),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);const url=URL.createObjectURL(new Blob([b],{type:r.mimeType})),a=document.createElement('a');a.href=url;a.download=r.nombreArchivo;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},4000);}
   pmovAviso_('Descargado: '+r.nombreArchivo,'success');
  }catch(x){pmovAviso_('No se pudo abrir el Excel: '+String(x&&x.message||x),'danger');}
 }).withFailureHandler(function(x){fin();pmovAviso_('Error: '+String(x&&x.message||x),'danger');}).movPalletsMovidosExcelApp(req);
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){pmovInstalar_(0);});else pmovInstalar_(0);

