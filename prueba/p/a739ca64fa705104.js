
(function(){
  var MESES=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
  var KPI_GRUPOS=[
    {nombre:'ROTURAS',ids:['kpisT24RotOp','kpisT24RotEst','kpisChartRoturasBultos','kpisChartDerrame']},
    {nombre:'KXMIL',ids:['kpisChartKxmil','kpisT24KxOp','kpisT24KxEst']},
    {nombre:'CONFIABILIDAD',ids:['kpisT24ConfCam','kpisT24ConfEsc','kpisChartFidelidad']},
    {nombre:'FEFO',ids:['kpisT24FefoEcg']},
    {nombre:'CIRCUITO',ids:['kpisChartCircuitoDiario','kpisChartCircuitoHora','kpisChartProyeccion']}
  ];
  var R={}; // rondas por sección: {secId:{g,i,grupos:[{nombre,items:[{canvasId,card,ph,col}]}],caja}}
  function moderna(){return document.documentElement.hasAttribute('data-t24-tema');}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch];});}
  function num(v){return (v===''||v===null||v===undefined||isNaN(Number(v)))?null:Number(v);}
  function f(v,dec,suf){if(v===null||v===undefined||isNaN(v))return '—';return Number(v).toLocaleString('es-AR',{minimumFractionDigits:dec||0,maximumFractionDigits:dec||0})+(suf||'');}
  function grafico(canvas){try{return window.Chart&&Chart.getChart?Chart.getChart(canvas):null;}catch(e){return null;}}

  // ---------- Info del informe PDF (mismos textos y tablas) ----------
  var pdfCache={clave:null,info:null};
  function infoPdf(){
    var c=window.T24_KPIS_CACHE_;if(!c||typeof window.kpisDescargarInformePdf_!=='function')return null;
    if(pdfCache.clave===c&&pdfCache.info)return pdfCache.info;
    var info=null;
    try{
      var src=window.kpisDescargarInformePdf_.toString(),a=src.indexOf('{'),b=src.indexOf('const cont=document.createElement');
      if(a<0||b<0)throw new Error('formato');
      var cuerpo=src.slice(a+1,b).replace(/if\(!window\.jspdf\|\|!window\.jspdf\.jsPDF\)\{[^}]*\}/,'')
        .replace('const hojaKpi=function(titulo,queMide,lectura,imagen,tablaHtml){','const hojaKpi=function(titulo,queMide,lectura,imagen,tablaHtml){__hk.push({titulo:titulo,queMide:queMide,lectura:lectura,tabla:tablaHtml});')
        .replace('const img=function(id){','const img=function(id){__ids.push(id);return "";');
      var fn=new Function('__hk','__ids','alert',cuerpo+';return {hojas:hojas,d:d,t:t};');
      var hk=[],ids=[],out=fn(hk,ids,function(){});
      var porId={};hk.forEach(function(h,k){if(ids[k])porId[ids[k]]=h;});
      info={porId:porId,resumen:out.hojas&&out.hojas[0]||'',d:out.d,t:out.t};
    }catch(e){
      try{var d=kpisInformeDatos_(),t=kpisInformeTextos_(d);info={porId:{},resumen:'',d:d,t:t};}catch(e2){info=null;}
    }
    pdfCache={clave:c,info:info};return info;
  }
  function resumenHtml(info){
    if(!info||!info.resumen)return '';
    var tmp=document.createElement('div');tmp.innerHTML=info.resumen;
    var res=null,cards=null;
    Array.prototype.forEach.call(tmp.querySelectorAll('div'),function(x){if(!res&&/Resumen del período/.test(x.textContent)&&x.children.length<4&&x.querySelector('b'))res=x;});
    Array.prototype.forEach.call(tmp.querySelectorAll('div'),function(x){if(!cards&&/grid-template-columns:\s*1fr 1fr 1fr/.test(x.getAttribute('style')||''))cards=x;});
    return '<div class="r-lb">Resumen ejecutivo · igual al informe PDF</div>'+(res?'<div style="margin-top:6px;font-size:.95rem;line-height:1.55">'+res.innerHTML+'</div>':'')+(cards?'<div class="r-tarjetas">'+cards.innerHTML+'</div>':'');
  }

  // ---------- Números del panel ----------
  function serieAnual(r,campo,conv){var anios=(r&&r.anios||[]).map(Number).sort(),act=anios[anios.length-1],s=(r&&r.series&&r.series[String(act)])||[];return {act:act,v:MESES.map(function(_,k){return s[k]?conv(s[k][campo]):null;})};}
  function ult(a){for(var k=a.length-1;k>=0;k--)if(a[k]!==null&&a[k]!==undefined)return {v:a[k],k:k};return null;}
  function prev(a,k){for(var j=k-1;j>=0;j--)if(a[j]!==null&&a[j]!==undefined)return a[j];return null;}
  function prom(a){var s=0,n=0;a.forEach(function(x){if(x!==null&&x!==undefined){s+=x;n++;}});return n?s/n:null;}
  function pct(v){var n=num(v);return n===null?null:(n<=1.5?n*100:n);}
  function dif(a,b,dec,suf){if(a===null||b===null||b===undefined)return '—';var d=a-b;return (d>0?'+':'')+f(d,dec,suf);}
  var QUE_MIDE={
    t24DashOcup:['Ocupación por nave','Posiciones con mercadería sobre el total de posiciones de cada nave o rack, según el layout guardado en este equipo.'],
    t24DashVto:['Vencimientos por mes','Pallets del layout según el mes en que vencen: lo ya vencido y los próximos 12 meses. Lo que vence más adelante no se muestra.'],
    t24DashViajes:['Viajes por día','Viajes de ingreso y de egreso abiertos en cada uno de los últimos 7 días.'],
    t24DashCat:['Pallets por categoría','Las 8 categorías con más pallets en el layout.'],
    kpisT24RotOp:['Rotura operativa','Bultos rotos durante la operación (carga, descarga y movimientos con autoelevador) en cada mes. Cuanto más bajo, mejor.'],
    kpisT24RotEst:['Rotura de estiba','Bultos dañados mientras están almacenados (aplastamiento, caída de estiba, mal apilado) en cada mes. Cuanto más bajo, mejor.'],
    kpisT24KxOp:['KXMIL operativa','Rotura operativa dividida por las salidas del mes, en porcentaje. Se compara contra el límite: tiene que quedar por debajo.'],
    kpisT24KxEst:['KXMIL estiba','Rotura de estiba dividida por las salidas del mes, en porcentaje. Se compara contra el límite: tiene que quedar por debajo.'],
    kpisT24ConfCam:['Confiabilidad · Campana','Coincidencia entre el stock contado en el inventario general del mes y el stock del sistema en Campana. Cuanto más cerca del 100 %, mejor; tiene que estar arriba del objetivo.'],
    kpisT24ConfEsc:['Confiabilidad · Escobar 2','Coincidencia entre el stock contado en el inventario general del mes y el stock del sistema en Escobar 2. Cuanto más cerca del 100 %, mejor; tiene que estar arriba del objetivo.'],
    kpisT24FefoEcg:['FEFO · evolutivo por depósito','Porcentaje de error de rotación de cada semana del año (salió un vencimiento más nuevo antes que uno más viejo), una línea por depósito. El límite se mide sobre el acumulado del año.']
  };
  var CIFRAS={
    kpisChartKxmil:function(c){var r=c.kxmil||{},s=serieAnual(r,'kxmilPorcentaje',num),u=ult(s.v),lim=num(r.limitePorcentaje);return [['Último mes',u?MESES[u.k]+' '+f(u.v,3,'%'):'—',u&&lim!==null&&u.v>lim?'#ff6b6b':null],['Límite',f(lim,3,'%'),'#ff6b6b'],['Promedio año',f(prom(s.v),3,'%')],['Vs mes anterior',u?dif(u.v,prev(s.v,u.k),3,' pp'):'—']];},
    kpisChartConfiabilidad:function(c){var r=c.confiabilidad||{},s=serieAnual(r,'confiabilidad',pct),u=ult(s.v),o=pct(r.objetivo);return [['Último mes',u?MESES[u.k]+' '+f(u.v,2,'%'):'—',u&&o!==null&&u.v<o?'#ff6b6b':'#6ee7e0'],['Objetivo',f(o,2,'%'),'#ff6b6b'],['Promedio año',f(prom(s.v),2,'%')],['Vs mes anterior',u?dif(u.v,prev(s.v,u.k),2,' pp'):'—']];},
    kpisChartFefo:function(c){var r=c.fefo||{},x=r.resumen||{};return [['Acumulado año',f(num(x.ytd),2,'%')],['Límite',f(num(r.limite)!==null?num(r.limite):2,2,'%'),'#ff6b6b'],['Semanas con error',f(num(x.semanasConError),0)],['Semanas con dato',f(num(x.semanasConDato),0)]];}
  };
  function cifrasGenericas(canvas){
    var ch=grafico(canvas);if(!ch||!ch.data)return [];
    var labels=ch.data.labels||[],ds=(ch.data.datasets||[]).filter(function(d){return !/l[ií]mite|objetivo/i.test(d.label||'');});
    var lim=(ch.data.datasets||[]).filter(function(d){return /l[ií]mite|objetivo/i.test(d.label||'');})[0];
    var out=[];
    ds.slice(0,2).forEach(function(d){
      var v=(d.data||[]).map(function(x){return x&&typeof x==='object'?num(x.y):num(x);}),u=ult(v),mx=null,km=-1;
      v.forEach(function(x,k){if(x!==null&&(mx===null||x>mx)){mx=x;km=k;}});
      var dec=v.some(function(x){return x!==null&&Math.abs(x%1)>0;})?2:0;
      out.push([(d.label||'Valor')+' · último',u?f(u.v,dec)+(labels[u.k]?' ('+labels[u.k]+')':''):'—']);
      out.push([(d.label||'Valor')+' · máximo',mx!==null?f(mx,dec)+(labels[km]?' ('+labels[km]+')':''):'—']);
    });
    if(lim){var lv=(lim.data||[]).map(num).filter(function(x){return x!==null;});if(lv.length)out.push([lim.label,f(lv[lv.length-1],2),'#ff6b6b']);}
    return out.slice(0,6);
  }
  // Ejes y colores: en Moderna las barras toman los colores de la vista (antes quedaban oscuras sobre el fondo oscuro)
  // y, si los valores son todos altos (ej. 97 a 100 %), el eje arranca cerca del mínimo para que se vea la diferencia.
  // Lo original se guarda aparte y vuelve igual al pasar a Clásica.
  var ORIG=new WeakMap();
  var PAL=['#6ee7e0','#6ab4ff','#f5c542','#c084fc','#ff8a5c','#9fe870'];
  function estilizar(canvas){
    var ch=grafico(canvas);if(!ch)return;
    var raw=(ch.config&&ch.config._config&&ch.config._config.options)||null;if(!raw)return;
    var dsAll=ch.data.datasets||[],o=ORIG.get(ch);
    if(moderna()){
      if(!o){o={ds:dsAll.map(function(d){return {bg:d.backgroundColor,bc:d.borderColor};}),yMin:raw.scales&&raw.scales.y?raw.scales.y.min:undefined,yZero:raw.scales&&raw.scales.y?raw.scales.y.beginAtZero:undefined};ORIG.set(ch,o);}
      var k=0,vals=[];
      dsAll.forEach(function(d){
        var lim=/l[ií]mite|objetivo/i.test(d.label||'');
        if(lim){d.borderColor='#ff6b6b';d.backgroundColor='rgba(255,107,107,.15)';return;}
        var col=PAL[k++%PAL.length],linea=(d.type||ch.config.type)==='line';
        d.backgroundColor=linea?col+'33':col+'cc';d.borderColor=col;
        (d.data||[]).forEach(function(x){var n=x&&typeof x==='object'?num(x.y):num(x);if(n!==null)vals.push(n);});
      });
      raw.scales=raw.scales||{};var y=raw.scales.y=raw.scales.y||{};
      if(vals.length>1){var mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);
        if(!raw.t24DesdeCero&&mn>0&&mn>mx*0.6&&(mx-mn)<mx*0.25){var paso=mx>20?1:0.1;y.min=Math.max(0,Math.floor((mn-(mx-mn)*0.6-paso)/paso)*paso);y.beginAtZero=false;}}
      try{ch.update('none');}catch(e){}
    }else if(o){
      dsAll.forEach(function(d,i){if(o.ds[i]){d.backgroundColor=o.ds[i].bg;d.borderColor=o.ds[i].bc;}});
      if(raw.scales&&raw.scales.y){raw.scales.y.min=o.yMin;raw.scales.y.beginAtZero=o.yZero;}
      ORIG.delete(ch);try{ch.update('none');}catch(e){}
    }
  }

  // ---------- Armar / desarmar ----------
  function tarjetaDe(canvas){var card=canvas.closest('.card');if(!card)return null;
    if(card.querySelector('input,select,textarea,table,form'))return null;
    if(card.querySelectorAll('canvas').length>2)return null;
    if(card.closest('.t24r-caja'))return card;
    if(card.closest('.modal'))return null;
    return card;}
  function titulo(card){var h=card.querySelector('h5,h6,h4');return h?h.textContent.replace(/\s+/g,' ').trim():'Gráfico';}
  var NOMBRES={'sec-dashboard':function(){return 'DEPÓSITO';},'sec-circuito-camiones':function(){return {CIRCUITO:'CIRCUITO',CONCILIACION:'PROYECCIÓN Y FIDELIDAD',PERMANENCIA:'PERMANENCIA'}[window.CC_REPORTE_VISTA_ACTIVA_]||'CIRCUITO';}};
  function secActiva(){var a=document.querySelector('.seccion.activa'),d=document.getElementById('sec-dashboard');return a&&a.id==='sec-inicio'&&d&&d.classList.contains('activa')?d:a;}
  function firmaDe(gs){return gs.map(function(g){return g.ids.join(',');}).join('|');}
  function grupos(sec){
    if(sec.id==='sec-kpis')return KPI_GRUPOS.map(function(g){return {nombre:g.nombre,ids:g.ids.filter(function(id){var c=document.getElementById(id);return c&&sec.contains(c)&&tarjetaDe(c);})};}).filter(function(g){return g.ids.length;});
    var ids=[],vistos=[];
    Array.prototype.forEach.call(sec.querySelectorAll('canvas[id]'),function(c){var card=tarjetaDe(c);if(!card||vistos.indexOf(card)>=0)return;var cj=card.closest('.t24r-caja');if(cj?!cj.offsetParent:!c.offsetParent)return;vistos.push(card);ids.push(c.id);});
    if(ids.length<2)return [];
    if(NOMBRES[sec.id])return [{nombre:NOMBRES[sec.id](),ids:ids}];
    var h=sec.querySelector('h3,h4,h5');return [{nombre:(h?h.textContent.replace(/[^\wÁÉÍÓÚÑáéíóúñ ]/g,'').trim():'GRÁFICOS').toUpperCase().slice(0,26),ids:ids}];
  }
  function montar(sec){
    if(!moderna()||!sec||!sec.classList.contains('activa'))return;
    var gs=grupos(sec);if(!gs.length)return;
    var st=R[sec.id];
    var firma=firmaDe(gs);
    if(st&&st.firma===firma&&st.caja&&st.caja.isConnected){pintar(st);return;}
    if(st)desmontar(sec,true);
    st=R[sec.id]={sec:sec,g:st?Math.min(st.g,gs.length-1):0,i:0,firma:firma,grupos:[]};
    var primera=document.getElementById(gs[0].ids[0]);if(!primera)return;
    var cardPrim=tarjetaDe(primera),col0=cardPrim.parentNode;
    var caja=document.createElement('div');caja.className='t24r-caja';caja.setAttribute('aria-label','Gráficos en ronda');
    caja.innerHTML=(sec.id==='sec-kpis'?'<div class="r-resumen" hidden></div>':'')+
      '<div class="r-cab"><div><div class="r-lb">'+(sec.id==='sec-kpis'?'Indicadores por tipo':'Gráficos')+'</div><div class="r-titulo">'+(sec.id==='sec-kpis'?'KPI\'S ':'')+'<b></b></div></div><div class="r-tabs" role="tablist"></div></div>'+
      '<div class="r-cuerpo"><div class="r-escena"><div class="r-piso"></div><div class="r-nav"><button type="button" class="r-flecha r-ant" aria-label="Gráfico anterior">‹</button><div class="r-puntos" style="display:flex;gap:8px"></div><button type="button" class="r-flecha r-sig" aria-label="Gráfico siguiente">›</button></div></div><aside class="r-dash" aria-live="polite"></aside></div>';
    // la caja va antes de la fila de gráficos (o antes de la primera tarjeta)
    var fila=cardPrim.closest('.row')||col0;fila.parentNode.insertBefore(caja,fila);
    st.caja=caja;
    var esc0=caja.querySelector('.r-escena'),nav=caja.querySelector('.r-nav');
    gs.forEach(function(g,gi){
      var items=[];
      g.ids.forEach(function(id,k){
        var cv=document.getElementById(id),card=tarjetaDe(cv);if(!card)return;
        var ph=document.createComment('t24r'),col=card.parentNode;col.insertBefore(ph,card);
        var w=document.createElement('div');w.className='r-carta';w.innerHTML='<div class="r-lb" style="margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;gap:6px"><span>0'+(k+1)+' · '+esc(g.nombre)+'</span><span class="r-girar" aria-hidden="true" title="Se puede girar">★</span></div><div class="r-giro"><div class="r-frente"></div><div class="r-dorso" aria-hidden="true"></div></div>';
        w.querySelector('.r-frente').appendChild(card);
        (function(ww){ww.addEventListener('click',function(e){if(ww.getAttribute('aria-hidden')!=='false')return;if(e.target.closest('select,input,a,.btn'))return;var gi=ww.querySelector('.r-giro'),on=!gi.classList.contains('girada');gi.classList.toggle('girada',on);ww.querySelector('.r-dorso').setAttribute('aria-hidden',on?'false':'true');});})(w);esc0.insertBefore(w,nav);
        if(col&&col.children.length===0)col.classList.add('t24r-vacio');
        items.push({id:id,card:card,ph:ph,col:col,w:w});
      });
      st.grupos.push({nombre:g.nombre,items:items});
    });
    caja.querySelector('.r-ant').onclick=function(){mover(st,-1);};
    caja.querySelector('.r-sig').onclick=function(){mover(st,1);};
    var x0=null;esc0.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
    esc0.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>45)mover(st,dx<0?1:-1);},{passive:true});
    pintar(st);
  }
  function desmontar(sec,silencioso){
    var st=R[sec.id];if(!st)return;
    st.grupos.forEach(function(g){g.items.forEach(function(it){if(it.ph&&it.ph.parentNode){it.ph.parentNode.replaceChild(it.card,it.ph);}if(it.col)it.col.classList.remove('t24r-vacio');var cv=document.getElementById(it.id);if(cv)estilizar(cv);});});
    if(st.caja&&st.caja.parentNode)st.caja.parentNode.removeChild(st.caja);
    delete R[sec.id];
    setTimeout(redimensionar,60);
  }
  function mover(st,d){var n=st.grupos[st.g].items.length;st.i=(st.i+d+n)%n;pintar(st);}
  function redimensionar(){try{if(window.Chart&&Chart.instances){var ins=Chart.instances;Object.keys(ins).forEach(function(k){try{ins[k].resize();}catch(e){}});}}catch(e){}}
  function pintar(st){
    var caja=st.caja,g=st.grupos[st.g];if(!g)return;
    caja.querySelector('.r-titulo b').textContent=g.nombre;
    var tabs=caja.querySelector('.r-tabs');tabs.innerHTML='';
    if(st.grupos.length>1)st.grupos.forEach(function(x,k){var b=document.createElement('button');b.type='button';b.className='r-tab'+(k===st.g?' on':'');b.setAttribute('role','tab');b.setAttribute('aria-selected',k===st.g?'true':'false');b.textContent=x.nombre;b.onclick=function(){st.g=k;st.i=0;pintar(st);};tabs.appendChild(b);});
    var esc0=caja.querySelector('.r-escena'),ancho=esc0.clientWidth||800,paso=Math.min(440,ancho*0.6),n=g.items.length;
    st.grupos.forEach(function(x,gi){x.items.forEach(function(it,k){
      var w=it.w;if(gi!==st.g){w.style.display='none';return;}w.style.display='';
      var off=k-st.i;if(off>n/2)off-=n;if(off<-n/2)off+=n;var a=Math.abs(off);
      w.style.transform='translateX(-50%) translateX('+(off*paso)+'px) translateZ('+(-a*260)+'px) rotateY('+(-off*30)+'deg)';
      w.style.opacity=a?'.42':'1';w.style.zIndex=String(10-a);w.style.filter=a?'blur(1px) saturate(.7)':'none';w.setAttribute('aria-hidden',a?'true':'false');
      w.onclick=function(){if(st.i!==k){st.i=k;pintar(st);}};
    });});
    st.grupos.forEach(function(x){x.items.forEach(function(it,k){if(x===g&&k===st.i)return;var gi=it.w.querySelector('.r-giro');if(gi&&gi.classList.contains('girada')){gi.classList.remove('girada');}});});
    var p=caja.querySelector('.r-puntos');p.innerHTML='';g.items.forEach(function(it,k){var b=document.createElement('button');b.type='button';b.className='r-punto'+(k===st.i?' on':'');b.setAttribute('aria-label',titulo(it.card));b.onclick=function(){st.i=k;pintar(st);};p.appendChild(b);});
    var res=caja.querySelector('.r-resumen');
    if(res){var inf=infoPdf(),h=resumenHtml(inf);res.hidden=!h;if(h&&res.__h!==h){res.innerHTML=h;res.__h=h;}}
    dash(st);
    setTimeout(function(){redimensionar();g.items.forEach(function(it){var cv=document.getElementById(it.id);if(cv&&!ORIG.get(grafico(cv)))estilizar(cv);});},80);
  }
  function dash(st){
    var el=st.caja.querySelector('.r-dash'),it=st.grupos[st.g].items[st.i];if(!it)return;
    var cv=document.getElementById(it.id),c=window.T24_KPIS_CACHE_,inf=st.sec.id==='sec-kpis'?infoPdf():null,h=inf&&inf.porId[it.id];
    if(!h&&QUE_MIDE[it.id])h={titulo:QUE_MIDE[it.id][0],queMide:QUE_MIDE[it.id][1]};
    var cifras=[];try{cifras=(c&&CIFRAS[it.id])?CIFRAS[it.id](c):cifrasGenericas(cv);}catch(e){cifras=cifrasGenericas(cv);}
    var nota=Array.prototype.map.call(it.card.querySelectorAll('.small,.text-muted,[id$="Nota"],[id$="Resumen"]'),function(x){return x.textContent.replace(/\s+/g,' ').trim();}).filter(function(x){return x.length>12;}).filter(function(x,k,a){return a.indexOf(x)===k;}).join(' · ');
    var lectura=h&&h.lectura||nota||'';
    var mal=/supera|empeora|por debajo|fuera|no cumple/i.test(lectura);
    el.innerHTML='<div class="r-lb">En pantalla</div><h4>'+esc(h&&h.titulo||titulo(it.card))+'</h4>'+
      (cifras.length?'<div class="r-cifras">'+cifras.map(function(x){return '<div class="r-cifra"><div class="r-lb">'+esc(x[0])+'</div><b'+(x[2]?' style="color:'+x[2]+'!important"':'')+'>'+esc(x[1])+'</b></div>';}).join('')+'</div>':'')+
      (lectura?'<div><div class="r-lb">Lectura</div><div class="r-lectura'+(mal?' mal':'')+'" style="margin-top:6px">'+esc(lectura)+'</div></div>':'')+
      (h&&h.queMide?'<div><div class="r-lb">Qué mide</div><p>'+esc(h.queMide)+'</p></div>':'')+
      (h&&h.tabla?'<div><div class="r-lb">Detalle (igual al informe PDF)</div><div class="r-hoja" style="margin-top:6px">'+h.tabla+'</div></div>':'');
    var dor=it.w.querySelector('.r-dorso');
    if(dor){var mg=margenMinimo(cv);dor.innerHTML='<div class="r-lb">Qué estás viendo</div><h4>'+esc(h&&h.titulo||titulo(it.card))+'</h4>'+(mg?'<div class="r-margen '+(mg.ok?'ok':'mal')+'"><b>'+mg.txt+'</b><span>'+mg.det+'</span></div>':'')+(h&&h.queMide?'<div class="r-lb">Qué mide y cómo se calcula</div><p>'+esc(h.queMide)+'</p>':'')+(lectura?'<div class="r-lb">Lectura</div><p>'+esc(lectura)+'</p>':'')+(cifras.length?'<div class="r-cifras">'+cifras.map(function(x){return '<div class="r-cifra"><div class="r-lb">'+esc(x[0])+'</div><b>'+esc(x[1])+'</b></div>';}).join('')+'</div>':'')+'<div class="r-lb" style="margin-top:8px;opacity:.7">Tocá la tarjeta para volver al gráfico</div>';}
  }
  // Margen sobre el mínimo de 99,50 % (confiabilidad, fidelidad, FEFO): último valor del año actual.
  function margenMinimo(cv){try{if(!cv||!/Conf|Fidelidad/i.test(cv.id))return null;var ch=grafico(cv);if(!ch)return null;var ds=(ch.data.datasets||[]).filter(function(d){return !/l[ií]mite|meta|objetivo|m[ií]nimo/i.test(String(d.label||''))&&d.mostrarNumero!==false;});var d=ds[ds.length-1];if(!d)return null;var v=null;(d.data||[]).forEach(function(x){var n=typeof x==='object'&&x?Number(x.y):Number(x);if(x!==null&&x!==''&&isFinite(n)&&n>0)v=n;});if(v===null||v<90)return null;var m=Math.round((v-99.5)*100)/100;return {ok:m>=0,txt:(m>=0?'+':'−')+Math.abs(m).toFixed(2).replace('.',',')+' p.p. sobre el mínimo',det:'Último valor '+v.toFixed(2).replace('.',',')+' % · mínimo 99,50 %'};}catch(e){return null;}}

  // ---------- Cuándo se arma ----------
  var timer=null;
  function revisar(){try{var ac=secActiva();if(ac&&R[ac.id]&&R[ac.id].caja&&R[ac.id].caja.isConnected)ac.classList.add('t24r-listo');}catch(e){}clearTimeout(timer);timer=setTimeout(function(){
    Array.prototype.forEach.call(document.querySelectorAll('.seccion.t24r-listo:not(.activa)'),function(s){s.classList.remove('t24r-listo');});
    var activa=secActiva();
    // 21/12/2026: la ronda queda armada al salir del menú (sólo se desarma al volver a Clásica), así al volver se ve al instante.
    Object.keys(R).forEach(function(id){var s=document.getElementById(id);if(!moderna()||!s)desmontar(s||{id:id});});
    if(moderna()&&activa)try{montar(activa);}catch(e){console.warn('Ronda:',e);}
    if(activa)activa.classList.add('t24r-listo');
  },20);}
  function envolver(nombre){var f0=window[nombre];if(typeof f0!=='function'||f0.__t24r)return;var n=function(){var r=f0.apply(this,arguments);try{pdfCache.clave=null;revisar();}catch(e){}return r;};n.__t24r=true;window[nombre]=n;}
  function enganchar(){['kpisRenderTodo_','cambiarSeccion','rdsKpiDibujar_','ccReporteCambiarVista_'].forEach(envolver);}
  // Circuito: los gráficos aparecen recién cuando llegan los datos del módulo.
  setInterval(function(){if(document.hidden||!moderna())return;var s=secActiva();if(!s||s.id!=='sec-circuito-camiones')return;var f=firmaDe(grupos(s));if(f&&f!==(R[s.id]&&R[s.id].firma))revisar();},1500);
  enganchar();document.addEventListener('DOMContentLoaded',enganchar,{once:true});setTimeout(enganchar,1500);setTimeout(enganchar,5000);
  try{new MutationObserver(revisar).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-tema']});}catch(e){}
  // gráficos que aparecen después (se cargan al rato)
  try{new MutationObserver(function(ms){if(!moderna())return;for(var k=0;k<ms.length;k++){var a=ms[k].addedNodes;for(var j=0;j<a.length;j++){var n=a[j];if(n.nodeType===1&&(n.tagName==='CANVAS'||(n.querySelector&&n.querySelector('canvas')))&&!(n.closest&&n.closest('.t24r-caja'))){revisar();return;}}}}).observe(document.body||document.documentElement,{childList:true,subtree:true});}catch(e){}
  var tr=null;window.addEventListener('resize',function(){clearTimeout(tr);tr=setTimeout(function(){Object.keys(R).forEach(function(id){pintar(R[id]);});},150);});
  window.T24Ronda={revisar:revisar};
})();

