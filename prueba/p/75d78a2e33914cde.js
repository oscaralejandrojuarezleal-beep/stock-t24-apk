
// ingresos-egresos-alta-sku-nuevo — funciones de ingresos-egresos (origen: Camiones_Form).
// SKU que no está en el maestro: desde Ingresos/Egresos NO se da de alta en la base.
// Se cargan descripción y bultos por pallet solo para este movimiento; el alta del producto se hace desde el menú de Base de datos.

var MOVSKU_ULTIMA_RENOVACION_=0;

function movSkuLeerBaseLocal_(){try{const texto=localStorage.getItem("baseDatosMaestro")||"";if(texto&&texto===MOVSKU_CACHE_TEXTO_&&MOVSKU_CACHE_MEM_){return MOVSKU_CACHE_MEM_;}MOVSKU_CACHE_TEXTO_=texto;MOVSKU_CACHE_MEM_=texto?JSON.parse(texto):{};MOVSKU_CACHE_CANTIDAD_=Object.keys(MOVSKU_CACHE_MEM_).length;return MOVSKU_CACHE_MEM_;}catch(error){console.warn("No se pudo leer el maestro local:",error);MOVSKU_CACHE_MEM_={};MOVSKU_CACHE_CANTIDAD_=0;return MOVSKU_CACHE_MEM_;}}

// Renueva el maestro una sola vez cada 5 minutos como máximo (antes se descargaba entero en cada pausa del tipeo).
function movSkuEsperarCatalogo_(inputElement,codigo,forzar){
 if(MOVSKU_CACHE_ESPERA_)return;
 if(typeof actualizarCacheMaestro!=="function"||Date.now()-MOVSKU_ULTIMA_RENOVACION_<300000){analizarSkuEnLinea(inputElement,true);return;}
 MOVSKU_CACHE_ESPERA_=actualizarCacheMaestro(forzar===true);
 Promise.resolve(MOVSKU_CACHE_ESPERA_).then(function(baseActualizada){
 MOVSKU_CACHE_ESPERA_=null;MOVSKU_CACHE_TEXTO_="";MOVSKU_CACHE_MEM_=null;movSkuLeerBaseLocal_();
 const catalogoConfirmado=!!(baseActualizada&&typeof baseActualizada==="object"&&Object.keys(baseActualizada).length>0);
 if(catalogoConfirmado)MOVSKU_ULTIMA_RENOVACION_=Date.now();
 if(!document.contains(inputElement))return;
 const actual=String(inputElement.value||"").replace(/\D/g,"");
 if(catalogoConfirmado){analizarSkuEnLinea(inputElement,true);return;}
 if(actual!==codigo)return;
 const fila=inputElement.closest(".card-item-logistica"),descripcion=fila?fila.querySelector(".lblDescripItem"):null;
 if(descripcion)descripcion.innerHTML='<span class="text-danger fw-bold">⚠️ No se pudo verificar el SKU contra el maestro actual. Reintentá con conexión.</span>';
 }).catch(function(error){
 MOVSKU_CACHE_ESPERA_=null;
 const fila=inputElement&&typeof inputElement.closest==="function"?inputElement.closest(".card-item-logistica"):null,descripcion=fila?fila.querySelector(".lblDescripItem"):null;
 if(descripcion)descripcion.innerHTML='<span class="text-danger fw-bold">⚠️ No se pudo verificar el SKU contra el maestro actual.</span>';
 console.warn("No se pudo renovar el catálogo de productos:",error);
 });
}

// Datos cargados a mano para un SKU sin alta: valen solo para la fila de este movimiento.
function movSkuAplicarProvisional_(fila,prov){
 const descripcion=fila.querySelector(".lblDescripItem");
 fila._movSkuLocal=null;
 fila._movNuevoDatos=Object.assign({},fila._movNuevoDatos||{},{encontrado:true,provisional:true,descripcion:prov.descripcion,bpp:prov.bpp,apilabilidad:0});
 if(descripcion)descripcion.innerHTML='<span class="text-dark fw-bold">🆕 '+escaparHtmlLogistica_(prov.descripcion)+' <span class="text-muted">['+prov.bpp+' b/plt]</span></span>';
 descripcion?.setAttribute("title","SKU sin alta en el maestro: estos datos se usan solo en este movimiento. Darlo de alta desde el menú de Base de datos.");
}

function analizarSkuEnLinea(inputElement,catalogoVerificado){
 const fila=inputElement.closest(".card-item-logistica");if(!fila)return;
 const codigo=String(inputElement.value||"").replace(/\D/g,"").trim(),descripcion=fila.querySelector(".lblDescripItem");
 clearTimeout(fila._movSkuTimer);
 if(codigo.length<3){fila._movSkuLocal=null;fila._movNuevoDatos=null;if(descripcion){descripcion.textContent="Descripción: En espera de SKU...";descripcion.removeAttribute("title");}return;}
 const base=movSkuLeerBaseLocal_(),articulo=base[codigo];
 if(articulo){
 const bpp=Number(articulo.bultosPorPallet||articulo.cantPorPallet)||0;
 fila._movSkuLocal=articulo;
 fila._movNuevoDatos=Object.assign({},fila._movNuevoDatos||{},{encontrado:true,provisional:false,descripcion:articulo.descripcion||"",bpp:bpp,apilabilidad:Number(articulo.apilabilidad)||0});
 if(descripcion){descripcion.innerHTML='<span class="text-dark fw-bold">📦 '+escaparHtmlLogistica_(articulo.descripcion||"Sin descripción")+(bpp>0?' <span class="text-muted">['+bpp+" b/plt]</span>":"")+"</span>";descripcion.removeAttribute("title");}
 }else{
 fila._movSkuLocal=null;fila._movNuevoDatos=null;
 const prov=fila._movSkuProvisional;
 if(prov&&prov.codigo===codigo){movSkuAplicarProvisional_(fila,prov);return;}
 if(!catalogoVerificado){
 if(descripcion)descripcion.innerHTML='<span class="text-warning fw-bold">⏳ Verificando SKU en el maestro...</span>';
 // Espera a que termine de tipear: no se renueva el maestro por cada dígito.
 fila._movSkuTimer=setTimeout(function(){movSkuEsperarCatalogo_(inputElement,codigo,true);},700);
 return;
 }
 if(MOVSKU_CACHE_CANTIDAD_>0){
 if(descripcion)descripcion.innerHTML='<span class="text-danger fw-bold">⚠️ SKU sin alta en el maestro. </span><button type="button" class="btn btn-warning btn-sm py-0 px-2 fw-bold" onclick="abrirAltaRapida(\''+codigo+'\',this)">Cargar datos para este movimiento</button>';
 }else if(descripcion){
 descripcion.innerHTML='<span class="text-danger fw-bold">⚠️ No se pudo cargar el maestro de productos. Reintentá con conexión.</span>';
 }
 }
 const ubicar=fila.querySelector(".chkUbicarLayoutNuevo");
 if(articulo&&ubicar&&ubicar.checked&&fila._movNuevoModo)movUiProgramarSugerencia_(fila,180);
}

function abrirAltaRapida(codigo,boton){
 inputSkuActivoEnFila=boton&&boton.closest?boton.closest(".card-item-logistica")?.querySelector(".txtLogCodigoItem")||null:null;
 const modal=document.getElementById('modalAltaRapidaSku');if(!modal)return;
 const titulo=modal.querySelector('.modal-title'),texto=modal.querySelector('.modal-body p'),btn=document.getElementById('btnGuardarAltaRapida');
 if(titulo)titulo.textContent='SKU sin alta: datos para este movimiento';
 if(texto)texto.textContent='Este código no está en el maestro. Estos datos se usan solo en este movimiento; el producto se da de alta desde el menú de Base de datos.';
 if(btn){btn.disabled=false;btn.textContent='✔ USAR EN ESTE MOVIMIENTO';}
 const fila=inputSkuActivoEnFila?inputSkuActivoEnFila.closest('.card-item-logistica'):null,prov=fila&&fila._movSkuProvisional&&fila._movSkuProvisional.codigo===codigo?fila._movSkuProvisional:null;
 document.getElementById('txtAltaCodigo').value=codigo;
 document.getElementById('txtAltaDescripcion').value=prov?prov.descripcion:'';
 document.getElementById('txtAltaBultosBase').value=prov?prov.bpp:'';
 if(!modalAltaInstancia)modalAltaInstancia=new bootstrap.Modal(modal);
 modalAltaInstancia.show();
}

function cancelarAltaRapida(){}

function guardarNuevoSkuMaestro(e){
 e?.preventDefault();
 const codigo=String(document.getElementById('txtAltaCodigo')?.value||'').trim(),descripcion=String(document.getElementById('txtAltaDescripcion')?.value||'').trim().toUpperCase(),bpp=Math.floor(Number(document.getElementById('txtAltaBultosBase')?.value)||0),categoria=String(document.getElementById('cmbAltaCategoria')?.value||'').trim();
 if(!codigo||!descripcion||bpp<=0)return movT24AvisoIE_('Completá descripción y bultos por pallet.');
 const fila=inputSkuActivoEnFila?inputSkuActivoEnFila.closest('.card-item-logistica'):null;
 if(!fila||String(inputSkuActivoEnFila.value||'').replace(/\D/g,'')!==codigo)return movT24AvisoIE_('No se encontró la fila del código '+codigo+'. Volvé a tocar "Cargar datos" en esa fila.');
 fila._movSkuProvisional={codigo,descripcion,bpp,categoria};
 movSkuAplicarProvisional_(fila,fila._movSkuProvisional);
 modalAltaInstancia?.hide();
 const ubicar=fila.querySelector('.chkUbicarLayoutNuevo');
 if(ubicar&&ubicar.checked&&fila._movNuevoModo)movUiProgramarSugerencia_(fila,60);
 movT24AvisoIE_('Datos del SKU '+codigo+' cargados solo para este movimiento.\n\nNo se agregó al maestro: dalo de alta desde el menú de Base de datos.\nSin apilabilidad no hay sugerencia de estibas: elegí la ubicación a mano o dejalo en Zona X.');
}

