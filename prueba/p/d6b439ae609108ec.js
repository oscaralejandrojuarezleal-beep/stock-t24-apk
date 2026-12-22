
(function(){
  var MES=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  var DEPS=['CAMPANA','ESCOBAR 2'];
  var DATA={},PIDIENDO={};
  function cache(){return (typeof T24_KPIS_CACHE_!=='undefined'&&T24_KPIS_CACHE_)||window.T24_KPIS_CACHE_||null;}
  function plug(){return (typeof T24_KPIS_LABELS_PLUGIN_!=='undefined'&&T24_KPIS_LABELS_PLUGIN_)?[T24_KPIS_LABELS_PLUGIN_]:[];}
  function n(v){return v===''||v===null||v===undefined||isNaN(Number(v))?null:Number(v);}
  function pct(v){v=n(v);if(v===null)return null;return Math.abs(v)<=1.5?v*100:v;}
  function val(id){var e=document.getElementById(id);return e?e.value:'';}
  function req(dep){return {ctx:typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null,deposito:dep,anio:Number(val('kpisAnio')||new Date().getFullYear()),cantidadAnios:Number(val('kpisCantidadAnios')||2),tipoPeriodo:val('kpisTipoPeriodo'),fechaReferencia:val('kpisFechaReferencia')};}
  function clave(dep){var r=req(dep);return [dep,r.anio,r.cantidadAnios,r.tipoPeriodo,r.fechaReferencia].join('|');}
  function pedir(dep){
    var k=clave(dep);if(DATA[k]||PIDIENDO[k])return;
    if(typeof google==='undefined'||!google.script||!google.script.run)return;
    PIDIENDO[k]=true;
    google.script.run.withSuccessHandler(function(res){delete PIDIENDO[k];if(res&&res.status==='OK'){DATA[k]=res;try{dibujar();}catch(e){console.warn('KPI extra:',e);}}})
      .withFailureHandler(function(){delete PIDIENDO[k];}).consultarPanelKpisV2App(req(dep));
  }
  function deDeposito(dep){var c=cache();if(c&&String(c.deposito||'').toUpperCase()===dep)return c;return DATA[clave(dep)]||null;}

  var TARJETAS=[
    ['kpisT24RotOp','Rotura operativa · bultos'],['kpisT24RotEst','Rotura de estiba · bultos'],
    ['kpisT24KxOp','KXMIL operativa %'],['kpisT24KxEst','KXMIL estiba %'],
    ['kpisT24ConfCam','Confiabilidad · Campana'],['kpisT24ConfEsc','Confiabilidad · Escobar 2'],
    ['kpisT24FefoEcg','FEFO · evolutivo del año por depósito']];
  function contenedor(){
    var sec=document.getElementById('sec-kpis');if(!sec)return null;
    var c=document.getElementById('t24KpiExtra');if(c)return c;
    var ancla=document.getElementById('kpisChartRoturasBultos')||document.getElementById('kpisChartKxmil');if(!ancla)return null;
    var fila=ancla.closest('.t24r-caja')||ancla.closest('.row')||ancla.closest('.card');if(!fila||!fila.parentNode)return null;
    c=document.createElement('div');c.id='t24KpiExtra';c.className='row g-3 mb-3';
    c.innerHTML=TARJETAS.map(function(t){return '<div class="col-12 col-xl-6"><div class="card shadow-sm border-0 h-100"><div class="card-body"><h6 class="fw-bold mb-1">'+t[1]+'</h6><p class="t24k-nota" id="'+t[0]+'Nota"></p><div class="t24k-graf"><canvas id="'+t[0]+'"></canvas></div></div></div></div>';}).join('');
    fila.parentNode.insertBefore(c,fila.nextSibling);
    return c;
  }
  function grafico(id,cfg,firma){var cv=document.getElementById(id);if(!cv||!window.Chart)return;if(cv.__firma===firma)return;cv.__firma=firma;var ch=Chart.getChart(cv);if(ch)ch.destroy();cfg.plugins=plug();cfg.options=Object.assign({responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},layout:{padding:{top:30,right:8,left:6}},plugins:{legend:{position:'bottom'}}},cfg.options||{});new Chart(cv,cfg);}
  function nota(id,t){var e=document.getElementById(id+'Nota');if(e)e.textContent=t||'';}
  function f2(v,d){return v===null||v===undefined?'—':Number(v).toFixed(d===undefined?2:d).replace('.',',');}
  function fm(v){return v===null||v===undefined?'—':Math.round(v).toLocaleString('es-AR');}
  function ultimo(arr){for(var i=arr.length-1;i>=0;i--)if(arr[i]!==null&&arr[i]!==undefined)return {i:i,v:arr[i]};return null;}

  function roturas(c){
    var r=c&&c.roturasInternas||{},fil=Array.isArray(r.data)?r.data:[],op=MES.map(function(){return null;}),es=op.slice(),pop=op.slice(),pes=op.slice(),lim=op.slice();
    fil.forEach(function(x){var m=Number(x.mes||0);if(m<1||m>12)return;var s=Number(x.salidasMesBultos||0),o=Number(x.operativaBultos||0),e=Number(x.estibaBultos||0);if(!s&&!o&&!e)return;op[m-1]=o;es[m-1]=e;pop[m-1]=s?o/s*100:null;pes[m-1]=s?e/s*100:null;lim[m-1]=n(x.limiteValor)!==null?Number(x.limiteValor)*100:null;});
    return {op:op,es:es,pop:pop,pes:pes,lim:lim};
  }
  function dibujar(){
    var sec=document.getElementById('sec-kpis'),c=cache();if(!sec||!c)return;
    if(!contenedor())return;
    var dep=String(c.deposito||'').toUpperCase(),R=roturas(c),anio=String(c.anio||'');
    // Roturas operativa / estiba (bultos)
    var uo=ultimo(R.op),ue=ultimo(R.es);
    nota('kpisT24RotOp',dep+' · '+anio+(uo?' · último mes '+MES[uo.i]+': '+fm(uo.v)+' bultos'+(R.pop[uo.i]!==null?' ('+f2(R.pop[uo.i],3)+' % de las salidas)':''):' · sin datos'));
    nota('kpisT24RotEst',dep+' · '+anio+(ue?' · último mes '+MES[ue.i]+': '+fm(ue.v)+' bultos'+(R.pes[ue.i]!==null?' ('+f2(R.pes[ue.i],3)+' % de las salidas)':''):' · sin datos'));
    grafico('kpisT24RotOp',{type:'bar',data:{labels:MES,datasets:[{label:'Operativa',data:R.op,backgroundColor:'#e0703a'}]},options:{scales:{y:{beginAtZero:true,title:{display:true,text:'Bultos'}}}}},JSON.stringify(['o',dep,R.op]));
    grafico('kpisT24RotEst',{type:'bar',data:{labels:MES,datasets:[{label:'Estiba',data:R.es,backgroundColor:'#7c5cd6'}]},options:{scales:{y:{beginAtZero:true,title:{display:true,text:'Bultos'}}}}},JSON.stringify(['e',dep,R.es]));
    // KXMIL operativa / estiba %
    var ko=ultimo(R.pop),ke=ultimo(R.pes),li=ultimo(R.lim);
    nota('kpisT24KxOp','Rotura operativa sobre las salidas del mes. '+(ko?'Último: '+MES[ko.i]+' '+f2(ko.v,3)+' %':'Sin datos')+(li?' · límite '+f2(li.v,3)+' %':''));
    nota('kpisT24KxEst','Rotura de estiba sobre las salidas del mes. '+(ke?'Último: '+MES[ke.i]+' '+f2(ke.v,3)+' %':'Sin datos')+(li?' · límite '+f2(li.v,3)+' %':''));
    var dsLim=function(){return {type:'line',label:'Límite',data:R.lim,borderColor:'#d62f3d',borderDash:[6,4],pointRadius:0,fill:false,mostrarNumero:false};};
    grafico('kpisT24KxOp',{type:'bar',data:{labels:MES,datasets:[{label:'Operativa % KXMIL',data:R.pop,backgroundColor:'#e0703a',esPorcentaje:true},dsLim()]},options:{scales:{y:{beginAtZero:true,title:{display:true,text:'%'}}}}},JSON.stringify(['ko',dep,R.pop,R.lim]));
    grafico('kpisT24KxEst',{type:'bar',data:{labels:MES,datasets:[{label:'Estiba % KXMIL',data:R.pes,backgroundColor:'#7c5cd6',esPorcentaje:true},dsLim()]},options:{scales:{y:{beginAtZero:true,title:{display:true,text:'%'}}}}},JSON.stringify(['ke',dep,R.pes,R.lim]));
    // Confiabilidad por depósito (año actual contra los anteriores)
    [['CAMPANA','kpisT24ConfCam'],['ESCOBAR 2','kpisT24ConfEsc']].forEach(function(p){
      var d=deDeposito(p[0]);if(!d){pedir(p[0]);nota(p[1],'Cargando '+p[0]+'…');return;}
      var r=d.confiabilidad||{},anios=(r.anios||[]).map(String),obj=pct(r.objetivo),ds=[];
      anios.forEach(function(a){var s=(r.series&&r.series[a])||[];ds.push({label:a,data:MES.map(function(_,k){var x=s[k];return x?pct(x.confiabilidad):null;}),esPorcentaje:true});});
      if(obj!==null)ds.push({type:'line',label:'Objetivo',data:MES.map(function(){return obj;}),borderColor:'#d62f3d',borderDash:[6,4],pointRadius:0,fill:false,mostrarNumero:false});
      var act=ds.filter(function(x){return x.label===String(d.anio||anio);})[0]||ds[ds.length-(obj!==null?2:1)],u=act?ultimo(act.data):null;
      nota(p[1],(u?'Último inventario: '+MES[u.i]+' '+f2(u.v)+' %':'Sin inventarios cargados')+(obj!==null?' · objetivo '+f2(obj)+' %':'')+(u&&obj!==null?' · '+(u.v>=obj?'cumple':'por debajo del objetivo'):''));
      grafico(p[1],{type:'bar',data:{labels:MES,datasets:ds},options:{scales:{y:{title:{display:true,text:'%'}}}}},JSON.stringify([p[0],ds.map(function(x){return x.data;})]));
    });
    // FEFO tipo electrocardiograma por depósito
    var lineas=[],maxS=0,lim=null,res=[];
    DEPS.forEach(function(dp,k){var d=deDeposito(dp);if(!d){pedir(dp);return;}var fe=d.fefo||{};if(fe.status!=='OK')return;var sem=fe.semanas||[];lim=lim===null?n(fe.limite):lim;sem.forEach(function(w){maxS=Math.max(maxS,Number(w.semana)||0);});
      var por={};sem.forEach(function(w){por[Number(w.semana)]=n(w.porcentaje);});
      lineas.push({dep:dp,por:por,color:k?'#7c5cd6':'#0ea5b7'});var x=fe.resumen||{};res.push(dp+': acumulado '+(n(x.ytd)!==null?f2(n(x.ytd))+' %':'—'));});
    var lab=[];for(var s=1;s<=maxS;s++)lab.push('S'+s);
    var dsF=lineas.map(function(l){return {type:'line',label:l.dep,data:lab.map(function(_,i){var v=l.por[i+1];return v===undefined?null:v;}),borderColor:l.color,backgroundColor:l.color,borderWidth:1.8,tension:0,pointRadius:0,pointHoverRadius:4,spanGaps:true,fill:false,mostrarNumero:false,t24Ecg:true};});
    if(lim!==null&&lab.length)dsF.push({type:'line',label:'Límite',data:lab.map(function(){return lim;}),borderColor:'#d62f3d',borderDash:[6,4],pointRadius:0,fill:false,mostrarNumero:false});
    nota('kpisT24FefoEcg',lab.length?'Error de rotación de cada semana a lo largo del año. '+res.join(' · ')+(lim!==null?' · límite '+f2(lim)+' % (sobre el acumulado)':''):'Cargando FEFO de los dos depósitos…');
    grafico('kpisT24FefoEcg',{type:'line',data:{labels:lab,datasets:dsF},options:{scales:{y:{beginAtZero:true,title:{display:true,text:'%'}},x:{ticks:{autoSkip:true,maxTicksLimit:13,maxRotation:0}}}}},JSON.stringify(dsF.map(function(x){return x.data;})));
    // En vistas modernas, se ocultan los gráficos que quedaron repartidos en estos
    ['kpisChartConfiabilidad','kpisChartRoturasKxmil','kpisChartFefo'].forEach(function(id){var cv=document.getElementById(id);if(!cv)return;var col=cv.closest('[class*="col-"]')||cv.closest('.card');if(col&&!col.closest('#t24KpiExtra')&&!col.closest('.t24r-caja'))col.classList.add('t24-kpi-oculto');});
    if(window.T24Ronda&&T24Ronda.revisar)setTimeout(T24Ronda.revisar,60);
  }
  function envolver(){var f0=window.kpisRenderTodo_;if(typeof f0!=='function'||f0.__t24ki)return;var w=function(){var r=f0.apply(this,arguments);try{dibujar();}catch(e){console.warn('KPI extra:',e);}return r;};w.__t24ki=true;window.kpisRenderTodo_=w;}
  envolver();document.addEventListener('DOMContentLoaded',envolver);setTimeout(envolver,1500);setTimeout(envolver,5000);
  setInterval(function(){var s=document.getElementById('sec-kpis');if(s&&s.classList.contains('activa')){envolver();try{dibujar();}catch(e){}}},4000);
  window.T24KpiExtra={dibujar:dibujar};
})();

