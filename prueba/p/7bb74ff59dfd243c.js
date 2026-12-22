
// Se ejecuta al abrir la pantalla (en este punto de la carga).
(function(){
const caja=()=>document.getElementById('contenedorGridItems');
const form=()=>document.getElementById('movFormularioOperacionLog');
const activo=()=>form()?.classList.contains('mov-ingreso-precarga');
const filas=()=>Array.from(caja()?.querySelectorAll('.card-item-logistica')||[]);
const campo=(fila,sel)=>String(fila.querySelector(sel)?.value||'').trim();
const numero=v=>Math.max(0,Number(String(v||0).replace(',','.'))||0);
let codigoAbierto=null;
let pendiente=false;
let escuchando=null;
let obsCaja=null;
let iniciado=false;
function nodo(clase,html){
const e=document.createElement('div');
e.className=clase;
if(html)e.innerHTML=html;
return e;
}
function agenda(){
if(pendiente)return;
pendiente=true;
requestAnimationFrame(function(){
pendiente=false;
dibujar();
});
}
function marcar(fila){
const alternativas=Array.isArray(fila._movNuevoAlternativas)
?fila._movNuevoAlternativas:[];
const pasos=Array.isArray(fila._movNuevoPlanRecomendado)
?fila._movNuevoPlanRecomendado:[];
fila.querySelectorAll('.chkAlternativaNueva').forEach(function(c){
const a=alternativas[Number(c.dataset.indice)];
const tarjeta=c.closest('label');
if(!a|| !tarjeta)return;
const motivo=String(a.motivo||'').toUpperCase();
const lado=motivo.includes('LADO LIBRE');
const compatible=a.contieneCompatible===true||
motivo.includes('COMPLETAR');
const recomendada=pasos.some(function(p){
return(a.posiciones||[]).some(function(x){
return x.clave&&x.clave===p.clave;
});
});
tarjeta.classList.toggle('t24v2-lado',lado);
tarjeta.classList.toggle('t24v2-compatible',!lado&&compatible);
tarjeta.classList.toggle('t24v2-vacia',!lado&& !compatible);
tarjeta.classList.toggle('t24v2-recomendada',recomendada);
let marca=tarjeta.querySelector('.t24v2-marca');
if(!marca){
marca=document.createElement('span');
marca.className='t24v2-marca';
(tarjeta.querySelector('.flex-grow-1')||tarjeta).appendChild(marca);
}
marca.textContent=c.checked
?'✓ ELEGIDA'
:recomendada?'★ RECOMENDADA'
:lado?'LADO LIBRE'
:compatible?'COMPATIBLE'
:'VACÍA · APTA';
});
}
let modoVisual='';
function modoCodigoAbierto(){
const boton=Array.from(
caja()?.querySelectorAll('.t24v2-grupo')||[]
).find(b=>b.getAttribute('aria-expanded')==='true');
const codigo=String(
boton?.querySelector('b')?.textContent||''
).match(/\b\d{3,}\b/)?.[0];
if(!codigo|| !modoVisual)return;
filas().filter(f=>
campo(f,'.txtLogCodigoItem')===codigo
).forEach(function(f){
const btn=f.querySelector(
modoVisual==='MANUAL'
?'.btnModoManualNuevo'
:'.btnModoSugeridoNuevo'
);
if(btn&&f._movNuevoModo!==modoVisual&&
typeof movNuevoUiElegirModoDesdeBoton_==='function'){
movNuevoUiElegirModoDesdeBoton_(btn,modoVisual);
}
});
}
function prepararBotones(){
const box=caja();
if(!box|| !activo())return;
if(modoVisual){
box.dataset.v4modo=modoVisual;
}else{
delete box.dataset.v4modo;
}
let barra=box.querySelector(':scope>.t24v2-acciones');
if(!barra){
barra=document.createElement('div');
barra.className='t24v2-acciones';
barra.style.order='99999';
[
['SUGERIDO','✨ USAR SUGERENCIA'],
['MANUAL','✋ ELEGIR UBICACIÓN']
].forEach(function(op){
const btn=document.createElement('button');
btn.type='button';
btn.className=op[0]==='SUGERIDO'
?'btn btn-outline-success'
:'btn btn-outline-primary';
btn.textContent=op[1];
btn.dataset.modo=op[0];
btn.addEventListener('click',function(){
modoVisual=op[0];
prepararBotones();
modoCodigoAbierto();
});
barra.appendChild(btn);
});
box.appendChild(barra);
}
barra.querySelectorAll('button').forEach(b=>{
b.setAttribute(
'aria-pressed',
String(b.dataset.modo===modoVisual)
);
});
}
function cantidadesEnFila(f){
const lista=f.querySelector('.listaParejasIngreso');
if(!lista)return;
const alternativas=Array.isArray(f._movNuevoAlternativas)
?f._movNuevoAlternativas
:[];
let totalPasos=0;
lista.querySelectorAll('.chkAlternativaNueva').forEach(function(check){
const label=check.closest('label');
if(!label)return;
let envoltorio=label.parentElement;
if(!envoltorio.classList.contains('t24v2-fila')){
envoltorio=document.createElement('div');
envoltorio.className='t24v2-fila';
label.before(envoltorio);
envoltorio.appendChild(label);
}
let lateral=envoltorio.querySelector('.t24v2-cantidades');
if(!lateral){
lateral=document.createElement('div');
lateral.className='t24v2-cantidades';
envoltorio.appendChild(lateral);
}
const alt=alternativas[Number(check.dataset.indice)]||{};
const claves=new Set(
(alt.posiciones||[]).map(p=>String(p.clave||''))
);
const pasos=Array.from(
f.querySelectorAll(
'.editorPasosSugeridosNuevo .movNuevoPasoSugerido'
)
).filter(p=>claves.has(String(p.dataset.clave||'')));
totalPasos+=pasos.length;
if(lateral._refs?.length===pasos.length&&
pasos.every((p,i)=>p===lateral._refs[i])){
lateral.querySelectorAll('.t24v2-paso').forEach(function(item,i){
item.querySelectorAll('input').forEach(function(input,j){
const real=pasos[i]?.querySelector(
j?'.txtBultosPasoNuevo':'.txtPalletsPasoNuevo'
);
if(real&&input!==document.activeElement&&
input.value!==real.value){
input.value=real.value;
}
});
});
return;
}
lateral._refs=pasos;
lateral.replaceChildren();
if(!pasos.length){
const nota=document.createElement('span');
nota.className='small text-muted';
nota.textContent=check.checked
?'Procesando selección...'
:'Marcá para distribuir aquí';
lateral.appendChild(nota);
return;
}
pasos.forEach(function(p){
const linea=document.createElement('div');
linea.className='t24v2-paso';
const texto=document.createElement('b');
texto.textContent=
'N'+(p.dataset.nave||'')+
' · '+(p.dataset.posicion||'');
linea.appendChild(texto);
[
['Pallets','.txtPalletsPasoNuevo'],
['Bultos','.txtBultosPasoNuevo']
].forEach(function(par){
const real=p.querySelector(par[1]);
const lab=document.createElement('label');
lab.textContent=par[0];
const copia=document.createElement('input');
copia.type='number';
copia.min='0';
copia.step='1';
copia.value=real?.value||'0';
copia.addEventListener('input',function(){
if(!real)return;
real.value=copia.value;
real.dispatchEvent(
new Event('input',{bubbles:true})
);
});
lab.appendChild(copia);
linea.appendChild(lab);
});
lateral.appendChild(linea);
});
});
f.querySelector('.editorPasosSugeridosNuevo')
?.classList.toggle(
't24v2-en-tarjetas',
totalPasos>0
);
}
document.addEventListener('shown.bs.modal',function(e){
if(e.target.id==='modalIngresoPrecargaLog'){
modoVisual='SUGERIDO';
prepararBotones();
}
},true);
document.addEventListener('click',function(e){
if(e.target.closest?.('.t24v2-grupo')&&modoVisual){
requestAnimationFrame(()=>
requestAnimationFrame(modoCodigoAbierto)
);
}
},true);
function dibujar(){
const box=caja();
if(!box|| !activo())return;
if(obsCaja)obsCaja.disconnect();
try{
const todas=filas();
const grupos=new Map();
todas.forEach(function(f,i){
const cod=campo(f,'.txtLogCodigoItem');
const clave=cod?'SKU|'+cod:'VACIO|'+i;
if(!grupos.has(clave)){
grupos.set(clave,{
clave:clave,
cod:cod,
filas:[],
pallets:0,
bultos:0,
vtos:new Set(),
descripcion:''
});
}
const g=grupos.get(clave);
g.filas.push(f);
g.pallets+=numero(campo(f,'.txtLogPalletsItem'));
g.bultos+=numero(campo(f,'.txtLogBultosItem'));
const vto=campo(f,'.txtLogVtoItem');
if(vto)g.vtos.add(vto);
if(!g.descripcion){
g.descripcion=String(
f.querySelector('.lblDescripItem')?.textContent||''
).replace(/^\s*Descripción:\s*/i,'').trim();
}
});
if(!iniciado){
codigoAbierto=grupos.keys().next().value||null;
iniciado=true;
}
if(codigoAbierto&& !grupos.has(codigoAbierto)){
codigoAbierto=grupos.keys().next().value||null;
}
box.querySelectorAll(':scope>.t24v2-asig-titulo,:scope>.t24v2-grupo').forEach(function(e){e.remove();});
box.querySelectorAll(':scope>.t24v2-producto').forEach(function(e){
if(!todas.some(function(f){return f._t24v2Titulo===e;}))e.remove();
});
let indice=0;
todas.forEach(function(f){
const base=100+indice*10;
Array.from(f.children).forEach(function(child,j){
if(child.classList.contains('zonaUbicacionIngreso'))return;
child.style.order=String(base+1+j);
});
const codigo=campo(f,'.txtLogCodigoItem');
const vencimiento=campo(f,'.txtLogVtoItem');
let titulo=f._t24v2Titulo;
if(!titulo||titulo.parentElement!==box){
titulo=nodo('t24v2-producto');
f._t24v2Titulo=titulo;
box.appendChild(titulo);
}
titulo.style.order=String(base);
const nombre=document.createElement('b');
nombre.textContent=(codigo||'NUEVO CÓDIGO')+' · '+
String(f.querySelector('.lblDescripItem')?.textContent||'')
.replace(/^\s*Descripción:\s*/i,'').trim();
const vtoCabecera=document.createElement('small');
vtoCabecera.textContent='VTO '+(vencimiento||'SIN CARGAR');
titulo.replaceChildren(nombre,vtoCabecera);
const vieja=f.querySelector(':scope>.t24v2-rotura');if(vieja)vieja.remove();
const filaCant=f.querySelector('.txtLogChepItem')?.closest('.row'),colNave=f.querySelector('.cmbNaveMovimientoItem')?.closest('[class*="col-"]');
if(filaCant&&colNave){
filaCant.classList.add('t24v3-cantidades');
let rot=filaCant.querySelector('.t24v3-rotura');
if(!rot){
rot=document.createElement('div');rot.className='t24v3-rotura';
rot.innerHTML='<label class="form-label small text-muted mb-1 d-flex align-items-center gap-2"><input type="checkbox" class="form-check-input m-0 t24v3-rot-check">ROTURA</label><input type="number" class="form-control form-control-sm t24v3-rot-plt" min="0" step="1" value="0" placeholder="0" aria-label="Pallets con rotura" title="Pallets dañados que se registrarán bloqueados en PRI. Se descuentan de la cantidad sana a distribuir." disabled>';
filaCant.insertBefore(rot,colNave);
const ck=rot.querySelector('.t24v3-rot-check'),qt=rot.querySelector('.t24v3-rot-plt');
ck.addEventListener('change',function(){
qt.disabled= !ck.checked;
if(!ck.checked)qt.value='0';
else{qt.focus();qt.select();}
movNuevoUiActualizarResumen_(f);
if(f._movNuevoModo==='SUGERIDO')movUiProgramarSugerencia_(f,30);
agenda();
});
qt.addEventListener('change',function(){
const max=numero(campo(f,'.txtLogPalletsItem'));
const n=Number(qt.value);
if(!Number.isInteger(n)||n<0||n>max){
movT24ModalAlertaCentro_({
titulo:'Cantidad de rotura inválida',
mensaje:'Los pallets con rotura deben ser enteros, entre 0 y '+max+'.'
});
qt.focus();
return;
}
movNuevoUiActualizarResumen_(f);
if(f._movNuevoModo==='SUGERIDO')movUiProgramarSugerencia_(f,30);
agenda();
});
}
rot.querySelector('.t24v3-rot-plt').max=String(numero(campo(f,'.txtLogPalletsItem')));
}
const eliminar=f.querySelector(':scope>.btnEliminarFila');
if(eliminar)eliminar.style.order=String(base+7);
const area=f.querySelector(':scope>.zonaUbicacionIngreso');
if(area){
let cinta=area.querySelector(':scope>.t24v2-vto');
if(!cinta){
cinta=nodo('t24v2-vto');
area.prepend(cinta);
}
const izquierda=document.createElement('span');
izquierda.textContent=
'VTO '+(vencimiento||'PENDIENTE')+
' · NAVE '+(campo(f,'.cmbNaveMovimientoItem')||'—');
const derecha=document.createElement('span');
derecha.textContent=
numero(campo(f,'.txtLogPalletsItem'))+' PLT · '+
numero(campo(f,'.txtLogBultosItem'))+' BULTOS';
cinta.replaceChildren(izquierda,derecha);
marcar(f);
prepararBotones();
cantidadesEnFila(f);
const lista=area.querySelector('.listaSugerenciasNueva');
if(lista&& !lista.dataset.t24v2Escucha){
lista.dataset.t24v2Escucha='1';
new MutationObserver(agenda).observe(lista,{childList:true});
}
}
indice++;
});
const tituloAsignacion=nodo(
't24v2-asig-titulo',
'ASIGNACIÓN DE POSICIONES'+
'<small>Tocá un código, elegí las estibas y contraelo '+
'para continuar con el siguiente.</small>'
);
tituloAsignacion.style.order='100000';
box.appendChild(tituloAsignacion);
let grupoIndice=0;
grupos.forEach(function(g){
const abierto=g.clave===codigoAbierto;
const boton=document.createElement('button');
boton.type='button';
boton.className='t24v2-grupo';
boton.style.order=String(100010+grupoIndice*100);
boton.setAttribute('aria-expanded',String(abierto));
const nombre=document.createElement('b');
nombre.textContent=
(abierto?'▾ ':'▸ ')+
(g.cod||'NUEVO CÓDIGO')+
' · '+g.descripcion;
const completo= ! !g.cod&&g.filas.every(function(f){
const cantidad=numero(campo(f,'.txtLogPalletsItem'))+numero(campo(f,'.txtLogBultosItem'));
return! !campo(f,'.txtLogVtoItem')&&cantidad>0&& ! !f.querySelector('.resumenDistribucionNueva .alert-success');
});
const detalle=document.createElement('span');
detalle.textContent=
g.vtos.size+' VTO · '+
g.pallets+' PLT'+
(g.bultos?' · '+g.bultos+' BULTOS':'')+
' · '+(completo?'✓ COMPLETO':'● PENDIENTE')+
' · '+(abierto?'OCULTAR POSICIONES':'VER POSICIONES');
boton.append(nombre,detalle);
boton.onclick=function(){
codigoAbierto=abierto?null:g.clave;
agenda();
};
box.appendChild(boton);
g.filas.forEach(function(f,j){
const area=f.querySelector(':scope>.zonaUbicacionIngreso');
if(!area)return;
area.style.order=String(100011+grupoIndice*100+j);
area.classList.toggle('t24v2-cerrada',!abierto);
});
grupoIndice++;
});
}finally{
if(obsCaja)obsCaja.observe(box,{childList:true});
}
}
function iniciar(){
const box=caja();
if(!box||escuchando===box)return;
escuchando=box;
if(obsCaja)obsCaja.disconnect();
obsCaja=new MutationObserver(agenda);
obsCaja.observe(box,{childList:true});
agenda();
}
document.addEventListener('input',function(e){
if(e.target.closest?.('#contenedorGridItems .card-item-logistica')){
agenda();
}
},true);
document.addEventListener('change',function(e){
if(e.target.closest?.('#contenedorGridItems .card-item-logistica')){
agenda();
}
},true);
document.addEventListener('shown.bs.modal',function(e){
if(e.target.id==='modalIngresoPrecargaLog')iniciar();
});
if(document.readyState==='loading'){
document.addEventListener('DOMContentLoaded',iniciar);
}else{
iniciar();
}
})();

