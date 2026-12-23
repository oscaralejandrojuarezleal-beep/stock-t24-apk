
// ingresos-egresos-formulario — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
var opcionesEstructuralesLayout={naves:[],pasillos:[],posiciones:[]};

var inputSkuActivoEnFila=null;

var modalAltaInstancia=null;

var logisticaModuloInicializado_=false;

function logisticaEstructuraValida_(estructura){if(!estructura||typeof estructura!=="object"|| !Array.isArray(estructura.naves)|| !Array.isArray(estructura.pasillos)|| !Array.isArray(estructura.posiciones)){return false;}return(estructura.naves.length>0||estructura.pasillos.length>0||estructura.posiciones.length>0);}

function logisticaLeerCacheEstructural_(){try{const cache=localStorage.getItem("T24_OPCIONES_ESTRUCTURALES");if(!cache){return false;}const estructura=JSON.parse(cache);if(!logisticaEstructuraValida_(estructura)){return false;}opcionesEstructuralesLayout=estructura;return true;}catch(error){console.warn("No se pudo leer la estructura local:",error);return false;}}

async function logisticaPrecargarEstructuraDesdeLayouts_(){if(typeof leerLayoutLocalDeposito!=="function")return null;const naves={},pasillos={},posiciones={};let layoutsValidos=0;for(const dep of["CAMPANA","ESCOBAR 2"]){let layout=null;try{layout=await leerLayoutLocalDeposito(dep);}catch(e){console.warn("No se pudo leer Layout local para estructura de Ingresos "+dep+":",e);}if(!layout||typeof layout!=="object"|| !Object.keys(layout).length)continue;layoutsValidos++;Object.keys(layout).forEach(function(nave){if(!nave||nave==="_orden")return;const objNave=layout[nave];if(!objNave||typeof objNave!=="object")return;Object.keys(objNave).forEach(function(pasillo){if(!pasillo||pasillo==="_orden")return;const objPasillo=objNave[pasillo];if(!objPasillo||typeof objPasillo!=="object")return;Object.keys(objPasillo).forEach(function(posicion){if(!posicion||posicion==="_orden")return;const n=String(nave).trim(),p=String(pasillo).trim(),x=String(posicion).trim(),nu=n.toUpperCase(),pu=p.toUpperCase(),xu=x.toUpperCase();if(dep==="CAMPANA"&&nu==="X"&&pu==="X"&&xu==="X")return;if(dep==="ESCOBAR 2"&&nu==="ZONA_X"&&p==="-"&&xu==="ZONA_X_DESCARGA")return;naves[n]=true;pasillos[p]=true;posiciones[x]=true;});});});}if(layoutsValidos<2)return null;const estructura={naves:Object.keys(naves).sort(),pasillos:Object.keys(pasillos).sort(),posiciones:Object.keys(posiciones).sort()};if(!logisticaEstructuraValida_(estructura))return null;opcionesEstructuralesLayout=estructura;try{localStorage.setItem("T24_OPCIONES_ESTRUCTURALES",JSON.stringify(estructura));localStorage.setItem("T24_OPCIONES_ESTRUCTURALES_FECHA",String(Date.now()));}catch(e){console.warn("No se pudo persistir estructura local de Ingresos:",e);}return estructura;}

function logisticaActualizarEstructuraOnline_(forzar){
 logisticaLeerCacheEstructural_();
 return Promise.resolve(opcionesEstructuralesLayout);
}

function inicializarModuloLogistica_(){if(!logisticaModuloInicializado_){logisticaModuloInicializado_=true;logisticaLeerCacheEstructural_();if(!document.querySelector("#contenedorGridItems .card-item-logistica"))agregarFilaArticulo();if(typeof inicializarHistoricoIngresosEgresos==="function")inicializarHistoricoIngresosEgresos();}refrescarCombosTodasLasFilasLogistica();if(typeof movUiActualizarBotonesTipo_==="function")movUiActualizarBotonesTipo_();if(typeof movUiAplicarVistaTipo_==="function")movUiAplicarVistaTipo_();if(!logisticaEstructuraValida_(opcionesEstructuralesLayout)){if(typeof logisticaPrecargarEstructuraDesdeLayouts_==="function"){Promise.resolve(logisticaPrecargarEstructuraDesdeLayouts_()).then(function(r){if(r)refrescarCombosTodasLasFilasLogistica();else logisticaActualizarEstructuraOnline_(false);}).catch(function(){logisticaActualizarEstructuraOnline_(false);});}else{logisticaActualizarEstructuraOnline_(false);}}if(typeof logViajesIniciarMonitor_==="function")logViajesIniciarMonitor_();}

function anyKeyExceptEnter(e){if(e.keyCode===13){if(e.target.nodeName==="INPUT"&&e.target.type!=="submit"){e.preventDefault();return false;}}return true;}

function adaptarCamposLogistica(tipo){let lbl=document.getElementById('lblOrigenDestino');let input=document.getElementById('txtOrigenDestino');if(tipo==="INGRESO"){lbl.innerText="PROVEEDOR / ORIGEN";input.placeholder="Ej: Planta Zárate / Quilmes";}else{lbl.innerText="CLIENTE / DESTINO";input.placeholder="Ej: Posición Destino / Distribuidor";}}

var MOV_EGRESO_FORM_PADRE_=null,MOV_EGRESO_FORM_SIG_=null;

function movModalViewport_(m){if(m&&m.parentNode!==document.body)document.body.appendChild(m);}

function seleccionarTipoMovimientoLogistica_(tipo){tipo=String(tipo||"").toUpperCase()==="EGRESO"?"EGRESO":"INGRESO";const campo=document.getElementById("cmbTipoMov");if(!campo){return;}const tipoAnterior=campo.value;campo.value=tipo;movUiActualizarBotonesTipo_();adaptarCamposLogistica(tipo);movUiAplicarVistaTipo_();if(tipoAnterior!==tipo){movUiLimpiarCacheSugerencias_();vaciarYRecomenzarGrilla();return;}document.querySelectorAll("#contenedorGridItems .card-item-logistica").forEach(function(fila){movUiAplicarTipoFila_(fila);});}

function completarCombosEstructurales(selectElement,datos,labelTxt){if(!selectElement)return;datos=datos||[];const opciones=[`<option value="-">${labelTxt}</option>`];datos.forEach(function(item){if(item===null||item===undefined||item==="")return;opciones.push(`<option value="${item}">${item}</option>`);});selectElement.innerHTML=opciones.join("");}

function obtenerNavesMovimientoLogistica_(deposito){const dep=String(deposito||"").trim().toUpperCase();if(dep.indexOf("ESCOBAR")>=0){return["1","RACKS A","RACKS B","RACKS C","RACKS D","RACKS E","RACKS F"];}if(dep.indexOf("CAMPANA")>=0){return["1","2","3","4"];}if(opcionesEstructuralesLayout&&Array.isArray(opcionesEstructuralesLayout.naves)&&opcionesEstructuralesLayout.naves.length){return opcionesEstructuralesLayout.naves;}return["1","2","3","4"];}

function refrescarCombosTodasLasFilasLogistica(){const filas=document.querySelectorAll('#contenedorGridItems .card-item-logistica');filas.forEach(function(fila){const dep=typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"CAMPANA";const naveActual=fila.querySelector('.cmbNaveMovimientoItem')?.value||"-";const naveManualActual=fila.querySelector('.cmbNaveItem')?.value||"-";const pasilloActual=fila.querySelector('.cmbPasilloItem')?.value||"-";const posicionActual=fila.querySelector('.cmbPosicionItem')?.value||"-";completarCombosEstructurales(fila.querySelector('.cmbNaveMovimientoItem'),obtenerNavesMovimientoLogistica_(dep),'Nave');completarCombosEstructurales(fila.querySelector('.cmbNaveItem'),obtenerNavesMovimientoLogistica_(dep),'Nave');completarCombosEstructurales(fila.querySelector('.cmbPasilloItem'),opcionesEstructuralesLayout.pasillos,'Pasillo');completarCombosEstructurales(fila.querySelector('.cmbPosicionItem'),opcionesEstructuralesLayout.posiciones,'Posición');if(fila.querySelector('.cmbNaveMovimientoItem')){fila.querySelector('.cmbNaveMovimientoItem').value=naveActual;}if(fila.querySelector('.cmbNaveItem')){fila.querySelector('.cmbNaveItem').value=naveManualActual;}if(fila.querySelector('.cmbPasilloItem')){fila.querySelector('.cmbPasilloItem').value=pasilloActual;}if(fila.querySelector('.cmbPosicionItem')){fila.querySelector('.cmbPosicionItem').value=posicionActual;}});}

function controlarVisibilidadBotonesEliminar(){let totalFilas=document.querySelectorAll('#contenedorGridItems .card-item-logistica');totalFilas.forEach(fila=>{let btnCrusecita=fila.querySelector('.btnEliminarFila');if(totalFilas.length===1){btnCrusecita.classList.add('d-none');}else{btnCrusecita.classList.remove('d-none');}});}

var MOVSKU_CACHE_MEM_=null;

var MOVSKU_CACHE_TEXTO_="";

var MOVSKU_CACHE_CANTIDAD_=0;

var MOVSKU_CACHE_ESPERA_=null;

const MOV_RESPALDO_VIAJE_KEY_="T24_RESPALDO_MOVIMIENTO_ACTIVO_V1";

function normalizarNumeroMovimiento_(v){const txt=String(v===null||v===undefined?"":v).trim().replace(",",".");if(txt==="")return 0;const n=Number(txt);return isNaN(n)?0:n;}

function resetearFormularioLogistica_(){MOV_VIAJE_FORM_ACTIVO_=null;const formulario=document.getElementById("formLogistica");if(formulario)formulario.reset();["txtOrigenDestino","txtDt","txtOL","txtPatente","movFechaMovimiento"].forEach(function(id){const el=document.getElementById(id);if(el)el.value="";});const hoy=document.getElementById("movFechaHoy");if(hoy)hoy.checked=true;if(typeof alternarFechaMovimientoLogistica_==="function")alternarFechaMovimientoLogistica_();const viajeId=document.getElementById("txtViajeIdLog");if(viajeId){viajeId.value="";delete viajeId.dataset.deposito;}const chkContinua=document.getElementById("chkViajeContinuaLog");if(chkContinua){chkContinua.checked=document.getElementById("movFormularioOperacionLog")?.dataset.modoIngreso==="PRECARGA";}const resumen=document.getElementById("viajeEnCursoResumen");if(resumen){resumen.className="d-none mb-3";resumen.innerHTML="";}if(typeof logViajeBloquearCabecera_==="function"){logViajeBloquearCabecera_(false);}const contenedor=document.getElementById("contenedorGridItems");if(contenedor){contenedor.innerHTML="";}agregarFilaArticulo();movUiActualizarBotonesTipo_();adaptarCamposLogistica(document.getElementById("cmbTipoMov").value);const btn=document.getElementById("btnGuardarLog");if(btn){btn.disabled=false;btn.innerText="💾 ENVIAR REGISTRO DE MOVIMIENTO";}if(document.getElementById("movFormularioOperacionLog")?.dataset.modoIngreso==="MANUAL")movIngresoControlZonaX_();else if(typeof movManualStockAsegurarCaja_==="function")movManualStockAsegurarCaja_();}

function soloNumerosLogistica(input){input.value=String(input.value||"").replace(/\D/g,"");}

function normalizarCamposTextoLogistica_(){const camposTexto=["txtOL","txtPatente","txtOrigenDestino"];camposTexto.forEach(function(id){const el=document.getElementById(id);if(!el)return;el.type="text";el.removeAttribute("pattern");el.removeAttribute("inputmode");el.setAttribute("autocomplete","off");if(id==="txtOL"||id==="txtPatente"||id==="txtOrigenDestino"){el.value=String(el.value||"").trim().toUpperCase();}});}

function validarCabeceraLogisticaManual_(){const tipo=document.getElementById("cmbTipoMov");const origen=document.getElementById("txtOrigenDestino");const dt=document.getElementById("txtDt");const ol=document.getElementById("txtOL");const patente=document.getElementById("txtPatente");const fechaHoy=document.getElementById("movFechaHoy");const fechaMovimiento=document.getElementById("movFechaMovimiento");if(!tipo|| !String(tipo.value||"").trim()){return"Falta seleccionar tipo de movimiento.";}if(!origen|| !String(origen.value||"").trim()){return"Falta completar Origen / Destino.";}if(!dt|| !String(dt.value||"").trim()){return"Falta completar DT.";}if(!ol|| !String(ol.value||"").trim()){return"Falta completar OL.";}if(!patente|| !String(patente.value||"").trim()){return"Falta completar Patente.";}if(!fechaHoy|| !fechaMovimiento){return"No encuentro el control de fecha del movimiento.";}if(!fechaHoy.checked){const valorFecha=String(fechaMovimiento.value||"").trim();if(!valorFecha){return"Si no es hoy, tenés que escribir la fecha del movimiento.";}if(!movFechaMovimientoValida_(valorFecha)){return"La fecha del movimiento no es válida. Usá DD/MM/AA o DD/MM/AAAA.";}}return"";}

function formatearFechaManualLogistica(input){let v=String(input.value||"").replace(/\D/g,"");v=v.slice(0,8);if(v.length<=2){input.value=v;return;}if(v.length<=4){input.value=v.slice(0,2)+"/"+v.slice(2);return;}input.value=v.slice(0,2)+"/"+v.slice(2,4)+"/"+v.slice(4);}

function alternarFechaMovimientoLogistica_(){const chk=document.getElementById("movFechaHoy");const input=document.getElementById("movFechaMovimiento");if(!chk|| !input)return;if(chk.checked){input.value="";input.disabled=true;input.required=false;}else{input.disabled=false;input.required=true;input.focus();}}

function movFechaMovimientoValida_(valor){const soloNumeros=String(valor||"").replace(/\D/g,"");if(soloNumeros.length!==6&&soloNumeros.length!==8){return false;}const dia=Number(soloNumeros.slice(0,2));const mes=Number(soloNumeros.slice(2,4))-1;const anio=soloNumeros.length===6?2000+Number(soloNumeros.slice(4,6)):Number(soloNumeros.slice(4,8));const fecha=new Date(anio,mes,dia);fecha.setHours(0,0,0,0);return(fecha.getFullYear()===anio&&fecha.getMonth()===mes&&fecha.getDate()===dia);}

function movIeFechaHoyTexto_(){const hoy=new Date();return(String(hoy.getDate()).padStart(2,"0")+"/"+String(hoy.getMonth()+1).padStart(2,"0")+"/"+String(hoy.getFullYear()).slice(-2));}

var HIST_MOV_ROWS_={},HIST_MOV_LISTA_=[],HIST_MOV_GRUPOS_={};

var HIST_MOV_DT_EDITANDO_="";

var HIST_ADMIN_SOLICITUDES_=[];

function movIeDescargarBase64_(base64,mimeType,nombreArchivo){const binario=atob(base64||"");const bytes=new Uint8Array(binario.length);for(let i=0;i<binario.length;i++){bytes[i]=binario.charCodeAt(i);}const blob=new Blob([bytes],{type:mimeType||"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=nombreArchivo||"INGRESOS_EGRESOS.xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},2000);}

function escaparHtmlLogistica_(v){return String(v===null||v===undefined?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}

var MOV_RAPIDO_META_={};

var MOV_RAPIDO_VACIAS_={};

var MOV_RAPIDO_META_PROMESA_={};

var MOV_RAPIDO_META_TTL_MS_=30*60*1000;

var LOG_VIAJES_MONITOR_TIMER_=null;

var LOG_VIAJES_MONITOR_INICIADO_=false;

var LOG_VIAJES_REVISION_LOCAL_={};

var LOG_VIAJES_LISTA_LOCAL_={};

var LOG_VIAJE_ABRIENDO_ID_="",LOG_VIAJE_DETALLE_CACHE_={};

var MOV_VIAJE_FORM_ACTIVO_=null;

var T24_VIAJE_EDITOR_=null;

const T24_VIAJE_RESCATE_PREF_="T24_VIAJE_RESCATE_V1|";

var MOV_DI_MODAL_ORIGEN_PADRE_=null;

var MOV_DI_MODAL_ORIGEN_SIGUIENTE_=null;

var HIST_ADMIN_BARRERA_=null;

// ===================== MANUAL CON STOCK (T24 2026-10-21) =====================
function movManualStockModo_(){
 return String(document.getElementById('movFormularioOperacionLog')?.dataset.modoIngreso||'').toUpperCase();
}

function movManualStockActivo_(){
 const modo=movManualStockModo_();
 if(modo!=='MANUAL'&&modo!=='EGRESO_MANUAL')return false;
 return document.getElementById('movManualMueveStock')?.checked===true;
}

function movManualStockAsegurarCaja_(){
 const form=document.getElementById('movFormularioOperacionLog');
 if(!form)return;
 const modo=movManualStockModo_(),manual=modo==='MANUAL'||modo==='EGRESO_MANUAL',egreso=modo==='EGRESO_MANUAL';
 let caja=document.getElementById('movManualStockCaja');
 if(!caja&&manual){
  caja=document.createElement('div');
  caja.id='movManualStockCaja';
  caja.className='t24-stock-caja';
  caja.innerHTML='<label class="t24-stock-fila" for="movManualMueveStock"><span class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="movManualMueveStock"></span><span class="t24-stock-textos"><span class="t24-stock-titulo" id="movManualStockTitulo"></span><span class="t24-stock-nota" id="movManualStockNota"></span></span></label>';
  const ancla=document.getElementById('contenedorGridItems');
  if(ancla&&ancla.parentNode&&form.contains(ancla))ancla.parentNode.insertBefore(caja,ancla);else form.insertBefore(caja,form.firstChild);
  caja.querySelector('#movManualMueveStock').addEventListener('change',movManualStockAplicar_);
  form.addEventListener('focusin',function(ev){
   if(movManualStockModo_()!=='EGRESO_MANUAL'||!movManualStockActivo_())return;
   const fila=ev.target&&ev.target.closest?ev.target.closest('.card-item-logistica'):null;
   if(fila&&!fila.querySelector('.movEgStockCaja'))movEgresoStockPrepararFila_(fila);
  });
 }
 const activo=manual&&movManualStockActivo_();
 // La clase del formulario muestra u oculta la elección de posición (ver estilos-ingresos-egresos).
 form.classList.toggle('mov-manual-con-stock',activo);
 if(caja){
  caja.classList.toggle('d-none',!manual);
  caja.classList.toggle('t24-stock-on',activo);
  caja.classList.toggle('t24-stock-off',!activo);
 }
 const titulo=document.getElementById('movManualStockTitulo');
 if(titulo)titulo.textContent=activo?(egreso?'SÍ se descuenta stock del Layout':'SÍ se guarda el stock en la posición'):'NO se toca el stock · solo se guarda el registro';
 const nota=document.getElementById('movManualStockNota');
 if(nota)nota.textContent=!activo?(egreso?'Tocá acá si querés descontar el stock de una posición. Si no lo tocás, solo se guarda el registro del viaje (DT, productos y cantidades) y el Layout no cambia.':'Tocá acá si querés guardar el stock en una posición. Si no lo tocás, solo se guarda el registro del viaje (DT, productos y cantidades) y el Layout no cambia.'):(egreso?'Elegí en cada producto la posición de la que sale. Al guardar se descuenta del Layout.':'Elegí en cada producto la posición (sugerida o la que quieras). Al guardar se suma al Layout.');
 const guardar=document.getElementById('btnGuardarLog');
 if(guardar){
  if(manual){
   guardar.dataset.t24TextoManual='1';
   guardar.innerText=!activo?'💾 GUARDAR SOLO EL REGISTRO (sin tocar stock)':egreso?'💾 GUARDAR Y DESCONTAR STOCK':'💾 GUARDAR Y SUMAR STOCK AL LAYOUT';
  }else if(guardar.dataset.t24TextoManual==='1'){
   delete guardar.dataset.t24TextoManual;
   guardar.innerText='💾 ENVIAR REGISTRO DE MOVIMIENTO';
  }
 }
 if(!(egreso&&activo))document.querySelectorAll('.movEgStockCaja').forEach(function(c){c.classList.add('d-none');});
}

// Texto para la confirmación: deja claro si el guardado toca o no el stock.
function movManualStockTextoConfirmacion_(){
 const modo=movManualStockModo_();
 if(modo==='MANUAL')return movManualStockActivo_()?'STOCK: SE SUMA al Layout en las posiciones elegidas.':'STOCK: NO se modifica. Solo se guarda el registro.';
 if(modo==='EGRESO_MANUAL')return movManualStockActivo_()?'STOCK: SE DESCUENTA del Layout en las posiciones elegidas.':'STOCK: NO se modifica. Solo se guarda el registro.';
 if(modo==='PRECARGA')return 'STOCK: SE SUMA al Layout en las posiciones del plan.';
 return '';
}

function movManualStockAplicar_(){
 const modo=movManualStockModo_();
 const filas=document.querySelectorAll('#contenedorGridItems .card-item-logistica');
 if(modo==='MANUAL'){
  filas.forEach(function(f){delete f.dataset.movIngresoModoPreparado;movIngresoPrepararFilaModo_(f);});
  movIngresoControlZonaX_();
 }else{
  movManualStockAsegurarCaja_();
  if(modo==='EGRESO_MANUAL')filas.forEach(function(f){movEgresoStockPrepararFila_(f);});
 }
}

function movEgresoStockPrepararFila_(fila){
 if(!fila)return;
 let caja=fila.querySelector('.movEgStockCaja');
 const activo=movManualStockModo_()==='EGRESO_MANUAL'&&movManualStockActivo_();
 if(!activo){if(caja)caja.classList.add('d-none');return;}
 if(!caja){
  caja=document.createElement('div');
  caja.className='movEgStockCaja border rounded p-2 mt-2 bg-white';
  caja.innerHTML='<label class="small fw-bold">Posición con stock</label><select class="form-select form-select-sm movEgStockPos"><option value="">Ingresá el código…</option></select><div class="small text-muted movEgStockInfo"></div>';
  fila.appendChild(caja);
  const sel=caja.querySelector('.movEgStockPos');
  sel.addEventListener('focus',function(){movEgresoStockCargarOpciones_(fila);});
  sel.addEventListener('change',function(){movEgresoStockElegir_(fila);});
  const cod=fila.querySelector('.txtLogCodigoItem');
  if(cod)cod.addEventListener('change',function(){movEgresoStockCargarOpciones_(fila);});
 }
 caja.classList.remove('d-none');
 movEgresoStockCargarOpciones_(fila);
}

async function movEgresoStockCargarOpciones_(fila){
 const caja=fila&&fila.querySelector('.movEgStockCaja');
 if(!caja)return;
 const sel=caja.querySelector('.movEgStockPos'),info=caja.querySelector('.movEgStockInfo');
 const codigo=String(fila.querySelector('.txtLogCodigoItem')?.value||'').replace(/\D/g,'');
 const previo=sel.value;
 if(!codigo){sel.innerHTML='<option value="">Ingresá el código…</option>';if(info)info.textContent='';return;}
 const d=String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA').trim().toUpperCase();
 let layout=null;
 try{layout=typeof t24LayoutMemoriaDeposito_==='function'?await t24LayoutMemoriaDeposito_(d):dbLayout;}catch(e){console.warn('Egreso manual: Layout local no disponible',e);}
 const opciones=[];
 Object.keys(layout||{}).forEach(function(n){
  if(n==='_orden')return;const on=layout[n];if(!on||typeof on!=='object')return;
  Object.keys(on).forEach(function(p){
   if(p==='_orden')return;const op=on[p];if(!op||typeof op!=='object')return;
   Object.keys(op).forEach(function(u){
    if(u==='_orden'||!Array.isArray(op[u]))return;
    op[u].forEach(function(l){
     if(!l||String(l.codigo||'').trim()!==codigo)return;
     const total=Math.round(Number(l.totalBultos)||((Number(l.cantPallets)||0)*(Number(l.cantPorPallet)||0)+(Number(l.bultos)||0)));
     if(!(total>0))return;
     opciones.push({nave:n,pasillo:p,posicion:u,vencimiento:String(l.vencimiento||''),vencimientoClave:String(l.vencimientoClave||''),lote:String(l.lote||'').trim(),total:total,bloqueado:String(l.bloqueado||'').trim().toUpperCase()==='SI'});
    });
   });
  });
 });
 opciones.sort(function(a,b){const fa=a.vencimientoClave||'9999-12-31',fb=b.vencimientoClave||'9999-12-31';if(fa!==fb)return fa<fb?-1:1;return [a.nave,a.pasillo,a.posicion].join('|').localeCompare([b.nave,b.pasillo,b.posicion].join('|'),'es',{numeric:true});});
 sel.innerHTML='';
 const vacio=document.createElement('option');
 vacio.value='';
 vacio.textContent=opciones.length?'Elegí la posición ('+opciones.length+')':'Sin stock de este código en el Layout local';
 sel.appendChild(vacio);
 opciones.forEach(function(o){
  const op=document.createElement('option');
  op.value=JSON.stringify(o);
  op.textContent=[o.nave,o.pasillo,o.posicion].join(' / ')+' · Vto '+(o.vencimiento||'-')+(o.lote?' · Lote '+o.lote:'')+' · '+o.total+' bultos'+(o.bloqueado?' · BLOQUEADO':'');
  sel.appendChild(op);
 });
 if(previo&&Array.from(sel.options).some(function(o){return o.value===previo;}))sel.value=previo;
 movEgresoStockElegir_(fila);
}

function movEgresoStockSeleccion_(fila){
 const v=fila&&fila.querySelector('.movEgStockCaja:not(.d-none) .movEgStockPos')?.value;
 if(!v)return null;
 try{return JSON.parse(v);}catch(e){return null;}
}

function movEgresoStockElegir_(fila){
 const o=movEgresoStockSeleccion_(fila),info=fila.querySelector('.movEgStockInfo');
 if(!o){if(info)info.textContent='';return;}
 const vto=fila.querySelector('.txtLogVtoItem');
 if(vto&&o.vencimiento){const m=String(o.vencimiento).match(/^(\d{4})-(\d{2})-(\d{2})/);vto.value=m?m[3]+'/'+m[2]+'/'+m[1]:o.vencimiento;}
 const chkLote=fila.querySelector('.chkTieneLoteItem'),txtLote=fila.querySelector('.txtLogLoteItem');
 if(o.lote&&chkLote&&txtLote){chkLote.checked=true;txtLote.disabled=false;txtLote.value=o.lote;}
 if(info)info.textContent='Disponible en esa posición: '+o.total+' bultos'+(o.bloqueado?' · posición BLOQUEADA':'');
}

