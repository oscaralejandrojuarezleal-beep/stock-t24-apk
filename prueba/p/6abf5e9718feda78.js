
// reporte-frescura-fefo — funciones de Index (origen: Index). Sin cambios de lógica.
let fefoUltimaRespuestaAnalisisIndex=null;

let fefoAjustesManualesIndex_={};

let fefoCsvGenerandoIndex_=false;

function fefoBloquearAccionesCsvIndex_(bloquear){const ids=["btnFefoGenerarCsv","btnFefoDescargarCsv","btnFefoEnviarMail"];ids.forEach(function(id){const btn=document.getElementById(id);if(btn){btn.disabled=bloquear===true;}});const btnGenerar=document.getElementById("btnFefoGenerarCsv");if(btnGenerar){btnGenerar.innerText=bloquear===true?"⏳ Generando CSV...":"⚙️ Generar CSV";}}

function fefoSetEstadoIndex(tipo,mensaje){const el=document.getElementById("estadoFefo");if(!el)return;el.classList.remove("d-none");el.className="alert small";if(tipo==="OK"){el.classList.add("alert-success");}else if(tipo==="ERROR"){el.classList.add("alert-danger");}else if(tipo==="WARN"){el.classList.add("alert-warning");}else{el.classList.add("alert-info");}el.innerText=mensaje||"";}

let fefoTimerProgresoIndex=null;

function fefoMostrarProgresoIndex_(textoInicial){const box=document.getElementById("progresoFefoBox");const bar=document.getElementById("progresoFefoBar");const txt=document.getElementById("progresoFefoTexto");if(box)box.classList.remove("d-none");if(bar){bar.style.width="5%";bar.innerText="5%";}if(txt){txt.innerText=textoInicial||"Preparando...";}if(fefoTimerProgresoIndex){clearInterval(fefoTimerProgresoIndex);}let p=5;fefoTimerProgresoIndex=setInterval(function(){p+=p<60?7:3;if(p>=90){p=90;clearInterval(fefoTimerProgresoIndex);fefoTimerProgresoIndex=null;}if(bar){bar.style.width=p+"%";bar.innerText=p+"%";}},900);}

function fefoFinalizarProgresoIndex_(mensajeFinal){const bar=document.getElementById("progresoFefoBar");const txt=document.getElementById("progresoFefoTexto");if(fefoTimerProgresoIndex){clearInterval(fefoTimerProgresoIndex);fefoTimerProgresoIndex=null;}if(bar){bar.style.width="100%";bar.innerText="100%";}if(txt){txt.innerText=mensajeFinal||"Proceso finalizado.";}}

function fefoErrorProgresoIndex_(mensajeError){const bar=document.getElementById("progresoFefoBar");const txt=document.getElementById("progresoFefoTexto");if(fefoTimerProgresoIndex){clearInterval(fefoTimerProgresoIndex);fefoTimerProgresoIndex=null;}if(bar){bar.style.width="100%";bar.innerText="Error";}if(txt){txt.innerText=mensajeError||"Proceso finalizado con error.";}}

function fefoAbrirLinkIndex_(url){if(!url)return false;const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();document.body.removeChild(a);return true;}

function fefoDepositoActivoIndex_(){try{if(typeof window.obtenerDepositoActivo==="function"){return window.obtenerDepositoActivo();}if(usuarioActivo&&usuarioActivo.deposito){return usuarioActivo.deposito;}const cmb=document.getElementById("cmbDepositoAdmin");if(cmb&&cmb.value){return cmb.value;}const lbl=document.getElementById("lblDepositoActivo");if(lbl&&lbl.innerText&&lbl.innerText!=="SIN DEPÓSITO"){return lbl.innerText.trim();}return"CAMPANA";}catch(e){return"CAMPANA";}}

function fefoInicializarIndex(){fefoEvoInyectarUi_();const dep=fefoDepositoActivoIndex_();const lbl=document.getElementById("fefoDepositoActivo");if(lbl){lbl.innerText=dep;}if(fefoCsvGenerandoIndex_){fefoBloquearAccionesCsvIndex_(true);fefoSetEstadoIndex("INFO","⏳ CSV FEFO todavía generándose. Podés seguir usando la aplicación.");return;}fefoBloquearAccionesCsvIndex_(false);fefoSetEstadoIndex("INFO","FEFO listo. Cerrá semana, analizá, ajustá sugerido y generá CSV.");}

async function fefoCerrarSemanaIndex(confirmarDuplicado){const deposito=fefoDepositoActivoIndex_();if(!deposito||deposito==="TODOS"){fefoSetEstadoIndex("ERROR","FEFO no se cierra con TODOS. Elegí CAMPANA o ESCOBAR 2.");return;}const ok=(await t24Confirmar("¿Cerrar semana FEFO para "+deposito+"?\n\n"+"Esto lee FRESCURA_AJUSTADA y agrega el cierre en la hoja FEFO.\n"+"No toca STOCK_PROCESADO ni Actualizar Base."));if(!ok)return;fefoSetEstadoIndex("INFO","Cerrando semana FEFO...");google.script.run.withSuccessHandler(async function(res){if(!res){fefoSetEstadoIndex("ERROR","No hubo respuesta del servidor.");return;}if(res.status==="DUPLICADO"){const repetir=(await t24Confirmar(res.message+"\n\n"+"¿Querés forzar otro cierre para la misma fecha?"));if(repetir){fefoCerrarSemanaForzadaIndex_();}else{fefoSetEstadoIndex("WARN",res.message);}return;}if(res.status!=="OK"){fefoSetEstadoIndex("ERROR",res.message||"No se pudo cerrar FEFO.");return;}fefoSetEstadoIndex("OK",res.message||"Cierre FEFO generado.");fefoCargarAnalisisIndex();}).withFailureHandler(function(err){fefoSetEstadoIndex("ERROR","Error cerrando FEFO: "+(err.message||err));}).fefoCerrarSemanaDesdeFrescuraAjustadaApp({deposito:deposito,confirmarDuplicado:!!confirmarDuplicado});}

function fefoCerrarSemanaForzadaIndex_(){const deposito=fefoDepositoActivoIndex_();fefoSetEstadoIndex("INFO","Forzando cierre FEFO...");google.script.run.withSuccessHandler(function(res){if(!res||res.status!=="OK"){fefoSetEstadoIndex("ERROR",res&&res.message?res.message:"No se pudo forzar el cierre FEFO.");return;}fefoSetEstadoIndex("OK",res.message||"Cierre FEFO generado.");fefoCargarAnalisisIndex();}).withFailureHandler(function(err){fefoSetEstadoIndex("ERROR","Error forzando cierre FEFO: "+(err.message||err));}).fefoCerrarSemanaDesdeFrescuraAjustadaApp({deposito:deposito,confirmarDuplicado:true});}

function fefoCargarAnalisisIndex(){const deposito=fefoDepositoActivoIndex_();const semanas=document.getElementById("fefoFiltroSemanas")?document.getElementById("fefoFiltroSemanas").value:"2";const estado=document.getElementById("fefoFiltroEstado")?document.getElementById("fefoFiltroEstado").value:"TODOS";const codigo=document.getElementById("fefoFiltroCodigo")?document.getElementById("fefoFiltroCodigo").value.trim():"";const lbl=document.getElementById("fefoDepositoActivo");if(lbl)lbl.innerText=deposito;fefoSetEstadoIndex("INFO","Generando análisis FEFO...");google.script.run.withSuccessHandler(function(res){fefoUltimaRespuestaAnalisisIndex=res||null;if(!res||res.status!=="OK"){fefoSetEstadoIndex("ERROR",res&&res.message?res.message:"No se pudo generar análisis FEFO.");fefoRenderAnalisisIndex(null);return;}fefoSetEstadoIndex("OK",res.message||"Análisis FEFO generado.");fefoRenderAnalisisIndex(res);}).withFailureHandler(function(err){fefoSetEstadoIndex("ERROR","Error generando análisis FEFO: "+(err.message||err));fefoRenderAnalisisIndex(null);}).fefoGenerarAnalisisApp({deposito:deposito,semanas:semanas,estado:estado,codigo:codigo});}

function fefoClaveAjusteIndex_(codigo,mes,semana,deposito){return String(deposito||fefoDepositoActivoIndex_()||"").trim()+"||"+String(codigo||"").trim()+"||"+String(mes||"").trim()+"||"+String(semana||"").trim();}

function fefoRegistrarEdicionAjusteIndex_(inp){if(!inp)return;const fila=inp.closest("tr");if(!fila)return;const adj=fila.querySelector(".fefo-ajuste");const com=fila.querySelector(".fefo-comentario");if(!adj)return;const deposito=fefoDepositoActivoIndex_(),codigo=String(adj.dataset.codigo||"").trim(),mes=String(adj.dataset.mes||"").trim(),semana=String(adj.dataset.semana||"").trim(),key=fefoClaveAjusteIndex_(codigo,mes,semana,deposito),actual=Number(adj.dataset.real||0),bultos=Math.max(0,Math.round(Number(adj.value||0))),comentario=String(com?com.value:"").trim();if(bultos===actual&&!comentario){delete fefoAjustesManualesIndex_[key];return;}fefoAjustesManualesIndex_[key]={deposito:deposito,codigo:codigo,fechaVto:mes,mesFefo:mes,semana:semana,semanaActual:semana,bultos:bultos,comentario:comentario,manual:true};}

function fefoRenderAnalisisIndex(res){const resumen=document.getElementById("resumenFefo");const cont=document.getElementById("contenedorFefoAnalisis");if(resumen)resumen.innerHTML="";if(cont)cont.innerHTML="";if(!res||!Array.isArray(res.filasAnalisis)){if(cont){cont.innerHTML=`\n        <div class="alert alert-light border small">\n          Sin análisis FEFO para mostrar.\n        </div>`;}return;}const filas=res.filasAnalisis||[];const total=filas.length;const errores=filas.filter(function(r){return String(r.fefoOk||"").toUpperCase()==="NO";}).length;const ok=total-errores;if(resumen){resumen.innerHTML=`\n      <div class="col-6 col-md-3">\n        <div class="border rounded bg-light p-2 text-center">\n          <div class="small text-muted">Filas</div>\n          <div class="fs-5 fw-bold">${total}</div>\n        </div>\n      </div>\n\n      <div class="col-6 col-md-3">\n        <div class="border rounded bg-light p-2 text-center">\n          <div class="small text-muted">FEFO OK</div>\n          <div class="fs-5 fw-bold text-success">${ok}</div>\n        </div>\n      </div>\n\n      <div class="col-6 col-md-3">\n        <div class="border rounded bg-light p-2 text-center">\n          <div class="small text-muted">Observados</div>\n          <div class="fs-5 fw-bold text-danger">${errores}</div>\n        </div>\n      </div>\n\n      <div class="col-6 col-md-3">\n        <div class="border rounded bg-light p-2 text-center">\n          <div class="small text-muted">Depósito</div>\n          <div class="fs-6 fw-bold">${fefoEsc_(res.deposito||fefoDepositoActivoIndex_())}</div>\n        </div>\n      </div>\n    `;}if(!filas.length){if(cont){cont.innerHTML=`\n        <div class="alert alert-light border small">\n          No hay filas para los filtros aplicados.\n        </div>`;}return;}let html=`\n    <div class="table-responsive">\n      <table class="table table-sm table-bordered align-middle">\n        <thead class="table-dark">\n          <tr>\n            <th>Código</th>\n            <th>Mes FEFO</th>\n            <th>Sem. anterior</th>\n            <th>Sem. actual</th>\n            <th>Cambio</th>\n            <th>OK</th>\n            <th>Estado</th>\n            <th>Qué pasó</th>\n            <th style="min-width:130px;">Sugerido bultos</th>\n            <th style="min-width:220px;">Comentario</th>\n          </tr>\n        </thead>\n        <tbody>\n  `;filas.forEach(function(r,i){const fefoOk=String(r.fefoOk||"").toUpperCase();const clase=fefoOk==="NO"?"table-danger":"";const deposito=res.deposito||fefoDepositoActivoIndex_();const mes=String(r.mesFefo||r.fechaVto||"");const semana=String(r.semanaActual||"");const key=fefoClaveAjusteIndex_(r.codigo,mes,semana,deposito);const manual=fefoAjustesManualesIndex_[key]||null;const valorAjuste=manual?manual.bultos:r.bultosAjustado;const valorComentario=manual?manual.comentario:(r.comentario||"");html+=`<tr class="${clase}"><td class="fw-bold">${fefoEsc_(r.codigo)}</td><td>${fefoEsc_(mes)}</td><td class="text-end">${fefoNumFmt_(r.bultosAnterior)}</td><td class="text-end">${fefoNumFmt_(r.bultosActual)}</td><td class="text-end">${fefoNumFmt_(r.cambio)}</td><td class="text-center fw-bold">${fefoEsc_(r.fefoOk)}</td><td>${fefoEsc_(r.estado)}</td><td class="small">${fefoEsc_(r.detalle)}</td><td><input type="number" class="form-control form-control-sm text-end fefo-ajuste" min="0" step="1" value="${fefoEsc_(valorAjuste)}" data-real="${fefoEscAttr_(r.bultosActual)}" data-codigo="${fefoEscAttr_(r.codigo)}" data-mes="${fefoEscAttr_(mes)}" data-semana="${fefoEscAttr_(semana)}" oninput="fefoRegistrarEdicionAjusteIndex_(this)" onchange="fefoRegistrarEdicionAjusteIndex_(this)"></td><td><input type="text" class="form-control form-control-sm fefo-comentario" value="${fefoEscAttr_(valorComentario)}" placeholder="Comentario..." data-codigo="${fefoEscAttr_(r.codigo)}" data-mes="${fefoEscAttr_(mes)}" data-semana="${fefoEscAttr_(semana)}" oninput="fefoRegistrarEdicionAjusteIndex_(this)" onchange="fefoRegistrarEdicionAjusteIndex_(this)"></td></tr>`;});html+=`\n        </tbody>\n      </table>\n    </div>\n  `;if(cont)cont.innerHTML=html;}

function fefoRecolectarAjustesVisiblesIndex_(){const deposito=fefoDepositoActivoIndex_(),reales={},porKey={};let semanaActiva="";if(fefoUltimaRespuestaAnalisisIndex&&Array.isArray(fefoUltimaRespuestaAnalisisIndex.filasAnalisis)){fefoUltimaRespuestaAnalisisIndex.filasAnalisis.forEach(function(r){const semana=String(r.semanaActual||"").trim();if(!semanaActiva&&semana)semanaActiva=semana;const key=fefoClaveAjusteIndex_(r.codigo,r.mesFefo||r.fechaVto,semana,deposito);reales[key]=Number(r.bultosActual||0);});}Array.from(document.querySelectorAll(".fefo-ajuste")).forEach(function(inp){const fila=inp.closest("tr"),com=fila?fila.querySelector(".fefo-comentario"):null,codigo=String(inp.dataset.codigo||"").trim(),mes=String(inp.dataset.mes||"").trim(),semana=String(inp.dataset.semana||"").trim(),key=fefoClaveAjusteIndex_(codigo,mes,semana,deposito),bultos=Math.max(0,Math.round(Number(inp.value||0))),comentario=String(com?com.value:"").trim(),conoceReal=Object.prototype.hasOwnProperty.call(reales,key),real=conoceReal?reales[key]:null;if(conoceReal&&bultos===real&&!comentario)return;porKey[key]={codigo:codigo,fechaVto:mes,mesFefo:mes,semana:semana,semanaActual:semana,bultos:bultos,comentario:comentario};});Object.keys(fefoAjustesManualesIndex_).forEach(function(key){const a=fefoAjustesManualesIndex_[key];if(!a||String(a.deposito||"")!==String(deposito||""))return;if(semanaActiva&&String(a.semanaActual||a.semana||"")!==semanaActiva)return;porKey[key]={codigo:a.codigo,fechaVto:a.fechaVto,mesFefo:a.mesFefo,semana:a.semana,semanaActual:a.semanaActual,bultos:a.bultos,comentario:a.comentario};});return Object.keys(porKey).map(function(key){return porKey[key];});}

async function fefoGuardarAjustesIndex(){const deposito=fefoDepositoActivoIndex_();const ajustes=fefoRecolectarAjustesVisiblesIndex_();const btn=document.getElementById("btnFefoGuardarAjustes");if(!ajustes.length){fefoSetEstadoIndex("WARN","No hay ajustes distintos del stock actual para guardar.");return;}const ok=(await t24Confirmar("¿Guardar "+ajustes.length+" ajuste(s) FEFO para "+deposito+"?\n\n"+"Solo se guardarán los cambios. "+"El CSV se genera después con su botón."));if(!ok)return;if(btn){btn.disabled=true;}fefoSetEstadoIndex("INFO","Guardando ajustes FEFO...");fefoMostrarProgresoIndex_("Guardando solamente los cambios en FEFO...");google.script.run.withSuccessHandler(function(res){if(btn){btn.disabled=false;}if(!res||res.status!=="OK"){const msg=res&&res.message?res.message:"No se pudieron guardar ajustes FEFO.";fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);return;}ajustes.forEach(function(a){delete fefoAjustesManualesIndex_[fefoClaveAjusteIndex_(a.codigo,a.mesFefo||a.fechaVto,a.semanaActual||a.semana,deposito)];});const msg=res.message||"Ajustes FEFO guardados.";fefoSetEstadoIndex("OK",msg);fefoFinalizarProgresoIndex_(msg);}).withFailureHandler(function(err){if(btn){btn.disabled=false;}const msg="Error guardando ajustes FEFO: "+(err.message||err);fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);}).fefoGuardarAjustesApp({deposito:deposito,ajustes:ajustes});}

function fefoGenerarCsvIndex(){const deposito=fefoDepositoActivoIndex_();if(!deposito||deposito==="TODOS"){fefoSetEstadoIndex("ERROR","Elegí CAMPANA o ESCOBAR 2 para generar CSV.");return;}if(fefoCsvGenerandoIndex_){fefoSetEstadoIndex("WARN","El CSV FEFO ya se está generando. Esperá a que termine el proceso actual.");return;}fefoCsvGenerandoIndex_=true;fefoBloquearAccionesCsvIndex_(true);fefoSetEstadoIndex("INFO","Generando CSV FEFO para "+deposito+"... Podés seguir usando la aplicación.");fefoMostrarProgresoIndex_("Generando archivo CSV FEFO. Podés navegar por otros módulos mientras termina...");google.script.run.withSuccessHandler(function(res){fefoCsvGenerandoIndex_=false;fefoBloquearAccionesCsvIndex_(false);if(!res||res.status!=="OK"){const msg=res&&res.message?res.message:"No se pudo generar CSV FEFO.";fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);return;}const nombre=res.nombreArchivo||"FEFO.csv";const msgOk="Archivo FEFO generado correctamente: "+nombre+" | Filas: "+(res.filas||0);fefoSetEstadoIndex("OK",msgOk);fefoFinalizarProgresoIndex_(msgOk);if(res.url){fefoAbrirLinkIndex_(res.url);}}).withFailureHandler(function(err){fefoCsvGenerandoIndex_=false;fefoBloquearAccionesCsvIndex_(false);const msg="Error generando CSV FEFO: "+(err&&err.message?err.message:err);fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);}).fefoGenerarCsvApp({deposito:deposito});}

function fefoDescargarCsvIndex(){const deposito=fefoDepositoActivoIndex_();if(!deposito||deposito==="TODOS"){fefoSetEstadoIndex("ERROR","Elegí CAMPANA o ESCOBAR 2 para descargar CSV.");return;}fefoSetEstadoIndex("INFO","Buscando último CSV FEFO para "+deposito+"...");fefoMostrarProgresoIndex_("Preparando link de descarga FEFO...");google.script.run.withSuccessHandler(function(res){if(!res||res.status!=="OK"){const msg=res&&res.message?res.message:"No se pudo preparar CSV FEFO.";fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);return;}if(!res.url){const msgSinUrl="CSV generado, pero no llegó link de Drive.";fefoSetEstadoIndex("ERROR",msgSinUrl);fefoErrorProgresoIndex_(msgSinUrl);return;}const nombre=res.nombreArchivo||"FEFO.csv";const msgOk="CSV FEFO listo para descargar: "+nombre+" | Filas: "+(res.filas||0);fefoSetEstadoIndex("OK",msgOk);fefoFinalizarProgresoIndex_(msgOk);fefoAbrirLinkIndex_(res.url);}).withFailureHandler(function(err){const msg="Error descargando CSV FEFO: "+(err.message||err);fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);}).fefoObtenerCsvDescargaApp({deposito:deposito});}

async function fefoEnviarMailIndex(){const deposito=fefoDepositoActivoIndex_();if(!deposito||deposito==="TODOS"){fefoSetEstadoIndex("ERROR","Elegí CAMPANA o ESCOBAR 2 para enviar mail FEFO.");return;}const ok=(await t24Confirmar("¿Enviar mail FEFO para "+deposito+"?\n\n"+"Se genera el CSV y se envía usando la configuración FEFO."));if(!ok)return;fefoSetEstadoIndex("INFO","Generando CSV y enviando mail FEFO para "+deposito+"...");fefoMostrarProgresoIndex_("Generando archivo y enviando mail. Esto puede tardar...");google.script.run.withSuccessHandler(function(res){if(!res||res.status!=="OK"){const msg=res&&res.message?res.message:"No se pudo enviar mail FEFO.";fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);return;}const msgOk=(res.message||"Mail FEFO enviado correctamente.")+" Archivo: "+(res.nombreArchivo||"FEFO.csv")+" | Filas: "+(res.filas||0);fefoSetEstadoIndex("OK",msgOk);fefoFinalizarProgresoIndex_(msgOk);}).withFailureHandler(function(err){const msg="Error enviando mail FEFO: "+(err.message||err);fefoSetEstadoIndex("ERROR",msg);fefoErrorProgresoIndex_(msg);}).fefoEnviarMailApp({deposito:deposito});}

function fefoEsc_(v){return String(v===null||v===undefined?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}

function fefoEscAttr_(v){return fefoEsc_(v).replace(/"/g,"&quot;");}

function fefoNumFmt_(v){const n=Number(v||0);return n.toLocaleString("es-AR",{maximumFractionDigits:0});}
// =========================================================================
// FEFO › EVOLUCIÓN SEMANAL
// Por depósito, código y vencimiento: bultos reportados cada semana
// (arriba el número de semana). Se ve en pantalla y se descarga para Excel.
// =========================================================================
let fefoEvoUltimo_=null;

function fefoEvoInyectarUi_(){
  if(document.getElementById("fefoEvoCard"))return;
  const ancla=document.getElementById("contenedorFefoAnalisis");
  if(!ancla)return;
  const card=ancla.closest(".card")||ancla.parentElement;
  const div=document.createElement("div");
  div.id="fefoEvoCard";
  div.className="card shadow-sm border-0 mt-3";
  const dep=fefoDepositoActivoIndex_();
  div.innerHTML=`
    <div class="card-body">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <div>
          <div class="fw-bold">📈 Evolución semanal reportada</div>
          <div class="small text-muted">Bultos por código y vencimiento en cada semana FEFO (lo que se reportó en el CSV).</div>
        </div>
      </div>
      <div class="row g-2 align-items-end mb-2">
        <div class="col-6 col-md-3">
          <label class="form-label small mb-0">Depósito</label>
          <select id="fefoEvoDeposito" class="form-select form-select-sm">
            <option value="CAMPANA"${dep==="CAMPANA"?" selected":""}>CAMPANA</option>
            <option value="ESCOBAR 2"${dep==="ESCOBAR 2"?" selected":""}>ESCOBAR 2</option>
            <option value="TODOS">AMBOS</option>
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label small mb-0">Semanas</label>
          <select id="fefoEvoSemanas" class="form-select form-select-sm">
            <option value="8">8</option>
            <option value="12" selected>12</option>
            <option value="26">26</option>
            <option value="52">52</option>
          </select>
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small mb-0">Código (opcional)</label>
          <input id="fefoEvoCodigo" class="form-control form-control-sm" inputmode="numeric" placeholder="Todos">
        </div>
        <div class="col-6 col-md-4 d-flex gap-2">
          <button id="btnFefoEvoVer" type="button" class="btn btn-sm btn-outline-primary fw-bold" onclick="fefoEvoCargar_(false)">👁 Ver</button>
          <button id="btnFefoEvoBajar" type="button" class="btn btn-sm btn-success fw-bold" onclick="fefoEvoCargar_(true)">⬇️ Descargar Excel</button>
        </div>
      </div>
      <div id="fefoEvoEstado" class="small text-muted mb-2"></div>
      <div id="fefoEvoTabla" class="table-responsive" style="max-height:60vh;"></div>
    </div>`;
  card.parentElement.insertBefore(div,card.nextSibling);
}

function fefoEvoCargar_(descargar){
  const dep=(document.getElementById("fefoEvoDeposito")||{}).value||fefoDepositoActivoIndex_();
  const semanas=(document.getElementById("fefoEvoSemanas")||{}).value||"12";
  const codigo=String((document.getElementById("fefoEvoCodigo")||{}).value||"").replace(/\D/g,"");
  const estado=document.getElementById("fefoEvoEstado");
  const btns=["btnFefoEvoVer","btnFefoEvoBajar"].map(function(id){return document.getElementById(id);});
  const clave=[dep,semanas,codigo].join("|");
  if(fefoEvoUltimo_&&fefoEvoUltimo_.clave===clave){
    fefoEvoRender_(fefoEvoUltimo_.res);
    if(descargar)fefoEvoDescargar_(fefoEvoUltimo_.res);
    return;
  }
  btns.forEach(function(b){if(b)b.disabled=true;});
  if(estado)estado.innerText="⏳ Armando evolución semanal...";
  google.script.run.withSuccessHandler(function(res){
    btns.forEach(function(b){if(b)b.disabled=false;});
    if(!res||res.status!=="OK"){if(estado)estado.innerText="❌ "+(res&&res.message?res.message:"No se pudo armar la evolución.");return;}
    fefoEvoUltimo_={clave:clave,res:res};
    fefoEvoRender_(res);
    if(descargar)fefoEvoDescargar_(res);
  }).withFailureHandler(function(err){
    btns.forEach(function(b){if(b)b.disabled=false;});
    if(estado)estado.innerText="❌ Error: "+(err&&err.message?err.message:err);
  }).fefoEvolucionSemanalApp({deposito:dep,semanas:semanas,codigo:codigo});
}

function fefoEvoRender_(res){
  const estado=document.getElementById("fefoEvoEstado"),cont=document.getElementById("fefoEvoTabla");
  if(!cont)return;
  const semanas=res.semanas||[],filas=res.filas||[];
  const sinCsv=semanas.filter(function(s){return Object.keys(s.origen||{}).some(function(d){return s.origen[d]==="CIERRE";});}).map(function(s){return s.label;});
  if(estado){
    estado.innerText=filas.length+" líneas · "+semanas.length+" semanas · "+res.generado+
      (sinCsv.length?" · Sin CSV (se usó el cierre): "+sinCsv.join(", "):"")+
      ((res.avisos||[]).length?" · "+res.avisos.join(" "):"");
  }
  if(!semanas.length||!filas.length){cont.innerHTML='<div class="alert alert-light border small mb-0">No hay semanas reportadas para ese filtro.</div>';return;}
  const ambos=res.deposito==="TODOS";
  let html='<table class="table table-sm table-bordered align-middle mb-0" style="font-size:.8rem;"><thead class="table-dark" style="position:sticky;top:0;"><tr>'+
    (ambos?'<th>Depósito</th>':'')+'<th>Código</th><th>Descripción</th><th>Vto</th>'+
    semanas.map(function(s){return '<th class="text-center" title="Ciclo desde '+fefoEscAttr_(s.desde)+'">'+fefoEsc_(s.label)+'<div class="fw-normal" style="font-size:.7rem;">'+fefoEsc_(String(s.desde||"").slice(0,5))+'</div></th>';}).join("")+
    '</tr></thead><tbody>';
  filas.forEach(function(r){
    html+='<tr>'+(ambos?'<td>'+fefoEsc_(r.deposito)+'</td>':'')+'<td class="fw-bold">'+fefoEsc_(r.codigo)+'</td><td class="small">'+fefoEsc_(r.descripcion)+'</td><td>'+fefoEsc_(r.vto)+'</td>'+
      r.valores.map(function(v){return '<td class="text-end">'+(v===null?'<span class="text-muted">–</span>':fefoNumFmt_(v))+'</td>';}).join("")+'</tr>';
  });
  html+='</tbody></table>';
  cont.innerHTML=html;
}

function fefoEvoDescargar_(res){
  const semanas=res.semanas||[],filas=res.filas||[];
  if(!filas.length){fefoSetEstadoIndex("WARN","No hay datos para descargar.");return;}
  const q=function(v){v=String(v===null||v===undefined?"":v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
  const lineas=[];
  lineas.push(["Depósito","Código","Descripción","Vencimiento"].concat(semanas.map(function(s){return "Semana "+s.numero+" ("+s.desde+")";})).map(q).join(";"));
  filas.forEach(function(r){
    lineas.push([r.deposito,r.codigo,r.descripcion,r.vto].concat(r.valores.map(function(v){return v===null?"":v;})).map(q).join(";"));
  });
  const contenido="﻿"+lineas.join("\r\n");
  const hoy=new Date(),f=hoy.getFullYear()+String(hoy.getMonth()+1).padStart(2,"0")+String(hoy.getDate()).padStart(2,"0");
  const nombre="FEFO_EVOLUCION_"+String(res.deposito||"").replace(/\s+/g,"_")+"_"+f+".csv";
  const blob=new Blob([contenido],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=nombre;document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(url);},1500);
}

