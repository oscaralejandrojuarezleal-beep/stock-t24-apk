
(function(){
  function oscura(){return document.documentElement.getAttribute('data-t24-tema')==='oscura';}
  function rgb(s){var m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
  function lum(c){function f(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);}
  function sat(c){var mx=Math.max(c.r,c.g,c.b),mn=Math.min(c.r,c.g,c.b);return mx?(mx-mn)/mx:0;}
  function claro(c){var k=.55;return 'rgb('+Math.round(c.r+(255-c.r)*k)+','+Math.round(c.g+(255-c.g)*k)+','+Math.round(c.b+(255-c.b)*k)+')';}
  function recolorear(pg){
    pg.style.background='#08111e';pg.style.color='#e8f0f8';
    var todos=[pg].concat(Array.prototype.slice.call(pg.querySelectorAll('*')));
    todos.forEach(function(el){if(el.tagName==='IMG')return;var st=el.style;
      var bg=rgb(st.backgroundColor);if(bg&&bg.a>.3&&lum(bg)>.7)st.backgroundColor=sat(bg)>.12?'rgba('+bg.r+','+bg.g+','+bg.b+',.16)':(el===pg?'#08111e':'#132538');
      if(st.background&&/linear-gradient/.test(st.background)&&/(255, 255, 255|#fff)/i.test(st.background))st.background='#132538';
      var c=rgb(st.color);if(c&&lum(c)<.35)st.color=sat(c)>.25?claro(c):'#dbe7f3';
      ['borderColor','borderTopColor','borderBottomColor','borderLeftColor','borderRightColor'].forEach(function(k){var b=rgb(st[k]);if(b&&lum(b)>.6)st[k]='#2a3d52';});
      if(el.tagName==='TH'||el.tagName==='TD'){var cs=getComputedStyle(el);var tb=rgb(cs.backgroundColor);if(tb&&tb.a>.3&&lum(tb)>.7)st.backgroundColor=el.tagName==='TH'?'#16283b':'transparent';var tc=rgb(cs.color);if(tc&&lum(tc)<.35)st.color='#dbe7f3';}
    });
    // imágenes de gráficos: fondo oscuro detrás (los gráficos ya están dibujados con letras claras en la vista oscura)
    Array.prototype.forEach.call(pg.querySelectorAll('img'),function(im){im.style.background='#101d2e';im.style.borderRadius='10px';});
  }
  function envolverH2C(){
    var h=window.html2canvas;if(typeof h!=='function'||h.__t24osc)return;
    var w=function(el,opt){try{if(oscura()&&el&&el.style&&el.style.width==='794px'&&el.style.height==='1123px'){recolorear(el);opt=Object.assign({},opt||{},{backgroundColor:'#08111e'});}}catch(e){console.warn('PDF oscuro:',e);}return h.call(this,el,opt);};
    w.__t24osc=true;window.html2canvas=w;
  }
  function envolverAsegurar(){
    var f0=window.kpisAsegurarHtml2Canvas_;if(typeof f0!=='function'||f0.__t24osc)return;
    var w=function(){var r=f0.apply(this,arguments);return Promise.resolve(r).then(function(x){envolverH2C();return x;});};w.__t24osc=true;window.kpisAsegurarHtml2Canvas_=w;
  }
  envolverH2C();envolverAsegurar();setTimeout(envolverAsegurar,1500);setTimeout(envolverAsegurar,5000);setInterval(envolverH2C,5000);
})();

