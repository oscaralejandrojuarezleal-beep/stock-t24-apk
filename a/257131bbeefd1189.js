



(function(){
  var SECCIONES=['sec-criticos','sec-layout-admin','sec-kpis'];
  function activa(){return document.documentElement.getAttribute('data-t24-estilo')==='moderna';}
  function fuente(){
    if(!activa()||document.getElementById('t24VistaFuenteModerna'))return;
    var l=document.createElement('link');l.id='t24VistaFuenteModerna';l.rel='stylesheet';
    l.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap';
    document.head.appendChild(l);
  }
  var ROJO=/VENCID|BLOQUEAD|RECHAZ|SIN STOCK|NO OK|ERROR|CR[IÍ]TIC/i,AMAR=/NECESITA|POR VENCER|VENCE EN|PENDIENTE|REVISAR|AVISO/i,VERDE=/VIGENTE|\bOK\b|HABILITAD|CORRECT|LISTO/i;
  function color(t){return ROJO.test(t)&&!/WAIVER VIGENTE/i.test(t)?'rojo':VERDE.test(t)?'verde':AMAR.test(t)?'amarillo':'gris';}
  function preparar(tabla){
    if(!activa())return;
    var ths=tabla.tHead?Array.prototype.map.call(tabla.tHead.rows[0]?tabla.tHead.rows[0].cells:[],function(th){return String(th.textContent||'').replace(/\s+/g,' ').trim();}):[];
    if(!ths.length)return;
    if(!tabla.classList.contains('t24m-tarjetas'))tabla.classList.add('t24m-tarjetas');
    var iDesc=-1,iCod=-1;
    ths.forEach(function(t,i){if(iDesc<0&&/descrip|producto|material|nombre/i.test(t))iDesc=i;if(iCod<0&&/c[oó]digo|sku|sap/i.test(t))iCod=i;});
    Array.prototype.forEach.call(tabla.tBodies,function(tb){
      Array.prototype.forEach.call(tb.rows,function(tr){
        if(tr.__t24m===tr.innerHTML.length)return;
        Array.prototype.forEach.call(tr.cells,function(td,i){
          if(td.colSpan>1){td.classList.add('t24m-ancha');return;}
          var nombre=ths[i]||'';
          if(nombre)td.setAttribute('data-t24m-label',nombre);
          var txt=String(td.textContent||'').replace(/\s+/g,' ').trim();
          td.classList.toggle('t24m-vacia',!txt&&!td.querySelector('button,input,select,a,img,svg'));
          if(i===iDesc)td.classList.add('t24m-titulo');
          if(i===iCod)td.classList.add('t24m-codigo');
          
          if(txt&&td.children.length===0&&txt.length<=48&&txt===txt.toUpperCase()&&/[A-ZÁÉÍÓÚ]{4}/.test(txt)&&!/^\d/.test(txt)&&i!==iDesc&&i!==iCod){
            var s=document.createElement('span');s.className='t24m-chip '+color(txt);s.textContent=txt;td.textContent='';td.appendChild(s);
          }
        });
        tr.__t24m=tr.innerHTML.length;
      });
    });
  }
  function pasar(){
    if(!activa())return;
    SECCIONES.forEach(function(id){var s=document.getElementById(id);if(!s||!s.classList.contains('activa'))return;
      Array.prototype.forEach.call(s.querySelectorAll('table'),preparar);});
  }
  var timer=null;function programar(){clearTimeout(timer);timer=setTimeout(pasar,60);}
  function observar(){
    SECCIONES.forEach(function(id){var s=document.getElementById(id);if(!s||s.__t24m)return;s.__t24m=true;
      try{new MutationObserver(function(){if(activa())programar();}).observe(s,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});}catch(e){}});
  }
  function todo(){fuente();observar();programar();}
  try{new MutationObserver(todo).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-estilo']});}catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',todo,{once:true});else todo();
  setTimeout(observar,3000);
})();

