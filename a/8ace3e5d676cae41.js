
// ingreso-ubicacion-sugerida-o-elegida — funciones de ingresos-egresos (origen: Camiones_Form).
// 2026-10-26: las sugerencias se calculan solo en local (layout + catálogo del dispositivo); no se consulta al servidor.
function movNuevoUiFila_(elemento){return elemento?elemento.closest(".card-item-logistica"):null;}

function movNuevoUiNumero_(valor){const numero=Number(String(valor===null||valor===undefined?"":valor).trim().replace(",","."));return isNaN(numero)?0:numero;}

function movNuevoUiTotalPedido_(fila){
const bpp=Number(fila&&fila._movNuevoDatos?fila._movNuevoDatos.bpp:0)||0;
const pallets=movNuevoUiNumero_(fila.querySelector(".txtLogPalletsItem")?.value);
const rot=fila.querySelector(".t24v3-rot-check")?.checked
?movNuevoUiNumero_(fila.querySelector(".t24v3-rot-plt")?.value):0;
const bultos=movNuevoUiNumero_(fila.querySelector(".txtLogBultosItem")?.value);
return Math.round(Math.max(0,pallets-rot)*bpp+bultos);
}

function movNuevoUiCantidadTexto_(total,bpp){total=Math.max(0,Math.round(Number(total)||0));bpp=Number(bpp)||0;if(bpp<=0){return total+" bultos";}const pallets=Math.floor(total/bpp);const bultos=total%bpp;return(pallets+" pallets"+(bultos?" + "+bultos+" bultos":""));}

function movNuevoUiAlternarLayout_(checkbox){const fila=movNuevoUiFila_(checkbox);if(!fila){return;}const controles=fila.querySelector(".controlesLayoutNuevo");const textoZonaX=fila.querySelector(".textoZonaXNuevo");if(checkbox.checked){controles?.classList.remove("d-none");textoZonaX?.classList.add("d-none");movUiProgramarSugerencia_(fila,30);}else{controles?.classList.add("d-none");textoZonaX?.classList.remove("d-none");fila._movNuevoModo="";movNuevoUiMarcarModo_(fila,"");}movNuevoUiActualizarResumen_(fila);}

function movNuevoUiElegirModoDesdeBoton_(boton,modo){const fila=movNuevoUiFila_(boton);if(!fila){return;}modo=String(modo||"").toUpperCase();fila._movNuevoModo=modo;movNuevoUiMarcarModo_(fila,modo);if(modo==="SUGERIDO"){movUiProgramarSugerencia_(fila,30);}if(modo==="MANUAL"){movRapidoPrepararManualFila_(fila);if(!fila.querySelector(".filaManualNueva")){movNuevoUiAgregarFilaManual_(fila);}}movNuevoUiActualizarResumen_(fila);}

function movNuevoUiMarcarModo_(fila,modo){const botonSugerido=fila.querySelector(".btnModoSugeridoNuevo");const botonManual=fila.querySelector(".btnModoManualNuevo");const zonaSugerida=fila.querySelector(".zonaSugerenciaNueva");const zonaManual=fila.querySelector(".zonaManualNueva");botonSugerido?.classList.toggle("btn-success",modo==="SUGERIDO");botonSugerido?.classList.toggle("btn-outline-success",modo!=="SUGERIDO");botonManual?.classList.toggle("btn-primary",modo==="MANUAL");botonManual?.classList.toggle("btn-outline-primary",modo!=="MANUAL");zonaSugerida?.classList.toggle("d-none",modo!=="SUGERIDO");zonaManual?.classList.toggle("d-none",modo!=="MANUAL");}

function movNuevoUiCargarPasosRecomendados_(fila){const pasos=(fila._movNuevoPlanRecomendado||[]).map(function(paso){return Object.assign({},paso);});movNuevoUiRenderEditorPasos_(fila,pasos);}

function movNuevoUiRenderEditorPasos_(fila,pasos){const contenedor=fila.querySelector(".editorPasosSugeridosNuevo");if(!contenedor){return;}const bpp=Number(fila._movNuevoDatos?fila._movNuevoDatos.bpp:0)||0;if(!Array.isArray(pasos)||!pasos.length){contenedor.innerHTML='<div class="small text-muted">'+"No seleccionaste ninguna ubicación."+"</div>";movNuevoUiActualizarResumen_(fila);return;}let html='<div class="small fw-bold mb-1">'+"Distribución elegida"+"</div>";pasos.forEach(function(paso,indice){const total=Number(paso.total)||0;const pallets=bpp>0?Math.floor(total/bpp):0;const bultos=bpp>0?total%bpp:total;html+='<div class="movNuevoPasoSugerido border rounded p-2 mb-2 bg-white" '+'data-accion="'+escaparHtmlLogistica_(paso.accion||"GUARDAR")+'" '+'data-nave="'+escaparHtmlLogistica_(paso.nave||"")+'" '+'data-pasillo="'+escaparHtmlLogistica_(paso.pasillo||"")+'" '+'data-posicion="'+escaparHtmlLogistica_(paso.posicion||"")+'" '+'data-clave="'+escaparHtmlLogistica_(paso.clave||"")+'" '+'data-estiba-id="'+escaparHtmlLogistica_(paso.estibaId||"")+'" '+'data-tipo-unidad="'+escaparHtmlLogistica_(paso.tipoUnidad||"")+'" '+'data-lado="'+escaparHtmlLogistica_(paso.lado||"")+'" '+'data-pareja="'+escaparHtmlLogistica_(paso.pareja||"")+'" '+'data-nivel="'+escaparHtmlLogistica_(paso.nivel||"")+'">'+'<div class="small fw-bold mb-1">'+"N"+escaparHtmlLogistica_(paso.nave)+" · P"+escaparHtmlLogistica_(paso.pasillo)+" · "+escaparHtmlLogistica_(paso.posicion)+"</div>"+'<div class="row g-2">'+'<div class="col-6">'+'<label class="small text-muted">Pallets</label>'+'<input type="number" min="0" step="1" '+'class="form-control form-control-sm txtPalletsPasoNuevo" '+'value="'+pallets+'">'+"</div>"+'<div class="col-6">'+'<label class="small text-muted">Bultos</label>'+'<input type="number" min="0" step="1" '+'class="form-control form-control-sm txtBultosPasoNuevo" '+'value="'+bultos+'">'+"</div>"+"</div>"+"</div>";});contenedor.innerHTML=html;contenedor.querySelectorAll("input").forEach(function(input){input.addEventListener("input",function(){movNuevoUiActualizarResumen_(fila);});});movNuevoUiActualizarResumen_(fila);}

function movNuevoUiAgregarManualDesdeBoton_(boton){const fila=movNuevoUiFila_(boton);movNuevoUiAgregarFilaManual_(fila);}

function movNuevoUiAgregarFilaManual_(fila){if(!fila){return;}let datos=fila._movNuevoDatos;let catalogo=datos&&datos.catalogo;if(!catalogo||!Array.isArray(catalogo.naves)){movRapidoPrepararManualFila_(fila);datos=fila._movNuevoDatos;catalogo=datos&&datos.catalogo;}if(!catalogo||!Array.isArray(catalogo.naves)){Promise.resolve(movRapidoPrecargarIngreso_(false)).then(function(){if(document.contains(fila)&&fila._movNuevoModo==="MANUAL"&&movRapidoPrepararManualFila_(fila)&&!fila.querySelector(".filaManualNueva")){movNuevoUiAgregarFilaManual_(fila);}});return;}const contenedor=fila.querySelector(".filasUbicacionManualNueva");if(!contenedor){return;}const bloque=document.createElement("div");bloque.className="filaManualNueva border rounded p-2 mb-2 bg-white";bloque.innerHTML='<div class="d-flex justify-content-between align-items-center mb-2">'+'<span class="small fw-bold">Ubicación manual</span>'+'<button type="button" class="btn btn-outline-danger btn-sm btnEliminarManualNuevo">'+"×"+"</button>"+"</div>"+'<div class="row g-2">'+'<div class="col-4">'+'<label class="small text-muted">Nave</label>'+'<select class="form-select form-select-sm cmbNaveManualNueva"></select>'+"</div>"+'<div class="col-4">'+'<label class="small text-muted">Pasillo</label>'+'<select class="form-select form-select-sm cmbPasilloManualNueva"></select>'+"</div>"+'<div class="col-4">'+'<label class="small text-muted">Posición</label>'+'<select class="form-select form-select-sm cmbPosicionManualNueva"></select>'+"</div>"+'<div class="col-6">'+'<label class="small text-muted">Pallets</label>'+'<input type="number" min="0" step="1" placeholder="0" '+'class="form-control form-control-sm txtPalletsManualNueva">'+"</div>"+'<div class="col-6">'+'<label class="small text-muted">Bultos</label>'+'<input type="number" min="0" step="1" placeholder="0" '+'class="form-control form-control-sm txtBultosManualNueva">'+"</div>"+"</div>";contenedor.appendChild(bloque);const selectNave=bloque.querySelector(".cmbNaveManualNueva");catalogo.naves.forEach(function(item){const opcion=document.createElement("option");opcion.value=item.nave;opcion.textContent=item.nave;selectNave.appendChild(opcion);});if(catalogo.navePredeterminada){selectNave.value=catalogo.navePredeterminada;}selectNave.addEventListener("change",function(){movNuevoUiCargarPasillosManual_(fila,bloque);});bloque.querySelector(".cmbPasilloManualNueva").addEventListener("change",function(){movNuevoUiCargarPosicionesManual_(fila,bloque);});bloque.querySelectorAll("input").forEach(function(input){input.addEventListener("input",function(){movNuevoUiActualizarResumen_(fila);});});bloque.querySelectorAll("select").forEach(function(s){s.addEventListener("change",function(){movNuevoUiActualizarResumen_(fila);});});bloque.querySelector(".btnEliminarManualNuevo").addEventListener("click",function(){bloque.remove();movNuevoUiActualizarResumen_(fila);});movNuevoUiCargarPasillosManual_(fila,bloque);movNuevoUiActualizarResumen_(fila);}

function movNuevoUiBuscarNaveCatalogo_(fila,nave){const catalogo=fila._movNuevoDatos&&fila._movNuevoDatos.catalogo;if(!catalogo||!Array.isArray(catalogo.naves)){return null;}return catalogo.naves.find(function(item){return String(item.nave)===String(nave);})||null;}

function movNuevoUiCargarPasillosManual_(fila,bloque){const nave=bloque.querySelector(".cmbNaveManualNueva")?.value;const naveDatos=movNuevoUiBuscarNaveCatalogo_(fila,nave);const select=bloque.querySelector(".cmbPasilloManualNueva");select.innerHTML="";(naveDatos&&naveDatos.pasillos?naveDatos.pasillos:[]).forEach(function(item){const opcion=document.createElement("option");opcion.value=item.pasillo;opcion.textContent=item.pasillo;select.appendChild(opcion);});movNuevoUiCargarPosicionesManual_(fila,bloque);}

function movNuevoUiCargarPosicionesManual_(fila,bloque){const nave=bloque.querySelector(".cmbNaveManualNueva")?.value;const pasillo=bloque.querySelector(".cmbPasilloManualNueva")?.value;const naveDatos=movNuevoUiBuscarNaveCatalogo_(fila,nave);const pasilloDatos=naveDatos&&naveDatos.pasillos?naveDatos.pasillos.find(function(item){return String(item.pasillo)===String(pasillo);}):null;const select=bloque.querySelector(".cmbPosicionManualNueva");select.innerHTML="";(pasilloDatos&&pasilloDatos.posiciones?pasilloDatos.posiciones:[]).forEach(function(item){const opcion=document.createElement("option");opcion.value=item.posicion;opcion.textContent=item.posicion;opcion.dataset.clave=item.clave||"";select.appendChild(opcion);});}

function movNuevoUiTotalDistribuido_(fila){const bpp=Number(fila._movNuevoDatos?fila._movNuevoDatos.bpp:0)||0;let total=0;if(fila._movNuevoModo==="SUGERIDO"){fila.querySelectorAll(".movNuevoPasoSugerido").forEach(function(paso){total+=Math.round(movNuevoUiNumero_(paso.querySelector(".txtPalletsPasoNuevo")?.value)*bpp+movNuevoUiNumero_(paso.querySelector(".txtBultosPasoNuevo")?.value));});}if(fila._movNuevoModo==="MANUAL"){fila.querySelectorAll(".filaManualNueva").forEach(function(paso){total+=Math.round(movNuevoUiNumero_(paso.querySelector(".txtPalletsManualNueva")?.value)*bpp+movNuevoUiNumero_(paso.querySelector(".txtBultosManualNueva")?.value));});}return total;}

function movNuevoUiActualizarResumen_(fila){clearTimeout(window._movEstT);window._movEstT=setTimeout(function(){try{movEstibaAvisos_();}catch(e){console.warn("Aviso de estiba:",e);}},60);const contenedor=fila.querySelector(".resumenDistribucionNueva");if(!contenedor){return;}const ubicar=fila.querySelector(".chkUbicarLayoutNuevo")?.checked===true;if(!ubicar){contenedor.innerHTML='<div class="alert alert-secondary py-2 mb-0 small">'+"<strong>Destino:</strong> ZONA X · pendiente de reubicación."+"</div>";return;}if(!fila._movNuevoModo){contenedor.innerHTML='<div class="alert alert-warning py-2 mb-0 small">'+"Elegí usar la sugerencia o cargar la ubicación manual."+"</div>";return;}const pedido=movNuevoUiTotalPedido_(fila);const distribuido=movNuevoUiTotalDistribuido_(fila);const pendiente=pedido-distribuido;const bpp=Number(fila._movNuevoDatos?fila._movNuevoDatos.bpp:0)||0;let clase="alert-success";if(pendiente>0){clase="alert-warning";}if(pendiente<0){clase="alert-danger";}contenedor.innerHTML='<div class="alert '+clase+' py-2 mb-0 small">'+"<div><strong>Sano para estibas:</strong> "+escaparHtmlLogistica_(movNuevoUiCantidadTexto_(pedido,bpp))+"</div>"+"<div><strong>Distribuido:</strong> "+escaparHtmlLogistica_(movNuevoUiCantidadTexto_(distribuido,bpp))+"</div>"+"<div><strong>Pendiente:</strong> "+escaparHtmlLogistica_(movNuevoUiCantidadTexto_(Math.abs(pendiente),bpp))+(pendiente<0?" de más":"")+"</div>"+"</div>";}

function movNuevoUiValidarCapacidadManual_(fila,pasos,bpp){if(fila&&fila._movNuevoDatos&&fila._movNuevoDatos.modoRapido===true){return{ok:true};}const validaciones=fila&&fila._movNuevoDatos&&Array.isArray(fila._movNuevoDatos.validacionManual)?fila._movNuevoDatos.validacionManual:[];if(!Array.isArray(pasos)||!pasos.length||bpp<=0){return{ok:true};}if(!validaciones.length){return{ok:false,error:"No se pudo validar la capacidad manual. Esperá a que carguen las ubicaciones y volvé a intentar."};}const grupos={};for(let i=0;i<pasos.length;i++){const paso=pasos[i]||{};const clave=String(paso.clave||"").trim();if(!clave){return{ok:false,error:"Hay una posición manual sin identificación interna. Volvé a elegir la posición."};}const validacion=validaciones.find(function(item){return(item&&Array.isArray(item.posiciones)&&item.posiciones.some(function(posicion){return String((posicion&&posicion.clave)||"").trim()===clave;}));});if(!validacion){return{ok:false,error:"La posición "+(paso.posicion||clave)+" no está disponible para este ingreso. Elegí otra ubicación o usá la sugerencia."};}const estibaId=String(validacion.estibaId||clave).trim();if(!grupos[estibaId]){grupos[estibaId]={validacion:validacion,agregados:{}};}grupos[estibaId].agregados[clave]=(grupos[estibaId].agregados[clave]||0)+(Number(paso.total)||0)/bpp;}const margen=0.000001;const ids=Object.keys(grupos);for(let i=0;i<ids.length;i++){const grupo=grupos[ids[i]];const validacion=grupo.validacion||{};const capacidad=validacion.capacidad||{};const posiciones=Array.isArray(validacion.posiciones)?validacion.posiciones:[];const finales=posiciones.map(function(posicion){const clave=String(posicion.clave||"").trim();return((Number(posicion.ocupacionPallets)||0)+(Number(grupo.agregados[clave])||0));});const elegibles=posiciones.filter(function(posicion){return posicion&&posicion.elegible===true;}).length;if(posiciones.length===1){const limite=String(capacidad.tipo||"").toUpperCase()==="DOS_Y_MEDIO"?Number(capacidad.baja)||0:Number(capacidad.lado)||0;if(limite>0&&finales[0]>limite+margen){return{ok:false,error:"La posición "+(posiciones[0].posicion||"")+" supera su capacidad de "+limite+" pallets."};}continue;}if(String(capacidad.tipo||"").toUpperCase()!=="DOS_Y_MEDIO"){const limite=Number(capacidad.lado)||0;for(let j=0;j<finales.length;j++){if(limite>0&&finales[j]>limite+margen){return{ok:false,error:"La posición "+(posiciones[j].posicion||"")+" supera su capacidad de "+limite+" pallets."};}}continue;}const baja=Number(capacidad.baja)||0;const alta=Number(capacidad.alta)||0;const pareja=Number(capacidad.pareja)||0;if(elegibles===1){for(let j=0;j<posiciones.length;j++){if(posiciones[j].elegible===true&&baja>0&&finales[j]>baja+margen){return{ok:false,error:"La posición "+(posiciones[j].posicion||"")+" sólo puede usar el nivel bajo de "+baja+" pallets porque la pareja contiene otro producto."};}}continue;}if(elegibles!==2){return{ok:false,error:"La estiba "+ids[i]+" no es compatible con este ingreso."};}if(finales.some(function(total){return alta>0&&total>alta+margen;})){return{ok:false,error:"Un lado de la estiba "+ids[i]+" supera el nivel alto permitido. Redistribuí el ingreso entre ambas posiciones."};}if(baja>0&&finales.filter(function(total){return total>baja+margen;}).length>1){return{ok:false,error:"La estiba "+ids[i]+" no puede tener ambos lados en nivel alto."};}if(pareja>0&&finales.reduce(function(total,valor){return total+valor;},0)>pareja+margen){return{ok:false,error:"La estiba "+ids[i]+" supera su capacidad total de "+pareja+" pallets."};}}return{ok:true};}

function movNuevoUiObtenerPlanFila_(fila){if(fila.querySelector(".t24v3-rot-check")?.checked&&movNuevoUiTotalPedido_(fila)===0){return{ok:true,plan:{modo:"ZONA_X",pasos:[]}};}const ubicar=fila.querySelector(".chkUbicarLayoutNuevo")?.checked===true;if(!ubicar){return{ok:true,plan:{modo:"ZONA_X",pasos:[]}};}const modo=fila._movNuevoModo;if(modo!=="SUGERIDO"&&modo!=="MANUAL"){return{ok:false,error:"Elegí cómo ubicar el producto."};}const datos=fila._movNuevoDatos;const bpp=Number(datos?datos.bpp:0)||0;if(bpp<=0){return{ok:false,error:"No se pudo determinar el BPP del producto."};}const pasos=[];if(modo==="SUGERIDO"){fila.querySelectorAll(".movNuevoPasoSugerido").forEach(function(bloque){const total=Math.round(movNuevoUiNumero_(bloque.querySelector(".txtPalletsPasoNuevo")?.value)*bpp+movNuevoUiNumero_(bloque.querySelector(".txtBultosPasoNuevo")?.value));if(total<=0){return;}pasos.push({accion:bloque.dataset.accion||"GUARDAR",nave:bloque.dataset.nave||"",pasillo:bloque.dataset.pasillo||"",posicion:bloque.dataset.posicion||"",clave:bloque.dataset.clave||"",estibaId:bloque.dataset.estibaId||"",tipoUnidad:bloque.dataset.tipoUnidad||"",lado:bloque.dataset.lado||"",pareja:bloque.dataset.pareja||"",nivel:bloque.dataset.nivel||"",total:total});});}if(modo==="MANUAL"){fila.querySelectorAll(".filaManualNueva").forEach(function(bloque){const nave=bloque.querySelector(".cmbNaveManualNueva")?.value||"";const pasillo=bloque.querySelector(".cmbPasilloManualNueva")?.value||"";const selectPosicion=bloque.querySelector(".cmbPosicionManualNueva");const posicion=selectPosicion?selectPosicion.value:"";const opcion=selectPosicion&&selectPosicion.selectedOptions.length?selectPosicion.selectedOptions[0]:null;const total=Math.round(movNuevoUiNumero_(bloque.querySelector(".txtPalletsManualNueva")?.value)*bpp+movNuevoUiNumero_(bloque.querySelector(".txtBultosManualNueva")?.value));if(total<=0){return;}pasos.push({accion:"GUARDAR_MANUAL",nave:nave,pasillo:pasillo,posicion:posicion,clave:opcion?opcion.dataset.clave||"":"",total:total});});}const pedido=movNuevoUiTotalPedido_(fila);const distribuido=pasos.reduce(function(total,paso){return(total+paso.total);},0);if(distribuido!==pedido){return{ok:false,error:"La cantidad distribuida no coincide con la cantidad ingresada."};}if(modo==="MANUAL"){const validacionCapacidad=movNuevoUiValidarCapacidadManual_(fila,pasos,bpp);if(!validacionCapacidad.ok){return validacionCapacidad;}}let pasadas=[];try{pasadas=movEstPasadas_(fila);}catch(e){}/* si se pasa de lo que entra y lo confirma, va como elegido a mano */return{ok:true,pasadas:pasadas,plan:{modo:pasadas.length?"MANUAL":modo,pasos:pasos}};}

function movNuevoUiSolicitud_(fila){return{codigo:String(fila.querySelector(".txtLogCodigoItem")?.value||"").trim(),tipoMov:"INGRESO",modo:fila._movNuevoModo||"SUGERIDO",deposito:typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"CAMPANA",vencimiento:String(fila.querySelector(".txtLogVtoItem")?.value||"").trim(),pallets:Math.max(0,movNuevoUiNumero_(fila.querySelector(".txtLogPalletsItem")?.value)-(fila.querySelector(".t24v3-rot-check")?.checked?movNuevoUiNumero_(fila.querySelector(".t24v3-rot-plt")?.value):0)),bultos:movNuevoUiNumero_(fila.querySelector(".txtLogBultosItem")?.value),navePreferida:String(fila.querySelector(".cmbNaveMovimientoItem")?.value||""),incluirSimilares:!!fila.querySelector(".chkIncluirSimilaresNuevo")?.checked,filtrarPorNave:document.getElementById("movFormularioOperacionLog")?.dataset.modoIngreso==="PRECARGA",limitarVacias:document.getElementById("movFormularioOperacionLog")?.dataset.modoIngreso==="PRECARGA"};}

function movNuevoUiConsultarDatos_(fila){if(!fila||!document.contains(fila)||movUiEsEgreso_())return;const solicitud=movNuevoUiSolicitud_(fila),estado=fila.querySelector(".estadoDatosLayoutNuevo");if(solicitud.codigo.length<3)return;if(fila._movNuevoModo==="MANUAL"){if(movRapidoPrepararManualFila_(fila)){if(!fila.querySelector(".filaManualNueva"))movNuevoUiAgregarFilaManual_(fila);movNuevoUiActualizarResumen_(fila);return;}if(estado)estado.textContent="Preparando ubicaciones locales...";Promise.resolve(movRapidoPrecargarIngreso_(false)).then(function(){if(!document.contains(fila))return;if(movRapidoPrepararManualFila_(fila)&&!fila.querySelector(".filaManualNueva"))movNuevoUiAgregarFilaManual_(fila);});return;}if(estado)estado.textContent="Calculando ubicaciones en el layout local...";movNuevoUiConsultarDatosAvanzado_(fila);}

// Sugerencias 100% locales: layout del dispositivo + catálogo de estibas/capacidades (se descarga una vez y queda en el dispositivo).
function movNuevoUiConsultarDatosAvanzado_(fila){
 if(!fila||!document.contains(fila)||movUiEsEgreso_())return;
 const req=movNuevoUiSolicitud_(fila),firma=JSON.stringify(req),descripcion=fila.querySelector('.lblDescripItem'),estado=fila.querySelector('.estadoDatosLayoutNuevo');
 if(req.codigo.length<3){fila._movNuevoRespuestaFirma='';fila._movNuevoDatos=null;if(descripcion)descripcion.textContent='Descripción: En espera de SKU...';return;}
 if(fila._movNuevoRespuestaFirma===firma&&fila._movNuevoDatos?.encontrado){if(estado&&estado.textContent.includes('Calculando'))estado.textContent='Propuesta local lista.';return;}
 const local=movRapidoRespuestaSugerida_(fila,req);
 if(local?.encontrado){
 fila._movNuevoFirma=firma;fila._movNuevoDatos=local;
 fila._movNuevoRespuestaFirma=firma;fila._movNuevoRespuestaTs=Date.now();
 if(descripcion&&!fila._movSkuProvisional)descripcion.textContent='📦 '+String(local.descripcion||'');
 if(fila._movNuevoModo==='SUGERIDO')movNuevoUiRenderSugerencias_(fila,local);
 if(fila._movNuevoModo==='MANUAL'&&!fila.querySelector('.filaManualNueva'))movNuevoUiAgregarFilaManual_(fila);
 movNuevoUiActualizarResumen_(fila);
 return;
 }
 const dep=movRapidoDep_(req.deposito),meta=movRapidoMetaLocal_(dep);
 if(!meta?.catalogo||!meta?.capacidades){
 // Falta el catálogo de estibas en el dispositivo: se descarga una sola vez y se vuelve a calcular en local.
 if(fila._movNuevoCargaMetaFirma===firma){if(estado)estado.textContent='Sin catálogo de estibas en este dispositivo. Conectate un momento para descargarlo.';return;}
 fila._movNuevoCargaMetaFirma=firma;
 if(estado)estado.textContent='Descargando el catálogo de estibas (una sola vez)...';
 Promise.resolve(movRapidoPrecargarIngreso_(false)).then(()=>{
 if(document.contains(fila)&&JSON.stringify(movNuevoUiSolicitud_(fila))===firma){fila._movNuevoRespuestaFirma='';movNuevoUiConsultarDatosAvanzado_(fila);}
 });
 return;
 }
 if(!estado)return;
 const sku=movRapidoSku_(fila,String(req.codigo||'').replace(/\D/g,''));
 if(fila._movSkuProvisional||!sku)estado.textContent='SKU sin alta en el maestro: elegí la ubicación a mano o dejalo en Zona X.';
 else if(!(Number(sku.apilabilidad)>0))estado.textContent='El SKU no tiene apilabilidad en el maestro: elegí la ubicación a mano.';
 else estado.textContent='Completá vencimiento y cantidad para calcular la sugerencia.';
}

function movNuevoUiRenderSugerencias_(fila,respuesta){
const lista=fila.querySelector(".listaSugerenciasNueva"),estado=fila.querySelector(".estadoDatosLayoutNuevo");
if(!lista)return;
respuesta=respuesta||{};
const plan=respuesta.plan||null,alternativas=Array.isArray(respuesta.alternativas)?respuesta.alternativas:[],bpp=Number(respuesta.bpp)||0;
fila._movNuevoPlanRecomendado=plan&&Array.isArray(plan.pasos)?plan.pasos:[];
fila._movNuevoAlternativas=alternativas;
let html="";
if(plan&&plan.status==="OK"&&Array.isArray(plan.pasos)&&plan.pasos.length){
html+='<div class="border border-success rounded p-2 mb-2 bg-white"><label class="form-check mb-0"><input class="form-check-input chkPlanRecomendadoNuevo" type="checkbox" checked><span class="form-check-label fw-bold text-success">Usar distribución recomendada</span></label><div class="small text-muted mt-1">'+escaparHtmlLogistica_(respuesta.resumen||"Plan completo disponible.")+'</div></div>';
}
const titulos=["PAREJAS COMPLETAMENTE VACÍAS","LADOS LIBRES DE UNA PAREJA","POSICIONES INDIVIDUALES VACÍAS","ESTIBAS CON PRODUCTO COMPATIBLE","OTRAS UBICACIONES"];
const categoria=function(a){const m=String(a.motivo||"").toUpperCase();if(a.tipoUnidad==="DOBLE"&&m==="DOBLE VACIA")return 0;if(a.tipoUnidad==="DOBLE"&&m==="LADO LIBRE DE DOBLE")return 1;if(m==="INDIVIDUAL VACIA"||m==="RACK VACIO")return 2;if(a.contieneCompatible===true||m.indexOf("COMPLETAR ")===0)return 3;return 4;};
if(alternativas.length){
const total=Number(respuesta.totalAlternativas)||alternativas.length;
html+='<div class="d-flex justify-content-between align-items-center gap-2 mt-2 mb-2"><b class="small text-primary">Estibas disponibles para elegir</b><span class="small text-muted">Mostrando '+alternativas.length+' de '+total+'</span></div><div class="listaParejasIngreso" style="max-height:55vh;overflow-y:auto;padding-right:4px">';
let anterior= -1;
alternativas.forEach(function(a,i){
const grupo=categoria(a),originales=Array.isArray(a.posiciones)?a.posiciones:[],pasos=Array.isArray(a.pasosMaximos)?a.pasosMaximos:[];
const elegibles=grupo===1?originales.filter(function(p){return pasos.some(function(paso){return paso.clave===p.clave&&Number(paso.total)>0;});}):originales;
const posiciones=elegibles.length?elegibles:originales;
if(grupo!==anterior){anterior=grupo;html+='<div class="small fw-bold text-secondary mt-3 mb-2">'+titulos[grupo]+'</div>';}
const nombres=posiciones.map(function(p){return p.posicion||"";}).join(" / ");
const nombre=(grupo===0?"PAREJA ":grupo===1?"LADO LIBRE ":"UBICACIÓN ")+nombres;
const pareja=grupo===1&&posiciones[0]&&posiciones[0].pareja?" · Pareja física: "+posiciones[0].pareja:"";
const disponible=movNuevoUiCantidadTexto_(a.capacidadDisponible,bpp);
html+='<label class="d-block border rounded bg-white p-2 mb-2" style="cursor:pointer"><span class="d-flex align-items-start gap-2"><input class="form-check-input chkAlternativaNueva flex-shrink-0 mt-1" type="checkbox" data-indice="'+i+'"><span class="flex-grow-1"><b class="d-block small text-dark">'+escaparHtmlLogistica_(nombre)+'</b><span class="d-block small text-muted">N'+escaparHtmlLogistica_(a.nave)+' · Pasillo '+escaparHtmlLogistica_(a.pasillo)+escaparHtmlLogistica_(pareja)+'</span><b class="d-block small text-success">Disponible: '+escaparHtmlLogistica_(disponible)+'</b></span></span></label>';
});
html+='</div>';
}else{
html+='<div class="alert alert-warning small py-2 mb-2">No se encontraron estibas disponibles para la nave y el SKU seleccionados.</div>';
}
html+='<div class="editorPasosSugeridosNuevo mt-3"></div>';
lista.innerHTML=html;
const recomendado=lista.querySelector(".chkPlanRecomendadoNuevo");
if(recomendado){recomendado.addEventListener("change",function(){if(recomendado.checked){lista.querySelectorAll(".chkAlternativaNueva").forEach(function(c){c.checked=false;});movNuevoUiCargarPasosRecomendados_(fila);}else{movNuevoUiRenderEditorPasos_(fila,[]);}});}
lista.querySelectorAll(".chkAlternativaNueva").forEach(function(check){check.addEventListener("change",function(){if(check.checked&&recomendado)recomendado.checked=false;movNuevoUiRecalcularAlternativas_(fila);});});
if(estado)estado.textContent=plan&&plan.status==="OK"?"Propuesta lista. Podés aceptarla o elegir estibas del listado.":(plan&&plan.message?plan.message:"No hay una distribución completa.");
if(recomendado&&recomendado.checked)movNuevoUiCargarPasosRecomendados_(fila);
}

function movNuevoUiRecalcularAlternativas_(fila){
const lista=fila.querySelector('.listaSugerenciasNueva'),alternativas=fila._movNuevoAlternativas||[],checks=Array.from(lista?.querySelectorAll('.chkAlternativaNueva:checked')||[]),bpp=Number(fila._movNuevoDatos?.bpp)||0,pedido=movNuevoUiTotalPedido_(fila);
if(!(bpp>0)||pedido<=0){movNuevoUiRenderEditorPasos_(fila,[]);return;}
let palletsPendientes=Math.floor(pedido/bpp),sueltosPendientes=pedido%bpp;
const distribucion=[];
checks.forEach(function(check){
const alternativa=alternativas[Number(check.dataset.indice)];if(!alternativa)return;
const fuentes=Array.isArray(alternativa.pasosMaximos)?alternativa.pasosMaximos:[];
if(!fuentes.length||fuentes.length>2)return;
const maximos=fuentes.map(function(p){return Math.max(0,Number(p.total)||0);});
const topes=maximos.map(function(t){return Math.floor(t/bpp);});
const cantidad=Math.min(palletsPendientes,topes.reduce(function(a,b){return a+b;},0));
let asignados=[];
if(alternativa._cap&&typeof movRapidoRepartirEstiba_==='function'){
asignados=movRapidoRepartirEstiba_(palletsPendientes,alternativa._ocup||fuentes.map(()=>0),alternativa._cap,fuentes.length===2);
}else if(fuentes.length===2){
const minimoA=Math.max(0,cantidad-topes[1]),maximoA=Math.min(cantidad,topes[0]);
const a=Math.max(minimoA,Math.min(maximoA,Math.ceil(cantidad/2)));
asignados=[a,cantidad-a];
}else asignados=[cantidad];
const usados=asignados.reduce(function(a,b){return a+(b||0);},0);
fuentes.forEach(function(fuente,i){distribucion.push({fuente:fuente,total:(asignados[i]||0)*bpp,maximo:maximos[i],alt:alternativa,lado:i,palletsLado:asignados[i]||0});});
palletsPendientes-=alternativa._cap?usados:cantidad;
});
if(sueltosPendientes>0&&typeof movRapidoAdmiteEstiba_==='function'){
const conCap=distribucion.filter(function(d){return d.alt&&d.alt._cap;}).sort(function(x,y){return((x.alt._ocup||[])[x.lado]||0)+x.palletsLado-(((y.alt._ocup||[])[y.lado]||0)+y.palletsLado);});
for(const d of conCap){const hermanas=distribucion.filter(function(x){return x.alt===d.alt;});const prueba=hermanas.map(function(x){return x.palletsLado+(x===d?sueltosPendientes/bpp:0);});if(movRapidoAdmiteEstiba_(d.alt._ocup||prueba.map(()=>0),prueba,d.alt._cap,prueba.length===2)){d.total+=sueltosPendientes;sueltosPendientes=0;break;}}
}
if(sueltosPendientes>0){
for(let i=0;i<distribucion.length;i++){
if(distribucion[i].maximo-distribucion[i].total>=sueltosPendientes){distribucion[i].total+=sueltosPendientes;sueltosPendientes=0;break;}
}
}
const pasos=distribucion.filter(function(d){return d.total>0;}).map(function(d){return Object.assign({},d.fuente,{total:d.total,pallets:Math.floor(d.total/bpp),bultos:d.total%bpp});});
movNuevoUiRenderEditorPasos_(fila,pasos);
}

