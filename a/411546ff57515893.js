
(function(){
  var IDX=null,IDX_DEP='',IDX_T=0,CARGANDO=null;
  function dep(){try{return movMapaDepActivo_();}catch(e){return 'CAMPANA';}}
  // Arma el índice con el MISMO layout que usa "Disponible" y lo rehace en cada consulta (2 s de memoria, para varias tarjetas juntas).
  // 30/12/2026: antes reutilizaba el índice del Mapa de estiba, que solo se actualiza con ese menú abierto, y el cartel quedaba atrasado.
  function indice(){
    var d=dep();
    if(IDX&&IDX_DEP===d&&Date.now()-IDX_T<2000)return Promise.resolve(IDX);
    if(CARGANDO)return CARGANDO;
    if(typeof MOV_MAPA_ESTADO_==='undefined'||typeof movMapaPrepararIndice_!=='function')return Promise.resolve(null);
    CARGANDO=(async function(){
      try{
        var l=typeof diObtenerLayoutLocalRapido_==='function'?await diObtenerLayoutLocalRapido_():null;
        if(!l||dep()!==d)return null;
        // Desde acá no hay esperas: el estado del Mapa de estiba se presta y se devuelve igual, en el mismo paso.
        var S=MOV_MAPA_ESTADO_,copia={dep:S.dep,layout:S.layout,navesDatos:S.navesDatos,indice:S.indice,resumen:S.resumen,listo:S.listo},r=null;
        try{S.dep=d;S.layout=l;S.navesDatos={};movMapaConstruirAliasNaves_();r=movMapaPrepararIndice_()?S.indice:null;}
        finally{S.dep=copia.dep;S.layout=copia.layout;S.navesDatos=copia.navesDatos;S.indice=copia.indice;S.resumen=copia.resumen;S.listo=copia.listo;}
        IDX=r;IDX_DEP=d;IDX_T=Date.now();return IDX;
      }catch(e){console.warn('estiba-etiqueta:',e);return null;}
      finally{CARGANDO=null;}
    })();
    return CARGANDO;
  }
  function etiqueta(idx,unidad){
    var vistos={},pal=0,cap=0,ocup=null,hay=false;
    (unidad.miembros||[]).forEach(function(m){
      var k=movMapaKey_(movMapaNaveVisual_(m.nave||unidad.naveReal||m.naveDespacho||unidad.naveDespacho),m.pasillo||unidad.pasillo,m.posicion);
      if(vistos[k])return;vistos[k]=1;var x=idx[k];if(!x)return;hay=true;
      pal+=Number(x.pallets)||0;cap+=Number(x.capacidadPallets)||0;
      var o=Number(x.ocupacion);if(x.ocupacion!=null&&isFinite(o))ocup=ocup==null?o:Math.max(ocup,o);
    });
    if(!hay)return '';
    if(cap>0)ocup=pal/cap*100;
    var f=function(v){return movMapaFmt_(v,0);},txt=cap>0?' · '+f(pal)+'/'+f(cap)+' plt':' · '+f(pal)+' plt',cls,nom;
    if(pal<=0){cls='vac';nom='VACÍA';}
    else if(ocup!=null&&ocup>100.5){cls='exc';nom='EXCEDE';}
    else if(ocup!=null&&ocup>=99.5){cls='comp';nom='COMPLETA';}
    else if(ocup!=null){cls='emp';nom='EMPEZADA';}
    else{return '<span class="t24ee emp">'+f(pal)+' plt</span>';}
    return '<span class="t24ee '+cls+'" title="Mismo dato que el Mapa de estiba">'+nom+txt+'</span>';
  }
  function decorar(uid){
    indice().then(function(idx){
      if(!idx)return;var item=typeof DI_ITEMS!=='undefined'&&DI_ITEMS[uid];if(!item||!item.consultado||item.error)return;
      var tarjeta=document.querySelector('[data-di-uid="'+diEscSelector_(uid)+'"]');if(!tarjeta)return;
      var unidades=diConstruirUnidadesDespacho_(item);
      tarjeta.querySelectorAll('[data-di-unidad-clave]').forEach(function(el){
        var u=unidades.find(function(z){return String(z.clave)===el.getAttribute('data-di-unidad-clave');});if(!u)return;
        var h=etiqueta(idx,u),prev=el.querySelector('.t24ee-box');
        if(!h){if(prev)prev.remove();return;}
        if(!prev){prev=document.createElement('div');prev.className='t24ee-box';var t=el.querySelector('.fw-bold');if(t&&t.parentNode)t.parentNode.insertBefore(prev,t.nextSibling);else el.insertBefore(prev,el.firstChild);}
        if(prev.innerHTML!==h)prev.innerHTML=h;
      });
    });
  }
  function instalar(){
    if(typeof window.diRenderItem_!=='function'||window.diRenderItem_.__t24ee)return false;
    var orig=window.diRenderItem_;
    var nuevo=function(uid){var r=orig.apply(this,arguments);try{decorar(uid);}catch(e){console.warn('estiba-etiqueta:',e);}return r;};
    nuevo.__t24ee=true;window.diRenderItem_=nuevo;return true;
  }
  if(!instalar()){var n=0,t=setInterval(function(){if(instalar()||++n>40)clearInterval(t);},500);}
  window.T24EstibaEtiqueta={indice:indice,decorar:decorar};
})();

