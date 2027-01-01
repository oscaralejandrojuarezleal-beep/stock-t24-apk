
(function(){
  var P='PRUEBA_RO|',B='https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/prueba/app/',FALLO=0,ARRANCO=0,SK=P+'T24_APP_USUARIO';
  function base(){return window.T24_NUEVA_BASE||B;}
  function apk(){return !!window.T24Android||!!window.T24_NUEVA_MARCO;}
  function puede(){return !FALLO&&(apk()||base().indexOf(location.origin+'/')===0);}
  function lee(k){try{return localStorage.getItem(k)||'';}catch(e){return '';}}
  function pone(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
  function tapa(t){if(document.getElementById('t24NuevaTapa'))return;var d=document.createElement('div');d.id='t24NuevaTapa';d.setAttribute('role','status');d.textContent=t||'Abriendo…';
    d.style.cssText='position:fixed;inset:0;z-index:2147483500;display:flex;align-items:center;justify-content:center;background:#05291f;color:#f2f9f6;font:600 17px system-ui,sans-serif';document.body.appendChild(d);}
  function destapa(){var d=document.getElementById('t24NuevaTapa');if(d)d.remove();}
  // La sesión abierta en el portón vale también acá
  function sesionNueva(){var s='',t=0;try{s=sessionStorage.getItem(SK)||'';t=s?1:0;if(!s)s=localStorage.getItem(SK)||'';var u=JSON.parse(s||'null');
    if(u&&u._deviceId&&u._deviceSessionToken&&(!u._hasta||u._hasta>Date.now()))return{u:u,temporal:t};}catch(e){}return null;}
  var cargar0=window.cargarSesionGuardada;
  window.cargarSesionGuardada=function(){
    if(!puede())return cargar0();
    if(lee(P+'T24_SALIO')){pone('T24_USUARIO_ACTIVO',null);return cargar0();}
    var n=sesionNueva();cargar0();if(!n)return;
    var c=JSON.parse(JSON.stringify(n.u));delete c._sinRec;if(c._hasta)c._recordarHasta=c._hasta;delete c._hasta;
    pone('T24_DEVICE_ID',c._deviceId);pone('T24_USUARIO_ACTIVO',JSON.stringify(c));cargar0();
    if(n.temporal){pone('T24_USUARIO_ACTIVO',null);var k=document.getElementById('chkRecordarDispositivo');if(k)k.checked=false;}
  };
  function olvidar(){pone(SK,null);pone(P+'T24_USUARIO_ACTIVO',null);pone('T24_USUARIO_ACTIVO',null);pone(P+'T24_SALIO','1');try{sessionStorage.removeItem(SK);}catch(e){}}
  // Cambios que la clásica todavía no mandó. Lo que está en conflicto no cuenta: eso no sale solo.
  function sinMandar(){
    var n=0;try{['CAMPANA','ESCOBAR 2'].forEach(function(d){var o=typeof t24ViajesLocalOps_==='function'?t24ViajesLocalOps_(d)||{}:{};Object.keys(o).forEach(function(k){if(/^(PENDIENTE|INCIERTA)$/.test(String((o[k]||{}).estado||'').toUpperCase()))n++;});});}catch(e){}
    var l=typeof leerPendientesLocales==='function'?Promise.resolve().then(leerPendientesLocales).then(function(x){return(x||[]).length;}).catch(function(){return 0;}):Promise.resolve(0);
    return Promise.race([l,new Promise(function(r){setTimeout(function(){r(0);},3000);})]).then(function(x){return n+x;});
  }
  // Equipo sin nada guardado en la clásica: toma lo que ya bajó la nueva, así no se baja de nuevo
  function semilla(){
    var q=indexedDB.databases?indexedDB.databases():Promise.resolve([]);
    var t=q.then(function(L){if(!L.some(function(x){return x.name===P+'T24_APP';}))return;
      return new Promise(function(ok,mal){var r=indexedDB.open(P+'T24_APP');r.onsuccess=function(){ok(r.result);};r.onerror=function(){mal(r.error);};r.onupgradeneeded=function(){r.transaction.abort();};}).then(function(db){
        function uno(k){return new Promise(function(ok){try{var g=db.transaction('kv').objectStore('kv').get(k);g.onsuccess=function(){ok(g.result&&g.result.v||null);};g.onerror=function(){ok(null);};}catch(e){ok(null);}});}
        var a=new Date().getFullYear(),T=[];
        if(!lee('baseDatosMaestro'))T.push(uno(a+'maestro').then(function(v){if(v&&Object.keys(v).length>20){pone('baseDatosMaestro',JSON.stringify(v));pone('T24_MAESTRO_FECHA',String(Date.now()-36e5));}}));
        ['CAMPANA','ESCOBAR 2'].forEach(function(d,i){T.push(leerLayoutLocalDeposito(d).then(function(y){if(y)return;return uno(a+'layout|'+i).then(function(v){if(v&&v.layout)return guardarLayoutLocalDeposito(v.layout,d,{sinAviso:true});});}).catch(function(){}));});
        return Promise.all(T).then(function(){db.close();});});}).catch(function(){});
    return Promise.race([t,new Promise(function(r){setTimeout(r,2500);})]);
  }
  function abrir(){
    window.T24_ENTRA_NUEVA=1;tapa();
    if(!apk()){
      // Sesión abierta antes en la clásica: pasa a la nueva, no se vuelve a pedir la clave
      if(window.usuarioActivo&&!sesionNueva()&&lee('T24_USUARIO_ACTIVO')){pone(P+'T24_USUARIO_ACTIVO',lee('T24_USUARIO_ACTIVO'));pone(P+'T24_DEVICE_ID',lee('T24_DEVICE_ID')||null);}
      var va=function(){location.replace(base());};if(navigator.onLine!==false)return va();
      // Sin internet: solo si la nueva ya quedó guardada en este equipo
      return(window.caches?caches.match(base(),{ignoreSearch:true}):Promise.resolve(null)).then(function(r){r?va():window.t24NuevaFallo_();}).catch(function(){window.t24NuevaFallo_();});
    }
    window.t24AbrirNueva_(lee(P+'T24_MUESTRA_TEMA')==='claro'?'claro':'oscuro',1);
  }
  // No se pudo abrir la nueva: la clásica funciona como siempre, con su ingreso
  window.t24NuevaFallo_=function(){destapa();if(ARRANCO&&window.usuarioActivo&&document.getElementById('appShell').classList.contains('activa')){if(typeof alert==='function')alert('No se pudo abrir la app nueva. Revisá la conexión.');return;}FALLO=1;ini0();if(!window.usuarioActivo&&ARRANCO)login0();ARRANCO=1;};
  // En la APK, al cerrar la nueva (eligió Clásica o cerró la sesión)
  window.t24NuevaCerro_=function(){
    var sh=document.getElementById('appShell'),an=window.usuarioActivo?String(usuarioActivo.clave||''):'';
    window.cargarSesionGuardada();
    if(!window.usuarioActivo){sh.classList.remove('activa');return abrir();}
    destapa();if(sh.classList.contains('activa')&&an===String(usuarioActivo.clave||''))return;
    clasica();
  };
  function clasica(){if(!ARRANCO){tapa('Abriendo la clásica…');return semilla().then(function(){destapa();ARRANCO=1;ini0();});}entrar();}
  function entrar(){entrarAppConUsuario();/* sin presentación: lo guardado se ve enseguida y lo nuevo llega por detrás */setTimeout(function(){ocultarSplashInicial_();},150);}
  var ini0=window.iniciarAplicacionT24_,login0=window.mostrarLogin,valida0=window.t24ValidarSesionRecordada_;
  window.t24ValidarSesionRecordada_=function(){
    if(!puede()||!t24SesionClienteAutorizada_())return valida0();
    entrar();setTimeout(function(){try{t24ControlarSesionDispositivo_(true);}catch(e){}},1200);
  };
  window.iniciarAplicacionT24_=function(){
    if(ARRANCO)return;if(!puede()){ARRANCO=1;return ini0();}
    window.cargarSesionGuardada();
    if(window.usuarioActivo&&lee(P+'T24_VISTA')==='clasica')return clasica();
    tapa();
    sinMandar().then(function(n){
      var k='T24_SALIDA_PEND',v=Number(lee(k))||0;
      if(n&&window.usuarioActivo&&navigator.onLine!==false&&v<3){pone(k,String(v+1));return clasica();}
      if(!n){pone(k,null);pone('T24_CLASICA_LIMPIA','1');}
      abrir();
    });
  };
  // Mientras se use la clásica puede quedar algo por mandar: la página de carga vuelve a pasar por acá para revisarlo
  var entra0=window.entrarAppConUsuario;window.entrarAppConUsuario=function(){pone('T24_CLASICA_LIMPIA',null);return entra0.apply(this,arguments);};
  window.mostrarLogin=function(){
    if(!puede())return login0();
    var sh=document.getElementById('appShell');if(sh)sh.classList.remove('activa');tapa();
    setTimeout(function(){var l=document.getElementById('lblLoginError'),m=l?String(l.innerText||l.textContent||'').trim():'';if(l)l.innerText='';olvidar();window.usuarioActivo=null;if(m)pone(P+'T24_ENTRADA_MSG',m);abrir();},0);
  };
  // Si por una falla se entró con el ingreso de la clásica, esa sesión pasa a ser la de las dos
  var sal0=window.guardarSesionDispositivo;window.guardarSesionDispositivo=function(){var r=sal0.apply(this,arguments);if(FALLO&&window.usuarioActivo){pone(SK,null);pone(P+'T24_SALIO',null);try{sessionStorage.removeItem(SK);}catch(e){}pone(P+'T24_USUARIO_ACTIVO',lee('T24_USUARIO_ACTIVO')||null);}return r;};
})();

