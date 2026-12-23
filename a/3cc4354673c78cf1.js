
// ingresos-egresos-anular-dt — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
var T24_DT_RAPIDO_={
deposito:"",
indice:{},
listo:false,
cargando:false,
revision:0
};

function t24DTDepositoActual_(){
return String(
typeof obtenerDepositoActivo==="function"
?obtenerDepositoActivo()
:"CAMPANA"
).trim().toUpperCase();
}

function t24DTPrepararIndice_(forzar){
 const dep=t24DTDepositoActual_();if(!forzar&&T24_DT_RAPIDO_.listo&&T24_DT_RAPIDO_.deposito===dep){t24DTComprobarCampo_();return;}
 const db=t24IELocalBase_(dep),idx={},map=new Map();
 [...(logViajesLeerFoto7Dias_(dep)||[]),...(logViajesLeerLocal_(dep)||[]),...Object.values(db.viajes)].forEach(v=>{if(v?.viajeId&&!t24IELocalOculto_(db,v))map.set(String(v.viajeId),v);});
 Object.keys(db.eliminados).forEach(id=>map.delete(id));
 map.forEach(v=>{const dt=t24IELocalDt_(v);if(!dt)return;(idx[dt]||(idx[dt]=[])).push({viajeId:v.viajeId,dt:v.dt,tipo:v.tipo,estado:v.estado,patente:v.patente});});
 T24_DT_RAPIDO_.deposito=dep;T24_DT_RAPIDO_.indice=idx;T24_DT_RAPIDO_.cargando=false;T24_DT_RAPIDO_.listo=true;t24DTComprobarCampo_();
}

function t24DTEntradasLocales_(dt,dep){
 dt=String(dt||'').replace(/\D/g,'');dep=String(dep||t24DTDepositoActual_()).toUpperCase();
 const db=t24IELocalBase_(dep),map=new Map();
 function add(id,numero,tipo,estado){
  id=String(id||'').trim();numero=String(numero||'').replace(/\D/g,'');
  if(id&&numero===dt&&!t24IELocalOculto_(db,{viajeId:id,dt:numero})&&!map.has(id))map.set(id,{viajeId:id,tipo:String(tipo||'').toUpperCase(),estado:String(estado||'').toUpperCase()});
 }
 (logViajesLeerFoto7Dias_(dep)||[]).forEach(v=>{const c=v?.cabecera||[];if(v)add(v.viajeId||c[0],c[4]||v.dt,c[3]||v.tipo,c[2]||v.estado);});
 (LOG_VIAJES_LISTA_LOCAL_[dep]||logViajesLeerLocal_(dep)||[]).forEach(v=>{if(v)add(v.viajeId,v.dt,v.tipo,v.estado);});
 Object.values(db.viajes).forEach(v=>{if(v)add(v.viajeId,v.dt,v.tipo,v.estado);});
 return Array.from(map.values());
}

function t24DTComprobarCampo_(){const campo=document.getElementById('txtDt');if(!campo)return;const dt=String(campo.value||'').replace(/\D/g,''),dep=t24DTDepositoActual_(),activo=String(document.getElementById('txtViajeIdLog')?.value||'').trim();let aviso=document.getElementById('t24AvisoDT');if(!aviso){aviso=document.createElement('div');aviso.id='t24AvisoDT';aviso.style.marginTop='8px';aviso.style.fontSize='13px';aviso.style.fontWeight='600';aviso.style.lineHeight='1.5';campo.insertAdjacentElement('afterend',aviso);}aviso.innerHTML='';const completo=T24_DT_RAPIDO_.listo===true&&T24_DT_RAPIDO_.deposito===dep;if(!dt){aviso.textContent='✓ Control de DT disponible · verificación definitiva al guardar';aviso.style.color='#198754';return;}if(T24_DT_RAPIDO_.deposito!==dep&&!T24_DT_RAPIDO_.cargando)t24DTPrepararIndice_(false);const mapa=new Map();t24DTEntradasLocales_(dt,dep).forEach(function(x){mapa.set(String(x.viajeId),x);});if(completo)(T24_DT_RAPIDO_.indice[dt]||[]).forEach(function(x){if(x&&x.viajeId)mapa.set(String(x.viajeId),x);});const otros=Array.from(mapa.values()).filter(function(x){return String(x.viajeId)!==activo;});if(!otros.length){aviso.textContent=activo?'✓ Continuando el viaje seleccionado.':completo?'✓ DT no registrada en el índice · se validará al guardar.':'✓ Sin coincidencias en viajes locales · el servidor validará la DT al guardar.';aviso.style.color='#198754';return;}aviso.style.color='#b02a37';if(otros.length>1){aviso.textContent='⚠️ DT DUPLICADA: existen '+otros.length+' viajes distintos. Revisá el historial.';return;}const viaje=otros[0],descripcion=document.createElement('span');descripcion.textContent='⚠️ ESTA DT YA EXISTE — '+String(viaje.tipo||'')+' / '+String(viaje.estado||'')+' ';aviso.appendChild(descripcion);const boton=document.createElement('button');boton.type='button';boton.textContent=String(viaje.estado||'').toUpperCase()==='ABIERTO'?'ABRIR VIAJE':'VER / EDITAR VIAJE';boton.className='btn btn-outline-primary btn-sm ms-2';boton.onclick=function(){t24ViajeEditorAbrirViajeId_(String(viaje.viajeId),dep,true);};aviso.appendChild(boton);}

function t24DTSePuedeGuardar_(){const campo=document.getElementById('txtDt');if(!campo)return true;const dt=String(campo.value||'').replace(/\D/g,'');if(!dt)return true;const dep=t24DTDepositoActual_(),id=String(document.getElementById('txtViajeIdLog')?.value||'').trim(),mapa=new Map();t24DTEntradasLocales_(dt,dep).forEach(function(x){mapa.set(String(x.viajeId),x);});if(T24_DT_RAPIDO_.listo===true&&T24_DT_RAPIDO_.deposito===dep)(T24_DT_RAPIDO_.indice[dt]||[]).forEach(function(x){if(x&&x.viajeId)mapa.set(String(x.viajeId),x);});const otros=Array.from(mapa.values()).filter(function(x){return String(x.viajeId)!==id;});if(otros.length){movT24AvisoIE_('La DT '+dt+' ya figura en viajes. Abrí ese viaje; no se enviará una carga nueva.');return false;}return true;}

function t24DTInstalarControl_(){
var campo=document.getElementById("txtDt");
if(!campo)return false;
if(campo.dataset.t24IndiceInstalado==="SI")return true;
campo.dataset.t24IndiceInstalado="SI";
campo.setAttribute("autocomplete","off");
campo.addEventListener("input",t24DTComprobarCampo_);
campo.addEventListener("change",t24DTComprobarCampo_);
campo.addEventListener("focus",function(){
if(!T24_DT_RAPIDO_.listo||T24_DT_RAPIDO_.deposito!==t24DTDepositoActual_())t24DTPrepararIndice_(false);
else t24DTComprobarCampo_();
});
var btn=document.getElementById("btnGuardarLog");
if(btn){
btn.addEventListener("click",function(e){
if(!t24DTSePuedeGuardar_()){
e.preventDefault();
e.stopImmediatePropagation();
}
},true);
}
var form=document.getElementById("formLogistica");
if(form){
form.addEventListener("submit",function(e){
if(!t24DTSePuedeGuardar_()){
e.preventDefault();
e.stopImmediatePropagation();
}
},true);
}
t24DTPrepararIndice_(true);
return true;
}

function t24VeAlternarProteccion_(){
 const p=document.getElementById('t24VeProtegerDatos'),f=document.getElementById('t24VeFecha'),t=document.getElementById('t24VeTipo');if(!p||!f||!t)return;
 f.disabled=t.disabled=p.checked;
 let b=document.getElementById('t24VeGuardarDatos');
 if(!b){b=document.createElement('button');b.id='t24VeGuardarDatos';b.type='button';b.className='btn btn-outline-primary btn-sm fw-bold mt-2';b.textContent='💾 GUARDAR FECHA / TIPO';p.closest('.border')?.appendChild(b);}
 b.disabled=p.checked;
 b.onclick=function(){const v=T24_VIAJE_EDITOR_;if(!v||p.checked)return;
  const dep=String(v.deposito||logViajeDepositoActual_()).toUpperCase();
  const nuevo=Object.assign({},v,{fechaMovimiento:String(f.value||'').trim(),tipo:String(t.value||'').toUpperCase(),ultimaActualizacion:new Date().toLocaleString('es-AR')});
  if(!t24IELocalGuardar_(dep,'CORRECCION_DATOS',nuevo))return;
  T24_VIAJE_EDITOR_=nuevo;p.checked=true;t24VeAlternarProteccion_();
  const sub=document.getElementById('t24ViajeEditorSubtitulo');if(sub)sub.textContent=nuevo.tipo+' · VIAJE '+nuevo.viajeId;
 };
}

