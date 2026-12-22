
// egreso-manual-y-precargar-despacho — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function movAbrirEgresoManual_(){
var form=document.getElementById("movFormularioOperacionLog"),body=document.getElementById("movEgresoManualBody"),modal=document.getElementById("modalEgresoManualLog");
if(!form|| !body|| !modal)return;
MOV_EGRESO_FORM_PADRE_=form.parentNode;MOV_EGRESO_FORM_SIG_=form.nextSibling;
form.dataset.modoIngreso="EGRESO_MANUAL";
var chkStockEgT24=document.getElementById("movManualMueveStock");if(chkStockEgT24)chkStockEgT24.checked=false;
if(typeof movManualStockAsegurarCaja_==="function")movManualStockAsegurarCaja_();
form.classList.remove("d-none","mov-ingreso-manual","mov-ingreso-precarga");
var guardar=document.getElementById("btnGuardarLog");if(guardar)guardar.disabled=false;
movModalViewport_(modal);
if(!modal.dataset.movEgHook){modal.dataset.movEgHook="1";modal.addEventListener("hidden.bs.modal",movRestaurarEgresoManual_);}
body.appendChild(form);
bootstrap.Modal.getOrCreateInstance(modal).show();
}

function movCerrarEgresoManual_(){
var modal=document.getElementById("modalEgresoManualLog");
if(modal)bootstrap.Modal.getOrCreateInstance(modal).hide();
}

function movRestaurarEgresoManual_(){
var form=document.getElementById("movFormularioOperacionLog");
if(!form|| !MOV_EGRESO_FORM_PADRE_)return;
if(MOV_EGRESO_FORM_SIG_&&MOV_EGRESO_FORM_SIG_.parentNode===MOV_EGRESO_FORM_PADRE_)
MOV_EGRESO_FORM_PADRE_.insertBefore(form,MOV_EGRESO_FORM_SIG_);
else MOV_EGRESO_FORM_PADRE_.appendChild(form);
MOV_EGRESO_FORM_PADRE_=null;MOV_EGRESO_FORM_SIG_=null;
form.classList.remove("mov-ingreso-manual","mov-ingreso-precarga");
form.dataset.modoIngreso="";
if(typeof movManualStockAsegurarCaja_==="function")movManualStockAsegurarCaja_();
var guardar=document.getElementById("btnGuardarLog");if(guardar)guardar.disabled=false;
movUiAplicarVistaTipo_();
}

function movAbrirSugerirDespacho_(){const tipo=String(document.getElementById("cmbTipoMov")?.value||"").trim().toUpperCase();if(tipo!=="EGRESO"){movT24AvisoIE_("Sugerir despacho está disponible solamente para EGRESO.");return;}if(typeof DI_GUARDANDO!=="undefined"&&DI_GUARDANDO){movT24AvisoIE_("Hay un despacho guardándose. Esperá a que termine.");return;}const modulo=document.getElementById("despachoIngresoModulo");const cuerpo=document.getElementById("movSugerirDespachoBody");const modalEl=document.getElementById("modalSugerirDespachoLog");if(!modulo|| !cuerpo|| !modalEl){movT24AvisoIE_("No se pudo abrir el menú Despacho.");return;}MOV_DI_MODAL_ORIGEN_PADRE_=modulo.parentNode;MOV_DI_MODAL_ORIGEN_SIGUIENTE_=modulo.nextSibling;movModalViewport_(modalEl);cuerpo.appendChild(modulo);window.MOV_DI_MODAL_EGRESO_ACTIVO_=true;if(!modalEl.dataset.movDiHook){modalEl.dataset.movDiHook="1";modalEl.addEventListener("hidden.bs.modal",movRestaurarDespachoModulo_);}bootstrap.Modal.getOrCreateInstance(modalEl).show();if(typeof despachoIngresoInicializar==="function"){despachoIngresoInicializar();}}

async function movCerrarSugerirDespacho_(forzado){if(!forzado&&typeof diHayCambios_==="function"&&diHayCambios_()&& !await movT24ConfirmarIE_(window.DI_AGREGAR_VIAJE_?"Hay un faltante preparado sin guardar.\n\n¿Cerrar sin agregarlo al viaje?":"Hay una preparación de despacho sin guardar.\n\n"+"¿Cerrar igualmente y volver al EGRESO?")){return;}const modalEl=document.getElementById("modalSugerirDespachoLog");if(!modalEl){movRestaurarDespachoModulo_();return;}bootstrap.Modal.getOrCreateInstance(modalEl).hide();}

function movRestaurarDespachoModulo_(){const modulo=document.getElementById("despachoIngresoModulo");if(modulo&&MOV_DI_MODAL_ORIGEN_PADRE_){if(MOV_DI_MODAL_ORIGEN_SIGUIENTE_&&MOV_DI_MODAL_ORIGEN_SIGUIENTE_.parentNode===MOV_DI_MODAL_ORIGEN_PADRE_){MOV_DI_MODAL_ORIGEN_PADRE_.insertBefore(modulo,MOV_DI_MODAL_ORIGEN_SIGUIENTE_);}else{MOV_DI_MODAL_ORIGEN_PADRE_.appendChild(modulo);}}MOV_DI_MODAL_ORIGEN_PADRE_=null;MOV_DI_MODAL_ORIGEN_SIGUIENTE_=null;window.MOV_DI_MODAL_EGRESO_ACTIVO_=false;if(window.DI_AGREGAR_VIAJE_)movSalirFaltanteViaje_();}
// FALTANTE DE UN VIAJE ABIERTO (EGRESO)
// Desde "Editar viaje" se abre el menú Despacho para buscar de qué posición sacar lo que falta cargar.
// Lo que se prepara se suma a ese mismo viaje (misma DT): descuenta el Layout local y el stock como un despacho
// y permite mandar por WhatsApp o imprimir las posiciones. Al terminar (o cancelar) se vuelve al viaje.
async function movAbrirFaltanteViaje_(){
 const v=T24_VIAJE_EDITOR_;
 if(!v||!v.viajeId)return;
 if(String(v.tipo||"").toUpperCase()==="INGRESO"&&typeof movAbrirFaltanteIngresoViaje_==="function")return movAbrirFaltanteIngresoViaje_();
 const dep=String(v.deposito||logViajeDepositoActual_()).trim().toUpperCase();
 if(String(v.tipo||"").toUpperCase()!=="EGRESO"||String(v.estado||"ABIERTO").toUpperCase()!=="ABIERTO"){movT24AvisoIE_("Agregar faltante con precarga está disponible para viajes de EGRESO abiertos.");return;}
 if(dep!==String(diDeposito_()||"").trim().toUpperCase()){movT24AvisoIE_("El viaje es de "+dep+" y el depósito activo es otro. Cambiá de depósito y volvé a abrirlo.");return;}
 if(typeof DI_GUARDANDO!=="undefined"&&DI_GUARDANDO){movT24AvisoIE_("Hay un despacho guardándose. Esperá a que termine.");return;}
 if(window.T24_VIAJE_EDITOR_FIRMA_&&t24ViajeEditorFirma_()!==window.T24_VIAJE_EDITOR_FIRMA_&&!await movT24ConfirmarIE_("Tenés cambios sin guardar en este viaje.\n\nSi seguís se descartan. Para conservarlos tocá ↩ GUARDAR ABIERTO y después volvé a abrir el viaje.\n\n¿Descartar y agregar el faltante?"))return;
 if(typeof diHayCambios_==="function"&&diHayCambios_()&&!await movT24ConfirmarIE_("Hay una preparación sin guardar en el menú Despachos.\n\nSi seguís se descarta.\n\n¿Continuar?"))return;
 const modulo=document.getElementById("despachoIngresoModulo"),cuerpo=document.getElementById("movSugerirDespachoBody"),modalEl=document.getElementById("modalSugerirDespachoLog"),editor=document.getElementById("modalViajeEditorUnico");
 if(!modulo||!cuerpo||!modalEl){movT24AvisoIE_("No se pudo abrir el menú Despacho.");return;}
 const valor=id=>String(document.getElementById(id)?.value||"");
 window.DI_AGREGAR_VIAJE_={deposito:dep,viajeId:String(v.viajeId),dt:String(v.dt||""),patente:String(v.patente||"").toUpperCase(),ol:String(v.ol||""),origenDestino:String(v.origenDestino||""),
  previo:{diPlanDestino:valor("diPlanDestino"),diPlanDt:valor("diPlanDt"),diPlanOl:valor("diPlanOl"),diPlanPatente:valor("diPlanPatente")}};
 const abrir=function(){
  const ag=window.DI_AGREGAR_VIAJE_;if(!ag)return;
  if(modulo.parentNode!==cuerpo){MOV_DI_MODAL_ORIGEN_PADRE_=modulo.parentNode;MOV_DI_MODAL_ORIGEN_SIGUIENTE_=modulo.nextSibling;}
  movModalViewport_(modalEl);cuerpo.appendChild(modulo);window.MOV_DI_MODAL_EGRESO_ACTIVO_=true;
  if(!modalEl.dataset.movDiHook){modalEl.dataset.movDiHook="1";modalEl.addEventListener("hidden.bs.modal",movRestaurarDespachoModulo_);}
  const titulo=modalEl.querySelector(".modal-title"),sub=titulo&&titulo.parentNode.querySelector(".small");
  if(titulo){if(titulo.dataset.textoOriginal===undefined)titulo.dataset.textoOriginal=titulo.textContent;titulo.textContent="📍 Faltante para la DT "+ag.dt;}
  if(sub){if(sub.dataset.textoOriginal===undefined)sub.dataset.textoOriginal=sub.textContent;sub.textContent="Buscá el código: la app te dice de qué posición sacar. Lo que guardes se suma a este viaje ("+ag.patente+").";}
  [["diPlanDestino",ag.origenDestino],["diPlanDt",ag.dt],["diPlanOl",ag.ol],["diPlanPatente",ag.patente]].forEach(function(p){const el=document.getElementById(p[0]);if(el){el.value=p[1];el.readOnly=true;el.classList.add("bg-light");}});
  const aviso=document.getElementById("diAvisoDT");if(aviso){aviso.replaceChildren();aviso.style.color="#0f5e41";aviso.textContent="➕ Se suma al viaje abierto de la DT "+ag.dt+".";}
  DI_ITEMS={};DI_SECUENCIA=0;
  const cont=document.getElementById("diContenedorItems");if(cont)cont.replaceChildren();
  const estado=document.getElementById("diEstadoGeneral");if(estado)estado.classList.add("d-none");
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
  if(typeof despachoIngresoInicializar==="function")despachoIngresoInicializar();
 };
 if(editor&&editor.classList.contains("show")){
  editor.addEventListener("hidden.bs.modal",abrir,{once:true});
  T24_VIAJE_EDITOR_=null;window.T24_VIAJE_EDITOR_SOLO_EDICION_=false;
  bootstrap.Modal.getOrCreateInstance(editor).hide();
 }else abrir();
}

function movSalirFaltanteViaje_(){
 const ag=window.DI_AGREGAR_VIAJE_;if(!ag)return;
 window.DI_AGREGAR_VIAJE_=null;
 const modalEl=document.getElementById("modalSugerirDespachoLog"),titulo=modalEl&&modalEl.querySelector(".modal-title"),sub=titulo&&titulo.parentNode.querySelector(".small");
 if(titulo&&titulo.dataset.textoOriginal!==undefined)titulo.textContent=titulo.dataset.textoOriginal;
 if(sub&&sub.dataset.textoOriginal!==undefined)sub.textContent=sub.dataset.textoOriginal;
 const previo=ag.previo||{};
 ["diPlanDestino","diPlanDt","diPlanOl","diPlanPatente"].forEach(function(id){const el=document.getElementById(id);if(el){el.readOnly=false;el.classList.remove("bg-light");el.value=previo[id]||"";}});
 const aviso=document.getElementById("diAvisoDT");if(aviso){aviso.replaceChildren();aviso.style.color="";}
 // Lo preparado para el faltante no queda en el menú Despachos.
 DI_ITEMS={};DI_SECUENCIA=0;
 const cont=document.getElementById("diContenedorItems");if(cont)cont.replaceChildren();
 const estado=document.getElementById("diEstadoGeneral");if(estado)estado.classList.add("d-none");
 if(typeof diActualizarBotones_==="function")diActualizarBotones_();
 // Volver al viaje (solo si se sigue en Ingresos / Egresos).
 setTimeout(function(){
  if(String(typeof seccionActiva!=="undefined"?seccionActiva:"")!=="ingresos")return;
  if(typeof t24ViajeEditorAbrirViajeId_==="function")t24ViajeEditorAbrirViajeId_(ag.viajeId,ag.deposito);
 },350);
}

