
(function(){
  var ROJO='#ff6b6b',AMAR='#f5c542',AZUL='#6ab4ff',VERDE='#6ee7e0';
  function moderna(){return document.documentElement.hasAttribute('data-t24-tema');}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch];});}
  function f(v,dec){return Number(v||0).toLocaleString('es-AR',{maximumFractionDigits:dec||0});}
  function dep(){try{return String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA').toUpperCase();}catch(e){return 'CAMPANA';}}
  function deps(){var d=dep();return d==='TODOS'?['CAMPANA','ESCOBAR 2']:[d];}
  function diaLocal(dt){return dt.getFullYear()*10000+(dt.getMonth()+1)*100+dt.getDate();}
  function fechaDe(s){var m=String(s||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m){var y=Number(m[3]);if(y<100)y+=2000;return new Date(y,Number(m[2])-1,Number(m[1]));}m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?new Date(Number(m[1]),Number(m[2])-1,Number(m[3])):null;}
  function dias(s){var d=fechaDe(s);if(!d)return null;var h=new Date();h.setHours(0,0,0,0);return Math.round((d-h)/864e5);}
  function corto(s){return String(s||'').replace(/\s*\[[^\]]*\]\s*$/,'').trim();}

  // ---------- Fuentes de datos (todas locales) ----------
  var layoutsMem={};
  function layoutDe(d){
    var act=dep();
    var p=(typeof leerLayoutLocalDeposito==='function')?Promise.resolve().then(function(){return leerLayoutLocalDeposito(d);}).catch(function(){return null;}):Promise.resolve(null);
    return p.then(function(l){if((!l||!Object.keys(l).length)&&act===d&&typeof dbLayout!=='undefined')l=dbLayout;layoutsMem[d]=l||{};return layoutsMem[d];});
  }
  function plano(layout,d){
    var out=[],pos=[];
    Object.keys(layout||{}).forEach(function(nave){var N=layout[nave];if(!N||typeof N!=='object'||nave==='_orden')return;
      Object.keys(N).forEach(function(pas){var P=N[pas];if(!P||typeof P!=='object'||pas==='_orden')return;
        Object.keys(P).forEach(function(po){if(po==='_orden')return;var arts=Array.isArray(P[po])?P[po]:(P[po]?[P[po]]:[]);arts=arts.filter(function(a){return a&&String(a.codigo||'').trim();});
          pos.push({dep:d,nave:nave,pasillo:pas,pos:po,ocupada:arts.length>0,vtos:arts.map(function(a){return String(a.vencimientoClave||a.vencimiento||'');}).filter(function(x,i,a){return x&&a.indexOf(x)===i;}).length,codigos:arts.map(function(a){return String(a.codigo);}).filter(function(x,i,a){return a.indexOf(x)===i;}).length});
          arts.forEach(function(a){var pl=Number(a.cantPallets)||0;out.push({dep:d,nave:nave,pasillo:pas,pos:po,cod:String(a.codigo).trim(),desc:corto(a.descripcion),pallets:pl,bultos:Number(a.totalBultos)||(Number(a.bultos)||0),vto:String(a.vencimiento||a.vencimientoClave||''),dias:dias(a.vencimiento||a.vencimientoClave),bloq:String(a.bloqueado||'').toUpperCase()==='SI',cat:String(a.categoria||'')});});
        });});});
    return {arts:out,pos:pos};
  }
  function stock(){return Promise.all(deps().map(function(d){return layoutDe(d).then(function(l){return plano(l,d);});})).then(function(ps){return {arts:[].concat.apply([],ps.map(function(p){return p.arts;})),pos:[].concat.apply([],ps.map(function(p){return p.pos;}))};});}
  function viajes(){
    var hoy=diaLocal(new Date()),desde=diaLocal(new Date(Date.now()-6*864e5)),r={ing:0,egr:0,cerr:0,abiertos:[],sale:{},entra:{},desc:{},hay:false};
    deps().forEach(function(d){var fo=null;try{var k=typeof logViajesCacheKey_==='function'?logViajesCacheKey_(d):'T24_VIAJES_ABIERTOS_V2|'+d;fo=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}if(!fo)return;r.hay=true;var vistos={};
      (fo.recientes7Dias||[]).forEach(function(v){var c=v.cabecera||[],t=String(c[3]||'').toUpperCase(),dd=Date.parse(c[8]),dia=isNaN(dd)?null:diaLocal(new Date(dd));vistos[v.viajeId||c[0]]=1;
        if(dia===hoy){if(t==='INGRESO')r.ing++;else if(t==='EGRESO')r.egr++;if(String(c[2]).toUpperCase()==='CERRADO')r.cerr++;}
        (v.lineas||[]).forEach(function(l){var x=l.datos||[],fd=fechaDe(x[0]),dl=fd?diaLocal(fd):null;if(dl===null||dl<desde||dl>hoy)return;var cod=String(x[10]||'').trim(),b=Number(x[15])||0;if(!cod||!b)return;r.desc[cod]=corto(x[11]);var tt=String(x[2]||t).toUpperCase(),m=tt==='EGRESO'?r.sale:tt==='INGRESO'?r.entra:null;if(m)m[cod]=(m[cod]||0)+b;});});
      (fo.viajes||[]).forEach(function(v){if(String(v.estado||'').toUpperCase()!=='ABIERTO')return;var fd=fechaDe(v.fechaApertura);if(!vistos[v.viajeId]&&fd&&diaLocal(fd)===hoy){if(String(v.tipo).toUpperCase()==='INGRESO')r.ing++;else r.egr++;}
        var quien=[v.ol,v.origenDestino].map(function(s){return String(s||'').trim();}).filter(function(s){return s&&!/^[.\s-]+$/.test(s);})[0]||'';
        r.abiertos.push({tipo:String(v.tipo||''),quien:quien,dt:String(v.dt||''),desde:String(v.fechaApertura||''),dep:d});});
    });
    function top(m){return Object.keys(m).map(function(k){return {cod:k,b:m[k],desc:r.desc[k]};}).sort(function(a,b){return b.b-a.b;});}
    r.topSale=top(r.sale);r.topEntra=top(r.entra);return r;
  }
  function horasAbierto(s){var m=String(s||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})/);if(!m)return null;var y=Number(m[3]);if(y<100)y+=2000;return (Date.now()-new Date(y,Number(m[2])-1,Number(m[1]),Number(m[4]),Number(m[5])).getTime())/36e5;}
  function criticos(){var out=[];deps().forEach(function(d){var c=window.T24_DASH_CRITICOS_CACHE_&&T24_DASH_CRITICOS_CACHE_[d];var res=c&&c.respuesta;(res&&res.grupos||[]).forEach(function(g){(g.rows||[]).forEach(function(r){out.push({dep:d,negocio:g.negocio,cod:String(r.codigo),desc:corto(r.descripcion),vto:r.vencimiento,dias:dias(r.vencimiento),bultos:Number(r.cantidad)||0,bloqCD:r.bloqueoCD,diasCD:dias(r.bloqueoCD),waiver:r.waiver,diasW:dias(r.waiver),aviso:String(r.avisoWaiver||''),detalle:String(r.detalle||r.estado||'')});});});});return out;}

  // ---------- Armado de piezas ----------
  function agrupar(arr,clave,val){var m={};arr.forEach(function(x){var k=clave(x);if(k===null||k===undefined)return;if(!m[k])m[k]={k:k,v:0,n:0,x:x};m[k].v+=val(x);m[k].n++;});return Object.keys(m).map(function(k){return m[k];});}
  function filas(lista,max,fmt){lista=lista.slice(0,max||12);var mx=lista.reduce(function(s,x){return Math.max(s,x.val||0);},0)||1;return lista.map(function(x){return {tit:x.tit,sub:x.sub,val:fmt?fmt(x):f(x.val),pct:x.pct!==undefined?x.pct:Math.round((x.val||0)/mx*100),color:x.color};});}
  function ocupacion(pos){return agrupar(pos,function(p){return p.dep+' · Nave '+p.nave+' · '+p.pasillo;},function(p){return p.ocupada?1:0;}).map(function(g){return {tit:g.k,sub:g.v+' de '+g.n+' posiciones',val:g.v,pct:Math.round(g.v/g.n*100),pctTxt:Math.round(g.v/g.n*100)+'%',color:g.v/g.n>0.9?ROJO:g.v/g.n>0.75?AMAR:VERDE};}).sort(function(a,b){return b.pct-a.pct;});}
  function vencenPronto(arts,hasta){return agrupar(arts.filter(function(a){return a.dias!==null&&a.dias<=hasta;}),function(a){return a.cod+'|'+a.vto;},function(a){return a.pallets;}).map(function(g){return {tit:g.x.desc||g.x.cod,sub:g.x.cod+' · vence '+g.x.vto+' · '+g.n+(g.n>1?' posiciones':' posición'),val:g.v,dias:g.x.dias,color:g.x.dias<0?ROJO:g.x.dias<=30?AMAR:VERDE};}).sort(function(a,b){return a.dias-b.dias||b.val-a.val;});}
  function porCodigo(arts){return agrupar(arts,function(a){return a.cod;},function(a){return a.pallets;}).map(function(g){var ps=arts.filter(function(a){return a.cod===g.k;}).map(function(a){return a.pos;}).filter(function(x,i,a){return a.indexOf(x)===i;});return {cod:g.k,tit:g.x.desc||g.k,val:g.v,nPos:ps.length,pos:ps};});}
  function buckets(arts){var b={venc:0,d30:0,d60:0,d90:0};arts.forEach(function(a){if(a.dias===null)return;if(a.dias<0)b.venc+=a.pallets;else if(a.dias<=30)b.d30+=a.pallets;else if(a.dias<=60)b.d60+=a.pallets;else if(a.dias<=90)b.d90+=a.pallets;});return b;}
  function resumenStock(s){var ocu=s.pos.filter(function(p){return p.ocupada;}).length,tot=s.pos.length,pal=s.arts.reduce(function(x,a){return x+a.pallets;},0),bl=s.arts.filter(function(a){return a.bloq;}).reduce(function(x,a){return x+a.pallets;},0),cods=agrupar(s.arts,function(a){return a.cod;},function(){return 1;}).length;return {ocu:ocu,tot:tot,pal:pal,bl:bl,cods:cods,pct:tot?Math.round(ocu/tot*100):0};}
  function avisosStock(s,v){
    var av=[],b=buckets(s.arts),pc=porCodigo(s.arts),mix=s.pos.filter(function(p){return p.vtos>1;}),occ=ocupacion(s.pos)[0];
    if(b.venc)av.push({t:'Hay '+f(b.venc)+' pallets vencidos en el layout. Revisalos para sacarlos o derramarlos.',c:'mal'});
    if(b.d30)av.push({t:f(b.d30)+' pallets vencen en los próximos 30 días. Priorizalos en los despachos (FEFO).',c:'alerta'});
    if(v&&v.topSale.length){var tops=v.topSale.slice(0,3),dondes=tops.map(function(x){var p=pc.filter(function(c){return c.cod===x.cod;})[0];return corto(x.desc||x.cod)+(p?' ('+p.nPos+(p.nPos>1?' posiciones':' posición')+')':'');});av.push({t:'Alta rotación (últimos 7 días): '+dondes.join(', ')+'. Conviene tenerlos cerca de la salida.'});}
    if(mix.length)av.push({t:mix.length+' posiciones tienen vencimientos mezclados. Ordenarlas ayuda a sacar primero lo que vence primero.',c:'alerta'});
    var disp=pc.filter(function(c){return c.nPos>=6;}).sort(function(a,b){return b.nPos-a.nPos;})[0];if(disp)av.push({t:disp.tit+' está repartido en '+disp.nPos+' posiciones. Consolidarlo libera lugar.'});
    if(occ&&occ.pct>=90)av.push({t:occ.tit+' está al '+occ.pct+'%. Mirá otros pasillos para lo que entra.',c:'alerta'});
    return av;
  }
  function tabVencen(s){var l=vencenPronto(s.arts,60);return {nombre:'VENCEN PRONTO',filas:filas(l,14,function(x){return f(x.val)+' pal · '+(x.dias<0?'vencido':x.dias+' d');}),vacio:'Nada vence en los próximos 60 días.'};}
  function tabOcupacion(s){var l=ocupacion(s.pos);return {nombre:'OCUPACIÓN',filas:filas(l,20,function(x){return x.pctTxt;}),vacio:'Sin layout cargado en este equipo.'};}
  function palTxt(cod,b){var m=null;try{var M=window.diLeerMaestroLocal_?diLeerMaestroLocal_():JSON.parse(localStorage.getItem('baseDatosMaestro')||'{}');m=M&&M[cod];}catch(e){}var bpp=Number(m&&(m.bpp||m.BPP||m.bultosPorPallet))||0;if(!bpp)return f(b)+' bultos';var p=b/bpp;return (p>=10?f(Math.round(p)):String(Math.round(p*10)/10).replace('.',','))+' pal';}
  function tabSalen(v){return {nombre:'SALEN MÁS · 7 DÍAS',filas:filas(v.topSale.map(function(x){return {tit:corto(x.desc||x.cod),sub:x.cod+' · últimos 7 días',val:x.b};}),8,function(x){return palTxt(x.sub.split(' ')[0],x.val);}),vacio:'Sin egresos en los últimos 7 días.'};}
  function tabEntran(v){return {nombre:'ENTRAN MÁS · 7 DÍAS',filas:filas(v.topEntra.map(function(x){return {tit:corto(x.desc||x.cod),sub:x.cod+' · últimos 7 días',val:x.b,color:AZUL};}),8,function(x){return palTxt(x.sub.split(' ')[0],x.val);}),vacio:'Sin ingresos en los últimos 7 días.'};}
  function tabAbiertos(v){return {nombre:'ABIERTOS',filas:v.abiertos.map(function(x){var h=horasAbierto(x.desde);return {tit:x.quien||'Sin transporte cargado',sub:x.tipo+(x.dt?' · DT '+x.dt:'')+(dep()==='TODOS'?' · '+x.dep:''),val:h===null?'—':(h<1?Math.round(h*60)+' min':Math.floor(h)+' h'),pct:null,color:h!==null&&h>2?AMAR:null,orden:h||0};}).sort(function(a,b){return b.orden-a.orden;}),vacio:'No hay viajes abiertos.'};}
  function avisosViajes(v){var av=[];
    if(v.topSale.length)av.push({t:'Lo que más salió en los últimos 7 días: '+v.topSale.slice(0,3).map(function(x){return corto(x.desc||x.cod)+' ('+palTxt(x.cod,x.b)+')';}).join(', ')+'. Son de alta rotación: tenelos cerca de la salida.'});
    if(v.topEntra.length)av.push({t:'En los últimos 7 días entró mucho '+v.topEntra.slice(0,2).map(function(x){return corto(x.desc||x.cod)+' ('+palTxt(x.cod,x.b)+')';}).join(' y ')+'. Revisá vencimientos para aprovechar estibas del mismo lote.'});
    var viejos=v.abiertos.filter(function(x){var h=horasAbierto(x.desde);return h!==null&&h>2;});if(viejos.length)av.push({t:viejos.length+(viejos.length===1?' viaje abierto hace':' viajes abiertos hace')+' más de 2 horas. Revisá si quedaron sin cerrar.',c:'alerta'});
    return av;}

  // ---------- Dashboard: 4 gráficos para la ronda, armados con lo guardado en el equipo (22/12/2026) ----------
  function viajesPorDia(){
    var dd=[],m={};for(var k=6;k>=0;k--){var x=new Date(Date.now()-k*864e5),q=diaLocal(x);m[q]={ing:0,egr:0};dd.push({q:q,t:x.toLocaleDateString('es-AR',{weekday:'short',day:'numeric'})});}
    deps().forEach(function(d){var fo=null,vistos={};try{fo=JSON.parse(localStorage.getItem(typeof logViajesCacheKey_==='function'?logViajesCacheKey_(d):'T24_VIAJES_ABIERTOS_V2|'+d)||'null');}catch(e){}if(!fo)return;
      function suma(id,dia,t){if(vistos[id]||!m[dia])return;vistos[id]=1;if(t==='INGRESO')m[dia].ing++;else if(t==='EGRESO')m[dia].egr++;}
      (fo.recientes7Dias||[]).forEach(function(v){var c=v.cabecera||[],p=Date.parse(c[8]);if(!isNaN(p))suma(v.viajeId||c[0],diaLocal(new Date(p)),String(c[3]||'').toUpperCase());});
      (fo.viajes||[]).forEach(function(v){var fd=fechaDe(v.fechaApertura);if(String(v.estado||'').toUpperCase()==='ABIERTO'&&fd)suma(v.viajeId,diaLocal(fd),String(v.tipo||'').toUpperCase());});});
    return {et:dd.map(function(x){return x.t;}),ing:dd.map(function(x){return m[x.q].ing;}),egr:dd.map(function(x){return m[x.q].egr;})};
  }
  function graficosDash(s){
    var sec=document.getElementById('sec-dashboard');if(!sec||!window.Chart||!moderna())return;
    var occ=agrupar(s.pos,function(p){return (deps().length>1?(p.dep==='CAMPANA'?'C ':'E '):'')+String(p.nave).replace(/^RACKS?\s*/i,'Rack ');},function(p){return p.ocupada?1:0;}).sort(function(a,b){return a.k.localeCompare(b.k,'es',{numeric:true});});
    var hoy=new Date(),mes=['Vencido'],mv=[0],ix={};for(var k=0;k<12;k++){var f0=new Date(hoy.getFullYear(),hoy.getMonth()+k,1);ix[f0.getFullYear()*12+f0.getMonth()]=k+1;mes.push(f0.toLocaleDateString('es-AR',{month:'short'})+' '+String(f0.getFullYear()).slice(2));mv.push(0);}
    s.arts.forEach(function(a){if(a.dias===null)return;if(a.dias<0){mv[0]+=a.pallets;return;}var d=fechaDe(a.vto),j=d&&ix[d.getFullYear()*12+d.getMonth()];if(j)mv[j]+=a.pallets;});
    var cat=agrupar(s.arts,function(a){return a.cat||'Sin categoría';},function(a){return a.pallets;}).sort(function(a,b){return b.v-a.v;}).slice(0,8),vd=viajesPorDia();
    var G=[['t24DashOcup','Ocupación por nave (%)',occ.map(function(x){return x.k;}),[['Ocupación %',occ.map(function(x){return Math.round(x.v/x.n*100);})]]],
      ['t24DashVto','Pallets por mes de vencimiento',mes,[['Pallets',mv.map(Math.round)]]],
      ['t24DashViajes','Viajes por día · 7 días',vd.et,[['Ingresos',vd.ing],['Egresos',vd.egr]]],
      ['t24DashCat','Pallets por categoría',cat.map(function(x){return x.k;}),[['Pallets',cat.map(function(x){return Math.round(x.v);})]]]];
    var fila=sec.querySelector('.t24dash-graf');
    if(!fila){fila=document.createElement('div');fila.className='row g-3 mb-3 t24dash-graf';fila.innerHTML=G.map(function(g){return '<div class="col-12 col-xl-6"><div class="card border h-100"><div class="card-body"><h6 class="fw-bold">'+g[1]+'</h6><div class="kpis-chart" style="position:relative;height:300px"><canvas id="'+g[0]+'"></canvas></div></div></div></div>';}).join('');
      var ref=document.getElementById('dashCategorias');ref=ref&&ref.closest('.card');if(ref)ref.parentNode.insertBefore(fila,ref);else sec.appendChild(fila);}
    G.forEach(function(g){var cv=document.getElementById(g[0]),fm=JSON.stringify([g[2],g[3]]);if(!cv||cv.__f===fm)return;cv.__f=fm;var ch=Chart.getChart(cv);
      if(ch){ch.data.labels=g[2];g[3].forEach(function(d,i){ch.data.datasets[i].data=d[1];});ch.update('none');return;}
      new Chart(cv,{type:'bar',data:{labels:g[2],datasets:g[3].map(function(d,i){return {label:d[0],data:d[1],backgroundColor:i?'#6ab4ff':'#15997d'};})},options:{t24DesdeCero:true,responsive:true,maintainAspectRatio:false,plugins:{legend:{display:g[3].length>1}},scales:{y:g[0]==='t24DashOcup'?{min:0,max:100}:{beginAtZero:true}}}});});
    if(window.T24Ronda)T24Ronda.revisar();
  }

  // ---------- Qué muestra cada menú ----------
  var MENUS={
    'sec-ingresos':{titulo:'Hoy',arm:function(){var v=viajes();return Promise.resolve({nums:[['Ingresos hoy',v.ing,AZUL],['Egresos hoy',v.egr,VERDE],['Abiertos',v.abiertos.length,AMAR],['Cerrados hoy',v.cerr]],avisos:avisosViajes(v),tabs:[tabSalen(v),tabEntran(v),tabAbiertos(v)],vacio:!v.hay&&'Todavía no hay viajes guardados en este equipo. Se cargan solos con la sincronización.'});},ancla:function(sec){var p=sec.querySelector('.card p.text-muted');return p?{padre:p.parentNode,antes:p.nextSibling}:null;}},
    'sec-dashboard':{titulo:'Estado del depósito',arm:function(){return stock().then(function(s){var r=resumenStock(s),v=viajes(),cr=criticos();try{graficosDash(s);}catch(eG){console.warn('Dashboard:',eG);}var av=avisosStock(s,v).concat(avisosViajes(v).slice(2));if(cr.length)av.unshift({t:cr.length+' líneas críticas: '+cr.filter(function(x){return /BLOQUEADO CD/i.test(x.detalle);}).length+' bloqueadas a CD y '+cr.filter(function(x){return /VENCIDO/i.test(x.detalle)&&!/WAIVER/i.test(x.detalle);}).length+' vencidas. Abrí Críticos para el detalle.',c:'alerta'});
      return {nums:[['Pallets',r.pal,VERDE,f(r.cods)+' códigos'],['Ocupación',r.pct+'%',r.pct>90?ROJO:null,r.ocu+' de '+r.tot+' posiciones'],['Viajes hoy',v.ing+v.egr,AZUL,v.ing+' ingresos · '+v.egr+' egresos'],['Bloqueados',r.bl,r.bl?ROJO:null,'pallets']],avisos:av,tabs:[tabOcupacion(s),tabVencen(s),tabSalen(v),tabAbiertos(v)]};});}},
    'sec-busqueda-stock':{titulo:'Stock del depósito',arm:function(){return stock().then(function(s){var r=resumenStock(s),pc=porCodigo(s.arts),v=viajes();
      return {nums:[['Pallets',r.pal,VERDE],['Códigos',r.cods],['Posiciones ocupadas',r.ocu,null,'de '+r.tot],['Repartidos en +5 posiciones',pc.filter(function(c){return c.nPos>5;}).length,AMAR,'códigos']],avisos:avisosStock(s,v),
        tabs:[{nombre:'MÁS PALLETS',filas:filas(pc.sort(function(a,b){return b.val-a.val;}).map(function(c){return {tit:c.tit,sub:c.cod+' · '+c.nPos+' posiciones',val:c.val};}),14,function(x){return f(x.val)+' pal';})},
          {nombre:'MÁS REPARTIDOS',filas:filas(pc.slice().sort(function(a,b){return b.nPos-a.nPos;}).map(function(c){return {tit:c.tit,sub:c.cod+' · '+f(c.val)+' pallets',val:c.nPos,color:AMAR};}),14,function(x){return x.val+' pos.';})},
          tabVencen(s),tabSalen(v)]};});}},
    'sec-frescura':{titulo:'Posiciones',arm:function(){return stock().then(function(s){var r=resumenStock(s),mix=s.pos.filter(function(p){return p.vtos>1;}),v=viajes();
      return {nums:[['Ocupadas',r.ocu,VERDE,'de '+r.tot],['Libres',r.tot-r.ocu,AZUL],['Vencimientos mezclados',mix.length,mix.length?AMAR:null,'posiciones'],['Pallets bloqueados',r.bl,r.bl?ROJO:null]],avisos:avisosStock(s,v),
        tabs:[{nombre:'MEZCLADAS',filas:mix.map(function(p){return {tit:'Nave '+p.nave+' · '+p.pasillo+' · '+p.pos,sub:p.vtos+' vencimientos · '+p.codigos+' código'+(p.codigos>1?'s':''),val:p.vtos+' vtos',pct:null,color:AMAR};}),vacio:'No hay posiciones con vencimientos mezclados.'},tabOcupacion(s),tabVencen(s)]};});}},
    'sec-criticos':{titulo:'Críticos · prioridades',arm:function(){var cr=criticos();return stock().then(function(s){
      var semana=agrupar(cr.filter(function(x){return x.diasCD!==null&&x.diasCD>=0&&x.diasCD<=56;}),function(x){return Math.floor(x.diasCD/7);},function(x){return x.bultos;}).sort(function(a,b){return a.k-b.k;});
      var prio=cr.filter(function(x){return x.dias!==null;}).map(function(x){return {tit:x.desc,sub:x.cod+' · '+x.negocio+' · vence '+x.vto+(x.aviso?' · '+x.aviso:''),val:x.bultos,dias:x.dias,score:x.bultos/Math.max(1,x.dias+1),color:x.dias<0?ROJO:x.dias<=15?AMAR:VERDE};}).sort(function(a,b){return a.dias-b.dias||b.val-a.val;});
      var neg=agrupar(cr,function(x){return x.negocio;},function(x){return x.bultos;}).sort(function(a,b){return b.v-a.v;});
      var wv=cr.filter(function(x){return /WAIVER VENCIDO/i.test(x.aviso);}).length;
      var donde=[];cr.forEach(function(x){s.arts.filter(function(a){return a.cod===x.cod&&(x.dias===null||a.dias===x.dias);}).forEach(function(a){donde.push({tit:x.desc,sub:a.cod+' · vence '+a.vto,val:'Nave '+a.nave+' · '+a.pasillo+' · '+a.pos,pct:null,color:x.dias!==null&&x.dias<0?ROJO:AMAR});});});
      var vistos={};donde=donde.filter(function(d){var k=d.sub+d.val;if(vistos[k])return false;vistos[k]=1;return true;});
      var av=[];var urg=prio.filter(function(x){return x.dias>=0&&x.dias<=15;});if(urg.length)av.push({t:urg.length+' críticos vencen en 15 días o menos. El primero: '+urg[0].tit+' ('+urg[0].dias+' días, '+f(urg[0].val)+' bultos).',c:'mal'});
      if(semana.length)av.push({t:'Esta semana se bloquean a CD '+f(semana[0].k===0?semana[0].v:0)+' bultos; en las próximas 8 semanas, '+f(semana.reduce(function(x,g){return x+g.v;},0))+'.',c:'alerta'});
      if(wv)av.push({t:wv+' líneas tienen el waiver vencido. Renovarlo habilita CD y distribución.',c:'alerta'});
      if(neg[0])av.push({t:'El negocio con más bultos críticos es '+neg[0].k+' ('+f(neg[0].v)+' bultos).'});
      var venc=cr.filter(function(x){return x.dias!==null&&x.dias<0;}).length,cdSem=cr.filter(function(x){return x.diasCD!==null&&x.diasCD>=0&&x.diasCD<=7;}).length;
      return {filtros:['todos','vencidos','v15','waiver','cd7',null],nums:[['Líneas críticas',cr.length,ROJO,'tocá para ver todas'],['Vencidas',venc,venc?ROJO:null,'tocá para filtrar'],['Vencen en 15 días',urg.length,urg.length?ROJO:null,'tocá para filtrar'],['Waivers vencidos',wv,wv?AMAR:null,'tocá para filtrar'],['Bloqueo CD en 7 días',cdSem,cdSem?AMAR:null,'tocá para filtrar'],['Bultos críticos',cr.reduce(function(x,c){return x+c.bultos;},0),AMAR]],avisos:av,
        tabs:[{nombre:'PRIORIDAD',filas:filas(prio,20,function(x){return f(x.val)+' b · '+(x.dias<0?'vencido':x.dias+' d');})},
          {nombre:'BLOQUEO CD POR SEMANA',filas:filas(semana.map(function(g){return {tit:g.k===0?'Esta semana':'En '+g.k+' semana'+(g.k>1?'s':''),sub:g.n+' líneas',val:g.v,color:g.k===0?ROJO:AMAR};}),9,function(x){return f(x.val)+' bultos';}),vacio:'No hay bloqueos a CD en las próximas 8 semanas.'},
          {nombre:'POR NEGOCIO',filas:filas(neg.map(function(g){return {tit:g.k,sub:g.n+' líneas',val:g.v};}),10,function(x){return f(x.val)+' bultos';})},
          {nombre:'DÓNDE ESTÁN',filas:donde.slice(0,40),vacio:'No se encontraron en el layout guardado.'}],
        vacio:!cr.length&&'Abrí Críticos una vez para que se carguen; después el panel se arma solo.'};});}},
    'sec-red-bull':{titulo:'Red Bull en el layout',arm:function(){return stock().then(function(s){var rb=s.arts.filter(function(a){return /RED ?BULL|^RB /i.test(a.desc);}),r={arts:rb,pos:[]},pc=porCodigo(rb),b=buckets(rb),v=viajes(),sal=v.topSale.filter(function(x){return /RED ?BULL|^RB /i.test(x.desc||'');});
      var av=[];if(b.d30)av.push({t:f(b.d30)+' pallets de Red Bull vencen en 30 días.',c:'alerta'});if(sal.length)av.push({t:'El Red Bull que más sale: '+sal.slice(0,2).map(function(x){return corto(x.desc)+' ('+f(x.b)+' bultos)';}).join(', ')+'.'});
      return {nums:[['Pallets Red Bull',rb.reduce(function(x,a){return x+a.pallets;},0),VERDE],['Códigos',pc.length],['Vencen en 60 días',b.d30+b.d60,b.d30?AMAR:null,'pallets'],['Bloqueados',rb.filter(function(a){return a.bloq;}).reduce(function(x,a){return x+a.pallets;},0),ROJO,'pallets']],avisos:av,
        tabs:[tabVencen(r),{nombre:'POR CÓDIGO',filas:filas(pc.sort(function(a,b){return b.val-a.val;}).map(function(c){return {tit:c.tit,sub:c.cod+' · '+c.nPos+' posiciones',val:c.val};}),14,function(x){return f(x.val)+' pal';})},tabSalen({topSale:sal})]};});}}
  };
  ['sec-layout-admin','sec-mapa-estibas','sec-frentes-estiba'].forEach(function(id){MENUS[id]={titulo:'Ocupación y ubicación',arm:function(){return stock().then(function(s){var r=resumenStock(s),v=viajes(),pc=porCodigo(s.arts);
    var alta=v.topSale.slice(0,8).map(function(x){var p=pc.filter(function(c){return c.cod===x.cod;})[0];return {tit:corto(x.desc||x.cod),sub:x.cod+' · '+f(x.b)+' bultos en 7 días',val:p?p.pos.slice(0,4).join(', ')+(p.pos.length>4?' +'+(p.pos.length-4):''):'sin stock',pct:null};});
    return {nums:[['Ocupación',r.pct+'%',r.pct>90?ROJO:VERDE,r.ocu+' de '+r.tot],['Libres',r.tot-r.ocu,AZUL,'posiciones'],['Pallets',r.pal],['Mezcladas',s.pos.filter(function(p){return p.vtos>1;}).length,AMAR,'posiciones']],avisos:avisosStock(s,v),
      tabs:[tabOcupacion(s),{nombre:'ALTA ROTACIÓN · DÓNDE ESTÁ',filas:alta,vacio:'Sin egresos en los últimos 7 días.'},{nombre:'LIBRES POR PASILLO',filas:filas(agrupar(s.pos.filter(function(p){return !p.ocupada;}),function(p){return p.dep+' · Nave '+p.nave+' · '+p.pasillo;},function(){return 1;}).sort(function(a,b){return b.v-a.v;}).map(function(g){return {tit:g.k,sub:'posiciones libres',val:g.v,color:AZUL};}),20,function(x){return x.val+' libres';})},tabVencen(s)]};});}};});

  // ---------- Dibujo ----------
  var EST={};
  function caja(id,def){
    var sec=document.getElementById(id);if(!sec)return null;
    var el=sec.querySelector(':scope > .t24ctx, .t24ctx[data-sec="'+id+'"]');if(el&&el.isConnected)return el;
    el=document.createElement('div');el.className='t24ctx';el.setAttribute('data-sec',id);el.setAttribute('aria-label',def.titulo);
    el.innerHTML='<div class="cx-lb cx-fecha"></div><div class="cx-nums"></div><div class="cx-aviso" aria-live="polite"><span></span></div><div class="cx-tabs" role="tablist"></div><div class="cx-vent"><div class="cx-tira"></div></div>';
    var a=def.ancla&&def.ancla(sec);if(a)a.padre.insertBefore(el,a.antes);else sec.insertBefore(el,sec.firstChild);
    var x0=null,v=el.querySelector('.cx-vent');
    v.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
    v.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;var st=EST[id];if(st&&Math.abs(dx)>45){st.tab=Math.max(0,Math.min(st.n-1,st.tab+(dx<0?1:-1)));tabs(el,st);}},{passive:true});
    return el;
  }
  function contar(el,fin){if(typeof fin!=='number'){el.textContent=fin;return;}var ini=Number(el.getAttribute('data-v')||0);el.setAttribute('data-v',fin);if(ini===fin||matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=f(fin);return;}var t0=performance.now();(function paso(t){var p=Math.min(1,(t-t0)/700);el.textContent=f(Math.round(ini+(fin-ini)*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(paso);})(t0);}
  function tabs(el,st){var t=el.querySelector('.cx-tabs');t.innerHTML='';st.nombres.forEach(function(n,k){var b=document.createElement('button');b.type='button';b.className='cx-tab'+(k===st.tab?' on':'');b.setAttribute('role','tab');b.setAttribute('aria-selected',k===st.tab?'true':'false');b.textContent=n;b.onclick=function(){st.tab=k;tabs(el,st);};t.appendChild(b);});el.querySelector('.cx-tira').style.transform='translateX('+(-st.tab*100)+'%)';}
  // Novedades del menú corriendo por la pantalla (22/12/2026). Se mueve sólo con CSS: no usa reloj ni pide nada. Tocar = pausar / seguir.
  function correr(el,st){var a=el.querySelector('.cx-aviso');if(!a||!st.avisos.length)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){if(a.querySelector('.cx-cinta'))a.innerHTML='<span></span>';rotar(el,st);if(st.avisos.length>1)st.reloj=setInterval(function(){if(!document.hidden&&el.isConnected&&el.offsetParent)rotar(el,st);},6500);return;}
    var h=st.avisos.map(function(x){return '<span class="cx-nov'+(x.c?' '+x.c:'')+'"><i></i>'+esc(x.t)+'</span>';}).join('');
    if(a.__nov===h)return;a.__nov=h;a.removeAttribute('aria-live');a.className='cx-aviso cx-corre';
    var largo=st.avisos.reduce(function(s,x){return s+x.t.length+6;},0);
    a.innerHTML='<div class="cx-cinta" style="animation-duration:'+Math.max(16,Math.round(largo*.13))+'s"><div>'+h+'</div><div aria-hidden="true">'+h+'</div></div>';
    a.onclick=function(){a.classList.toggle('quieta');};}
  function rotar(el,st){var a=el.querySelector('.cx-aviso');if(!a||!st.avisos.length)return;var s=a.querySelector('span'),x=st.avisos[st.i%st.avisos.length];s.classList.add('sale');setTimeout(function(){s.textContent=x.t;a.className='cx-aviso'+(x.c?' '+x.c:'');s.classList.remove('sale');},300);st.i++;}
  function filaHtml(x){return '<div class="cx-fila"><div>'+esc(x.tit)+(x.sub?'<br><small>'+esc(x.sub)+'</small>':'')+'</div><b'+(x.color?' style="color:'+x.color+'"':'')+'>'+esc(x.val)+'</b>'+(x.pct===null||x.pct===undefined?'':'<div class="cx-barra"><i style="width:'+Math.max(3,Math.min(100,x.pct))+'%'+(x.color?';background:'+x.color+';box-shadow:0 0 10px '+x.color:'')+'"></i></div>')+'</div>';}
  var ocupado={};
  function pintar(id){
    var def=MENUS[id];if(!def||!moderna())return;var sec=document.getElementById(id);if(!sec||!sec.classList.contains('activa'))return;
    if(ocupado[id])return;ocupado[id]=true;
    if(def.observar)observar(id);
    Promise.resolve().then(def.arm).then(function(d){
      ocupado[id]=false;
      if(!d){var viejo=sec.querySelector('.t24ctx[data-sec="'+id+'"]');if(viejo)viejo.style.display='none';return;}
      var el=caja(id,def);if(!el)return;el.style.display='';var st=EST[id]||(EST[id]={tab:0,i:0});
      el.querySelector('.cx-fecha').textContent=def.titulo+' · '+new Date().toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'numeric'})+' · '+dep();
      var nums=el.querySelector('.cx-nums');if(nums.children.length!==d.nums.length){nums.innerHTML=d.nums.map(function(){return '<div class="cx-num"><div class="cx-lb"></div><b>0</b><small></small></div>';}).join('');}
      el.__filtros=d.filtros||null;
      d.nums.forEach(function(n,k){var c=nums.children[k];c.querySelector('.cx-lb').textContent=n[0];var b=c.querySelector('b');b.style.color=n[2]||'';contar(b,n[1]);c.querySelector('small').textContent=n[3]||'';});
      st.avisos=(d.avisos&&d.avisos.length)?d.avisos:[{t:d.vacio||'Sin novedades para este depósito.'}];st.i=0;clearInterval(st.reloj);correr(el,st);
      st.nombres=d.tabs.map(function(t){return t.nombre;});st.n=d.tabs.length;if(st.tab>=st.n)st.tab=0;
      el.querySelector('.cx-tira').innerHTML=d.tabs.map(function(t){return '<div class="cx-pag">'+((t.filas&&t.filas.length)?t.filas.map(filaHtml).join(''):'<div class="cx-vacio">'+esc(t.vacio||'Sin datos.')+'</div>')+'</div>';}).join('');
      tabs(el,st);el.removeAttribute('data-t24-guardado');
      try{localStorage.setItem(clavePanel(id),el.innerHTML);}catch(eG){}
    }).catch(function(e){ocupado[id]=false;console.warn('Panel',id,e);});
  }
  var obs={};
  function observar(id){if(obs[id])return;var sec=document.getElementById(id);if(!sec)return;var t=null;
    try{obs[id]=new MutationObserver(function(ms){for(var k=0;k<ms.length;k++){var n=ms[k].target;if(n&&n.closest&&n.closest('.t24ctx'))continue;clearTimeout(t);t=setTimeout(function(){if(sec.classList.contains('activa')&&moderna())pintar(id);},800);return;}});obs[id].observe(sec,{childList:true,subtree:true,characterData:true});}catch(e){}}
  var tm=null;
  // 21/12/2026: el panel se muestra al instante con lo último que se vio (guardado en el equipo) y después se actualiza.
  function clavePanel(id){return 'T24_PANEL_HTML_'+id+'|'+dep();}
  function instantaneo(){try{if(!moderna())return;var a=document.querySelector('.seccion.activa');if(!a)return;var id=a.id;if(id==='sec-inicio'){var d=document.getElementById('sec-dashboard');if(d&&d.classList.contains('activa'))id='sec-dashboard';}
    var def=MENUS[id];if(!def)return;var sec=document.getElementById(id);if(!sec||sec.querySelector('.t24ctx[data-sec="'+id+'"]'))return;var html=localStorage.getItem(clavePanel(id));if(!html)return;
    var el=caja(id,def);if(el){el.innerHTML=html;el.setAttribute('data-t24-guardado','1');}}catch(e){}}
  function revisar(){instantaneo();clearTimeout(tm);tm=setTimeout(function(){var a=document.querySelector('.seccion.activa');if(!a)return;var id=a.id;if(id==='sec-inicio'){var d=document.getElementById('sec-dashboard');if(d&&d.classList.contains('activa'))id='sec-dashboard';}if(MENUS[id])pintar(id);},20);}
  function envolver(n){var f0=window[n];if(typeof f0!=='function'||f0.__t24cx)return;var w=function(){var r=f0.apply(this,arguments);try{revisar();}catch(e){}return r;};w.__t24cx=true;window[n]=w;}
  function enganchar(){['cambiarSeccion','t24ViajesGlobalPersistir_','cambiarDepositoAdmin','renderKPIsDashboardCriticos','cargarDashboardCriticosPrincipal','renderVistaCriticosFrescura','cargarVistaCriticosFrescura'].forEach(envolver);}
  enganchar();document.addEventListener('DOMContentLoaded',enganchar,{once:true});setTimeout(enganchar,1500);setTimeout(enganchar,5000);
  try{new MutationObserver(revisar).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-tema']});}catch(e){}
  setInterval(function(){if(!document.hidden&&moderna())revisar();},60000);
  window.T24Paneles={revisar:revisar,registrar:function(id,def){MENUS[id]=def;},datos:{layoutDe:layoutDe,plano:plano}};
})();

