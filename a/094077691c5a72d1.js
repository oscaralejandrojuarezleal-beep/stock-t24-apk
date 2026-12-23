
// 08/12/2026: PENDIENTES COLGADOS. Viajes que el sistema cerró solo (más de 3 días con actividad sin movimiento).
// La lista llega con la sincronización global (sin llamadas extra). Se marcan como resueltos acá.
window.T24_VJ_COLGADOS_=window.T24_VJ_COLGADOS_||{};
function t24VjColgadosPanel_(c){
 c=c||document.getElementById("contenedorViajesAbiertosLog");if(!c||!c.parentNode)return;
 const dep=logViajeDepositoActual_(),lista=(window.T24_VJ_COLGADOS_[dep]||[]);
 let p=document.getElementById("t24VjColgados");
 if(!lista.length){if(p)p.remove();return;}
 if(!p){p=document.createElement("details");p.id="t24VjColgados";p.className="border border-warning rounded bg-warning-subtle px-2 py-1 mb-2 small";c.parentNode.insertBefore(p,c);}
 const esc=function(x){return String(x==null?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;");};
 const sinControl=lista.filter(function(x){return x.noControlado;}).length;
 p.innerHTML='<summary class="fw-bold" style="cursor:pointer">⚠ Viajes cerrados automáticamente para revisar: '+lista.length+(sinControl?' · '+sinControl+' sin controlar':'')+'</summary>'+
  '<div class="mt-1">'+lista.map(function(x){return '<div class="d-flex flex-wrap align-items-center gap-2 border-top py-1"><span><b>DT '+esc(x.dt)+'</b> · '+esc(x.tipo)+' · '+esc(x.destino)+' · '+esc(x.patente)+'</span><span class="text-muted">último movimiento '+esc(x.ultimo)+' · cerrado '+esc(x.cerrado)+' · '+esc(x.usuario)+'</span>'+(x.noControlado?'<span class="badge bg-danger">no controlado</span>':'<span class="badge bg-success">controlado</span>')+'<button type="button" class="btn btn-sm btn-outline-success py-0 ms-auto" onclick="t24VjColgadoResolver_(\''+esc(x.id)+'\',this)">✔ Resuelto</button></div>';}).join("")+
  '<div class="text-muted mt-1">Se cerraron sin mover stock. Revisalos y marcá "Resuelto" cuando estén en orden.</div></div>';
}
function t24VjColgadoResolver_(id,b){
 const dep=logViajeDepositoActual_(),ctx=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;
 b.disabled=true;
 google.script.run.withSuccessHandler(function(r){if(r&&r.status==="OK"){window.T24_VJ_COLGADOS_[dep]=r.colgados||[];t24VjColgadosPanel_();}else{b.disabled=false;alert(r&&r.message||"No se pudo marcar.");}}).withFailureHandler(function(e){b.disabled=false;alert(String(e&&e.message||e));}).viajesColgadoResolverApp({ctx:ctx,deposito:dep,id:id});
}
(function(){let n=0;(function enganchar(){const g=window.t24GlobalProcesarRespuesta_;if(typeof g!=="function"){if(n++<120)setTimeout(enganchar,1000);return;}if(g.__vjColgados)return;
 const w=function(res,deposito){const salida=g.apply(this,arguments);try{if(res&&res.status==="OK"&&Array.isArray(res.viajesColgados)){const dep=String(res.deposito||deposito||"").toUpperCase();if(dep){window.T24_VJ_COLGADOS_[dep]=res.viajesColgados;t24VjColgadosPanel_();}}}catch(e){}return salida;};
 Object.keys(g).forEach(function(k){w[k]=g[k];});w.__vjColgados=true;window.t24GlobalProcesarRespuesta_=w;})();})();

