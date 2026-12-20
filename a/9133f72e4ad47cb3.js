
var RET_CFG_={config:null,usuarios:[],cargando:false};

function retirosCfgEstado_(t,tipo){const e=document.getElementById("retCfgEstado");if(!e)return;e.className="alert alert-"+(tipo||"light")+" border small";e.textContent=t;e.classList.toggle("d-none",!t);}

function retirosCfgCargar_(forzar){
 const caja=document.getElementById("retCfgCaja");
 if(typeof usuarioEsAdmin_==="function"&&!usuarioEsAdmin_()){retirosCfgEstado_("Solo ADMIN puede cambiar esta configuración.","warning");return;}
 if(RET_CFG_.config&&!forzar){retirosCfgRender_();return;}
 if(RET_CFG_.cargando)return;
 RET_CFG_.cargando=true;retirosCfgEstado_("Cargando configuración…","info");
 google.script.run.withSuccessHandler(function(res){
  RET_CFG_.cargando=false;
  if(!res||res.status!=="OK"){retirosCfgEstado_(res&&res.message?res.message:"No se pudo cargar.","danger");return;}
  RET_CFG_.config=res.config;RET_CFG_.usuarios=res.usuarios||[];retirosCfgRender_();retirosCfgEstado_("","light");
 }).withFailureHandler(function(e){RET_CFG_.cargando=false;retirosCfgEstado_("Error: "+(e&&e.message?e.message:e),"danger");})
 .retirosConfigLeerApp({ctx:typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null});
}

function retirosCfgRender_(){
 const c=RET_CFG_.config;if(!c)return;
 const esc=function(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");};
 document.getElementById("retCfgCc").value=(c.ccFijo||[]).join(", ");
 document.getElementById("retCfgDepositos").innerHTML=["CAMPANA","ESCOBAR 2"].map(function(d){
  const k=d.replace(/\s+/g,"_"),permisos=(c.permisos&&c.permisos[d])||[];
  return'<div class="col-12 col-lg-6"><div class="border rounded p-3 h-100"><div class="fw-bold mb-2">'+d+'</div>'+
   '<label class="form-label small fw-bold mb-1">Reciben las solicitudes nuevas</label><input id="retCfgSol_'+k+'" class="form-control form-control-sm mb-2" value="'+esc(((c.mailsSolicitud||{})[d]||[]).join(", "))+'">'+
   '<label class="form-label small fw-bold mb-1">Reciben el aviso de "Cargado" (además de quien pidió)</label><input id="retCfgCar_'+k+'" class="form-control form-control-sm mb-2" value="'+esc(((c.mailsCargado||{})[d]||[]).join(", "))+'">'+
   '<div class="small fw-bold mb-1">Pueden anular, corregir y marcar Cargado</div><div class="d-flex flex-wrap gap-2">'+
   RET_CFG_.usuarios.map(function(u){return'<label class="form-check form-check-inline small m-0"><input class="form-check-input" type="checkbox" data-ret-perm="'+esc(d)+'" value="'+esc(u)+'"'+(permisos.indexOf(u)>=0?" checked":"")+'> '+esc(u)+'</label>';}).join("")+
   '</div><div class="small text-muted mt-1">ADMIN siempre puede.</div></div></div>';
 }).join("");
 document.getElementById("retCfgForm").classList.remove("d-none");
}

function retirosCfgGuardar_(){
 const lista=function(id){return String((document.getElementById(id)||{}).value||"").split(/[,;\s]+/).map(function(x){return x.trim();}).filter(Boolean);};
 const config={ccFijo:lista("retCfgCc"),mailsSolicitud:{},mailsCargado:{},permisos:{}};
 ["CAMPANA","ESCOBAR 2"].forEach(function(d){
  const k=d.replace(/\s+/g,"_");
  config.mailsSolicitud[d]=lista("retCfgSol_"+k);config.mailsCargado[d]=lista("retCfgCar_"+k);
  config.permisos[d]=Array.from(document.querySelectorAll('[data-ret-perm="'+d+'"]:checked')).map(function(x){return x.value;});
 });
 retirosCfgEstado_("Guardando…","info");
 google.script.run.withSuccessHandler(function(res){
  if(!res||res.status!=="OK"){retirosCfgEstado_(res&&res.message?res.message:"No se pudo guardar.","danger");return;}
  RET_CFG_.config=res.config;retirosCfgRender_();retirosCfgEstado_(res.message||"Guardado.","success");
 }).withFailureHandler(function(e){retirosCfgEstado_("Error: "+(e&&e.message?e.message:e),"danger");})
 .retirosConfigGuardarApp({ctx:typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null,config:config});
}

