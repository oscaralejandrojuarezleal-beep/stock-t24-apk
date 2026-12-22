
// ingresos-egresos-editar-viaje — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function t24ViajeEditorEsc_(v){return typeof escaparHtmlLogistica_==="function"?escaparHtmlLogistica_(v):String(v==null?"":v);}

function t24ViajeEditorMaestro_(){try{return JSON.parse(localStorage.getItem("baseDatosMaestro")||"{}")||{};}catch(e){return{};}}

function t24ViajeEditorRowsPlan_(plan){return(Array.isArray(plan)?plan:[]).map(function(p){p=p||{};var pal=Math.max(0,Math.floor(Number(p.pallets)||0)),bul=Math.max(0,Math.floor(Number(p.bultos)||0)),activo=p.chepActivo!==false,chep=p.chep!==undefined&&p.chep!==null&&String(p.chep)!==""?Math.max(0,Math.floor(Number(p.chep)||0)):pal;return{lineaId:String(p.lineaId||""),filaOrigen:Number(p.filaOrigen)||0,codigo:String(p.codigo||""),descripcion:String(p.descripcion||""),bpp:Number(p.bpp)||0,vencimiento:String(p.vencimiento||p.vencimientoClave||""),pallets:pal,bultos:bul,chep:activo?chep:0,chepActivo:activo,_chepAuto:true,nave:String(p.nave||""),pasillo:String(p.pasillo||""),posicion:String(p.posicion||""),lote:String(p.lote||"")};});}

function t24ViajeEditorAsegurar_(){var m=document.getElementById("modalViajeEditorUnico");if(m)return m;m=document.createElement("div");m.id="modalViajeEditorUnico";m.className="modal fade";m.tabIndex= -1;m.setAttribute("data-bs-backdrop","static");m.setAttribute("data-bs-keyboard","false");m.innerHTML='<style>.t24-ve-scroll{width:100%;overflow-x:auto;overflow-y:visible;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;padding-bottom:4px}.t24-ve-tabla{width:100%;min-width:1050px}.t24-ve-cabecera,.t24-ve-grid{grid-template-columns:minmax(80px,.9fr) minmax(125px,1.45fr) minmax(82px,.9fr) minmax(50px,.55fr) minmax(54px,.6fr) minmax(50px,.55fr) minmax(54px,.6fr) minmax(68px,.7fr) minmax(76px,.8fr) 30px 104px;gap:4px}.t24-ve-grid>*{min-width:0}.t24-ve-grid .form-control{width:100%}.t24-ve-grid .t24-ve-desc{text-overflow:ellipsis}.t24-viaje-editor-grupo{min-width:1050px}@media(min-width:1000px){.t24-ve-tabla,.t24-viaje-editor-grupo{min-width:0}}@media(max-width:767.98px){.t24-ve-tabla,.t24-viaje-editor-grupo{min-width:1050px}.t24-ve-cabecera{font-size:10px}.t24-ve-grid .form-control{font-size:12px;padding:.25rem .3rem}}#modalViajeEditorUnico .modal-body{overflow-y:auto}#modalViajeEditorUnico .modal-footer{flex-shrink:0}</style><div class="modal-dialog modal-fullscreen modal-dialog-scrollable"><div class="modal-content" style="border-radius:18px;overflow:hidden;"><div class="modal-header text-white" style="background:#004c3f;"><div><h5 id="t24ViajeEditorTitulo" class="modal-title fw-bold mb-0">✏️ EDITAR VIAJE</h5><div id="t24ViajeEditorSubtitulo" class="small opacity-75"></div></div><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div><div class="modal-body bg-light"><div class="row g-2 mb-3"><div class="col-12 col-md-4"><label class="small fw-bold">ORIGEN / DESTINO</label><input id="t24VeOrigen" class="form-control"></div><div class="col-4 col-md-2"><label class="small fw-bold">DT</label><input id="t24VeDt" class="form-control"></div><div class="col-4 col-md-2"><label class="small fw-bold">OL</label><input id="t24VeOl" class="form-control"></div><div class="col-4 col-md-4"><label class="small fw-bold">PATENTE</label><input id="t24VePatente" class="form-control text-uppercase"></div></div><div class="border rounded bg-white p-3 mb-3"><label class="fw-bold d-flex align-items-center gap-2 mb-2"><input type="checkbox" id="t24VeProtegerDatos" checked onchange="t24VeAlternarProteccion_()"> Proteger fecha y tipo de movimiento</label><div class="row g-2"><div class="col-6"><label class="small fw-bold">FECHA MOVIMIENTO</label><input id="t24VeFecha" class="form-control" inputmode="numeric" maxlength="8" placeholder="DD/MM/AA" oninput="formatearFechaManualLogistica(this);this.value=this.value.slice(0,8)" disabled></div><div class="col-6"><label class="small fw-bold">TIPO MOVIMIENTO</label><select id="t24VeTipo" class="form-select" disabled><option value="INGRESO">INGRESO</option><option value="EGRESO">EGRESO</option></select></div></div><small class="text-muted">Desmarcá la protección para corregir estos datos.</small></div><div class="t24-ve-scroll"><div class="t24-ve-tabla"><div class="d-grid fw-bold small text-muted px-2 mb-1 t24-ve-cabecera"><div>CÓDIGO</div><div>DESCRIPCIÓN</div><div>VTO</div><div>PLT</div><div>BULTOS</div><div>CHEP</div><div>NAVE</div><div>PASILLO</div><div>POSICIÓN</div><div class="text-center">✓</div><div></div></div><div id="t24ViajeEditorLineas"></div></div></div><button type="button" class="btn btn-outline-primary fw-bold w-100 mt-2" onclick="t24ViajeEditorAgregarCodigo_()">＋ AGREGAR CÓDIGO NUEVO</button><button type="button" id="t24VeBtnFaltante" class="btn btn-success fw-bold w-100 mt-2 d-none" onclick="movAbrirFaltanteViaje_()">📍 AGREGAR FALTANTE CON PRECARGA <span class="fw-normal small">· la app te dice de qué posición sacar</span></button><div class="small text-muted mt-2">Cada código puede tener varios vencimientos. El + agrega otro vencimiento del mismo código. El ⇄ reparte pallets de esa línea en otra posición.</div></div><div class="modal-footer d-flex gap-2 flex-wrap"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button type="button" class="btn btn-warning fw-bold" onclick="t24ViajeEditorGuardar_(false)">↩ GUARDAR ABIERTO</button><button type="button" class="btn fw-bold flex-grow-1 text-white" style="background:#00745f;" onclick="t24ViajeEditorGuardar_(true)">💾 GUARDAR Y CERRAR</button></div></div></div>';document.body.appendChild(m);return m;}

function t24ViajeEditorLineaHtml_(r,primera){r=r||{};primera=primera!==false;var pal=Math.max(0,Math.floor(Number(r.pallets)||0)),activo=r.chepActivo!==false,hayChep=r.chep!==undefined&&r.chep!==null&&String(r.chep)!=="",chep=hayChep?Math.max(0,Math.floor(Number(r.chep)||0)):pal,manual=r._chepAuto===true?"0":(hayChep?"1":"0"),valorChep=activo?chep:"",cod=String(r.codigo||""),desc=String(r.descripcion||"");return'<div class="t24-viaje-editor-linea bg-white px-2 py-1 border-bottom" data-linea-id="'+t24ViajeEditorEsc_(r.lineaId||"")+'" data-fila-origen="'+(Number(r.filaOrigen)||0)+'" data-pasillo="'+t24ViajeEditorEsc_(r.pasillo||"")+'" data-posicion="'+t24ViajeEditorEsc_(r.posicion||"")+'" data-lote="'+t24ViajeEditorEsc_(r.lote||"")+'" data-bpp="'+(Number(r.bpp)||0)+'" data-chep-manual="'+manual+'" data-chep-prev="'+chep+'" data-pal-prev="'+pal+'" data-split-de="'+t24ViajeEditorEsc_(r._splitDe||"")+'"><div class="d-grid align-items-center t24-ve-grid">'+(primera?'<input class="form-control form-control-sm t24-ve-cod" inputmode="numeric" value="'+t24ViajeEditorEsc_(cod)+'" placeholder="Código" oninput="t24ViajeEditorCodigoGrupo_(this)"><input class="form-control form-control-sm t24-ve-desc" value="'+t24ViajeEditorEsc_(desc)+'" placeholder="Descripción" oninput="t24ViajeEditorDescripcionGrupo_(this)">':'<input type="hidden" class="t24-ve-cod" value="'+t24ViajeEditorEsc_(cod)+'"><input type="hidden" class="t24-ve-desc" value="'+t24ViajeEditorEsc_(desc)+'"><div></div><div></div>')+'<input class="form-control form-control-sm t24-ve-vto" value="'+t24ViajeEditorEsc_(r.vencimiento||"")+'" placeholder="DD/MM/AA" oninput="formatearFechaManualLogistica(this)"><input type="number" min="0" class="form-control form-control-sm t24-ve-pal" value="'+pal+'" oninput="t24ViajeEditorPallets_(this);t24ViajeEditorRepartirAjustar_(this)"><input type="number" min="0" class="form-control form-control-sm t24-ve-bul" value="'+Math.max(0,Math.floor(Number(r.bultos)||0))+'"><input type="number" min="0" class="form-control form-control-sm t24-ve-chep" value="'+valorChep+'" '+(activo?'':'disabled')+' oninput="t24ViajeEditorChepManual_(this)"><input class="form-control form-control-sm t24-ve-nave" value="'+t24ViajeEditorEsc_(r.nave||"")+'" placeholder="Nave"><input class="form-control form-control-sm t24-ve-pasillo" value="'+t24ViajeEditorEsc_(r.pasillo||"")+'" placeholder="Pasillo"><input class="form-control form-control-sm t24-ve-posicion" value="'+t24ViajeEditorEsc_(r.posicion||"")+'" placeholder="Posición"><label class="d-flex align-items-center justify-content-center m-0" title="Usa CHEP"><input type="checkbox" class="form-check-input m-0 t24-ve-chep-on" '+(activo?'checked':'')+' onchange="t24ViajeEditorChepToggle_(this)"></label><div class="d-flex gap-1 justify-content-end">'+(primera?'<button type="button" class="btn btn-outline-primary btn-sm fw-bold px-2" title="Agregar otro vencimiento" onclick="t24ViajeEditorAgregarVencimiento_(this)">＋</button>':'')+'<button type="button" class="btn btn-outline-success btn-sm fw-bold px-2" title="Repartir pallets en otra posición (mismo vencimiento)" onclick="t24ViajeEditorRepartir_(this)">⇄</button><button type="button" class="btn btn-outline-danger btn-sm fw-bold px-2" onclick="t24ViajeEditorBorrarLinea_(this)">×</button></div></div></div>';}

function t24ViajeEditorGrupoHtml_(rows){rows=Array.isArray(rows)?rows:[];if(!rows.length)return"";return'<div class="t24-viaje-editor-grupo border rounded bg-white mb-2 overflow-hidden">'+rows.map(function(r,i){return t24ViajeEditorLineaHtml_(r,i===0);}).join("")+'</div>';}

function t24ViajeEditorRender_(rows){var box=document.getElementById("t24ViajeEditorLineas");if(!box)return;rows=Array.isArray(rows)?rows:[];var grupos=[],map={};rows.forEach(function(r,i){r=r||{};var c=String(r.codigo||"").trim(),k=c?"C|"+c:"N|"+i;if(!map[k]){map[k]=[];grupos.push(map[k]);}map[k].push(r);});box.innerHTML=grupos.map(t24ViajeEditorGrupoHtml_).join("");if(!rows.length)t24ViajeEditorAgregarCodigo_();}

function t24ViajeEditorAgregarCodigo_(){var box=document.getElementById("t24ViajeEditorLineas");if(!box)return;box.insertAdjacentHTML("beforeend",t24ViajeEditorGrupoHtml_([{lineaId:t24ViajeEditorNuevoLineaId_(),codigo:"",descripcion:"",vencimiento:"",pallets:0,bultos:0,chepActivo:true,_chepAuto:true,nave:"",pasillo:"",posicion:"",lote:"",bpp:0}]));var g=box.lastElementChild,c=g?g.querySelector(".t24-ve-cod"):null;if(c)c.focus();}

function t24ViajeEditorAgregarVencimiento_(btn){var g=btn?btn.closest(".t24-viaje-editor-grupo"):null;if(!g)return;var p=g.querySelector(".t24-viaje-editor-linea"),cod=String(p?.querySelector(".t24-ve-cod")?.value||"").trim(),desc=String(p?.querySelector(".t24-ve-desc")?.value||"").trim(),nave=String(p?.querySelector(".t24-ve-nave")?.value||"").trim(),bpp=Math.max(0,Number(p?.dataset.bpp)||0);if(!cod){movT24AvisoIE_("Primero cargá el código.");return;}g.insertAdjacentHTML("beforeend",t24ViajeEditorLineaHtml_({lineaId:t24ViajeEditorNuevoLineaId_(),codigo:cod,descripcion:desc,bpp:bpp,vencimiento:"",pallets:0,bultos:0,chepActivo:true,_chepAuto:true,nave:nave,pasillo:"",posicion:"",lote:""},false));var f=g.lastElementChild,v=f?f.querySelector(".t24-ve-vto"):null;if(v)v.focus();}

// Identificador para líneas nuevas del editor: así el servidor no tiene que adivinar a qué línea corresponden.
function t24ViajeEditorNuevoLineaId_(){var v=T24_VIAJE_EDITOR_||{},dep=String(v.deposito||logViajeDepositoActual_()).trim().toUpperCase();return typeof t24IELocalNuevoId_==="function"?t24IELocalNuevoId_(dep):"VJ_LOCAL_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,10);}

// ⇄ Repartir: agrega una línea del mismo código y vencimiento para mandar parte de los pallets a otra posición.
// Lo que se carga en la línea nueva se descuenta solo de la línea original (el total no cambia).
function t24ViajeEditorRepartir_(btn){
 var f=btn?btn.closest(".t24-viaje-editor-linea"):null;if(!f)return;
 var cod=String(f.querySelector(".t24-ve-cod")?.value||"").trim();
 if(!cod){movT24AvisoIE_("Primero cargá el código.");return;}
 if(!String(f.dataset.lineaId||"").trim())f.dataset.lineaId=t24ViajeEditorNuevoLineaId_();
 var pal=Math.max(0,Math.floor(Number(f.querySelector(".t24-ve-pal")?.value)||0));
 if(pal<1){movT24AvisoIE_("Esta línea no tiene pallets para repartir.");return;}
 f.insertAdjacentHTML("afterend",t24ViajeEditorLineaHtml_({lineaId:t24ViajeEditorNuevoLineaId_(),_splitDe:f.dataset.lineaId,codigo:cod,descripcion:String(f.querySelector(".t24-ve-desc")?.value||""),bpp:Number(f.dataset.bpp)||0,vencimiento:String(f.querySelector(".t24-ve-vto")?.value||""),pallets:0,bultos:0,chepActivo:!!f.querySelector(".t24-ve-chep-on")?.checked,_chepAuto:true,nave:String(f.querySelector(".t24-ve-nave")?.value||""),pasillo:"",posicion:"",lote:String(f.dataset.lote||"")},false));
 var n=f.nextElementSibling,p=n?n.querySelector(".t24-ve-pal"):null;
 if(p){p.focus();p.select();}
}

function t24ViajeEditorRepartirAjustar_(input){
 var f=input?input.closest(".t24-viaje-editor-linea"):null;if(!f)return;
 var nuevo=Math.max(0,Math.floor(Number(input.value)||0)),previo=Math.max(0,Math.floor(Number(f.dataset.palPrev)||0)),origenId=String(f.dataset.splitDe||"");
 f.dataset.palPrev=String(nuevo);
 if(!origenId)return;
 var o=Array.from(document.querySelectorAll("#t24ViajeEditorLineas .t24-viaje-editor-linea")).find(function(x){return String(x.dataset.lineaId||"")===origenId;}),oi=o?o.querySelector(".t24-ve-pal"):null;
 if(!oi)return;
 var disponible=Math.max(0,Math.floor(Number(oi.value)||0)),delta=nuevo-previo;
 if(delta>disponible){delta=disponible;nuevo=previo+delta;input.value=String(nuevo);f.dataset.palPrev=String(nuevo);t24ViajeEditorPallets_(input);movT24AvisoIE_("La línea original no tiene más pallets para repartir.");}
 oi.value=String(disponible-delta);o.dataset.palPrev=oi.value;t24ViajeEditorPallets_(oi);
}

// Ingresos guardados antes del arreglo (una línea por producto sin posición):
// si este dispositivo tiene el plan de ubicación, se muestra una línea por posición.
function t24ViajeEditorExpandirIngreso_(viaje,rows){
 try{
 viaje=viaje||{};rows=Array.isArray(rows)?rows:[];
 if(String(viaje.tipo||"").toUpperCase()!=="INGRESO"||!rows.length)return rows;
 var sinPos=function(r){var p=String(r&&r.pasillo||"").trim(),u=String(r&&r.posicion||"").trim();return(!p||p==="-")&&(!u||u==="-");};
 if(!rows.some(sinPos))return rows;
 var dep=String(viaje.deposito||logViajeDepositoActual_()).trim().toUpperCase(),id=String(viaje.viajeId||""),planes=[];
 (t24IELocalBase_(dep).eventos||[]).forEach(function(e){if(String(e&&e.viajeId||"")===id&&e.stock&&String(e.stock.tipo||"").toUpperCase()==="INGRESO"&&Array.isArray(e.stock.planes))e.stock.planes.forEach(function(p){if(p&&Array.isArray(p.pasos)&&p.pasos.length)planes.push({plan:p,usado:false});});});
 if(!planes.length)return rows;
 var dig=function(v){return String(v||"").replace(/\D/g,"");},salida=[];
 rows.forEach(function(r){
 if(!sinPos(r)){salida.push(r);return;}
 var bpp=Number(r.bpp)||0,total=bpp>0?(Number(r.pallets)||0)*bpp+(Number(r.bultos)||0):0;
 var c=planes.find(function(x){if(x.usado||String(x.plan.codigo||"")!==String(r.codigo||"")||dig(x.plan.vencimiento)!==dig(r.vencimiento))return false;var s=x.plan.pasos.reduce(function(a,p){return a+(Number(p.total)||0);},0);return!total||s===total;});
 if(!c){salida.push(r);return;}
 c.usado=true;
 var b=bpp||Number(c.plan.bpp)||0,resto=Math.max(0,Number(r.chep)||0);
 c.plan.pasos.forEach(function(p,i){var t=Number(p.total)||0,pal=b>0?Math.floor(t/b):Number(p.pallets)||0,rot=String(p.bloqueado||"").toUpperCase()==="SI",ch=rot?0:Math.min(resto,pal);resto-=ch;salida.push(Object.assign({},r,{lineaId:i===0?r.lineaId:t24ViajeEditorNuevoLineaId_(),filaOrigen:i===0?r.filaOrigen:0,pallets:pal,bultos:b>0?t%b:Number(p.bultos)||0,chep:ch,_chepAuto:false,nave:String(p.nave||r.nave||""),pasillo:String(p.pasillo||"-"),posicion:String(p.posicion||"-")}));});
 });
 return salida;
 }catch(e){console.warn("No se pudo recuperar posiciones del ingreso:",e);return rows;}
}

function t24ViajeEditorCodigoGrupo_(input){if(!input)return;t24ViajeEditorCodigo_(input);var g=input.closest(".t24-viaje-editor-grupo");if(!g)return;var c=String(input.value||"").trim(),d=String(input.closest(".t24-viaje-editor-linea")?.querySelector(".t24-ve-desc")?.value||"");g.querySelectorAll(".t24-viaje-editor-linea").forEach(function(f,i){if(i===0)return;var x=f.querySelector(".t24-ve-cod"),y=f.querySelector(".t24-ve-desc");if(x)x.value=c;if(y)y.value=d;});}

function t24ViajeEditorDescripcionGrupo_(input){var g=input?input.closest(".t24-viaje-editor-grupo"):null;if(!g)return;var d=String(input.value||"");g.querySelectorAll(".t24-viaje-editor-linea").forEach(function(f,i){if(i===0)return;var y=f.querySelector(".t24-ve-desc");if(y)y.value=d;});}

function t24ViajeEditorDomRows_(){var maestro=t24ViajeEditorMaestro_(),rows=[];document.querySelectorAll("#t24ViajeEditorLineas .t24-viaje-editor-linea").forEach(function(f){var codigo=String(f.querySelector(".t24-ve-cod")?.value||"").trim(),descripcion=String(f.querySelector(".t24-ve-desc")?.value||"").trim(),chk=f.querySelector(".t24-ve-chep-on"),activo=!!(chk&&chk.checked),art=maestro[codigo]||{};rows.push({lineaId:String(f.dataset.lineaId||""),filaOrigen:Number(f.dataset.filaOrigen)||0,codigo:codigo,descripcion:descripcion||String(art.descripcion||""),bpp:Math.max(0,Number(f.dataset.bpp||art.bpp||art.bultosPorPallet||art.cantPorPallet||art.cantP)||0),vencimiento:String(f.querySelector(".t24-ve-vto")?.value||"").trim(),pallets:Math.max(0,Math.floor(Number(f.querySelector(".t24-ve-pal")?.value)||0)),bultos:Math.max(0,Math.floor(Number(f.querySelector(".t24-ve-bul")?.value)||0)),chep:activo?Math.max(0,Math.floor(Number(f.querySelector(".t24-ve-chep")?.value)||0)):0,chepActivo:activo,_chepAuto:f.dataset.chepManual!=="1",nave:String(f.querySelector(".t24-ve-nave")?.value||"").trim(),pasillo:String(f.querySelector(".t24-ve-pasillo")?.value??f.dataset.pasillo??"").trim(),posicion:String(f.querySelector(".t24-ve-posicion")?.value??f.dataset.posicion??"").trim(),lote:String(f.dataset.lote||"")});});return rows;}

function t24ViajeEditorBorrarLinea_(btn){var fila=btn?btn.closest(".t24-viaje-editor-linea"):null;if(!fila)return;fila.remove();var rows=t24ViajeEditorDomRows_();t24ViajeEditorRender_(rows);}

function t24ViajeEditorChepManual_(input){var fila=input?input.closest(".t24-viaje-editor-linea"):null;if(!fila)return;fila.dataset.chepManual="1";fila.dataset.chepPrev=String(input.value||"");}

function t24ViajeEditorPallets_(input){var fila=input?input.closest(".t24-viaje-editor-linea"):null;if(!fila||fila.dataset.chepManual==="1")return;var chk=fila.querySelector(".t24-ve-chep-on"),chep=fila.querySelector(".t24-ve-chep");if(!chk||!chk.checked||!chep)return;var pal=Math.max(0,Math.floor(Number(input.value)||0));chep.value=pal;fila.dataset.chepPrev=String(pal);}

function t24ViajeEditorChepToggle_(chk){var fila=chk?chk.closest(".t24-viaje-editor-linea"):null;if(!fila)return;var chep=fila.querySelector(".t24-ve-chep"),pal=fila.querySelector(".t24-ve-pal");if(!chep)return;if(!chk.checked){fila.dataset.chepPrev=String(chep.value||fila.dataset.chepPrev||"");chep.value="";chep.disabled=true;return;}chep.disabled=false;var previo=String(fila.dataset.chepPrev||"");chep.value=previo!==""?previo:String(Math.max(0,Math.floor(Number(pal&&pal.value)||0)));if(fila.dataset.chepManual!=="1")fila.dataset.chepPrev=String(chep.value||"");}

function t24ViajeEditorCodigo_(input){if(!input)return;input.value=String(input.value||"").replace(/\D/g,"");var fila=input.closest(".t24-viaje-editor-linea");if(!fila)return;var codigo=String(input.value||"").trim(),maestro=t24ViajeEditorMaestro_(),art=maestro[codigo]||{},desc=fila.querySelector(".t24-ve-desc");if(art&&Object.keys(art).length){if(desc&&!String(desc.value||"").trim())desc.value=String(art.descripcion||"");fila.dataset.bpp=String(Math.max(0,Number(art.bpp||art.bultosPorPallet||art.cantPorPallet||art.cantP)||0));}}

function t24ViajeEditorLeer_(){var maestro=t24ViajeEditorMaestro_(),rows=[];document.querySelectorAll("#t24ViajeEditorLineas .t24-viaje-editor-linea").forEach(function(fila){var codigo=String(fila.querySelector(".t24-ve-cod")?.value||"").trim(),descripcion=String(fila.querySelector(".t24-ve-desc")?.value||"").trim(),vencimiento=String(fila.querySelector(".t24-ve-vto")?.value||"").trim(),pallets=Math.max(0,Math.floor(Number(fila.querySelector(".t24-ve-pal")?.value)||0)),bultos=Math.max(0,Math.floor(Number(fila.querySelector(".t24-ve-bul")?.value)||0)),chk=fila.querySelector(".t24-ve-chep-on"),chepActivo=!!(chk&&chk.checked),chep=chepActivo?Math.max(0,Math.floor(Number(fila.querySelector(".t24-ve-chep")?.value)||0)):0,nave=String(fila.querySelector(".t24-ve-nave")?.value||"").trim(),art=maestro[codigo]||{},bpp=Math.max(0,Number(fila.dataset.bpp||art.bpp||art.bultosPorPallet||art.cantPorPallet||art.cantP)||0);if(!codigo||(pallets<=0&&bultos<=0))return;rows.push({lineaId:String(fila.dataset.lineaId||""),filaOrigen:Number(fila.dataset.filaOrigen)||0,codigo:codigo,descripcion:descripcion||String(art.descripcion||""),bpp:bpp,vencimiento:vencimiento,pallets:pallets,bultos:bultos,chep:chep,chepActivo:chepActivo,nave:nave,naveMovimiento:nave,pasillo:String(fila.querySelector(".t24-ve-pasillo")?.value??fila.dataset.pasillo??"").trim(),posicion:String(fila.querySelector(".t24-ve-posicion")?.value??fila.dataset.posicion??"").trim(),lote:String(fila.dataset.lote||""),tieneLote:!!String(fila.dataset.lote||"")});});return rows;}

function t24ViajeRescateKey_(dep,id){return T24_VIAJE_RESCATE_PREF_+String(dep||"").trim().toUpperCase()+"|"+String(id||"").trim();}

function t24ViajeRescateLeer_(dep,id){try{const x=JSON.parse(localStorage.getItem(t24ViajeRescateKey_(dep,id))||'null');return x&&String(x.viajeId||'')===String(id||'').trim()&&String(x.deposito||'').toUpperCase()===String(dep||'').trim().toUpperCase()?x:null;}catch(e){console.warn('Rescate de viaje ilegible. No se eliminó:',dep,id,e);return null;}}

function t24ViajeRescateBorrar_(dep,id){try{localStorage.removeItem(t24ViajeRescateKey_(dep,id));}catch(e){}}

async function t24ViajeEditorAbrir_(viaje,verificarVigencia){if(document.getElementById("modalIngresoPrecargaLog")?.classList.contains("show")){console.warn("T24: se evitó abrir Editar viaje mientras Precarga está abierta.");return;}viaje=viaje||{};var origen=String(viaje.origenViaje||"").toUpperCase(),estadoControl=String(viaje.estadoControl||"").toUpperCase(),rows=Array.isArray(viaje.rows)?viaje.rows.slice():[];if(origen==="PRE_DESPACHO"&&estadoControl!=="CONTROLADO")rows=t24ViajeEditorRowsPlan_(viaje.plan);if(!rows.length&&Array.isArray(viaje.plan))rows=t24ViajeEditorRowsPlan_(viaje.plan);rows=t24ViajeEditorExpandirIngreso_(viaje,rows);var rec=await t24ViajeRescateAplicar_(viaje,rows);if(typeof verificarVigencia==='function'&&!verificarVigencia())return;viaje=rec.viaje;rows=rec.rows;T24_VIAJE_EDITOR_=JSON.parse(JSON.stringify(viaje));var modal=t24ViajeEditorAsegurar_();document.getElementById("t24ViajeEditorTitulo").textContent=window.T24_VIAJE_EDITOR_SOLO_EDICION_===true?"✏️ EDITAR VIAJE · SIN CAMBIAR ESTADO":origen==="PRE_DESPACHO"?"✅ CONTROL / EDITAR VIAJE":"✏️ EDITAR VIAJE";document.getElementById("t24ViajeEditorSubtitulo").textContent=String(viaje.tipo||"")+" · VIAJE "+String(viaje.viajeId||"");document.getElementById("t24VeOrigen").value=viaje.origenDestino||"";document.getElementById("t24VeDt").value=viaje.dt||"";document.getElementById("t24VeOl").value=viaje.ol||"";document.getElementById("t24VePatente").value=viaje.patente||"";var chk=document.getElementById("t24VeProtegerDatos"),fecha=document.getElementById("t24VeFecha"),tipo=document.getElementById("t24VeTipo");if(chk&&fecha&&tipo){chk.checked=true;fecha.value=String(viaje.fechaMovimiento||"").split(" ")[0];tipo.value=String(viaje.tipo||"INGRESO").toUpperCase();t24VeAlternarProteccion_();}t24ViajeEditorRender_(rows);
var soloEdicion=window.T24_VIAJE_EDITOR_SOLO_EDICION_===true;
var btnFaltante=document.getElementById("t24VeBtnFaltante");
var tipoFaltante=String(viaje.tipo||"").toUpperCase();
if(btnFaltante){btnFaltante.classList.toggle("d-none",!((tipoFaltante==="EGRESO"||tipoFaltante==="INGRESO")&&String(viaje.estado||"ABIERTO").toUpperCase()==="ABIERTO"&&!soloEdicion));btnFaltante.innerHTML=tipoFaltante==="INGRESO"?'📍 AGREGAR FALTANTE CON PRECARGA <span class="fw-normal small">· elegí nave y estiba; suma stock a este viaje</span>':'📍 AGREGAR FALTANTE CON PRECARGA <span class="fw-normal small">· la app te dice de qué posición sacar</span>';}
window.T24_VIAJE_EDITOR_FIRMA_=t24ViajeEditorFirma_();
var btnGuardar=modal.querySelector('[onclick="t24ViajeEditorGuardar_(false)"]');
var btnCerrar=modal.querySelector('[onclick="t24ViajeEditorGuardar_(true)"]');
if(btnGuardar)btnGuardar.textContent=soloEdicion?'💾 GUARDAR CAMBIOS':'↩ GUARDAR ABIERTO';
if(btnCerrar)btnCerrar.classList.toggle('d-none',soloEdicion);
bootstrap.Modal.getOrCreateInstance(modal).show();}

async function t24ViajeRescateAplicar_(viaje,rows){viaje=viaje||{};const dep=String(viaje.deposito||logViajeDepositoActual_()).trim().toUpperCase(),id=String(viaje.viajeId||"").trim(),r=id?t24ViajeRescateLeer_(dep,id):null;if(!r||!Array.isArray(r.rows)||!r.rows.length)return{viaje:viaje,rows:rows};if(r.estado==="CONFIRMADO")return{viaje:viaje,rows:rows};if(String(viaje.viajeId||"").trim()!==id||String(viaje.deposito||dep).toUpperCase()!==dep){movT24AvisoIE_("El respaldo no pertenece al viaje consultado; no se aplicó.");return{viaje:viaje,rows:rows};}if(!await movT24ConfirmarIE_("⚠️ BORRADOR NO CONFIRMADO\nViaje: "+id+"\nFecha: "+new Date(Number(r.ts)||Date.now()).toLocaleString()+"\nAcción: "+(r.cerrar?"GUARDAR Y CERRAR":"GUARDAR ABIERTO")+"\n\n¿Cargar estos datos solo en el editor? NO se enviarán automáticamente."))return{viaje:viaje,rows:rows};const v=JSON.parse(JSON.stringify(viaje));if(r.cabecera){for(const k of ["origenDestino","dt","ol","patente"])if(r.cabecera[k]!==undefined)v[k]=String(r.cabecera[k]);}v.rows=JSON.parse(JSON.stringify(r.rows));return{viaje:v,rows:v.rows};}

async function t24ViajeEditorAbrirViajeId_(viajeId,deposito,forzarServidor,preconfirmado,alTerminar,modoHistorial){
 const d=String(deposito||logViajeDepositoActual_()).trim().toUpperCase(),id=String(viajeId||'').trim();
 const terminar=()=>{if(typeof alTerminar==='function')alTerminar();};
 if(!id){terminar();return;}
 const solicitud=window.T24_IE_EDITOR_ABRIR_SOLICITUD_=(Number(window.T24_IE_EDITOR_ABRIR_SOLICITUD_)||0)+1;
 const vigente=()=>Number(window.T24_IE_EDITOR_ABRIR_SOLICITUD_)===solicitud;
 const intencion=String(modoHistorial||'').toUpperCase();
 const esEdicion=intencion==='EDITAR'||(forzarServidor===true&&intencion!=='REABRIR');
 try{
 const db=t24IELocalBase_(d),pendiente=(db.eventos||[]).some(e=>String(e.viajeId||'')===id&&String(e.estado||'')==='SOLO_LOCAL');
 let v=t24IELocalDetalle_(d,id);
 const valido=v&&String(v.viajeId||'')===id&&String(v.deposito||d).toUpperCase()===d&&((Array.isArray(v.rows)&&v.rows.length>0)||(Array.isArray(v.plan)&&v.plan.length>0));
 const revisionLocal=Number(v?.revisionViaje||v?.cabecera?.[10])||0;
const revisionConfirmada=Number(db.confirmaciones?.[id]?.revisionViaje)||0;

const edicionLocal=esEdicion&&valido&&(
 (pendiente&&!!db.viajes?.[id])||
 (revisionLocal>0&&revisionConfirmada>0&&
 revisionLocal===revisionConfirmada&&
 t24IEFechaEn4Dias_(v.fechaMovimiento))
);

const localReciente=valido&&(edicionLocal||(
 String(v.estado||'').toUpperCase()==='ABIERTO'&&
 (pendiente||!!db.viajes?.[id]||
 t24IEFechaEn4Dias_(v.fechaMovimiento)||
 (LOG_VIAJES_LISTA_LOCAL_[d]||[]).some(x=>
 String(x?.viajeId||'')===id&&
 String(x?.estado||'').toUpperCase()==='ABIERTO'))
));
 if(!localReciente){
 if(typeof google==='undefined'||!google.script?.run){movT24AvisoIE_('No hay detalle local completo y no se pudo consultar JSON.');return;}
 const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 const finCarga=typeof movT24TrabajoOperacion_==='function'?movT24TrabajoOperacion_('ABIERTO','Abriendo viaje...','Consultando JSON porque no hay detalle local vigente.'):null;
 let res;
 try{
 res=await new Promise(resolve=>google.script.run.withSuccessHandler(resolve).withFailureHandler(e=>resolve({status:'ERROR',message:String(e?.message||e)})).viajesObtenerDetalleApp({deposito:d,viajeId:id,ctx}));
 }finally{
 if(finCarga)finCarga();
 }
 if(!vigente())return;
 if(res?.status!=='OK'||!res.viaje){movT24AvisoIE_(res?.message||'No se recuperó el detalle del viaje.');return;}
 v=res.viaje;
 LOG_VIAJE_DETALLE_CACHE_[d+'|'+id]={viaje:v,fecha:Date.now()};
 }
  if(String(v.estado||'').toUpperCase()==='CERRADO'&&!esEdicion){
 if(pendiente){movT24AvisoIE_('La DT está cerrada con cambios locales aún pendientes. Esperá su confirmación JSON antes de reabrir.');return;}
 if(!preconfirmado&&!await movT24ConfirmarIE_('¿Reabrir la DT '+String(v.dt||'')+' sin modificar stock?'))return;
 if(!vigente())return;
 if(typeof google==='undefined'||!google.script?.run){movT24AvisoIE_('Sin conexión no puede autorizarse la reapertura.');return;}
 const ctx=typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;
 if(!ctx?.sessionToken){movT24AvisoIE_('Falta la sesión para reabrir. Volvé a ingresar.');return;}
 let revision=Number(v.revisionViaje||v.cabecera?.[10]||db.confirmaciones?.[id]?.revisionViaje);
 if(!Number.isFinite(revision)||revision<=0){movT24AvisoIE_('Falta la revisión JSON de la DT. Volvé a consultar su histórico.');return;}
 const finReapertura=typeof movT24TrabajoOperacion_==='function'?movT24TrabajoOperacion_('ABIERTO','Reabriendo viaje...','Reabriendo la DT en JSON.'):null;
 let res;
 try{
 res=await new Promise(resolve=>google.script.run.withSuccessHandler(resolve).withFailureHandler(e=>resolve({status:'ERROR',message:String(e?.message||e)})).viajesReabrirApp({deposito:d,viajeId:id,revisionViaje:revision,ctx}));
 }finally{
 if(finReapertura)finReapertura();
 }
 if(!vigente())return;
 if(res?.status!=='OK'||!res.viaje){movT24AvisoIE_(res?.message||'No se confirmó la reapertura.');return;}
 v=res.viaje;
 const revisionReapertura=Number(res.revisionViaje||res.revisionViajes||v.revisionViaje||v.cabecera?.[10])||0;
 if(!revisionReapertura){movT24AvisoIE_('Reapertura confirmada pero falta revisión para sincronizar. Consultá nuevamente la DT.');return;}
 v.revisionViaje=revisionReapertura;
 db.confirmaciones=db.confirmaciones||{};
 const anteriorAck=db.confirmaciones[id]||{};
 db.confirmaciones[id]=Object.assign({},anteriorAck,{
 operacionId:String(anteriorAck.operacionId||'REAPERTURA_'+id),
 revisionViaje:revisionReapertura,
 revisionJSON:Number(res.revisionJSON)||Number(anteriorAck.revisionJSON)||0,
 borrado:false,
 lineaIds:Array.isArray(anteriorAck.lineaIds)?anteriorAck.lineaIds:[]
 });
 if(db.viajes?.[id])delete db.viajes[id];
 try{localStorage.setItem('T24_IE_OPERATIVO_V1_'+d,JSON.stringify(db));}
 catch(e){
 console.warn('Reapertura autorizada; no se confirmó la revisión local:',e);
 movT24AvisoIE_('La DT fue reabierta, pero no se pudo guardar la revisión local. Volvé a consultar antes de editar.');
 return;
 }
 LOG_VIAJE_DETALLE_CACHE_[d+'|'+id]={viaje:v,fecha:Date.now()};
 const lista=LOG_VIAJES_LISTA_LOCAL_[d]||logViajesLeerLocal_(d)||[];
 const filtrada=lista.filter(x=>String(x.viajeId||'')!==id);
 filtrada.push(v);
 LOG_VIAJES_LISTA_LOCAL_[d]=filtrada;
 logViajesRenderAbiertos_(filtrada,'LOCAL');
 }
 if(!vigente())return;
 window.T24_VIAJE_EDITOR_SOLO_EDICION_=esEdicion||intencion==='REABRIR';
 await Promise.resolve(t24ViajeEditorAbrir_(v,vigente));
 }finally{terminar();}
}

// Foto de lo que muestra el editor, para saber si hay cambios sin guardar antes de agregar un faltante.
function t24ViajeEditorFirma_(){try{return JSON.stringify({rows:t24ViajeEditorLeer_(),cab:["t24VeOrigen","t24VeDt","t24VeOl","t24VePatente","t24VeFecha","t24VeTipo"].map(function(id){var el=document.getElementById(id);return String(el?el.value:"");})});}catch(e){return"";}}

function t24ViajeEditorGuardar_(cerrar){
 const v=T24_VIAJE_EDITOR_;if(!v)return;
 const dep=String(v.deposito||logViajeDepositoActual_()).trim().toUpperCase(),id=String(v.viajeId||'').trim();
 const rows=t24ViajeEditorLeer_(),origen=String(v.origenViaje||'').toUpperCase();
 const soloEdicion=window.T24_VIAJE_EDITOR_SOLO_EDICION_===true;
if(cerrar&&origen==='PRE_DESPACHO'&&soloEdicion&&String(v.estadoControl||'').toUpperCase()!=='CONTROLADO')return movT24AvisoIE_('Esta precarga está pendiente de control. Abrila desde viajes abiertos para controlar y cerrar.');
 const nuevo=Object.assign({},v,{
 origenDestino:String(document.getElementById('t24VeOrigen')?.value||'').trim(),
 dt:String(document.getElementById('t24VeDt')?.value||'').trim(),ol:String(document.getElementById('t24VeOl')?.value||'').trim(),
 patente:String(document.getElementById('t24VePatente')?.value||'').trim().toUpperCase(),
 fechaMovimiento:String(document.getElementById('t24VeFecha')?.value||v.fechaMovimiento||'').trim(),
 tipo:String(document.getElementById('t24VeTipo')?.value||v.tipo||'').trim().toUpperCase(),
 rows:rows,estado:soloEdicion?String(v.estado||'ABIERTO').toUpperCase():(cerrar?'CERRADO':'ABIERTO'),
 estadoControl:!soloEdicion&&(!cerrar||origen==='PRE_DESPACHO')?'CONTROLADO':v.estadoControl,
 ultimaActualizacion:new Date().toLocaleString('es-AR')
 });
 if(!t24IELocalGuardar_(dep,soloEdicion?'EDICION':cerrar?'CIERRE':origen==='PRE_DESPACHO'?'CONTROL':'EDICION',nuevo,{rows}))return;
window.T24_VIAJE_EDITOR_SOLO_EDICION_=false;
 T24_VIAJE_EDITOR_=null;const m=document.getElementById('modalViajeEditorUnico');if(m)bootstrap.Modal.getOrCreateInstance(m).hide();
}

