
// Se ejecuta al abrir la pantalla (en este punto de la carga).
(function(){
let activa=null,programada=false,observado=null,observador=null;
const cont=()=>null;
const filas=()=>Array.from(cont()?.querySelectorAll('.card-item-logistica')||[]);
const valor=(f,s)=>String(f.querySelector(s)?.value||'').trim();
const numero=v=>Math.max(0,Number(String(v||0).replace(',','.'))||0);
const precarga=()=>document.getElementById('movFormularioOperacionLog')?.classList.contains('mov-ingreso-precarga');
function colorear(f){
const alternativas=Array.isArray(f._movNuevoAlternativas)?f._movNuevoAlternativas:[];
const pasos=Array.isArray(f._movNuevoPlanRecomendado)?f._movNuevoPlanRecomendado:[];
const recomendado= ! !f.querySelector('.chkPlanRecomendadoNuevo:checked');
f.querySelectorAll('.chkAlternativaNueva').forEach(function(check){
const a=alternativas[Number(check.dataset.indice)];
const tarjeta=check.closest('label');
if(!a|| !tarjeta)return;
const motivo=String(a.motivo||'').toUpperCase();
const lado=motivo.includes('LADO LIBRE');
const compatible=a.contieneCompatible===true||motivo.includes('COMPLETAR');
const sugerida=pasos.some(p=>
(a.posiciones||[]).some(x=>x.clave&&x.clave===p.clave)
);
const elegida=check.checked||(recomendado&&sugerida);
tarjeta.classList.toggle('t24pre-pos-lado',lado);
tarjeta.classList.toggle('t24pre-pos-compatible',!lado&&compatible);
tarjeta.classList.toggle('t24pre-pos-vacia',!lado&& !compatible);
tarjeta.classList.toggle('t24pre-pos-elegida',elegida);
let etiqueta=tarjeta.querySelector('.t24pre-etiqueta');
if(!etiqueta){
etiqueta=document.createElement('span');
etiqueta.className='t24pre-etiqueta';
(tarjeta.querySelector('.flex-grow-1')||tarjeta).appendChild(etiqueta);
}
const estado=elegida
?(check.checked?'ELEGIDA':'PROPUESTA APLICADA')
:sugerida?'RECOMENDADA'
:lado?'LADO LIBRE'
:compatible?'COMPATIBLE'
:'VACÍA · APTA';
if(etiqueta.textContent!==estado)etiqueta.textContent=estado;
});
}
function dibujar(){
const caja=cont();
const form=document.getElementById('movFormularioOperacionLog');
if(!caja|| !form)return;
let indice=document.getElementById('t24PrecargaIndice');
if(!indice){
indice=document.createElement('div');
indice.id='t24PrecargaIndice';
caja.parentNode.insertBefore(indice,caja);
}
if(!precarga()){
indice.hidden=true;
return;
}
indice.hidden=false;
const grupos=new Map();
const todas=filas();
todas.forEach(function(f,i){
const codigo=valor(f,'.txtLogCodigoItem');
const clave=codigo?'SKU|'+codigo:'NUEVO|'+i;
if(!grupos.has(clave)){
grupos.set(clave,{
codigo:codigo,filas:[],vto:new Set(),
pallets:0,bultos:0,descripcion:''
});
}
const g=grupos.get(clave);
g.filas.push(f);
g.pallets+=numero(valor(f,'.txtLogPalletsItem'));
g.bultos+=numero(valor(f,'.txtLogBultosItem'));
const vence=valor(f,'.txtLogVtoItem');
if(vence)g.vto.add(vence);
if(!g.descripcion){
g.descripcion=String(f.querySelector('.lblDescripItem')?.textContent||'')
.replace(/^\s*Descripción:\s*/i,'').trim();
}
let cinta=f.querySelector('.t24pre-vto-cinta');
if(!cinta){
cinta=document.createElement('div');
cinta.className='t24pre-vto-cinta';
f.prepend(cinta);
}
const nave=valor(f,'.cmbNaveMovimientoItem');
const detalle=
'VTO '+(vence||'PENDIENTE')+
'  ·  '+numero(valor(f,'.txtLogPalletsItem'))+' PLT'+
(numero(valor(f,'.txtLogBultosItem'))
?' + '+numero(valor(f,'.txtLogBultosItem'))+' BULTOS'
:'')+
'  ·  '+(nave&&nave!=='-'?'NAVE '+nave:'NAVE PENDIENTE');
if(cinta.textContent!==detalle)cinta.textContent=detalle;
colorear(f);
});
const lista=Array.from(grupos.values());
if(activa&& !lista.some(g=>g.filas.includes(activa))){
activa=lista[0]?.filas[0]||null;
}
if(!activa&&lista.length===1&& !lista[0].codigo&& !indice.dataset.t24PreIniciado){
activa=lista[0].filas[0];
}
indice.dataset.t24PreIniciado='1';
const fragmento=document.createDocumentFragment();
const titulo=document.createElement('div');
titulo.className='t24pre-cabecera';
titulo.textContent='CÓDIGOS PARA ASIGNAR · TOCÁ UNA LÍNEA PARA VER POSICIONES';
fragmento.appendChild(titulo);
lista.forEach(function(g){
const abierto=g.filas.includes(activa);
const completo= ! !g.codigo&&g.filas.every(f=>
valor(f,'.txtLogVtoItem')&&
(numero(valor(f,'.txtLogPalletsItem'))+
numero(valor(f,'.txtLogBultosItem')))>0&&
! !f.querySelector('.resumenDistribucionNueva .alert-success')
);
const boton=document.createElement('button');
boton.type='button';
boton.className='t24pre-linea';
boton.setAttribute('aria-expanded',String(abierto));
const izq=document.createElement('span');
izq.className='t24pre-izquierda';
const nombre=document.createElement('span');
nombre.className='t24pre-codigo';
nombre.textContent=
(g.codigo||'NUEVO CÓDIGO')+
(g.descripcion&&g.descripcion!=='En espera de SKU...'
?' · '+g.descripcion
:'');
const datos=document.createElement('span');
datos.className='t24pre-datos';
datos.textContent=
g.vto.size+' VTO · '+g.pallets+' PLT'+
(g.bultos?' · '+g.bultos+' BULTOS':'');
const estado=document.createElement('span');
estado.className='t24pre-estado'+(completo?' ok':'');
estado.textContent=
(completo?'● COMPLETO':'● PENDIENTE')+
(abierto?'  ▴':'  ▾');
izq.appendChild(nombre);
izq.appendChild(datos);
boton.appendChild(izq);
boton.appendChild(estado);
boton.addEventListener('click',function(){
activa=abierto?null:g.filas[0];
programar();
});
fragmento.appendChild(boton);
g.filas.forEach(function(f){
const envoltura=f.parentElement;
if(envoltura?.parentElement===caja){
envoltura.dataset.t24preCerrado=abierto?'0':'1';
}
});
});
indice.replaceChildren(fragmento);
}
function programar(){
if(programada)return;
programada=true;
requestAnimationFrame(function(){
programada=false;
dibujar();
});
}
document.addEventListener('input',function(e){
const f=e.target.closest?.('#contenedorGridItems .card-item-logistica');
if(f){
activa=f;
programar();
}
},true);
document.addEventListener('change',function(e){
if(e.target.closest?.('#contenedorGridItems'))programar();
},true);
document.addEventListener('shown.bs.modal',function(e){
if(e.target.id==='modalIngresoPrecargaLog')programar();
});
function iniciar(){
const caja=cont();
if(!caja||observado===caja)return;
observado=caja;
observador?.disconnect();
observador=new MutationObserver(function(cambios){
cambios.forEach(function(c){
if(c.target===caja){
c.addedNodes.forEach(function(n){
const nueva=n.querySelector?.('.card-item-logistica');
if(nueva)activa=nueva;
});
}
});
programar();
});
observador.observe(caja,{childList:true,subtree:true});
programar();
}
if(document.readyState==='loading'){
document.addEventListener('DOMContentLoaded',iniciar);
}else{
iniciar();
}
})();

