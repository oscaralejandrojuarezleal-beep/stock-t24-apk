
// ingreso-manual-y-precarga — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function movIngresoPrepararFilaModo_(fila){
if(!fila)return;
var modoFormT24=document.getElementById("movFormularioOperacionLog")?.dataset.modoIngreso;
var manualConStockT24=modoFormT24==="MANUAL"&&typeof movManualStockActivo_==="function"&&movManualStockActivo_();
var modo=modoFormT24==="PRECARGA"||manualConStockT24?"PRECARGA":"MANUAL";
var claveModoT24=manualConStockT24?"PRECARGA_MANUAL":modo;
var ubicar=fila.querySelector(".chkUbicarLayoutNuevo");
if(!ubicar)return;
var nave=fila.querySelector(".cmbNaveMovimientoItem");
var contenedorNave=nave?nave.closest(".col-12"):null;
// La nave siempre se pide: en el ingreso manual sin stock queda asentada como dato (no toca el stock).
if(contenedorNave)contenedorNave.classList.remove("d-none");
if(modo==="PRECARGA"&&nave&&(!nave.value||nave.value==="-")){const opciones=Array.from(nave.options),eleccion=opciones.find(function(o){return o.value==="1";})||opciones.find(function(o){return o.value&&o.value!=="-";});if(eleccion)nave.value=eleccion.value;}if(fila.dataset.movIngresoModoPreparado===claveModoT24){if(modo==="PRECARGA"&&!manualConStockT24)movUiProgramarSugerencia_(fila,80);return;}
fila.dataset.movIngresoModoPreparado=claveModoT24;
if(modo==="PRECARGA"){
ubicar.checked=true;
movNuevoUiAlternarLayout_(ubicar);
var sugerido=fila.querySelector(manualConStockT24?".btnModoManualNuevo":".btnModoSugeridoNuevo");
if(sugerido)movNuevoUiElegirModoDesdeBoton_(sugerido,manualConStockT24?"MANUAL":"SUGERIDO");
}else{
ubicar.checked=false;
movNuevoUiAlternarLayout_(ubicar);
}
}

function movIngresoControlZonaX_(){
 const form=document.getElementById('movFormularioOperacionLog'),manual=form?.dataset.modoIngreso==='MANUAL';
 const chk=document.getElementById('movIngresoRegistrarZonaX'),nota=document.getElementById('movIngresoNotaZonaX'),guardar=document.getElementById('btnGuardarLog');
 if(typeof movManualStockAsegurarCaja_==='function')movManualStockAsegurarCaja_();
 if(manual){const conStockT24=typeof movManualStockActivo_==='function'&&movManualStockActivo_();if(nota){nota.className='small mt-1 text-muted';nota.textContent=conStockT24?'Ingreso manual con stock: elegí nave, pasillo y posición en cada producto. Se suma al Layout local al instante y se concilia en JSON.':'Ingreso manual: se registran únicamente los datos del viaje. No se modifica stock ni Layout.';}if(guardar)guardar.disabled=false;return;}
 const sinZonaX=chk&&chk.checked===false;
 if(nota){nota.className='small mt-1 '+(sinZonaX?'text-danger fw-bold':'text-muted');nota.textContent=sinZonaX?'La precarga requiere una ubicación física válida; no se guardará sin ella.':'La precarga modificará el Layout local y se conciliará posteriormente en JSON.';}
 if(guardar)guardar.disabled=!!sinZonaX;
}

function movAbrirIngresoManual_(){movAbrirModalIngreso_("MANUAL");}

function movAbrirPrecargaIngreso_(){movAbrirModalIngreso_("PRECARGA");}

// FALTANTE DE UN VIAJE ABIERTO (INGRESO)
// Desde "Editar viaje" se abre la Precarga de ingreso atada a ese mismo viaje (misma DT): se elige nave y estiba,
// suma stock al Layout local y las líneas se agregan al viaje. Se puede repetir las veces que haga falta.
async function movAbrirFaltanteIngresoViaje_(){
 const v=T24_VIAJE_EDITOR_;
 if(!v||!v.viajeId)return;
 const dep=String(v.deposito||logViajeDepositoActual_()).trim().toUpperCase();
 if(String(v.tipo||"").toUpperCase()!=="INGRESO"||String(v.estado||"ABIERTO").toUpperCase()!=="ABIERTO"){movT24AvisoIE_("Agregar faltante con precarga está disponible para viajes abiertos.");return;}
 const activo=String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():dep).trim().toUpperCase();
 if(dep!==activo){movT24AvisoIE_("El viaje es de "+dep+" y el depósito activo es otro. Cambiá de depósito y volvé a abrirlo.");return;}
 if(window.MOV_ENVIO_EN_CURSO_||window.MOV_HIST_TRABAJANDO_){movT24AvisoIE_("Hay una operación en curso. Esperá a que termine.");return;}
 if(window.T24_VIAJE_EDITOR_FIRMA_&&typeof t24ViajeEditorFirma_==="function"&&t24ViajeEditorFirma_()!==window.T24_VIAJE_EDITOR_FIRMA_&&!await movT24ConfirmarIE_("Tenés cambios sin guardar en este viaje.\n\nSi seguís se descartan. Para conservarlos tocá ↩ GUARDAR ABIERTO y después volvé a abrir el viaje.\n\n¿Descartar y agregar el faltante?"))return;
 const datos={deposito:dep,viajeId:String(v.viajeId),dt:String(v.dt||""),ol:String(v.ol||""),patente:String(v.patente||"").toUpperCase(),origenDestino:String(v.origenDestino||"")};
 const editor=document.getElementById("modalViajeEditorUnico");
 const abrir=async function(){
  if(String(document.getElementById("cmbTipoMov")?.value||"")!=="INGRESO"&&typeof seleccionarTipoMovimientoLogistica_==="function")seleccionarTipoMovimientoLogistica_("INGRESO");
  window.MOV_FALTANTE_INGRESO_=datos;
  await movAbrirModalIngreso_("PRECARGA");
  const modal=document.getElementById("modalIngresoPrecargaLog"),form=document.getElementById("movFormularioOperacionLog"),body=document.getElementById("movIngresoPrecargaBody");
  if(!modal||!form||!body||form.parentNode!==body||form.dataset.modoIngreso!=="PRECARGA"){movSalirFaltanteIngresoViaje_();return;}
  const idViaje=document.getElementById("txtViajeIdLog");
  if(idViaje){idViaje.value=datos.viajeId;idViaje.dataset.deposito=dep;}
  [["txtOrigenDestino",datos.origenDestino],["txtDt",datos.dt],["txtOL",datos.ol],["txtPatente",datos.patente]].forEach(function(p){const el=document.getElementById(p[0]);if(el)el.value=p[1];});
  if(typeof logViajeBloquearCabecera_==="function")logViajeBloquearCabecera_(true);
  const seguir=document.getElementById("chkViajeContinuaLog");if(seguir)seguir.checked=true;
  const titulo=modal.querySelector(".modal-title");
  if(titulo){if(titulo.dataset.textoOriginal===undefined)titulo.dataset.textoOriginal=titulo.textContent;titulo.textContent="📍 Faltante para la DT "+datos.dt;}
  if(typeof t24DTComprobarCampo_==="function")t24DTComprobarCampo_();
  if(!modal.dataset.movFaltanteIngHook){modal.dataset.movFaltanteIngHook="1";modal.addEventListener("hidden.bs.modal",function(){if(window.MOV_FALTANTE_INGRESO_)movSalirFaltanteIngresoViaje_();});}
 };
 if(editor&&editor.classList.contains("show")){
  editor.addEventListener("hidden.bs.modal",abrir,{once:true});
  T24_VIAJE_EDITOR_=null;window.T24_VIAJE_EDITOR_SOLO_EDICION_=false;
  bootstrap.Modal.getOrCreateInstance(editor).hide();
 }else abrir();
}

function movSalirFaltanteIngresoViaje_(){
 const ag=window.MOV_FALTANTE_INGRESO_;if(!ag)return;
 window.MOV_FALTANTE_INGRESO_=null;
 const idViaje=document.getElementById("txtViajeIdLog");
 if(idViaje&&String(idViaje.value||"")===ag.viajeId){idViaje.value="";delete idViaje.dataset.deposito;}
 if(typeof logViajeBloquearCabecera_==="function")logViajeBloquearCabecera_(false);
 ["txtOrigenDestino","txtDt","txtOL","txtPatente"].forEach(function(id){const el=document.getElementById(id);if(el)el.value="";});
 const titulo=document.querySelector("#modalIngresoPrecargaLog .modal-title");
 if(titulo&&titulo.dataset.textoOriginal!==undefined)titulo.textContent=titulo.dataset.textoOriginal;
 if(typeof t24DTComprobarCampo_==="function")t24DTComprobarCampo_();
 // Volver al viaje (solo si se sigue en Ingresos / Egresos).
 setTimeout(function(){
  if(String(typeof seccionActiva!=="undefined"?seccionActiva:"")!=="ingresos")return;
  if(typeof t24ViajeEditorAbrirViajeId_==="function")t24ViajeEditorAbrirViajeId_(ag.viajeId,ag.deposito);
 },350);
}

async function movAbrirModalIngreso_(modo){
if(String(document.getElementById("cmbTipoMov")?.value)!=="INGRESO")return;
var precarga=modo==="PRECARGA";
var modal=document.getElementById(precarga?"modalIngresoPrecargaLog":"modalIngresoManualLog");
var body=document.getElementById(precarga?"movIngresoPrecargaBody":"movIngresoManualBody");
var form=document.getElementById("movFormularioOperacionLog");
if(!modal|| !body|| !form)return;

if(window.MOV_ENVIO_EN_CURSO_||window.MOV_HIST_TRABAJANDO_){movT24AvisoIE_("Hay una operación en curso. Esperá a que termine.");return;}const respaldo=typeof movRespaldoLeer_==="function"?movRespaldoLeer_():null;const datosPrevios= ! !String(document.getElementById("txtViajeIdLog")?.value||"").trim()|| ! !MOV_VIAJE_FORM_ACTIVO_||["txtOrigenDestino","txtDt","txtOL","txtPatente"].some(function(id){return! !String(document.getElementById(id)?.value||"").trim();})||Array.from(document.querySelectorAll("#contenedorGridItems .card-item-logistica")).some(function(f){return[".txtLogCodigoItem",".txtLogVtoItem",".txtLogPalletsItem",".txtLogBultosItem"].some(function(c){const v=String(f.querySelector(c)?.value||"").trim();return v!==""&&v!=="0";});});if(datosPrevios&& !await movT24ConfirmarIE_("Hay datos anteriores en pantalla. ¿Limpiar solo el formulario para comenzar otro ingreso? No se borran DT, JSON ni Excel."))return;resetearFormularioLogistica_();const cabecera=modal.querySelector(".modal-header");if(cabecera&& !cabecera.querySelector(".movLimpiarIngresoT24")){const boton=document.createElement("button");boton.type="button";boton.className="btn btn-outline-light btn-sm fw-bold movLimpiarIngresoT24 ms-auto";boton.textContent="🧹 LIMPIAR FORMULARIO";boton.onclick=async function(){if(window.MOV_ENVIO_EN_CURSO_||window.MOV_HIST_TRABAJANDO_){movT24AvisoIE_("Hay una operación en curso.");return;}const p=typeof movRespaldoLeer_==="function"?movRespaldoLeer_():null;if(window.MOV_INGRESO_RESULTADO_INCIERTO_||p?.resultadoIncierto){movT24AvisoIE_("Hay un envío pendiente de verificar; no se borró nada.");return;}if(!await movT24ConfirmarIE_("¿Limpiar únicamente esta pantalla? No se borran registros guardados."))return;resetearFormularioLogistica_();document.querySelectorAll("#contenedorGridItems .card-item-logistica").forEach(movIngresoPrepararFilaModo_);movIngresoControlZonaX_();};cabecera.insertBefore(boton,cabecera.querySelector(".btn-close")||null);}
if(!MOV_EGRESO_FORM_PADRE_){
MOV_EGRESO_FORM_PADRE_=form.parentNode;
MOV_EGRESO_FORM_SIG_=form.nextSibling;
}
form.dataset.modoIngreso=modo;
var chkStockT24=document.getElementById("movManualMueveStock");if(chkStockT24)chkStockT24.checked=false;
form.classList.remove("d-none","mov-ingreso-manual","mov-ingreso-precarga");
form.classList.add(precarga?"mov-ingreso-precarga":"mov-ingreso-manual");
var continuar=document.getElementById("chkViajeContinuaLog");
if(continuar)continuar.checked=precarga;
body.appendChild(form);
movModalViewport_(modal);
if(!modal.dataset.movIngHook){
modal.dataset.movIngHook="1";
modal.addEventListener("hidden.bs.modal",movRestaurarEgresoManual_);
}
document.querySelectorAll("#contenedorGridItems .card-item-logistica").forEach(movIngresoPrepararFilaModo_);
movIngresoControlZonaX_();
bootstrap.Modal.getOrCreateInstance(modal).show();
}

function movCerrarModalIngreso_(modo){
var modal=document.getElementById(modo==="PRECARGA"?"modalIngresoPrecargaLog":"modalIngresoManualLog");
if(modal)bootstrap.Modal.getOrCreateInstance(modal).hide();
}

function movIngresoChepManual_(input){const f=input?.closest(".card-item-logistica");if(!f)return;f.dataset.chepManual="1";f.dataset.chepPrev=String(Math.max(0,Math.floor(Number(input.value)||0)));}

function movIngresoChepPallets_(input){const f=input?.closest(".card-item-logistica");if(!f||movUiEsEgreso_()||f.dataset.chepManual==="1")return;const c=f.querySelector(".chkLogChepActivo"),v=f.querySelector(".txtLogChepItem");if(c&&v&&c.checked)v.value=String(Math.max(0,Math.floor(Number(input.value)||0)));}

function movIngresoChepAlternar_(c){const f=c?.closest(".card-item-logistica"),v=f?.querySelector(".txtLogChepItem"),p=f?.querySelector(".txtLogPalletsItem");if(!v)return;if(!c.checked){f.dataset.chepPrev=v.value;v.value="0";v.disabled=true;}else{v.disabled=false;v.value=f.dataset.chepManual==="1"?String(f.dataset.chepPrev||"0"):String(Math.max(0,Math.floor(Number(p?.value)||0)));}}

function movIngresoParsearFechaVto_(valor){const limpio=String(valor||"").replace(/\D/g,"");let dia;let mes;let anio;if(limpio.length===6){dia=Number(limpio.slice(0,2));mes=Number(limpio.slice(2,4));anio=2000+Number(limpio.slice(4,6));}else if(limpio.length===8){dia=Number(limpio.slice(0,2));mes=Number(limpio.slice(2,4));anio=Number(limpio.slice(4,8));}else{return null;}const fecha=new Date(anio,mes-1,dia);fecha.setHours(0,0,0,0);if(fecha.getFullYear()!==anio||fecha.getMonth()!==mes-1||fecha.getDate()!==dia){return null;}return fecha;}

function movIngresoFormatearFecha_(fecha){if(!(fecha instanceof Date)||isNaN(fecha.getTime())){return"";}const d=String(fecha.getDate()).padStart(2,"0");const m=String(fecha.getMonth()+1).padStart(2,"0");return(d+"/"+m+"/"+fecha.getFullYear());}

async function movIngresoValidarVencimiento_(bloque,codigo,vencimientoTexto){const inputVto=bloque.querySelector(".txtLogVtoItem");const fechaVto=movIngresoParsearFechaVto_(vencimientoTexto);if(!fechaVto){movT24AvisoIE_("⚠️ FECHA DE VENCIMIENTO INVÁLIDA\n\n"+"SKU: "+codigo+"\n\nRevisá la fecha ingresada.");if(inputVto){inputVto.focus();inputVto.select();}return false;}const hoy=new Date();hoy.setHours(0,0,0,0);const base=typeof movSkuLeerBaseLocal_==="function"?movSkuLeerBaseLocal_():{};const articulo=bloque._movSkuLocal||base[codigo]||null;const vidaUtil=articulo?Number(articulo.vidaUtil)||0:0;const firma=codigo+"|"+vencimientoTexto;if(bloque.dataset.movVtoCriticoConfirmado===firma){return true;}if(fechaVto.getTime()<hoy.getTime()){const seguro=await movT24ConfirmarIE_("⚠️ ESTE PRODUCTO ESTÁ VENCIDO\n\n"+"SKU: "+codigo+"\n"+"Fecha ingresada: "+movIngresoFormatearFecha_(fechaVto)+"\n\n"+"¿ESTÁS SEGURO DE CARGAR ESTA FECHA?");if(!seguro){if(inputVto){inputVto.focus();inputVto.select();}return false;}bloque.dataset.movVtoCriticoConfirmado=firma;return true;}if(vidaUtil>0){const fechaMaxima=new Date(hoy);fechaMaxima.setDate(fechaMaxima.getDate()+vidaUtil);if(fechaVto.getTime()>fechaMaxima.getTime()){const seguro=await movT24ConfirmarIE_("⚠️ ESTA FECHA EXCEDE LA VIDA ÚTIL DEL PRODUCTO\n\n"+"SKU: "+codigo+"\n"+"Vida útil: "+vidaUtil+" días\n"+"Fecha máxima esperada: "+movIngresoFormatearFecha_(fechaMaxima)+"\n"+"Fecha ingresada: "+movIngresoFormatearFecha_(fechaVto)+"\n\n"+"¿ESTÁS SEGURO QUE ESTÁ BIEN CARGADA?");if(!seguro){if(inputVto){inputVto.focus();inputVto.select();}return false;}bloque.dataset.movVtoCriticoConfirmado=firma;}}return true;}

function movIngresoFechaIso_(fecha){if(!(fecha instanceof Date)||isNaN(fecha.getTime()))return"";return(fecha.getFullYear()+"-"+String(fecha.getMonth()+1).padStart(2,"0")+"-"+String(fecha.getDate()).padStart(2,"0"));}

function movIngresoFechaDesdeIso_(valor){const m=String(valor||"").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return null;const fecha=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));fecha.setHours(0,0,0,0);return isNaN(fecha.getTime())?null:fecha;}

function movIngresoEvaluarAlertaFrescura_(bloque,codigo,vencimientoTexto,pallets,bultos){const fechaVto=movIngresoParsearFechaVto_(vencimientoTexto);if(!fechaVto)return null;const base=typeof movSkuLeerBaseLocal_==="function"?movSkuLeerBaseLocal_():{};const articulo=bloque._movSkuLocal||base[codigo]||null;if(!articulo)return null;const vidaUtil=Number(articulo.vidaUtil)||0;const diasIP=Number(articulo.frescuraIP)||0;const diasCD=Number(articulo.frescuraCD)||0;if(vidaUtil<=0||diasIP<=0||diasCD<=0){return null;}const fechaProduccion=new Date(fechaVto);fechaProduccion.setDate(fechaProduccion.getDate()-vidaUtil);fechaProduccion.setHours(0,0,0,0);const bloqueoIP=new Date(fechaProduccion);bloqueoIP.setDate(bloqueoIP.getDate()+diasIP);bloqueoIP.setHours(0,0,0,0);const bloqueoCD=new Date(fechaProduccion);bloqueoCD.setDate(bloqueoCD.getDate()+diasCD);bloqueoCD.setHours(0,0,0,0);const hoy=new Date();hoy.setHours(0,0,0,0);const claveVto=movIngresoFechaIso_(fechaVto);const waivers=articulo.waivers&&typeof articulo.waivers==="object"?articulo.waivers:{};const fechaWaiver=movIngresoFechaDesdeIso_(waivers[claveVto]||"");const waiverVigente=fechaWaiver&&fechaWaiver.getTime()>hoy.getTime();const bloqueadoIP=hoy.getTime()>=bloqueoIP.getTime();const bloqueadoCD=hoy.getTime()>=bloqueoCD.getTime();if(!bloqueadoIP&& !bloqueadoCD){return null;}let tipoAlerta="";let mensaje="";if(fechaVto.getTime()<hoy.getTime()){tipoAlerta="VENCIDO";mensaje="ESTE PRODUCTO ESTÁ VENCIDO.";}else if(bloqueadoCD){if(waiverVigente){tipoAlerta="CD_CON_WAIVER";mensaje="ESTE VENCIMIENTO ESTÁ BLOQUEADO PARA CD, AUNQUE TIENE WAIVER.";}else{tipoAlerta="CD_SIN_WAIVER";mensaje="ESTE VENCIMIENTO ESTÁ BLOQUEADO PARA CD. LEVANTAR INCIDENTE POR FRESCURA.";}}else{tipoAlerta="IP_BLOQUEADO";mensaje="ESTE VENCIMIENTO ESTÁ BLOQUEADO PARA IP.";}return{tipoAlerta:tipoAlerta,mensaje:mensaje,codigo:String(codigo||""),descripcion:String(articulo.descripcion||""),vencimiento:movIngresoFormatearFecha_(fechaVto),pallets:Number(pallets)||0,bultos:Number(bultos)||0,bloqueoIP:movIngresoFormatearFecha_(bloqueoIP),bloqueoCD:movIngresoFormatearFecha_(bloqueoCD),fechaWaiver:fechaWaiver?movIngresoFormatearFecha_(fechaWaiver):"",waiverVigente:waiverVigente?"SI":"NO"};}

function movIngresoAgruparAlertasFrescura_(alertas){const mapa={};(alertas||[]).forEach(function(a){if(!a)return;const clave=[a.codigo,a.vencimiento,a.tipoAlerta].join("|");if(!mapa[clave]){mapa[clave]=Object.assign({},a,{pallets:0,bultos:0});}mapa[clave].pallets+=Number(a.pallets)||0;mapa[clave].bultos+=Number(a.bultos)||0;});return Object.keys(mapa).map(function(k){return mapa[k];});}

function movIngresoDetalleConfirmado_(cabecera,planes){const filas=[];(Array.isArray(planes)?planes:[]).forEach(function(plan){(Array.isArray(plan.pasos)?plan.pasos:[]).forEach(function(paso){filas.push({codigo:String(plan.codigo||''),descripcion:String(plan.descripcion||''),vencimiento:String(paso.vencimiento||plan.vencimiento||''),ubicacion:'N'+String(paso.nave||'-')+' · P'+String(paso.pasillo||'-')+' · '+String(paso.posicion||'-'),pallets:Number(paso.pallets)||0,bultos:Number(paso.bultos)||0,bloqueado:String(paso.bloqueado||'').toUpperCase()==='SI'});});});return filas;}

function movIngresoTextoConfirmado_(cabecera,planes){const c=cabecera||{},cat={},meta=typeof movRapidoMetaLocal_==='function'?movRapidoMetaLocal_(c.deposito):null;if(meta&&meta.catalogo&&Array.isArray(meta.catalogo.naves))meta.catalogo.naves.forEach(function(n){(n.pasillos||[]).forEach(function(p){(p.posiciones||[]).forEach(function(x){cat[[String(n.nave||'').toUpperCase(),String(p.pasillo||'').toUpperCase(),String(x.posicion||'').toUpperCase()].join('|')]=x;});});});const grupos=new Map();(Array.isArray(planes)?planes:[]).forEach(function(plan){const cod=String(plan.codigo||'').trim(),desc=String(plan.descripcion||'').trim(),vto=String(plan.vencimiento||'').trim();(Array.isArray(plan.pasos)?plan.pasos:[]).forEach(function(p){const nave=String(p.nave||'').trim(),pas=String(p.pasillo||'').trim(),pos=String(p.posicion||'').trim(),fecha=String(p.vencimiento||vto).trim(),rotura=pos.toUpperCase()==='PRI'||String(p.bloqueado||'').toUpperCase()==='SI'||String(p.accion||'').toUpperCase().includes('ROTURA'),metaPos=cat[[nave.toUpperCase(),pas.toUpperCase(),pos.toUpperCase()].join('|')]||{},pareja=rotura?'':String(p.pareja||(metaPos.esDoble===true?metaPos.pareja:'')||'').trim();const nombre=pareja&&pareja.toUpperCase()!==pos.toUpperCase()?[pos,pareja].sort(function(a,b){return a.localeCompare(b,'es',{numeric:true});}).join('/'):pos,grupoId=cod+'|'+fecha;let g=grupos.get(grupoId);if(!g){g={codigo:cod,descripcion:desc,vto:fecha,ubicaciones:new Map()};grupos.set(grupoId,g);}const k=[nave,pas,nombre,rotura?'ROTURA':'NORMAL'].join('|'),ant=g.ubicaciones.get(k)||{nave:nave,pasillo:pas,posicion:nombre,rotura:rotura,pallets:0,bultos:0};ant.pallets+=Number(p.pallets)||0;ant.bultos+=Number(p.bultos)||0;g.ubicaciones.set(k,ant);});});const lineas=['📥 *INGRESO REGISTRADO*','DT: '+String(c.dt||'-')+' · Patente: '+String(c.patente||'-')];grupos.forEach(function(g){lineas.push('','*'+g.codigo+(g.descripcion?' · '+g.descripcion:'')+'*','VTO: '+(g.vto||'-'));g.ubicaciones.forEach(function(p){const cant=(p.pallets?p.pallets+' pallet'+(p.pallets===1?'':'s'):'')+(p.bultos?(p.pallets?' + ':'')+p.bultos+' bulto'+(p.bultos===1?'':'s'):'');if(!cant)return;const lugar=p.rotura?'PRI (rotura)':p.posicion;lineas.push((p.rotura?'⚠️ ':'📍 ')+(p.nave?'Nave '+p.nave+' · ':'')+(p.pasillo&&p.pasillo!=='-'?'P'+p.pasillo+' · ':'')+lugar+' — '+cant);});});return lineas.join('\n');}

function movIngresoHtmlConfirmado_(cabecera,planes){const cab=cabecera||{},filas=movIngresoDetalleConfirmado_(cab,planes);const esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};const rows=filas.map(function(f){return '<tr><td>☐</td><td>'+esc(f.codigo)+'</td><td>'+esc(f.descripcion)+'</td><td>'+esc(f.vencimiento)+'</td><td>'+esc(f.ubicacion)+'</td><td>'+esc(f.pallets+' pl + '+f.bultos+' b')+'</td><td>'+esc(f.bloqueado?'ROTURA BLOQUEADA EN PRI':'APTO')+'</td></tr>';}).join('');return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ingreso registrado · '+esc(cab.dt)+'</title><style>body{font:13px Arial;padding:20px;color:#111}h1{font-size:23px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #444;padding:7px;text-align:left}th{background:#eee}@media print{body{padding:0}}</style></head><body><h1>INGRESO REGISTRADO · '+esc(cab.estadoViaje==='ABIERTO'?'VIAJE ABIERTO':'VIAJE CERRADO')+'</h1><p>DT '+esc(cab.dt)+' · Patente '+esc(cab.patente)+' · OL '+esc(cab.ol)+' · Viaje '+esc(cab.viajeId)+'</p><table><thead><tr><th>OK</th><th>SKU</th><th>Descripción</th><th>VTO</th><th>Ubicación</th><th>Cantidad</th><th>Estado</th></tr></thead><tbody>'+rows+'</tbody></table></body></html>';}
// ===== Ingreso: varios vencimientos dentro del mismo código =====
// "＋ OTRO VENCIMIENTO" agrega una sub-línea con el mismo código (bloqueado) debajo del producto.
// Cada sub-línea se guarda como una línea más del viaje: ubicación, rotura, alertas y Excel siguen igual que antes.
function movIngresoOtroVtoEstilo_(){if(document.getElementById("movIngresoOtroVtoCss"))return;const st=document.createElement("style");st.id="movIngresoOtroVtoCss";st.textContent=".card-item-logistica.t24-otro-vto{margin-left:22px;border-left:5px solid #0d6efd!important;background:#f5f9ff!important}.card-item-logistica.t24-otro-vto .txtLogCodigoItem{background:#e9ecef!important}.t24-otro-vto-titulo{display:inline-block;font-size:.75rem;font-weight:700;color:#0a58ca;background:#e7f1ff;border:1px solid #9ec5fe;border-radius:6px;padding:2px 8px;margin-bottom:6px}@media(max-width:575.98px){.card-item-logistica.t24-otro-vto{margin-left:10px}}";document.head.appendChild(st);}

function movIngresoOtroVtoAsegurar_(){
 const caja=document.getElementById("contenedorGridItems");if(!caja)return;
 movIngresoOtroVtoEstilo_();
 const egreso=typeof movUiEsEgreso_==="function"?movUiEsEgreso_():String(document.getElementById("cmbTipoMov")?.value||"").toUpperCase()==="EGRESO";
 caja.querySelectorAll(".card-item-logistica").forEach(function(f){
  let zona=f.querySelector(".movOtroVtoZona");
  if(!zona){
   const cod=f.querySelector(".txtLogCodigoItem"),fila=cod?cod.closest(".row"):null;if(!fila)return;
   zona=document.createElement("div");zona.className="col-12 movOtroVtoZona";
   zona.innerHTML='<button type="button" class="btn btn-outline-primary btn-sm fw-bold movOtroVtoBtn">＋ OTRO VENCIMIENTO DE ESTE CÓDIGO</button>';
   fila.appendChild(zona);
   zona.querySelector("button").addEventListener("click",function(){movIngresoOtroVtoAgregar_(f);});
   if(cod&&!cod.dataset.movOtroVtoHook){cod.dataset.movOtroVtoHook="1";cod.addEventListener("input",function(){movIngresoOtroVtoSincronizar_(f);});}
  }
  zona.classList.toggle("d-none",egreso||f.classList.contains("t24-otro-vto"));
 });
}

function movIngresoOtroVtoGrupo_(f){if(!f.dataset.movVtoGrupo)f.dataset.movVtoGrupo="G"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);return f.dataset.movVtoGrupo;}

function movIngresoOtroVtoHijas_(f){const g=f.dataset.movVtoGrupo;if(!g)return[];return Array.from(document.querySelectorAll('#contenedorGridItems .card-item-logistica.t24-otro-vto')).filter(function(x){return x.dataset.movVtoPadre===g;});}

function movIngresoOtroVtoAgregar_(padre){
 if(!padre||!document.contains(padre))return;
 const codigo=String(padre.querySelector(".txtLogCodigoItem")?.value||"").replace(/\D/g,"");
 if(!codigo){if(typeof movT24AvisoIE_==="function")movT24AvisoIE_("Primero cargá el código del producto.");padre.querySelector(".txtLogCodigoItem")?.focus();return;}
 const grupo=movIngresoOtroVtoGrupo_(padre),caja=document.getElementById("contenedorGridItems");
 agregarFilaArticulo();
 const todas=caja.querySelectorAll(".card-item-logistica"),nueva=todas[todas.length-1];
 if(!nueva||nueva===padre)return;
 const envoltura=f=>f.parentElement&&f.parentElement!==caja?f.parentElement:f;
 const hijas=movIngresoOtroVtoHijas_(padre),ultima=hijas.length?hijas[hijas.length-1]:padre;
 envoltura(ultima).after(envoltura(nueva));
 nueva.classList.add("t24-otro-vto");nueva.dataset.movVtoPadre=grupo;
 const titulo=document.createElement("div");titulo.className="t24-otro-vto-titulo";titulo.textContent="MISMO CÓDIGO "+codigo+" · OTRO VENCIMIENTO";
 nueva.insertBefore(titulo,nueva.querySelector(".row")||nueva.firstChild);
 const cod=nueva.querySelector(".txtLogCodigoItem");
 if(padre._movSkuProvisional)nueva._movSkuProvisional=Object.assign({},padre._movSkuProvisional);
 if(cod){cod.value=codigo;cod.readOnly=true;cod.dispatchEvent(new Event("input",{bubbles:true}));}
 const naveP=padre.querySelector(".cmbNaveMovimientoItem"),naveN=nueva.querySelector(".cmbNaveMovimientoItem");
 if(naveP&&naveN&&naveP.value&&Array.from(naveN.options).some(function(o){return o.value===naveP.value;})){naveN.value=naveP.value;naveN.dispatchEvent(new Event("change",{bubbles:true}));}
 movIngresoOtroVtoAsegurar_();
 const vto=nueva.querySelector(".txtLogVtoItem");if(vto)setTimeout(function(){vto.focus();},60);
}

function movIngresoOtroVtoSincronizar_(padre){
 const codigo=String(padre.querySelector(".txtLogCodigoItem")?.value||"").replace(/\D/g,"");
 movIngresoOtroVtoHijas_(padre).forEach(function(h){
  const c=h.querySelector(".txtLogCodigoItem");if(c&&c.value!==codigo){h._movSkuProvisional=padre._movSkuProvisional?Object.assign({},padre._movSkuProvisional):null;c.value=codigo;c.dispatchEvent(new Event("input",{bubbles:true}));}
  const t=h.querySelector(".t24-otro-vto-titulo");if(t)t.textContent="MISMO CÓDIGO "+(codigo||"-")+" · OTRO VENCIMIENTO";
 });
}

(function(){
 let pendiente=false;
 const agendar=function(){if(pendiente)return;pendiente=true;requestAnimationFrame(function(){pendiente=false;try{movIngresoOtroVtoAsegurar_();}catch(e){console.warn("Otro vencimiento:",e);}});};
 const iniciar=function(n){const caja=document.getElementById("contenedorGridItems");if(!caja){if((n||0)<60)setTimeout(function(){iniciar((n||0)+1);},500);return;}new MutationObserver(agendar).observe(caja,{childList:true});agendar();};
 document.addEventListener("click",function(e){if(e.target&&e.target.closest&&e.target.closest("#btnTipoIngresoLog,#btnTipoEgresoLog,[onclick*='movAbrir']"))setTimeout(agendar,50);},true);
 document.addEventListener("shown.bs.modal",agendar);
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){iniciar(0);});else iniciar(0);
})();

