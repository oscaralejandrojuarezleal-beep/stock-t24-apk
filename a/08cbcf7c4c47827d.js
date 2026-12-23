
(function(){
  function esConflicto(e){return String(e&&e.estado||'').toUpperCase()==='CONFLICTO';}
  // 1) El aviso ya no lista los conflictos
  function envolverLista(){var o=window.t24IEIncidenciasLista_;if(typeof o!=='function'||o.__t24inc)return false;
    var n=function(db){var x=db||{};return o.call(this,Object.assign({},x,{eventos:(x.eventos||[]).filter(function(e){return !esConflicto(e);})}));};n.__t24inc=true;window.t24IEIncidenciasLista_=n;return true;}
  // 2) Resumen de lo que intentó guardar este celular
  function intento(e){
    var v=e&&e.viaje||{},por={},filas=[];
    ['lineas','filas','items','plan','detalle'].forEach(function(k){if(Array.isArray(v[k]))filas=filas.concat(v[k]);});
    filas.forEach(function(x){if(!x||typeof x!=='object')return;var d=Array.isArray(x.datos)?x.datos:null;
      var c=String(x.codigo||(d&&d[10])||'').trim();if(!c)return;var p=Number(x.pallets||x.cantPallets||(d&&d[13]))||0,b=Number(x.totalBultos||x.bultos||(d&&d[15]))||0;
      var g=por[c]||(por[c]={p:0,b:0});g.p+=p;g.b+=b;});
    var t=Object.keys(por).slice(0,12).map(function(c){var g=por[c];return c+' '+(g.p?Math.round(g.p*100)/100+' pal':'')+(g.p&&g.b?' / ':'')+(g.b?Math.round(g.b)+' bul':'');}).join(', ');
    if(Object.keys(por).length>12)t+=' y '+(Object.keys(por).length-12)+' códigos más';
    return t||'sin detalle de líneas';
  }
  function dispositivo(){var u=navigator.userAgent||'';return /Android/i.test(u)?'Android':/iPhone|iPad/i.test(u)?'iPhone':/Windows/i.test(u)?'PC Windows':/Mac/i.test(u)?'Mac':'otro';}
  function correr(fn,req){return new Promise(function(ok,mal){if(typeof google==='undefined'||!google.script||!google.script.run){mal(new Error('sin conexión'));return;}google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn](req);});}
  var enCurso=false;
  async function registrar(){
    if(enCurso)return;enCurso=true;
    try{
      var claves=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('T24_IE_OPERATIVO_V1_')===0)claves.push(k);}
      for(var j=0;j<claves.length;j++){
        var key=claves[j],dep=key.slice('T24_IE_OPERATIVO_V1_'.length),db;
        try{db=JSON.parse(localStorage.getItem(key)||'null');}catch(e){db=null;}
        if(!db||!Array.isArray(db.eventos))continue;
        var conf=db.eventos.filter(esConflicto);if(!conf.length)continue;
        var u=window.usuarioActivo||{};
        var regs=conf.map(function(e){return {operacionId:String(e.operacionId||((e.viajeId||'')+'|'+(e.fecha||''))),viajeId:String(e.viajeId||''),dt:String(e.viaje&&e.viaje.dt||e.referencia&&e.referencia.cabecera&&e.referencia.cabecera.dt||''),accion:String(e.accion||''),fechaIntento:String(e.fecha||''),motivo:String(e.detalle||'El viaje cambió en otro dispositivo; no se sobrescribió'),intento:intento(e),usuario:String(u.nombre||u.usuario||u.clave||''),dispositivo:dispositivo()};});
        var r=await correr('t24IncidenciaRegistrarApp',{ctx:typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null,deposito:dep,registros:regs});
        if(!r||r.status!=='OK'||!Array.isArray(r.ids))continue;
        var ok={};r.ids.forEach(function(x){ok[x]=true;});
        // releer por si cambió mientras se enviaba
        try{db=JSON.parse(localStorage.getItem(key)||'null');}catch(e){continue;}
        if(!db||!Array.isArray(db.eventos))continue;
        var tocoStock=false,viajes={};
        db.eventos=db.eventos.filter(function(e){var id=String(e.operacionId||((e.viajeId||'')+'|'+(e.fecha||'')));if(!esConflicto(e)||!ok[id])return true;
          if(e.stock&&String(e.stockEstado||'').toUpperCase()!=='APLICADO')tocoStock=true;viajes[String(e.viajeId||'')]=true;return false;});
        Object.keys(viajes).forEach(function(id){if(!db.eventos.some(function(e){return String(e.viajeId||'')===id;})){if(db.viajes)delete db.viajes[id];if(db.confirmaciones)delete db.confirmaciones[id];}});
        localStorage.setItem(key,JSON.stringify(db));
        if(tocoStock&&typeof layoutGuardarRevisionLocal_==='function')try{layoutGuardarRevisionLocal_(dep,0);}catch(e){}
        try{if(typeof t24IEIncidenciasVisuales_==='function')t24IEIncidenciasVisuales_(dep,db);}catch(e){}
        if(tocoStock&&typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,300);
      }
    }catch(e){console.warn('T24 incidencias historial:',e);}
    finally{enCurso=false;}
  }
  function iniciar(){envolverLista();try{var d=typeof logViajeDepositoActual_==='function'?logViajeDepositoActual_():'';if(d&&typeof t24IEIncidenciasVisuales_==='function')t24IEIncidenciasVisuales_(d);}catch(e){}}
  iniciar();document.addEventListener('DOMContentLoaded',iniciar);setTimeout(iniciar,2000);
  setTimeout(registrar,8000);setInterval(registrar,90000);window.addEventListener('online',function(){setTimeout(registrar,3000);});
  window.t24IncidenciasRegistrarAhora_=registrar;
})();

