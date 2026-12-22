
// Histórico completo de Ingresos/Egresos (solo ADMIN): uno o ambos depósitos, desde/hasta o todo. Todos los datos de cada línea.
function ieHistAdminEsAdmin_(){try{if(typeof usuarioEsAdmin_==="function")return !!usuarioEsAdmin_();}catch(e){}const u=window.usuarioActivo||{};return String(u.clave||u.usuario||"").toUpperCase()==="ADMIN"||String(u.rol||"").toUpperCase()==="ADMIN";}
function ieHistAdminBoton_(){
 const ref=document.querySelector("button[onclick^=\"descargarExcelIngresosEgresos('MES')\"]");if(!ref)return;
 let b=document.getElementById("btnIeHistAdmin");
 if(!b){const fila=ref.closest(".row")||ref.parentElement.parentElement,c=document.createElement("div");c.className="col-12 col-md-3";
  c.innerHTML="<button type='button' id='btnIeHistAdmin' class='btn btn-dark btn-sm fw-bold w-100'>📚 Histórico completo</button>";
  fila.appendChild(c);b=c.querySelector("button");b.onclick=ieHistAdminAbrir_;}
 b.parentElement.style.display=ieHistAdminEsAdmin_()?"":"none";
}
function ieHistAdminAbrir_(){
 if(!ieHistAdminEsAdmin_()){alert("Solo ADMIN puede descargar el histórico completo.");return;}
 let m=document.getElementById("modalIeHistAdmin");
 if(!m){m=document.createElement("div");m.id="modalIeHistAdmin";m.className="modal fade";m.tabIndex=-1;
  m.innerHTML="<div class='modal-dialog modal-dialog-centered'><div class='modal-content'><div class='modal-header py-2'><h6 class='modal-title fw-bold'>📚 Histórico completo de Ingresos / Egresos</h6><button type='button' class='btn-close' data-bs-dismiss='modal'></button></div>"+
  "<div class='modal-body'><div class='small text-muted mb-2'>Excel con todos los datos de cada línea: vencimiento, lote, ubicación, pallets, bultos, CHEP, usuario, etc.</div>"+
  "<label class='form-label small fw-bold mb-1'>Depósito</label><select class='form-select form-select-sm mb-2' id='ieHaDep'><option value='AMBOS'>Ambos (Campana y Escobar 2)</option><option value='CAMPANA'>Campana</option><option value='ESCOBAR 2'>Escobar 2</option></select>"+
  "<label class='form-label small fw-bold mb-1'>Período</label><div class='d-flex gap-3 mb-2'><label class='small'><input type='radio' name='ieHaModo' value='RANGO' checked> Desde / hasta</label><label class='small'><input type='radio' name='ieHaModo' value='TODO'> Todo el histórico</label></div>"+
  "<div class='row g-2' id='ieHaFechas'><div class='col-6'><label class='form-label small mb-1'>Desde</label><input type='date' class='form-control form-control-sm' id='ieHaDesde'></div><div class='col-6'><label class='form-label small mb-1'>Hasta</label><input type='date' class='form-control form-control-sm' id='ieHaHasta'></div></div>"+
  "<div id='ieHaEstado' class='small mt-2'></div></div>"+
  "<div class='modal-footer py-2'><button type='button' class='btn btn-secondary btn-sm' data-bs-dismiss='modal'>Cerrar</button><button type='button' class='btn btn-success btn-sm fw-bold' id='ieHaBajar'>📥 Descargar Excel</button></div></div></div>";
  document.body.appendChild(m);
  const hoy=new Date(),iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  m.querySelector("#ieHaDesde").value=iso(new Date(hoy.getFullYear(),hoy.getMonth(),1));m.querySelector("#ieHaHasta").value=iso(hoy);
  m.querySelectorAll("input[name='ieHaModo']").forEach(r=>r.onchange=function(){m.querySelector("#ieHaFechas").style.display=m.querySelector("input[name='ieHaModo']:checked").value==="TODO"?"none":"";});
  m.querySelector("#ieHaBajar").onclick=ieHistAdminDescargar_;
 }
 const dep=String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"").toUpperCase();
 if(!m.__abierto){m.querySelector("#ieHaDep").value=dep==="CAMPANA"||dep==="ESCOBAR 2"?dep:"AMBOS";m.__abierto=true;}
 ieHistAdminEstado_("","");
 bootstrap.Modal.getOrCreateInstance(m).show();
}
function ieHistAdminEstado_(t,tipo){const e=document.getElementById("ieHaEstado");if(!e)return;e.className="small mt-2"+(t?" alert alert-"+(tipo||"light")+" border py-1 px-2 mb-0":"");e.textContent=t||"";}
function ieHistAdminDescargar_(){
 const m=document.getElementById("modalIeHistAdmin"),b=m.querySelector("#ieHaBajar");if(b.disabled)return;
 const todo=m.querySelector("input[name='ieHaModo']:checked").value==="TODO",desde=m.querySelector("#ieHaDesde").value,hasta=m.querySelector("#ieHaHasta").value,dep=m.querySelector("#ieHaDep").value;
 if(!todo&&(!desde||!hasta))return ieHistAdminEstado_("Elegí la fecha desde y hasta.","warning");
 if(!todo&&hasta<desde)return ieHistAdminEstado_("La fecha hasta es anterior a la fecha desde.","warning");
 const ctx=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;
 if(!ctx||!ctx.sessionToken)return ieHistAdminEstado_("Falta la sesión. Volvé a ingresar.","danger");
 b.disabled=true;const txt=b.textContent;b.textContent="Preparando...";
 ieHistAdminEstado_("⏳ Armando el Excel"+(todo?" de todo el histórico":"")+"... puede tardar un poco.","info");
 google.script.run.withSuccessHandler(function(r){
  b.disabled=false;b.textContent=txt;
  if(!r||r.status!=="OK"||!r.base64)return ieHistAdminEstado_((r&&r.message)||"No se pudo generar el Excel.","danger");
  try{movIeDescargarBase64_(r.base64,r.mimeType,r.nombreArchivo);ieHistAdminEstado_("✅ "+r.nombreArchivo+" · "+Number(r.filas||0).toLocaleString("es-AR")+" líneas · del "+r.desde+" al "+r.hasta,"success");}
  catch(e){ieHistAdminEstado_("No se pudo abrir el Excel: "+(e&&e.message||e),"danger");}
 }).withFailureHandler(function(e){b.disabled=false;b.textContent=txt;ieHistAdminEstado_("Error: "+(e&&e.message||e),"danger");})
 .descargarIngresosEgresosHistoricoAdminApp({ctx:ctx,deposito:dep,todo:todo,desde:desde,hasta:hasta});
}
(function(){
 const enganchar=function(){const sec=document.getElementById("sec-ingresos");if(!sec)return false;ieHistAdminBoton_();
  new MutationObserver(function(){if(sec.classList.contains("activa"))ieHistAdminBoton_();}).observe(sec,{attributes:true,attributeFilter:["class"]});return true;};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enganchar);else if(!enganchar())setTimeout(enganchar,1500);
})();

