
// 08/12/2026: depósitos nuevos. La lista sale del servidor (los dos de siempre + los creados desde acá).
function laDepCargarLista_(cb){google.script.run.withSuccessHandler(function(r){const s=document.getElementById("laDeposito");if(r&&r.ok&&s){(r.depositos||[]).forEach(function(d){if(![].some.call(s.options,function(o){return o.value===d;})){const o=document.createElement("option");o.value=d;o.textContent=d+((r.nuevos||[]).indexOf(d)>=0?" (nuevo)":"");s.appendChild(o);}});}if(cb)cb();}).withFailureHandler(function(){if(cb)cb();}).layoutAdminDepositosApp({});}
async function laDepCrear_(){const n=String(document.getElementById("laDepNuevo").value||"").trim().toUpperCase();if(!n)return alert("Escribí el nombre del depósito nuevo.");
 if(!(await t24Confirmar("¿Crear el depósito "+n+"? Se crea su mapa vacío y después le cargás las naves.")))return;layoutAdminSetEstado_("Creando depósito "+n+"…","");
 google.script.run.withSuccessHandler(function(r){if(!r||!r.ok){layoutAdminSetEstado_((r&&r.mensaje)||"No se pudo crear.","error");return;}document.getElementById("laDepNuevo").value="";
  laDepCargarLista_(function(){const s=document.getElementById("laDeposito");if(s)s.value=r.deposito;layoutAdminCargar_("deposito");setTimeout(function(){layoutAdminSetEstado_(r.mensaje,"ok");},1500);});})
 .withFailureHandler(function(e){layoutAdminSetEstado_(e&&e.message||String(e),"error");}).layoutAdminCrearDepositoApp({sesion:layoutAdminSesion_(),nombre:n});}
(function(){if(typeof layoutAdminInicializar!=="function")return;const orig=layoutAdminInicializar;window.layoutAdminInicializar=function(){const r=orig.apply(this,arguments);laDepCargarLista_();return r;};})();

