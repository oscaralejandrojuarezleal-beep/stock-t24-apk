
// inventarios-seleccion-de-codigos — funciones de inventarios (origen: stock). Sin cambios de lógica.
function invSelDep_(){return String(invLeerDepositoSeleccionado()||"").trim().toUpperCase();}

function invSelKey_(){return"T24_INV_SELECCION_"+invSelDep_();}

function invSelKeyFiltro_(){return"T24_INV_SELECCION_FILTRO_"+invSelDep_();}

function invSelFirmaFiltro_(f){f=f||{};return JSON.stringify({deposito:String(f.deposito||""),modoInventario:String(f.modoInventario||"GENERAL"),categorias:(f.categorias||[]).map(String).sort(),filtroDiferencia:String(f.filtroDiferencia||"TODAS"),filtroRecuento:String(f.filtroRecuento||"TODOS"),soloPendientesSemana:f.soloPendientesSemana===true});}

function invAsegurarSeleccionDeVistaActual_(f){const firmaNueva=invSelFirmaFiltro_(f);const firmaVieja=localStorage.getItem(invSelKeyFiltro_())||"";if(firmaVieja&&firmaVieja!==firmaNueva){invSelGuardar_([]);invReportePreparadoVigente=false;invReportePreparadoFirmaFiltros="";}localStorage.setItem(invSelKeyFiltro_(),firmaNueva);}

function invSelLeer_(){try{const raw=localStorage.getItem(invSelKey_());const arr=raw?JSON.parse(raw):[];return Array.isArray(arr)?arr.map(String):[];}catch(e){return[];}}

function invSelGuardar_(arr){const vistos={};const salida=[];(arr||[]).forEach(function(c){c=String(c||"").trim();if(!c||vistos[c])return;vistos[c]=true;salida.push(c);});localStorage.setItem(invSelKey_(),JSON.stringify(salida));}

function invObtenerCodigosSeleccionadosPersistentes_(){return invSelLeer_();}

function invSelRestaurarChecks_(){const seleccion={};invSelLeer_().forEach(function(c){seleccion[c]=true;});document.querySelectorAll('tr[data-inv-row="1"]').forEach(function(tr){const idx=Number(tr.getAttribute("data-inv-idx"));const r=!isNaN(idx)?invDatosActuales[idx]:null;const ch=tr.querySelector(".inv-seleccionar-pos");if(r&&ch){ch.checked=!!seleccion[String(r.codigo||"").trim()];}});}

function invSelActualizarBotones_(){const cant=invSelLeer_().length;const visiblesSeleccionados=document.querySelectorAll('tr[data-inv-row="1"] .inv-seleccionar-pos:checked').length;const seleccionCompletaVisible=cant>0&&visiblesSeleccionados===cant;const btnVer=document.getElementById("btnInvVerSeleccionadosGuardados"),btnLimpiar=document.getElementById("btnInvLimpiarSeleccion"),btnPos=document.getElementById("btnInvVerPosSeleccionadas"),btnRecuento=document.getElementById("btnInvCrearRecuento"),btnPreparar=document.getElementById("btnInvPrepararReporte");if(btnVer){btnVer.classList.toggle("d-none",cant===0);btnVer.innerText="👁️ Ver seleccionados ("+cant+")";}if(btnLimpiar){btnLimpiar.classList.toggle("d-none",cant===0);btnLimpiar.innerText="🧹 Limpiar selección ("+cant+")";}if(btnPos){btnPos.classList.toggle("d-none",!seleccionCompletaVisible);btnPos.innerText="📌 Ver posiciones ("+cant+")";}if(btnRecuento){btnRecuento.classList.toggle("d-none",!seleccionCompletaVisible||!!invRecuentoActivo);btnRecuento.innerText="🔁 Crear recuento ("+cant+")";}const btnRevisar=document.getElementById("btnInvMandarRevisar");if(btnRevisar){btnRevisar.classList.toggle("d-none",cant===0);btnRevisar.innerText="📨 Mandar a revisar ("+cant+")";}if(btnPreparar&&!btnPreparar.disabled)btnPreparar.innerText=cant?"🧾 Preparar seleccionados ("+cant+")":"🧾 Preparar reporte";}

async function invLimpiarSeleccionInventario_(){const cant=invSelLeer_().length;if(!cant){return;}if(!(await t24Confirmar("¿Quitar los "+cant+" códigos seleccionados?"))){return;}localStorage.removeItem(invSelKey_());invReportePreparadoVigente=false;invReportePreparadoFirmaFiltros="";invAplicarModoSeleccionPosiciones_();}

function invMostrarSeleccionadosInventario_(){const codigos=invSelLeer_();if(!codigos.length){alert("No hay códigos seleccionados guardados.");return;}const estado=document.getElementById("invEstado"),deposito=invSelDep_();function mostrar_(base){const mapa={};codigos.forEach(function(c){mapa[String(c||"").trim()]=true;});invDatosActuales=(Array.isArray(base)?base:[]).filter(function(r){return mapa[String(r&&r.codigo||"").trim()]===true;});invResumenActual=invResumenLocal_(invDatosActuales);invLimiteFilas=Math.max(INV_FILAS_INICIAL,invDatosActuales.length);invTotalFiltradoServidor=invDatosActuales.length;invModoSeleccionPosiciones=true;invRenderResumen(invResumenActual||{});invRenderTabla(invDatosActuales);invAplicarModoSeleccionPosiciones_();if(estado){estado.className="alert alert-success small mb-3";estado.innerText="Mostrando selección guardada: "+invDatosActuales.length+" códigos.";}}const cache=invLeerBaseLocal_(deposito);if(Array.isArray(cache)){mostrar_(cache);return;}if(estado){estado.className="alert alert-warning small mb-3";estado.innerText="Cargando foto para recuperar "+codigos.length+" seleccionados...";}invCargarBaseServidor_(deposito).then(function(res){invSemanaInfoActual_=res&&res.semana?res.semana:invSemanaInfoActual_;mostrar_(invLeerBaseLocal_(deposito)||[]);}).catch(function(err){const msg="Error recuperando selección: "+(err&&err.message?err.message:err);if(estado){estado.className="alert alert-danger small mb-3";estado.innerText=msg;}alert(msg);});}

