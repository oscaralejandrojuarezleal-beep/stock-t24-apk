
var T24_DIALOGOS_PARA_TODOS_=false;
(function(){
  var nativoAlert=window.alert,nativoConfirm=window.confirm,nativoPrompt=window.prompt;
  function usarNuevos(){
    if(T24_DIALOGOS_PARA_TODOS_)return true;
    try{return typeof usuarioEsAdmin_==='function'&&!!window.usuarioActivo&&usuarioEsAdmin_();}catch(e){return false;}
  }
  function auditar(o){try{if(typeof window.t24AuditoriaRegistrarUI_==='function')window.t24AuditoriaRegistrarUI_(o);}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

  // ---- Tipo y título según el mensaje ----
  function tipoDe(m){
    m=String(m||'');
    if(/no se pudo|error|fall[óo]|inv[áa]lid|no ten[ée]s permiso|no est[áa] autorizad|denegad|no encontr[ée]/i.test(m))return 'error';
    if(/^\s*(⚠|atenci[óo]n|cuidado|importante)|solo admin|sólo admin|eleg[íi] |seleccion[áa]|complet[áa]|ingres[áa] |falta|revis[áa]|primero /i.test(m))return 'atencion';
    if(/guardad|actualizad|enviad|registrad|listo|correctamente|creado|eliminad|aplicad|aprobad|cerrad[oa]\b|✅|✔/i.test(m))return 'ok';
    return 'aviso';
  }
  var TITULOS={error:['⛔','No se pudo completar'],atencion:['⚠️','Atención'],ok:['✅','Listo'],aviso:['💬','Aviso'],confirmar:['❓','Confirmar'],pedir:['✏️','Completá el dato']};

  // ---- Arma el texto: primera línea destacada, renglones y viñetas ----
  function cuerpoHTML(m){
    var txt=String(m==null?'':m).replace(/\r/g,'').trim();
    if(!txt)return '';
    var bloques=txt.split(/\n{2,}/),html='',primero=true;
    bloques.forEach(function(b){
      var lineas=b.split('\n').map(function(l){return l.trim();}).filter(Boolean);
      var esLista=lineas.length>1&&lineas.every(function(l){return /^([•\-·*]|\d+[).]|[a-z][).])\s*/i.test(l);});
      if(esLista){html+='<ul>'+lineas.map(function(l){return '<li>'+esc(l.replace(/^([•\-·*]|\d+[).]|[a-z][).])\s*/i,''))+'</li>';}).join('')+'</ul>';}
      else{html+='<p'+(primero?' class="lead"':'')+'>'+lineas.map(esc).join('<br>')+'</p>';}
      primero=false;
    });
    return html;
  }
  // Quita del texto el emoji/encabezado que ya va en el título
  function limpiar(m){return String(m==null?'':m).replace(/^\s*(⚠️|⚠|✅|❌|⛔|ℹ️)\s*/,'');}

  // ---- Botones de confirmación con texto claro ----
  function botonesConfirmar(m,op){
    op=op||{};
    if(op.si||op.no)return{si:op.si||'Sí, continuar',no:op.no||'No, volver',peligro:!!op.peligro};
    var t=String(m||'').toLowerCase(),r=function(v){return{si:'Sí, '+v,no:'No, volver',peligro:false};};
    if(/eliminar|borrar|quitar|vaciar|liberar|anular|descartar|reset|reiniciar/.test(t)){var x=r(/vaciar/.test(t)?'vaciar':/liberar/.test(t)?'liberar':/anular/.test(t)?'anular':/descartar/.test(t)?'descartar':/reset|reiniciar/.test(t)?'reiniciar':/quitar/.test(t)?'quitar':'eliminar');x.peligro=true;return x;}
    if(/cambi[áa]s de men[uú]|cambiar de men[uú]/.test(t))return{si:'Sí, salir sin guardar',no:'No, seguir acá',peligro:true};
    if(/cambiar usuario/.test(t))return{si:'Sí, cambiar usuario',no:'No, volver',peligro:false};
    if(/recargar/.test(t))return r('recargar');
    if(/enviar|mail|correo/.test(t))return r('enviar');
    if(/guardar/.test(t))return r('guardar');
    if(/actualizar|regenerar|recalcular|generar/.test(t))return r('actualizar');
    if(/mover/.test(t))return r('mover');
    if(/cerrar/.test(t))return r('cerrar');
    if(/crear/.test(t))return r('crear');
    if(/importar/.test(t))return r('importar');
    if(/reintentar/.test(t))return r('reintentar');
    if(/sincroniz/.test(t))return r('sincronizar');
    if(/salir/.test(t))return r('salir');
    return{si:'Sí, continuar',no:'No, volver',peligro:false};
  }

  // ---- Un solo cuadro, en cola ----
  var cola=[],abierto=null;
  function asegurar(){
    var d=document.getElementById('t24Dlg');
    if(d)return d;
    d=document.createElement('div');d.id='t24Dlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','t24DlgTit');
    d.innerHTML='<div class="caja"><div class="cab"><div class="ico"></div><div><div class="kick">T24</div><div class="tit" id="t24DlgTit"></div></div></div><div class="cuerpo"></div><div class="pie"></div></div>';
    document.body.appendChild(d);
    d.addEventListener('keydown',function(e){
      if(!abierto)return;
      if(e.key==='Escape'){e.preventDefault();cerrar(abierto.tipo==='aviso'?true:(abierto.tipo==='pedir'?null:false));}
      else if(e.key==='Enter'&&!(e.target&&e.target.tagName==='BUTTON')){e.preventDefault();cerrar(abierto.tipo==='pedir'?d.querySelector('.campo').value:true);}
    });
    return d;
  }
  function mostrarSiguiente(){
    if(abierto||!cola.length)return;
    abierto=cola.shift();
    var d=asegurar(),caja=d.querySelector('.caja'),it=abierto,m=it.mensaje;
    var clase=it.tipo==='aviso'?tipoDe(m):(it.tipo==='confirmar'?'confirmar':'pedir');
    var tt=TITULOS[clase]||TITULOS.aviso;
    caja.className='caja t-'+(clase==='confirmar'||clase==='pedir'?'aviso':clase)+(it.botones&&it.botones.peligro?' peligro':'');
    d.querySelector('.ico').textContent=tt[0];
    d.querySelector('.tit').textContent=(it.op&&it.op.titulo)||tt[1];
    d.querySelector('.cuerpo').innerHTML=cuerpoHTML(limpiar(m))+(it.tipo==='pedir'?'<input class="campo" type="text" autocomplete="off">':'');
    var pie=d.querySelector('.pie');
    if(it.tipo==='aviso')pie.innerHTML='<button type="button" class="btn-d btn-si" data-r="ok">Entendido</button>';
    else pie.innerHTML='<button type="button" class="btn-d btn-no" data-r="no">'+esc(it.botones.no)+'</button><button type="button" class="btn-d btn-si" data-r="si">'+esc(it.botones.si)+'</button>';
    pie.querySelectorAll('button').forEach(function(b){b.onclick=function(){var r=b.getAttribute('data-r');if(it.tipo==='aviso')cerrar(true);else if(it.tipo==='pedir')cerrar(r==='si'?d.querySelector('.campo').value:null);else cerrar(r==='si');};});
    it.foco=document.activeElement;
    d.classList.add('on');
    if(it.tipo==='pedir'){var c=d.querySelector('.campo');c.value=it.defecto==null?'':String(it.defecto);setTimeout(function(){c.focus();c.select();},30);}
    else setTimeout(function(){var b=pie.querySelector(it.botones&&it.botones.peligro?'.btn-no':'.btn-si');if(b)b.focus();},30);
  }
  function cerrar(valor){
    var it=abierto;if(!it)return;
    abierto=null;
    var d=document.getElementById('t24Dlg');if(d)d.classList.remove('on');
    try{if(it.foco&&it.foco.focus)it.foco.focus();}catch(e){}
    if(it.tipo==='confirmar')auditar({tipo:'CONFIRMACION',accion:'CONFIRM',resultado:valor?'OK':'CANCELADO',mensaje:it.mensaje,detalle:{respuesta:!!valor}});
    if(it.tipo==='pedir')auditar({tipo:'CONFIRMACION',accion:'PROMPT',resultado:valor==null?'CANCELADO':'OK',mensaje:it.mensaje});
    if(it.tipo==='aviso'&&tipoDe(it.mensaje)==='ok'&&typeof window.t24VistaFlash_==='function')try{window.t24VistaFlash_('✔ LISTO','',true);}catch(e){}
    it.resolver(valor);
    setTimeout(mostrarSiguiente,60);
  }
  function encolar(item){return new Promise(function(res){item.resolver=res;cola.push(item);mostrarSiguiente();});}

  // ---- API pública ----
  window.t24Aviso=function(mensaje,op){
    if(!usarNuevos()){nativoAlert.call(window,mensaje);return Promise.resolve(true);}
    auditar({tipo:'MENSAJE_UI',accion:'ALERT',mensaje:mensaje});
    return encolar({tipo:'aviso',mensaje:mensaje,op:op||{}});
  };
  window.t24Confirmar=function(mensaje,op){
    if(!usarNuevos())return Promise.resolve(!!window.confirm(mensaje));
    return encolar({tipo:'confirmar',mensaje:mensaje,op:op||{},botones:botonesConfirmar(mensaje,op)});
  };
  window.t24Pedir=function(mensaje,defecto,op){
    if(!usarNuevos()){var r=window.prompt(mensaje,defecto==null?'':defecto);return Promise.resolve(r);}
    return encolar({tipo:'pedir',mensaje:mensaje,defecto:defecto,op:op||{},botones:{si:(op&&op.si)||'Aceptar',no:(op&&op.no)||'Cancelar'}});
  };

  // ---- Todos los alert() existentes pasan a este cuadro (sólo cuando corresponde) ----
  var alertPrevio=window.alert;
  var alertCentrado=function(mensaje){
    if(!usarNuevos())return alertPrevio.apply(window,arguments);
    window.t24Aviso(mensaje);
  };
  alertCentrado.__t24Dialogo=true;
  window.alert=alertCentrado;
})();

