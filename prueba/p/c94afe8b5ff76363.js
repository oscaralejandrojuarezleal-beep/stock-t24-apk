
(function(){
  // ---------- Listas de paneles: "ver todos" y cantidad en la pestaña ----------
  function recortar(){
    document.querySelectorAll('.t24ctx .cx-pag').forEach(function(p){
      if(p.__t24todos||p.__t24c===p.innerHTML.length)return;
      var filas=p.querySelectorAll(':scope > .cx-fila');
      if(filas.length>12&&!p.querySelector('.cx-mas')){for(var i=12;i<filas.length;i++)filas[i].style.display='none';var b=document.createElement('button');b.type='button';b.className='cx-mas';b.textContent='VER TODOS ('+filas.length+')';b.onclick=function(e){e.stopPropagation();p.__t24todos=true;filas.forEach(function(x){x.style.display='';});b.remove();};p.appendChild(b);}
      p.__t24c=p.innerHTML.length;
    });
  }
  try{new MutationObserver(function(ms){for(var k=0;k<ms.length;k++){var t=ms[k].target;if(t&&t.closest&&t.closest('.t24ctx')){clearTimeout(recortar.t);recortar.t=setTimeout(recortar,80);return;}}}).observe(document.body||document.documentElement,{childList:true,subtree:true});}catch(e){}

  // ---------- KPI's: año como lista desplegable ----------
  function anioLista(){
    var inp=document.getElementById('kpisAnio');if(!inp||inp.__t24sel)return;
    var sel=document.createElement('select');sel.className='form-select form-select-sm t24-anio-lista';sel.setAttribute('aria-label','Año KPI');
    var hoy=new Date().getFullYear();for(var y=hoy+1;y>=2023;y--){var o=document.createElement('option');o.value=String(y);o.textContent=String(y);sel.appendChild(o);}
    function sync(){sel.value=String(inp.value||hoy);}sync();
    sel.onchange=function(){inp.value=sel.value;['input','change'].forEach(function(t){inp.dispatchEvent(new Event(t,{bubbles:true}));});};
    inp.addEventListener('change',sync);inp.addEventListener('input',sync);
    inp.parentNode.insertBefore(sel,inp.nextSibling);inp.__t24sel=sel;
    var st=document.getElementById('t24AnioCss');if(!st){st=document.createElement('style');st.id='t24AnioCss';st.textContent='.t24-anio-lista{display:none}html[data-t24-tema] .t24-anio-lista{display:block}html[data-t24-tema] #kpisAnio{display:none!important}';document.head.appendChild(st);}
  }
  setInterval(anioLista,2000);
})();

