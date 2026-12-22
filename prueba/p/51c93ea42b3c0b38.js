
(function(){
  function fuentes(){
    if(!document.documentElement.getAttribute('data-t24-vista')||document.getElementById('t24VistaFuenteFuturista'))return;
    var l=document.createElement('link');l.id='t24VistaFuenteFuturista';l.rel='stylesheet';
    l.href='https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700;800&display=swap';
    document.head.appendChild(l);
  }
  try{new MutationObserver(fuentes).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-vista']});}catch(e){}
  fuentes();
})();
// Gráficos (Chart.js): en Ámbar y Aurora los ejes, leyendas y números pasan a letra clara para que se lean sobre fondo oscuro.
(function(){
  var ORIG=null;
  function vista(){return !!document.documentElement.getAttribute('data-t24-vista');}
  function css(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim();}
  function aplicarChart(){
    if(typeof window.Chart==='undefined'||!window.Chart.defaults)return;
    var d=window.Chart.defaults;
    if(!ORIG)ORIG={color:d.color,borderColor:d.borderColor};
    if(vista()){d.color=css('--v-muted')||'#b8b0d6';d.borderColor=css('--v-line')||'rgba(167,139,250,.14)';}
    else{d.color=ORIG.color;d.borderColor=ORIG.borderColor;}
    try{var cs=window.T24_KPIS_CHARTS_||{};Object.keys(cs).forEach(function(k){var c=cs[k];if(!c||!c.options)return;var co=(c.config&&c.config._config&&c.config._config.options)||c.options;
      var sc=co.scales||{};Object.keys(sc).forEach(function(ax){var a=sc[ax]||{};a.ticks=a.ticks||{};a.ticks.color=d.color;a.grid=a.grid||{};a.grid.color=d.borderColor;if(a.title)a.title.color=d.color;});
      co.plugins=co.plugins||{};co.plugins.legend=co.plugins.legend||{};co.plugins.legend.labels=co.plugins.legend.labels||{};co.plugins.legend.labels.color=d.color;
      c.update('none');});}catch(e){}
  }
  // Números arriba de las barras de KPI: letra clara con borde oscuro (en vez de letra negra con borde blanco).
  function envolverEtiquetas(){
    var p=window.T24_KPIS_LABELS_PLUGIN_;if(!p||p.__t24Vista||typeof p.afterDatasetsDraw!=='function')return;
    var orig=p.afterDatasetsDraw;
    p.afterDatasetsDraw=function(chart){
      if(!vista())return orig.apply(this,arguments);
      if(!chart.__t24Color){chart.__t24Color=true;setTimeout(aplicarChart,0);}
      var ctx=chart.ctx,fs=ctx.fillText,st=ctx.strokeText,claro=css('--v-text')||'#f7f4ff',oscuro=css('--v-bg')||'#09071a';
      ctx.fillText=function(){var a=this.fillStyle;this.fillStyle=claro;var r=fs.apply(this,arguments);this.fillStyle=a;return r;};
      ctx.strokeText=function(){var a=this.strokeStyle;this.strokeStyle=oscuro;var r=st.apply(this,arguments);this.strokeStyle=a;return r;};
      try{return orig.apply(this,arguments);}finally{ctx.fillText=fs;ctx.strokeText=st;}
    };
    p.__t24Vista=true;
  }
  function todo(){try{envolverEtiquetas();aplicarChart();}catch(e){}}
  try{new MutationObserver(todo).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-vista']});}catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',todo,{once:true});else todo();
  setTimeout(todo,1500);
})();

