
(function(){
  var SECS=['sec-roturas','sec-historico-roturas','sec-retiros','sec-pendientes','sec-pendientes-baja','sec-auditoria','sec-derrame','sec-fefo','sec-fefo-rotacion','sec-inventarios','sec-diferencias-inventario','sec-revisiones-inventario','sec-circuito-camiones','sec-movimientos','sec-trazabilidad','sec-historico-stock','sec-rb-historico','sec-novedades-operativas','sec-control-operativo','sec-envios-reportes','sec-kxmil','sec-kpi-confiabilidad','sec-analisis-frescura','sec-reporte-frescura','sec-despacho-ingreso','sec-actualizar-base'];
  function moderna(){return document.documentElement.hasAttribute('data-t24-tema');}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch];});}
  function txt(el){return String(el&&el.textContent||'').replace(/\s+/g,' ').trim();}
  function numero(s){s=String(s||'').replace(/\s/g,'');if(!/^-?[\d.,]+%?$/.test(s))return null;s=s.replace('%','');if(/,\d{1,3}$/.test(s)&&s.indexOf(',')>s.lastIndexOf('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');var n=Number(s);return isNaN(n)?null:n;}
  function fecha(s){var m=String(s||'').match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);if(!m){m=String(s||'').match(/\b(\d{4})-(\d{2})-(\d{2})\b/);return m?new Date(Number(m[1]),Number(m[2])-1,Number(m[3])):null;}var y=Number(m[3]);if(y<100)y+=2000;return new Date(y,Number(m[2])-1,Number(m[1]));}
  function f(v,d){return Number(v||0).toLocaleString('es-AR',{maximumFractionDigits:d||0});}
  function visible(el){return !!(el&&(el.offsetParent||el.getClientRects().length));}
  function tablaPrincipal(sec){
    var mejor=null,max=1;
    Array.prototype.forEach.call(sec.querySelectorAll('table'),function(t){if(t.closest('.t24ctx,.t24r-caja,.modal'))return;if(!visible(t))return;var n=t.tBodies.length?Array.prototype.reduce.call(t.tBodies,function(s,b){return s+b.rows.length;},0):0;if(n>max){max=n;mejor=t;}});
    return mejor;
  }
  function leer(t){
    var cab=[];var hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[t.tHead.rows.length-1]:null;if(hr)cab=Array.prototype.map.call(hr.cells,txt);
    var filas=[];Array.prototype.forEach.call(t.tBodies,function(b){Array.prototype.forEach.call(b.rows,function(r){if(r.cells.length<2||!visible(r))return;filas.push(Array.prototype.map.call(r.cells,txt));});});
    if(!cab.length&&filas.length){cab=filas[0].map(function(_,i){return 'Columna '+(i+1);});}
    return {cab:cab,filas:filas};
  }
  function analizar(d){
    var n=d.filas.length,cols=d.cab.map(function(h,i){
      var vals=d.filas.map(function(r){return r[i]||'';}),llenos=vals.filter(function(v){return v&&v!=='-'&&v!=='—';});
      var nums=llenos.map(numero),esNum=llenos.length&&nums.filter(function(x){return x!==null;}).length>=llenos.length*0.8;
      var fechas=llenos.map(fecha),esFecha=llenos.length&&fechas.filter(Boolean).length>=llenos.length*0.8;
      var cuenta={};llenos.forEach(function(v){cuenta[v]=(cuenta[v]||0)+1;});var distintos=Object.keys(cuenta).length;
      return {h:h,i:i,vals:vals,llenos:llenos.length,nums:nums,esNum:esNum,fechas:fechas,esFecha:esFecha,cuenta:cuenta,distintos:distintos};});
    function busca(re,cond){return cols.filter(function(c){return re.test(c.h)&&(!cond||cond(c));})[0];}
    var estado=busca(/estado|tipo|motivo|categor|negocio|resultado|condici|acci[oó]n|situaci|clase|origen|turno/i,function(c){return !c.esNum&&c.distintos>=1&&c.distintos<=12&&c.llenos>=2;})||cols.filter(function(c){return !c.esNum&&!c.esFecha&&c.distintos>=2&&c.distintos<=8&&c.llenos>=Math.max(3,n*0.6);})[0];
    var codigo=busca(/c[oó]digo|sku|material/i,function(c){return c.distintos>1;}),desc=busca(/descrip|producto|art[ií]culo|nombre/i);
    var cantidades=cols.filter(function(c){return c.esNum&&/bult|cant|pallet|unid|viaje|total|dif|stock|box|kg|litro/i.test(c.h);});
    var fechaC=cols.filter(function(c){return c.esFecha;})[0];
    return {n:n,cols:cols,estado:estado,codigo:codigo,desc:desc,cantidades:cantidades,fecha:fechaC};
  }
  function arm(id){
    var sec=document.getElementById(id),t=sec&&tablaPrincipal(sec);if(!t)return null;
    var d=leer(t);if(d.filas.length<2)return null;
    var a=analizar(d),nums=[['Registros en pantalla',a.n,'#6ee7e0']],av=[],tabs=[];
    a.cantidades.slice(0,2).forEach(function(c){var s=c.nums.reduce(function(x,v){return x+(v||0);},0);nums.push(['Total '+c.h.toLowerCase(),Math.round(s*100)/100,null,'sumando la tabla']);});
    if(a.estado){
      var est=Object.keys(a.estado.cuenta).map(function(k){return {k:k,v:a.estado.cuenta[k]};}).sort(function(x,y){return y.v-x.v;});
      if(nums.length<4)nums.push(['Más frecuente · '+a.estado.h,est[0].k,'#f5c542',est[0].v+' de '+a.n]);
      av.push({t:'Por '+a.estado.h.toLowerCase()+': '+est.slice(0,4).map(function(x){return x.k+' '+x.v;}).join(' · ')+'.'});
      var mal=est.filter(function(x){return /pendient|error|vencid|rechaz|abiert|sin |falta|no ok|anulad|bloque/i.test(x.k);});
      if(mal.length)av.unshift({t:mal.map(function(x){return x.v+' en '+x.k;}).join(' · ')+'. Conviene revisarlos primero.',c:'alerta'});
      var mx=est[0].v;tabs.push({nombre:'POR '+a.estado.h.toUpperCase(),filas:est.slice(0,15).map(function(x){return {tit:x.k,sub:Math.round(x.v/a.n*100)+'% de los registros',val:f(x.v),pct:Math.round(x.v/mx*100),color:/pendient|error|vencid|rechaz|abiert|falta|anulad|bloque/i.test(x.k)?'#f5c542':null};})});
    }
    var clave=a.codigo||a.desc;
    if(clave){
      var cant=a.cantidades[0],m={};
      a.filas=d.filas;d.filas.forEach(function(r){var k=r[clave.i];if(!k)return;var nombre=k+(a.desc&&clave!==a.desc&&r[a.desc.i]?' · '+r[a.desc.i]:'');if(!m[nombre])m[nombre]={n:0,c:0};m[nombre].n++;if(cant){var v=numero(r[cant.i]);if(v)m[nombre].c+=v;}});
      var rep=Object.keys(m).map(function(k){return {k:k,n:m[k].n,c:m[k].c};}).sort(function(x,y){return (cant?y.c-x.c:0)||y.n-x.n;});
      if(rep.length&&(rep[0].n>1||cant)){var mx2=cant?rep[0].c||1:rep[0].n;tabs.push({nombre:cant?'MÁS '+cant.h.toUpperCase():'MÁS REPETIDOS',filas:rep.slice(0,15).map(function(x){return {tit:x.k,sub:x.n+' registro'+(x.n>1?'s':''),val:cant?f(x.c,2):f(x.n),pct:Math.round((cant?x.c:x.n)/mx2*100)};})});
        av.push({t:'Lo que más aparece: '+rep.slice(0,3).map(function(x){return x.k.split(' · ').slice(0,2).join(' ')+(cant?' ('+f(x.c)+')':' ('+x.n+')');}).join(', ')+'.'});}
    }
    if(a.fecha){
      var fs=a.fecha.fechas.filter(Boolean).sort(function(x,y){return x-y;});
      if(fs.length){var hoy=new Date();hoy.setHours(0,0,0,0);var antig=Math.round((hoy-fs[0])/864e5);
        if(nums.length<4)nums.push(['Desde · '+a.fecha.h,fs[0].toLocaleDateString('es-AR'),null,'hasta '+fs[fs.length-1].toLocaleDateString('es-AR')]);
        if(a.estado&&antig>7){var pend=d.filas.filter(function(r){return /pendient|abiert|sin /i.test(r[a.estado.i]||'');}).map(function(r){return fecha(r[a.fecha.i]);}).filter(Boolean).sort(function(x,y){return x-y;});if(pend.length){var dd=Math.round((hoy-pend[0])/864e5);if(dd>3)av.unshift({t:'El pendiente más antiguo es del '+pend[0].toLocaleDateString('es-AR')+' (hace '+dd+' días).',c:'mal'});}}
        var porDia={};fs.forEach(function(x){var k=x.toISOString().slice(0,10);porDia[k]=(porDia[k]||0)+1;});
        var ks=Object.keys(porDia).sort().slice(-14),mx3=ks.reduce(function(s,k){return Math.max(s,porDia[k]);},1);
        tabs.push({nombre:'POR FECHA',filas:ks.reverse().map(function(k){var p=k.split('-');return {tit:p[2]+'/'+p[1]+'/'+p[0],sub:a.fecha.h,val:f(porDia[k]),pct:Math.round(porDia[k]/mx3*100),color:'#6ab4ff'};})});
      }
    }
    while(nums.length<4&&a.cols.length){var c=a.cols.filter(function(c){return c.esNum&&a.cantidades.indexOf(c)<0;})[nums.length-1];if(!c)break;nums.push(['Total '+c.h.toLowerCase(),Math.round(c.nums.reduce(function(x,v){return x+(v||0);},0)*100)/100]);}
    if(!tabs.length)return null;
    return {nums:nums.slice(0,4),avisos:av,tabs:tabs};
  }
  // Se suma al motor de paneles (T24Paneles) sin cambiar lo que ya tiene.
  function registrar(){
    var P=window.T24Paneles;if(!P||!P.registrar)return false;
    SECS.forEach(function(id){P.registrar(id,{titulo:'Resumen de lo que muestra el menú',arm:function(){return Promise.resolve(arm(id));},observar:true});});
    return true;
  }
  // Retiros manuales: con la lista de pedidos ya guardada en el equipo (22/12/2026).
  function armRetiros(){
    var d=null;try{d=RET_ESTADO_.datos||retirosLeerLS_(retirosClaveLista_(RET_ESTADO_.dep||retirosDepActivo_()));}catch(e){}
    var l=d&&d.solicitudes;if(!l||!l.length)return null;
    var hoy=new Date();hoy.setHours(0,0,0,0);function dd(s){var x=fecha(s.fechaRetiro);return x?Math.round((x-hoy)/864e5):null;}
    var pen=l.filter(function(s){return s.estado==='PENDIENTE';}).sort(function(a,b){return retirosFechaOrden_(a.fechaRetiro)-retirosFechaOrden_(b.fechaRetiro);}),env=l.filter(function(s){return s.estado==='CARGADA';}),sin=env.filter(function(s){return !String(s.baja||'').trim();}),pas=pen.filter(function(s){var x=dd(s);return x!==null&&x<0;}),deHoy=pen.filter(function(s){return dd(s)===0;}),av=[];
    if(pas.length)av.push({t:pas.length+(pas.length===1?' retiro pendiente tiene':' retiros pendientes tienen')+' la fecha pasada. El más viejo: '+(pas[0].solicitante||'sin nombre')+' ('+pas[0].fechaRetiro+').',c:'mal'});
    if(deHoy.length)av.push({t:'Para hoy: '+deHoy.map(function(s){return s.solicitante||'sin nombre';}).join(', ')+'.',c:'alerta'});
    if(sin.length)av.push({t:sin.length+(sin.length===1?' enviado todavía no tiene':' enviados todavía no tienen')+' número de baja.',c:'alerta'});
    if(!pen.length)av.push({t:'No hay retiros pendientes de carga.'});
    function fl(s,c){return {tit:s.solicitante||'Sin nombre',sub:'Retira '+(s.fechaRetiro||'-')+' · '+(s.lineas||[]).length+' productos',val:s.remito?'Remito '+s.remito:'Sin remito',pct:null,color:c};}
    return {nums:[['Pendientes',pen.length,pen.length?'#f5c542':null],['Para hoy',deHoy.length],['Con fecha pasada',pas.length,pas.length?'#ff6b6b':null],['Enviados sin baja',sin.length,sin.length?'#f5c542':null]],avisos:av,tabs:[{nombre:'PENDIENTES',filas:pen.slice(0,40).map(function(s){return fl(s,dd(s)!==null&&dd(s)<0?'#ff6b6b':'#f5c542');}),vacio:'No hay pendientes.'},{nombre:'SIN BAJA',filas:sin.slice(0,40).map(function(s){return fl(s,null);}),vacio:'Todos tienen baja.'}]};
  }
  var registrar0=registrar;registrar=function(){if(!registrar0())return false;window.T24Paneles.registrar('sec-retiros',{titulo:'Retiros',arm:function(){return Promise.resolve(armRetiros());},observar:true});return true;};
  if(!registrar()){document.addEventListener('DOMContentLoaded',registrar,{once:true});setTimeout(registrar,1500);}
})();

