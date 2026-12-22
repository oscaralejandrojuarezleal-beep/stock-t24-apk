
(function(){
  var F={tipo:null,valor:null,txt:''};
  function hoy(){var d=new Date();d.setHours(0,0,0,0);return d;}
  function dias(t){var m=String(t||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(!m)return null;var y=Number(m[3]);if(y<100)y+=2000;var d=new Date(y,Number(m[2])-1,Number(m[1]));return Math.round((d-hoy())/86400000);}
  function norm(s){return String(s||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();}
  function tablas(){var c=document.getElementById('contenedorCriticos');return c?Array.prototype.slice.call(c.querySelectorAll('table')):[];}
  function idx(t){var h=Array.prototype.map.call(t.querySelectorAll('thead th, tr:first-child th'),function(x){return norm(x.textContent);});var f=function(re){for(var i=0;i<h.length;i++)if(re.test(h[i]))return i;return -1;};return {cod:f(/^COD/),vto:f(/FECHA VTO|VENCIM/),cd:f(/BLOQUEO CD/),};}
  function grupoDe(t){var x=t.closest('.table-responsive')||t,p=x.previousElementSibling;var g='';while(p&&!g){if(!p.querySelector||!p.querySelector('table'))g=norm(p.textContent).split(/SKU:/)[0].trim();p=p.previousElementSibling;}return g;}
  function pasa(tr,ix,grupo){
    var td=tr.children,txt=norm(tr.textContent);if(!F.tipo||F.tipo==='todos')return true;
    var dv=ix.vto>=0&&td[ix.vto]?dias(td[ix.vto].textContent):null,dc=ix.cd>=0&&td[ix.cd]?dias(td[ix.cd].textContent):null;
    if(F.tipo==='vencidos')return dv!==null&&dv<0;
    if(F.tipo==='v15')return dv!==null&&dv>=0&&dv<=15;
    if(F.tipo==='waiver')return /WAIVER VENCIDO/.test(txt);
    if(F.tipo==='cd7')return dc!==null&&dc>=0&&dc<=7;
    if(F.tipo==='codigo')return ix.cod>=0&&td[ix.cod]&&norm(td[ix.cod].textContent)===F.valor;
    if(F.tipo==='negocio')return grupo===F.valor||grupo.indexOf(F.valor)===0;
    if(F.tipo==='cdsem')return dc!==null&&dc>=F.valor*7&&dc<=F.valor*7+6;
    return true;
  }
  function aplicar(){
    var total=0,vis=0;
    tablas().forEach(function(t){var ix=idx(t),g=grupoDe(t),n=0;
      Array.prototype.forEach.call(t.querySelectorAll('tbody tr'),function(tr){if(tr.querySelector('th'))return;total++;var ok=pasa(tr,ix,g);tr.style.display=ok?'':'none';if(ok){n++;vis++;}});
      // se oculta el bloque entero del grupo (título rojo + tabla) cuando no le queda ninguna línea
      var g=t;while(g.parentElement&&g.parentElement.id!=='contenedorCriticos'&&g.parentElement.querySelectorAll('table').length===1)g=g.parentElement;
      var mostrar=n||!F.tipo||F.tipo==='todos';g.style.display=mostrar?'':'none';
      var p=g.previousElementSibling;while(p&&!p.querySelector('table')&&!/CAMPANA|ESCOBAR/i.test(p.textContent)){p.style.display=mostrar?'':'none';p=p.previousElementSibling;if(p&&p.querySelector&&p.querySelector('table'))break;}});
    var cont=document.getElementById('contenedorCriticos'),vac=document.getElementById('t24critVacio');
    if(cont){if(!vac){vac=document.createElement('div');vac.id='t24critVacio';vac.className='alert alert-secondary small mt-2';cont.parentNode.insertBefore(vac,cont.nextSibling);}vac.style.display=F.tipo&&F.tipo!=='todos'&&!vis?'':'none';vac.textContent='Ningún producto crítico cumple este filtro.';}
    var panel=document.querySelector('.t24ctx[data-sec="sec-criticos"]');
    var barra=document.getElementById('t24critBarra');
    if(!barra&&panel){barra=document.createElement('div');barra.id='t24critBarra';barra.className='t24crit-barra';barra.innerHTML='<span></span><button type="button">✕ Quitar filtro</button>';barra.querySelector('button').onclick=function(){F={tipo:null,valor:null,txt:''};marcar();aplicar();};var cont=document.getElementById('contenedorCriticos');(cont&&cont.parentNode||panel.parentNode).insertBefore(barra,cont||panel.nextSibling);}
    if(barra){var on=F.tipo&&F.tipo!=='todos';barra.classList.toggle('on',!!on);barra.querySelector('span').textContent=on?'Filtro: '+F.txt+' · '+vis+' de '+total+' líneas':'';}
  }
  function marcar(){var p=document.querySelector('.t24ctx[data-sec="sec-criticos"]');if(!p)return;var fl=p.__filtros||[];Array.prototype.forEach.call(p.querySelectorAll('.cx-num'),function(c,k){c.classList.toggle('on',!!F.tipo&&fl[k]===F.tipo&&F.tipo!=='todos');});}
  function enganchar(){
    var p=document.querySelector('.t24ctx[data-sec="sec-criticos"]');if(!p)return;
    var fl=p.__filtros||[];
    Array.prototype.forEach.call(p.querySelectorAll('.cx-num'),function(c,k){if(!fl[k]){c.classList.remove('t24f');return;}c.classList.add('t24f');if(c.__t24f)return;c.__t24f=true;c.setAttribute('role','button');c.tabIndex=0;
      c.addEventListener('click',function(){var tipo=(p.__filtros||[])[k];if(!tipo)return;F=(F.tipo===tipo||tipo==='todos')?{tipo:null,valor:null,txt:''}:{tipo:tipo,valor:null,txt:c.querySelector('.cx-lb').textContent};marcar();aplicar();var t=document.getElementById('contenedorCriticos');if(t&&F.tipo)t.scrollIntoView({behavior:'smooth',block:'start'});});});
    if(!p.__t24filas){p.__t24filas=true;p.addEventListener('click',function(e){var fila=e.target.closest('.cx-fila');if(!fila||e.target.closest('.cx-mas'))return;var sub=fila.querySelector('small'),tit=(fila.firstElementChild&&fila.firstElementChild.firstChild&&fila.firstElementChild.firstChild.textContent)||'';var m=sub&&sub.textContent.match(/^(\d{3,})/);
      var pag=fila.closest('.cx-pag'),pags=pag?Array.prototype.slice.call(pag.parentNode.children):[],k=pags.indexOf(pag),tb=p.querySelectorAll('.cx-tab')[k],tab=norm(tb&&tb.textContent);
      var ms=norm(tit).match(/EN (\d+) SEMANA/);
      if(/SEMANA/.test(tab)){var w=/ESTA SEMANA/.test(norm(tit))?0:(ms?Number(ms[1]):null);if(w===null)return;F={tipo:'cdsem',valor:w,txt:'bloqueo a CD '+tit.toLowerCase()};}
      else if(/NEGOCIO/.test(tab))F={tipo:'negocio',valor:norm(tit),txt:'negocio '+tit};
      else if(m)F={tipo:'codigo',valor:m[1],txt:'código '+m[1]+' · '+tit};else return;marcar();aplicar();var t=document.getElementById('contenedorCriticos');if(t)t.scrollIntoView({behavior:'smooth',block:'start'});});}
    marcar();
  }
  setInterval(function(){var s=document.getElementById('sec-criticos');if(s&&s.classList.contains('activa')){enganchar();if(F.tipo)aplicar();}},800);
})();

