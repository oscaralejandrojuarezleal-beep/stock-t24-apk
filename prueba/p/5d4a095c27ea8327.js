
(function(){
  var COL={libre:'#36516a',ocupada:'#389a8d',mezclada:'#c9a24a',bloqueada:'#e5ab59',vencido:'#e58176',v30:'#e5ab59',v90:'#7fb8a8',ok:'#389a8d',alta:'#6ee7e0',media:'#3f8f99',quieto:'#4a5f75'};
  var MODOS={ocupacion:{nombre:'Ocupación',est:[['libre','Libres'],['ocupada','Ocupadas'],['mezclada','Mezcladas'],['bloqueada','Bloqueadas']]},
             vencimiento:{nombre:'Vencimiento',est:[['libre','Libres'],['vencido','Vencido'],['v30','Vence ≤ 30 d'],['v90','31 a 90 d'],['ok','Más de 90 d']]},
             rotacion:{nombre:'Rotación',est:[['libre','Libres'],['alta','Sale mucho'],['media','Sale algo'],['quieto','Sin salida 7 d']]}};
  var S={modo:'ocupacion',nave:null,filtro:null,sel:null,busca:''};
  function tema(){return document.documentElement.hasAttribute('data-t24-tema');}
  function dep(){try{return String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA').toUpperCase();}catch(e){return 'CAMPANA';}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function nat(a,b){return String(a).localeCompare(String(b),'es',{numeric:true,sensitivity:'base'});}
  function dias(s){var m=String(s||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/),d=null;if(m){var y=Number(m[3]);if(y<100)y+=2000;d=new Date(y,Number(m[2])-1,Number(m[1]));}else{m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));}if(!d)return null;var h=new Date();h.setHours(0,0,0,0);return Math.round((d-h)/864e5);}
  function fm(v){return Math.round(v||0).toLocaleString('es-AR');}
  function layout(d){var p=(typeof leerLayoutLocalDeposito==='function')?Promise.resolve().then(function(){return leerLayoutLocalDeposito(d);}).catch(function(){return null;}):Promise.resolve(null);
    return p.then(function(l){if((!l||!Object.keys(l).length)&&typeof dbLayout!=='undefined'&&dbLayout)l=dbLayout;return l||{};});}
  function salidas(d){// códigos que salieron en los últimos 7 días (viajes locales) -> bultos
    var out={};try{var x=JSON.parse(localStorage.getItem('T24_VIAJES_ABIERTOS_V2|'+d)||'null');var vs=[].concat((x&&x.viajes)||[],(x&&x.recientes7Dias)||[]);
      vs.forEach(function(v){var cab=v.cabecera||v.cab||[];var tipo=String((cab&&cab[3])||v.tipo||'').toUpperCase();(v.lineas||v.filas||[]).forEach(function(l){var dt=l.datos||l;var t=String(dt[2]||tipo).toUpperCase();if(t.indexOf('EGR')<0&&t.indexOf('SAL')<0&&t.indexOf('DESP')<0)return;var c=String(dt[10]||'').trim();if(!c)return;out[c]=(out[c]||0)+(Number(dt[15])||0);});});}catch(e){}
    return out;}
  function armar(l,d){
    var naves={};
    Object.keys(l||{}).forEach(function(nv){var N=l[nv];if(!N||typeof N!=='object'||nv==='_orden')return;
      Object.keys(N).forEach(function(pa){var P=N[pa];if(!P||typeof P!=='object'||pa==='_orden')return;
        Object.keys(P).forEach(function(po){if(po==='_orden')return;var arts=Array.isArray(P[po])?P[po]:(P[po]?[P[po]]:[]);arts=arts.filter(function(a){return a&&String(a.codigo||'').trim();});
          var nave=naves[nv]||(naves[nv]={nave:nv,pasillos:{}});var pas=nave.pasillos[pa]||(nave.pasillos[pa]=[]);
          var vt={};arts.forEach(function(a){var k=String(a.vencimientoClave||a.vencimiento||'');if(k)vt[k]=1;});
          var dmin=null;arts.forEach(function(a){var x=dias(a.vencimiento||a.vencimientoClave);if(x!==null&&(dmin===null||x<dmin))dmin=x;});
          pas.push({dep:d,nave:nv,pasillo:pa,pos:po,arts:arts,ocupada:arts.length>0,mezclada:Object.keys(vt).length>1,bloq:arts.some(function(a){return String(a.bloqueado||'').toUpperCase()==='SI';}),dmin:dmin,
            pallets:arts.reduce(function(s,a){return s+(Number(a.cantPallets)||0);},0),bultos:arts.reduce(function(s,a){return s+(Number(a.totalBultos)||Number(a.bultos)||0);},0)});
        });});});
    Object.keys(naves).forEach(function(k){Object.keys(naves[k].pasillos).forEach(function(p){naves[k].pasillos[p].sort(function(a,b){return nat(a.pos,b.pos);});});});
    return naves;
  }
  function estado(p,sal,maxSal){
    if(!p.ocupada)return 'libre';
    if(S.modo==='ocupacion')return p.bloq?'bloqueada':p.mezclada?'mezclada':'ocupada';
    if(S.modo==='vencimiento'){if(p.dmin===null)return 'ok';return p.dmin<0?'vencido':p.dmin<=30?'v30':p.dmin<=90?'v90':'ok';}
    var b=0;p.arts.forEach(function(a){b=Math.max(b,sal[String(a.codigo).trim()]||0);});return !b?'quieto':(b>=maxSal*0.25?'alta':'media');
  }
  function nombreEst(k){var e=MODOS[S.modo].est.filter(function(x){return x[0]===k;})[0];return e?e[1]:k;}
  function corto(pos,pas){var s=String(pos);if(pas&&s.indexOf(pas)===0&&s.length>String(pas).length)s=s.slice(String(pas).length);return s.length>4?s.slice(-4):s;}

  var DATOS={};
  function caja(sec){
    var el=sec.querySelector(':scope .t24pl');if(el)return el;
    el=document.createElement('div');el.className='t24pl';
    el.innerHTML='<div class="t24pl-cab"><div><h3>Plano de posiciones</h3><p class="t24pl-sub"></p></div><div class="t24pl-ctrl"><div class="t24pl-seg t24pl-naves"></div><div class="t24pl-seg t24pl-modos"></div><input class="t24pl-bus" placeholder="Buscar posición o código" aria-label="Buscar posición o código"></div></div>'+
      '<div class="t24pl-ley"></div><div class="t24pl-cuerpo"><div><div class="t24pl-plano"></div><div class="t24pl-pie"><span class="t24pl-cuenta"></span><span>Tocá una posición para ver qué tiene.</span></div></div>'+
      '<div class="t24pl-lado"><div class="t24pl-box t24pl-det t24pl-gira"><div class="t24pl-frente t24pl-detf"></div><div class="t24pl-dorso"></div></div><div class="t24pl-box t24pl-naveocup t24pl-gira"><div class="t24pl-frente"><h4>Ocupación por nave</h4><div class="t24pl-barras"></div></div><div class="t24pl-dorso"></div></div><div class="t24pl-box t24pl-pasbox t24pl-gira"><div class="t24pl-frente"><h4>Detalle por pasillo</h4><div style="max-height:260px;overflow:auto"><table class="t24pl-tabla"><thead><tr><th>Pasillo</th><th>Pos.</th><th>Ocup.</th><th>Libres</th><th>Mezcl.</th><th>%</th></tr></thead><tbody></tbody></table></div></div><div class="t24pl-dorso"></div></div></div></div>';
    el.querySelectorAll('.t24pl-gira').forEach(function(bx){bx.addEventListener('click',function(e){if(e.target.closest('button,a,input,select'))return;if(!bx.querySelector('.t24pl-dorso').innerHTML.trim())return;bx.classList.add('girando');setTimeout(function(){bx.classList.toggle('vuelta');bx.classList.remove('girando');},170);});});
    var ctx=sec.querySelector(':scope > .t24ctx');
    if(ctx&&ctx.nextSibling)ctx.parentNode.insertBefore(el,ctx.nextSibling);else sec.insertBefore(el,sec.firstChild);
    el.querySelector('.t24pl-bus').addEventListener('input',function(){S.busca=this.value.trim().toUpperCase();var d=DATOS[dep()];if(d){var hit=null;Object.keys(d.naves).forEach(function(nv){Object.keys(d.naves[nv].pasillos).forEach(function(pa){d.naves[nv].pasillos[pa].forEach(function(p){if(!hit&&S.busca&&String(p.pos).toUpperCase()===S.busca){hit=p;}});});});if(hit){S.nave=hit.nave;S.sel=hit;}}pintar();});
    return el;
  }
  function pintar(){
    var d=DATOS[dep()];if(!d)return;
    ['sec-mapa-estibas'].forEach(function(id){var sec=document.getElementById(id);if(!sec||!sec.classList.contains('activa'))return;var el=caja(sec);dibujar(el,d);});
  }
  function esRack(d,nave){// Escobar: cada "nave" es un rack y cada "pasillo" (A, B, C, D…) es un nivel
    if(String(d.dep).indexOf('ESCOBAR')<0)return false;var ps=Object.keys(nave.pasillos);return ps.length>0&&ps.length<=8&&ps.every(function(p){return /^[A-H]$/i.test(String(p).trim());});}
  function irALayout(p){// abre Frescura / Layout y marca la posición
    try{var sec=document.getElementById('sec-frescura');if(sec&&!sec.classList.contains('activa')&&typeof cambiarSeccion==='function')cambiarSeccion('frescura');
      setTimeout(function(){try{irAPosicionLayout_(p.nave,p.pasillo,p.pos);}catch(x){alert('No se pudo abrir la posición '+p.pos+' en el layout.');}},450);}catch(x){}}
  function dorsos(el,d,nave,pas,rack,p,nvs){
    var hoy=Date.now();function venceCl(a){var dd=dias(a.vencimiento||a.vencimientoClave);return dd;}
    // 1) posición: dónde más está el mismo código
    var dp=el.querySelector('.t24pl-det .t24pl-dorso'),bx=el.querySelector('.t24pl-det');
    bx.classList.toggle('sin-dorso',!p||!p.arts.length);if(!p||!p.arts.length){dp.innerHTML='';bx.classList.remove('vuelta');}
    else{var cods={};p.arts.forEach(function(a){cods[String(a.codigo)]=String(a.descripcion||'').replace(/\s*\[[^\]]*\]\s*$/,'');});
      var h='<h4>Mismo código en otras posiciones</h4>';
      var lista=[];Object.keys(cods).forEach(function(c){var otras=[];Object.keys(d.naves).forEach(function(n){Object.keys(d.naves[n].pasillos).forEach(function(pa){d.naves[n].pasillos[pa].forEach(function(x){if(x===p)return;x.arts.forEach(function(a){if(String(a.codigo)===c)otras.push({pos:x.pos,nave:n,pal:Number(a.cantPallets)||0,vto:a.vencimiento||a.vencimientoClave||'—',mismo:p.arts.some(function(b){return String(b.codigo)===c&&(b.vencimiento||b.vencimientoClave)===(a.vencimiento||a.vencimientoClave);})});});});});});
        otras.sort(function(a,b){return (b.mismo-a.mismo)||(b.pal-a.pal);});lista.push({c:c,otras:otras});});
      lista.sort(function(a,b){return b.otras.length-a.otras.length;});var solos=lista.filter(function(x){return !x.otras.length;}).length;lista.filter(function(x){return x.otras.length;}).slice(0,6).forEach(function(x){var c=x.c,otras=x.otras;
        h+='<div class="t24pl-art"><b>'+esc(c)+' · '+esc(cods[c])+'</b><span>'+otras.length+' pos.</span><small>'+(otras.length?otras.slice(0,8).map(function(o){return (o.mismo?'<i style="color:var(--v-accent,#6ee7e0);font-style:normal">● </i>':'')+esc(o.pos)+(String(o.nave)!==String(p.nave)?' ('+esc(String(o.nave).replace(/^RACKS?\s*/i,''))+')':'')+' · '+fm(o.pal)+' pal · '+esc(o.vto);}).join('<br>')+(otras.length>8?'<br>y '+(otras.length-8)+' más':''):'Solo está en esta posición.')+'</small></div>';});
      if(!lista.some(function(x){return x.otras.length;}))h+='<div style="font-size:.8rem;opacity:.75">Ningún código de esta posición está en otra.</div>';else if(solos)h+='<div style="font-size:.72rem;opacity:.7;margin-top:4px">'+solos+' código'+(solos>1?'s están':' está')+' solo acá.</div>';
      dp.innerHTML=h+'<div style="font-size:.7rem;opacity:.7;margin-top:6px">● mismo vencimiento: se pueden consolidar.</div>';}
    // 2) por nave: pallets y libres
    el.querySelector('.t24pl-naveocup .t24pl-dorso').innerHTML='<h4>'+(rack?'Pallets y libres por rack':'Pallets y libres por nave')+'</h4><table class="t24pl-tabla"><thead><tr><th>'+(rack?'Rack':'Nave')+'</th><th>Pallets</th><th>Ocup.</th><th>Libres</th></tr></thead><tbody>'+nvs.map(function(n){var t=0,o=0,pl=0;Object.keys(d.naves[n].pasillos).forEach(function(pa){d.naves[n].pasillos[pa].forEach(function(x){t++;if(x.ocupada)o++;pl+=Number(x.pallets)||0;});});return '<tr><td>'+esc(String(n).replace(/^RACKS?\s*/i,''))+'</td><td>'+fm(pl)+'</td><td>'+o+'</td><td>'+(t-o)+'</td></tr>';}).join('')+'</tbody></table>';
    // 3) por pasillo / nivel: vencimientos
    el.querySelector('.t24pl-pasbox .t24pl-dorso').innerHTML='<h4>Vencimientos por '+(rack?'nivel':'pasillo')+' (pallets)</h4><table class="t24pl-tabla"><thead><tr><th>'+(rack?'Nivel':'Pasillo')+'</th><th>Vencido</th><th>≤30 d</th><th>≤60 d</th><th>Más</th></tr></thead><tbody>'+(rack?pas.slice().reverse():pas).map(function(pa){var v=[0,0,0,0];nave.pasillos[pa].forEach(function(x){x.arts.forEach(function(a){var dd=venceCl(a),q=Number(a.cantPallets)||0;if(dd===null)v[3]+=q;else if(dd<0)v[0]+=q;else if(dd<=30)v[1]+=q;else if(dd<=60)v[2]+=q;else v[3]+=q;});});return '<tr><td>'+(rack?'Nivel ':'')+esc(pa)+'</td><td'+(v[0]?' style="color:#ff8f8f;font-weight:700"':'')+'>'+fm(v[0])+'</td><td'+(v[1]?' style="color:#f5c542;font-weight:700"':'')+'>'+fm(v[1])+'</td><td>'+fm(v[2])+'</td><td>'+fm(v[3])+'</td></tr>';}).join('')+'</tbody></table>';
  }
  function dibujar(el,d){
    var nvs=Object.keys(d.naves).sort(nat);if(!nvs.length){el.style.display='none';return;}el.style.display='';
    if(!S.nave||nvs.indexOf(S.nave)<0)S.nave=nvs[0];
    var nave=d.naves[S.nave],rack=esRack(d,nave),pas=Object.keys(nave.pasillos).sort(nat),todas=[];pas.forEach(function(p){todas=todas.concat(nave.pasillos[p]);});
    var ETQ=rack?'Rack ':'Nave ',ETP=rack?'Nivel ':'',NOM=rack?String(S.nave).replace(/^RACKS?\s*/i,''):S.nave;
    var maxSal=0;Object.keys(d.sal).forEach(function(k){maxSal=Math.max(maxSal,d.sal[k]);});
    function celda(p,pa){var e=estado(p,d.sal,maxSal),hitQ=!q||String(p.pos).toUpperCase().indexOf(q)>=0||p.arts.some(function(a){return String(a.codigo).indexOf(q)===0;}),ok=(!S.filtro||S.filtro===e)&&hitQ;if(ok)vis++;
      var sel=S.sel&&S.sel.nave===p.nave&&S.sel.pasillo===p.pasillo&&S.sel.pos===p.pos;
      return '<button type="button" class="t24pl-c'+(ok?'':' dim')+(sel?' sel':'')+'" style="background:'+COL[e]+'" data-pa="'+esc(pa)+'" data-po="'+esc(p.pos)+'" title="'+esc((rack?'Nivel '+pa+' · ':'')+p.pos+' · '+nombreEst(e))+'" aria-label="'+esc((rack?'Nivel '+pa+' · ':'')+p.pos+' · '+nombreEst(e))+'">'+esc(rack?colDe(p.pos).slice(-4):corto(p.pos,pa))+'</button>';}
    var q=S.busca,vis=0,h='';
    var est=todas.map(function(p){return estado(p,d.sal,maxSal);}),cuenta={};est.forEach(function(e){cuenta[e]=(cuenta[e]||0)+1;});
    el.querySelector('.t24pl-sub').textContent=d.dep+' · '+ETQ+NOM+' · '+pas.length+(rack?' niveles':' pasillos')+' · '+todas.length+' posiciones';
    el.querySelector('.t24pl-naves').innerHTML=nvs.map(function(n){return '<button type="button" data-n="'+esc(n)+'" class="'+(n===S.nave?'on':'')+'">'+(esRack(d,d.naves[n])?'Rack '+esc(String(n).replace(/^RACKS?\s*/i,'')):'Nave '+esc(n))+'</button>';}).join('');
    el.querySelectorAll('.t24pl-naves button').forEach(function(b){b.onclick=function(){S.nave=b.dataset.n;S.sel=null;S.filtro=null;pintar();};});
    el.querySelector('.t24pl-modos').innerHTML=Object.keys(MODOS).map(function(m){return '<button type="button" data-m="'+m+'" class="'+(m===S.modo?'on':'')+'">'+MODOS[m].nombre+'</button>';}).join('');
    el.querySelectorAll('.t24pl-modos button').forEach(function(b){b.onclick=function(){S.modo=b.dataset.m;S.filtro=null;pintar();};});
    var ley=el.querySelector('.t24pl-ley');
    ley.innerHTML='<button type="button" data-f="" class="'+(!S.filtro?'on':'')+'">Todas · <b>'+fm(todas.length)+'</b></button>'+MODOS[S.modo].est.map(function(e){return '<button type="button" data-f="'+e[0]+'" class="'+(S.filtro===e[0]?'on':'')+'"><i style="background:'+COL[e[0]]+'"></i>'+e[1]+' <b>'+fm(cuenta[e[0]]||0)+'</b></button>';}).join('');
    ley.querySelectorAll('button').forEach(function(b){b.onclick=function(){S.filtro=b.dataset.f&&S.filtro!==b.dataset.f?b.dataset.f:null;pintar();};});
    h=rack?'<div class="t24pl-muelle"><span>Frente del rack · nivel más alto arriba</span><span>Rack '+esc(NOM)+'</span></div>':'<div class="t24pl-muelle"><span>Zona de recepción y despacho</span><span>Nave '+esc(S.nave)+'</span></div>';
    var colDe=function(po){var x=String(po).trim().replace(/^[A-Za-z]+[\s\-_]*/,'');return x||String(po);};var cols=null;if(rack){var u={};pas.forEach(function(pa){nave.pasillos[pa].forEach(function(p){u[colDe(p.pos)]=1;});});cols=Object.keys(u).sort(nat);}
    var orden=rack?pas.slice().reverse():pas;
    if(rack)h+='<div class="t24pl-fila t24pl-cabcol"><span></span>'+cols.map(function(c){return '<span style="width:30px;flex:none;text-align:center;font:700 .58rem ui-monospace,monospace;opacity:.6;padding:0">'+esc(c.length>4?c.slice(-4):c)+'</span>';}).join('')+'</div>';
    orden.forEach(function(pa,ip){
      if(rack){h+='<div class="t24pl-fila t24pl-nivel"><span title="Nivel '+esc(pa)+'">Nivel '+esc(pa)+'</span>';var porPos={};nave.pasillos[pa].forEach(function(p){porPos[colDe(p.pos)]=p;});
        cols.forEach(function(c){var p=porPos[c];if(!p){h+='<span class="t24pl-c" style="background:transparent;border:1px dashed rgba(127,160,190,.25);cursor:default"></span>';return;}h+=celda(p,pa);});
        h+='</div>';return;}
      h+='<div class="t24pl-fila"><span title="'+esc(pa)+'">'+esc(pa)+'</span>';
      nave.pasillos[pa].forEach(function(p){h+=celda(p,pa);});
      h+='</div>';if(ip%2===1&&ip<pas.length-1)h+='<div class="t24pl-pas">CIRCULACIÓN</div>';
    });
    var pl=el.querySelector('.t24pl-plano');pl.innerHTML=h;
    pl.classList.toggle('t24pl-rack',rack);
    pl.querySelectorAll('.t24pl-c').forEach(function(b){b.onclick=function(){var lst=nave.pasillos[b.dataset.pa]||[];S.sel=lst.filter(function(x){return String(x.pos)===b.dataset.po;})[0]||null;pintar();};});
    el.querySelector('.t24pl-cuenta').textContent=fm(vis)+' de '+fm(todas.length)+' posiciones destacadas';
    // detalle de la posición
    var p=S.sel&&S.sel.nave===S.nave?S.sel:null,det=el.querySelector('.t24pl-detf');
    if(!p){det.innerHTML='<h4>Posición seleccionada</h4><div style="font-size:.8rem;opacity:.75">Tocá una posición del plano para ver la mercadería, los vencimientos y los pallets.</div>';}
    else{var e=estado(p,d.sal,maxSal);
      det.innerHTML='<h4>Posición seleccionada</h4><div class="cod">'+esc(p.pos)+'<span class="t24pl-badge" style="background:'+COL[e]+';color:#0a1520">'+esc(nombreEst(e))+'</span></div><div style="font-size:.75rem;opacity:.75;margin:2px 0 6px">'+(rack?'Rack '+esc(String(p.nave).replace(/^RACKS?\s*/i,''))+' · nivel '+esc(p.pasillo):'Nave '+esc(p.nave)+' · pasillo '+esc(p.pasillo))+(p.ocupada?' · '+fm(p.pallets)+' pallets · '+fm(p.bultos)+' bultos':'')+'</div>'+
        (p.arts.length?p.arts.map(function(a){var dd=dias(a.vencimiento||a.vencimientoClave);return '<div class="t24pl-art"><b>'+esc(a.codigo)+' · '+esc(String(a.descripcion||'').replace(/\s*\[[^\]]*\]\s*$/,''))+'</b><span>'+fm(Number(a.cantPallets)||0)+' pal</span><small>Vence '+esc(a.vencimiento||a.vencimientoClave||'—')+(dd!==null?' ('+(dd<0?'vencido':dd+' días')+')':'')+(a.lote?' · lote '+esc(a.lote):'')+' · '+fm(Number(a.totalBultos)||Number(a.bultos)||0)+' bultos'+(String(a.bloqueado||'').toUpperCase()==='SI'?' · BLOQUEADO':'')+'</small></div>';}).join(''):'<div style="font-size:.8rem;opacity:.75">Posición libre.</div>')+
        (typeof irAPosicionLayout_==='function'?'<button type="button" class="t24pl-ir">Ir a la posición en el layout</button>':'');
      var ir=det.querySelector('.t24pl-ir');if(ir)ir.onclick=function(ev){ev.stopPropagation();irALayout(p);};}
    dorsos(el,d,nave,pas,rack,p,nvs);
    // ocupación por nave
    el.querySelector('.t24pl-barras').innerHTML=nvs.map(function(n){var t=0,o=0;Object.keys(d.naves[n].pasillos).forEach(function(pa){d.naves[n].pasillos[pa].forEach(function(x){t++;if(x.ocupada)o++;});});var v=t?Math.round(o/t*100):0;return '<div class="t24pl-barra"><span>'+(esRack(d,d.naves[n])?'Rack '+esc(String(n).replace(/^RACKS?\s*/i,'')):'Nave '+esc(n))+'</span><div><i style="width:'+v+'%"></i></div><b>'+v+' %</b></div>';}).join('');
    // tabla por pasillo
    el.querySelector('.t24pl-pasbox .t24pl-frente .t24pl-tabla thead tr').firstElementChild.textContent=rack?'Nivel':'Pasillo';el.querySelector('.t24pl-naveocup h4').textContent=rack?'Ocupación por rack':'Ocupación por nave';el.querySelector('.t24pl-pasbox h4').textContent=rack?'Detalle por nivel':'Detalle por pasillo';
    el.querySelector('.t24pl-pasbox .t24pl-frente .t24pl-tabla tbody').innerHTML=(rack?pas.slice().reverse():pas).map(function(pa){var l=nave.pasillos[pa],o=l.filter(function(x){return x.ocupada;}).length,m=l.filter(function(x){return x.mezclada;}).length;return '<tr><td>'+(rack?'Nivel ':'')+esc(pa)+'</td><td>'+l.length+'</td><td>'+o+'</td><td>'+(l.length-o)+'</td><td>'+m+'</td><td>'+(l.length?Math.round(o/l.length*100):0)+' %</td></tr>';}).join('');
  }
  var cargando=false;
  function revisar(){
    if(!tema()){document.querySelectorAll('.t24pl').forEach(function(x){x.style.display='none';});return;}
    var activa=['sec-mapa-estibas'].some(function(id){var s=document.getElementById(id);return s&&s.classList.contains('activa');});if(!activa||cargando)return;
    var d=dep();if(DATOS[d]&&Date.now()-DATOS[d].t<120000){pintar();return;}cargando=true;
    layout(d).then(function(l){cargando=false;DATOS[d]={dep:d,naves:armar(l,d),sal:salidas(d),t:Date.now()};pintar();}).catch(function(){cargando=false;});
  }
  setInterval(revisar,20000);
  function enganchar(){['cambiarSeccion','cambiarDepositoAdmin'].forEach(function(n){var f0=window[n];if(typeof f0!=='function'||f0.__t24pl)return;var w=function(){var r=f0.apply(this,arguments);setTimeout(revisar,400);return r;};w.__t24pl=true;window[n]=w;});}
  enganchar();setTimeout(enganchar,1500);setTimeout(enganchar,5000);
  setTimeout(revisar,2500);
  try{new MutationObserver(function(){setTimeout(revisar,200);}).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-tema']});}catch(e){}
  window.T24Plano={revisar:revisar};
})();

