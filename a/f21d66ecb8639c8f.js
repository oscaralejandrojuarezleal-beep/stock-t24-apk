
// ingresos-egresos-avisos-y-cargador — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function movT24ModalAlertaCentro_(opciones){
opciones=opciones||{};
const id='t24ModalAlertaCentro';
let modal=document.getElementById(id);
if(!modal){
modal=document.createElement('div');
modal.id=id;
modal.className='modal fade';
modal.setAttribute('tabindex','-1');
modal.setAttribute('aria-hidden','true');
modal.innerHTML=
'<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">'+
'<div class="modal-content border-0 shadow-lg" style="border-radius:18px;overflow:hidden;">'+
'<div class="modal-header text-white" id="t24ModalAlertaCentroHeader" style="background:linear-gradient(135deg,#0b7a86 0%,#0e5f68 100%);">'+
'<div>'+
'<h5 class="modal-title fw-bold mb-0" id="t24ModalAlertaCentroTitulo">Aviso</h5>'+
'<div class="small opacity-75" id="t24ModalAlertaCentroSubtitulo"></div>'+
'</div>'+
'<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Cerrar"></button>'+
'</div>'+
'<div class="modal-body bg-light">'+
'<div class="bg-white border rounded-4 p-3 p-md-4">'+
'<div id="t24ModalAlertaCentroMensaje" class="small text-dark" style="font-size:14px;line-height:1.55;"></div>'+
'</div>'+
'</div>'+
'<div class="modal-footer bg-light justify-content-center border-0 pt-0 pb-3">'+
'<button type="button" class="btn fw-bold px-4 text-white" data-bs-dismiss="modal" style="background:#0b7a86;border-radius:999px;min-width:140px;">Aceptar</button>'+
'</div>'+
'</div>'+
'</div>';
document.body.appendChild(modal);
}
const titulo=modal.querySelector('#t24ModalAlertaCentroTitulo');
const subtitulo=modal.querySelector('#t24ModalAlertaCentroSubtitulo');
const mensaje=modal.querySelector('#t24ModalAlertaCentroMensaje');
if(titulo)titulo.textContent=String(opciones.titulo||'Aviso');
if(subtitulo)subtitulo.textContent=String(opciones.subtitulo||'');
if(mensaje)mensaje.innerHTML=String(opciones.mensaje||'');
const instancia=bootstrap.Modal.getOrCreateInstance(modal,{backdrop:true,keyboard:true});
instancia.show();
}

function movT24LoaderPreparar_(){
var root=document.getElementById('movT24Loader'),scene=document.getElementById('movT24LoaderScene');
if(!root|| !scene)return null;
if(root.parentNode!==document.body)document.body.appendChild(root);
if(scene.dataset.creado!=='1'){
var barras=[
[8,7,265,31,5.7,-.3,'light'],[35,12,205,31,5.2,-1.8,'green'],
[69,9,230,29,6.1,-3,'green'],[90,18,218,32,5.4,-2.1,'light'],
[16,49,250,30,6.0,-4,'green'],[44,56,195,31,5.5,-.9,'light'],
[77,47,235,29,6.4,-1.1,'green'],[6,76,205,30,5.4,-2.8,'green'],
[29,85,248,31,6.2,-3.9,'light'],[61,81,220,30,5.8,-4.5,'green'],
[88,84,234,29,6.0,-2.3,'green']
];
scene.innerHTML=barras.map(function(b){
var giro=b[3]*Math.PI/180,dist=b[2]*.62;
return'<i class="mov-t24-streak '+(b[6]==='light'?'light':'')+'" style="left:'+b[0]+'%;top:'+b[1]+'%;--len:'+b[2]+'px;--rot:'+b[3]+'deg;--dx:'+Math.round(Math.sin(giro)*dist)+'px;--dy:'+Math.round(-Math.cos(giro)*dist)+'px;--dur:'+b[4]+'s;--delay:'+b[5]+'s"></i>';
}).join('');
scene.dataset.creado='1';
}
return root;
}

function movT24LoaderShowMode_(modo){
var root=movT24LoaderPreparar_();if(!root)return;
modo=String(modo||'INGRESO').toUpperCase();
var valores={
INGRESO:['Guardando ingreso...','Registrando entrada del viaje.','is-left'],
EGRESO:['Guardando egreso...','Registrando salida del viaje.','is-right'],
DESPACHO:['Guardando precarga de despacho...','Preparando el viaje para control.','is-open'],
ABIERTO:['Guardando viaje abierto...','Registrando la etapa para continuar el viaje.','is-open'],
CIERRE:['Cerrando viaje...','Finalizando el viaje y confirmando la salida.','is-right']
};
var v=valores[modo]||valores.INGRESO;
root.className='on '+v[2];
document.getElementById('movT24LoaderTitle').textContent=v[0];
document.getElementById('movT24LoaderSub').textContent=v[1];
root.setAttribute('aria-hidden','false');
}

function movT24LoaderHide_(){
var root=document.getElementById('movT24Loader');
if(root){root.className='';root.setAttribute('aria-hidden','true');}
}

function movT24ConfirmarMovimiento_(mensaje,alConfirmar){
return new Promise(function(resolver){
if(document.getElementById('movT24ConfirmacionCentral')){
resolver(false);
return;
}
var previo=document.activeElement;
var texto=String(mensaje||'');
var esDespacho= /^\s*DESPACHO\b/i.test(texto);
texto=texto
.replace(/^\s*(CONFIRMAR MOVIMIENTO|DESPACHO)\s*/i,'')
.replace(/\s*¿Confirmar y guardar este movimiento\?\s*$/i,'')
.replace(/\s*¿Continuar\?\s*$/i,'')
.trim();
var fondo=document.createElement('div');
fondo.id='movT24ConfirmacionCentral';
fondo.style.cssText='position:fixed;inset:0;z-index:2147483020;background:rgba(11,26,29,.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:15px;box-sizing:border-box';
fondo.innerHTML=
'<section role="dialog" aria-modal="true" aria-labelledby="movT24ConfTitulo" style="width:min(95vw,540px);max-height:88vh;display:flex;flex-direction:column;overflow:hidden;border-radius:18px;background:#fff;box-shadow:0 25px 80px rgba(0,0,0,.4);font-family:inherit">'+
'<div style="padding:20px 22px 14px;background:#152b2d;color:white;border-bottom:4px solid #77cdaa">'+
'<div style="font-size:11px;letter-spacing:.14em;color:#a9e3c9;font-weight:800">T24 · CONTROL DE MOVIMIENTOS</div>'+
'<h3 id="movT24ConfTitulo" style="font-size:22px;font-weight:800;margin:7px 0 3px">Confirmar movimiento</h3>'+
'<div style="font-size:13px;color:#d1e4dc">Revisá los datos antes de registrar.</div></div>'+
'<div style="overflow:auto;min-height:0;padding:17px 20px;background:#f5f8f7;flex:1">'+
'<div data-t24-resumen style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.55;color:#243734;background:white;border:1px solid #d9e6e0;border-radius:11px;padding:15px"></div></div>'+
'<div style="display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;padding:15px 19px;background:#fff;border-top:1px solid #e3e9e5">'+
'<button type="button" data-t24-cancelar style="padding:11px 19px;border:1px solid #cddbd4;border-radius:10px;background:white;color:#344842;font-weight:700;cursor:pointer">Cancelar</button>'+
'<button type="button" data-t24-aceptar style="padding:11px 19px;border:0;border-radius:10px;background:#167a55;color:white;font-weight:800;cursor:pointer">Confirmar y guardar</button>'+
'</div></section>';
fondo.querySelector('#movT24ConfTitulo').textContent=
esDespacho?'Confirmar precarga de despacho':'Confirmar movimiento';
fondo.querySelector('[data-t24-resumen]').textContent=texto;
var cancelar=fondo.querySelector('[data-t24-cancelar]');
var aceptar=fondo.querySelector('[data-t24-aceptar]');
var terminado=false;
function tecla(e){
if(e.key==='Escape'){
e.preventDefault();
e.stopPropagation();
terminar(false);
}
if(e.key==='Tab'){
var activo=document.activeElement;
if(e.shiftKey&&activo===cancelar){
e.preventDefault();
aceptar.focus();
}else if(!e.shiftKey&&activo===aceptar){
e.preventDefault();
cancelar.focus();
}
}
}
function terminar(ok){
if(terminado)return;
terminado=true;
document.removeEventListener('keydown',tecla,true);
fondo.remove();
if(ok&&typeof alConfirmar==='function'){
try{
alConfirmar();
}catch(err){
console.error('Error al continuar el guardado T24:',err);
}
}
resolver(ok);
if(!ok&&previo&&previo.isConnected&&typeof previo.focus==='function'){
previo.focus();
}
}
cancelar.onclick=function(){
terminar(false);
};
aceptar.onclick=function(){
terminar(true);
};
document.body.appendChild(fondo);
document.addEventListener('keydown',tecla,true);
cancelar.focus();
});
}

function movT24ConfirmarAccion_(op){
op=op||{};
if(document.getElementById('movT24ConfirmacionCentral'))return Promise.resolve(false);
var prom=movT24ConfirmarMovimiento_(String(op.detalle||'¿Continuar?'));
var root=document.getElementById('movT24ConfirmacionCentral');
if(root){
var titulo=root.querySelector('#movT24ConfTitulo');
var aceptar=root.querySelector('[data-t24-aceptar]');
var resumen=root.querySelector('[data-t24-resumen]');
if(titulo)titulo.textContent=String(op.titulo||'Confirmar operación');
if(aceptar){
aceptar.textContent=String(op.accion||'Confirmar');
if(op.peligrosa)aceptar.style.background='#bd303f';
}
if(resumen)resumen.textContent=String(op.detalle||'¿Continuar?');
}
return prom;
}

function movT24ConfirmarIE_(mensaje){
return movT24ConfirmarAccion_({
titulo:'Confirmar operación',
accion:'Confirmar',
detalle:String(mensaje==null?'':mensaje)
});
}

function movT24AvisoIE_(mensaje){
var cola=window.__T24_IE_AVISOS_||(window.__T24_IE_AVISOS_=[]);
cola.push(String(mensaje==null?'':mensaje));
if(document.getElementById('movT24AvisoIE'))return;
function siguiente(){
if(!cola.length)return;
var txt=cola.shift(),prev=document.activeElement;
var overlay=document.createElement('div');
overlay.id='movT24AvisoIE';
overlay.style.cssText='position:fixed;inset:0;z-index:2147483030;background:rgba(11,26,29,.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box';
overlay.innerHTML=
'<section role="alertdialog" aria-modal="true" aria-labelledby="t24IEAvisoTitulo" style="width:min(95vw,520px);max-height:88dvh;overflow:hidden;display:flex;flex-direction:column;border-radius:18px;background:#fff;box-shadow:0 25px 80px rgba(0,0,0,.38)">'+
'<div style="background:#152b2d;color:#fff;padding:20px 22px;border-bottom:4px solid #77cdaa">'+
'<div style="font-size:11px;letter-spacing:.12em;color:#a9e3c9;font-weight:800">T24 · INGRESOS / EGRESOS</div>'+
'<h3 id="t24IEAvisoTitulo" style="font-size:21px;font-weight:800;margin:8px 0 0">Aviso</h3></div>'+
'<div data-t24-aviso-mensaje style="padding:20px;overflow-y:auto;overflow-wrap:anywhere;white-space:pre-wrap;font-size:14px;line-height:1.55;color:#243734;min-height:0"></div>'+
'<div style="padding:14px 20px;display:flex;justify-content:flex-end;border-top:1px solid #e3e9e5">'+
'<button type="button" data-t24-aviso-ok style="background:#167a55;color:#fff;font-weight:800;border:0;border-radius:10px;padding:11px 25px;cursor:pointer">Aceptar</button>'+
'</div></section>';
var h=overlay.querySelector('#t24IEAvisoTitulo');
if(/(?:error|inválid|no se pudo|no pudo confirmarse|bloquead|conflicto|⚠)/i.test(txt))h.textContent='Atención · operación sin confirmar';
else if(/(?:correctamente|guardad|✓|✅)/i.test(txt))h.textContent='Operación registrada';
overlay.querySelector('[data-t24-aviso-mensaje]').textContent=txt;
var btn=overlay.querySelector('[data-t24-aviso-ok]');
function cerrar(){
document.removeEventListener('keydown',esc,true);
overlay.remove();
if(prev&&prev.isConnected&&typeof prev.focus==='function')prev.focus();
if(cola.length)siguiente();
}
function esc(e){
if(e.key==='Escape'||e.key==='Enter'){
e.preventDefault();
e.stopPropagation();
cerrar();
}
}
btn.onclick=cerrar;
document.body.appendChild(overlay);
document.addEventListener('keydown',esc,true);
btn.focus();
}
siguiente();
}

function movT24TrabajoOperacion_(modo,titulo,descripcion){
if(window.MOV_HIST_TRABAJANDO_)return null;
window.MOV_HIST_TRABAJANDO_=true;
movT24LoaderShowMode_(modo||'ABIERTO');
var t=document.getElementById('movT24LoaderTitle');
var sub=document.getElementById('movT24LoaderSub');
if(t)t.textContent=String(titulo||'Procesando operación...');
if(sub)sub.textContent=String(descripcion||'Esperando respuesta del servidor.');
var finalizado=false;
return function(){
if(finalizado)return;
finalizado=true;
window.MOV_HIST_TRABAJANDO_=false;
movT24LoaderHide_();
};
}

function movT24HistoricoConfirmarEditor_(viajeId,deposito,datos,accion){
 const id=String(viajeId||'').trim(),dep=String(deposito||logViajeDepositoActual_()).trim().toUpperCase();
 if(!id)return movT24AvisoIE_('Falta VIAJE_ID para abrir la DT.');
 // Abierto: leer local inmediatamente.
 // Cerrado: el editor solicita autorización administrativa.
 Promise.resolve(t24ViajeEditorAbrirViajeId_(id,dep,true,false,null,accion==='ABRIR'?'REABRIR':'EDITAR'))
  .catch(e=>movT24AvisoIE_('No se pudo abrir la DT: '+String(e?.message||e)));
}

