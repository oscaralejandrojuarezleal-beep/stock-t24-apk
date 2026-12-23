
// LECTOR DE QR PROPIO: abre la cámara dentro de la app y lee solo, sin depender de que la cámara del equipo sepa leer QR.
// El mismo archivo en la clásica (lector-qr.html) y en la app nueva (lector.js).
// T24LectorQR({valido:texto=>bool, noEs:'mensaje'}) → Promise con el texto leído, o null si se cerró.
(function(){
  if(window.T24LectorQR)return;
  var LIB='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',bajando=null,det;
  function lib(){if(window.jsQR)return Promise.resolve();return bajando||(bajando=new Promise(function(ok,mal){var s=document.createElement('script');s.src=LIB;s.onload=function(){ok();};s.onerror=function(){bajando=null;mal(new Error('No hay señal para bajar el lector.'));};document.head.appendChild(s);}));}
  // Si el navegador trae lector se usa ese; si no, o si no encuentra nada, el de la app.
  function detector(){if(det!==undefined)return Promise.resolve(det);if(!('BarcodeDetector' in window))return Promise.resolve(det=null);return BarcodeDetector.getSupportedFormats().then(function(f){return det=f.indexOf('qr_code')>=0?new BarcodeDetector({formats:['qr_code']}):null;}).catch(function(){return det=null;});}
  var lienzo=document.createElement('canvas'),tinta=null;
  function conApp(src,sx,sy,sw,sh,max){if(!window.jsQR||!sw||!sh)return null;var k=Math.min(1,max/Math.max(sw,sh));lienzo.width=Math.round(sw*k);lienzo.height=Math.round(sh*k);tinta=tinta||lienzo.getContext('2d',{willReadFrequently:true});tinta.drawImage(src,sx,sy,sw,sh,0,0,lienzo.width,lienzo.height);var r=window.jsQR(tinta.getImageData(0,0,lienzo.width,lienzo.height).data,lienzo.width,lienzo.height);return r&&r.data||null;}
  async function deFoto(f){var b=await createImageBitmap(f),d=await detector();if(d)try{var r=await d.detect(b);if(r[0])return r[0].rawValue;}catch(e){}await lib();return conApp(b,0,0,b.width,b.height,1400)||conApp(b,0,0,b.width,b.height,700);}
  window.T24LectorQR=function(op){op=op||{};return new Promise(function(listo){
    var flujo=null,vivo=true,ult=0,vuelta=0,D=document.createElement('dialog');D.className='t24lq';D.setAttribute('aria-label','Lector de QR');
    D.innerHTML='<style>.t24lq{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#04100c;color:#fff;overflow:hidden;font:600 16px system-ui,sans-serif}.t24lq::backdrop{background:#04100c}.t24lq video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.t24lq .m{position:absolute;left:50%;top:44%;width:min(68vw,46vh);aspect-ratio:1;transform:translate(-50%,-50%);border:4px solid #31d7b1;border-radius:22px;box-shadow:0 0 0 200vmax rgba(0,0,0,.45)}.t24lq .t{position:absolute;left:16px;right:16px;top:calc(18px + env(safe-area-inset-top));text-align:center;font-size:18px;text-shadow:0 1px 6px #000}.t24lq .p{position:absolute;left:12px;right:12px;bottom:calc(20px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.t24lq button{min-height:52px;padding:0 20px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(4,16,12,.82);color:#fff;font:700 16px system-ui,sans-serif}.t24lq button.x{background:#31d7b1;color:#04100c;border:0}.t24lq [hidden]{display:none}.t24lq.sin .m{display:none}.t24lq.sin .t{top:34%}</style><video playsinline muted autoplay></video><div class="m"></div><p class="t" role="status">Abriendo la cámara…</p><div class="p"><button type="button" class="l" hidden>Prender luz</button><button type="button" class="f">Sacar foto</button><button type="button" class="c">Cerrar</button></div><input type="file" accept="image/*" capture="environment" hidden>';
    document.body.appendChild(D);if(D.showModal)D.showModal();else D.setAttribute('open','');
    var q=function(s){return D.querySelector(s);},v=q('video'),cartel=q('.t'),foto=q('input'),luz=q('.l'),prende=false;
    function dice(t){if(cartel.textContent!==t)cartel.textContent=t;}
    function fin(t){if(!vivo)return;vivo=false;if(flujo)flujo.getTracks().forEach(function(x){x.stop();});document.removeEventListener('visibilitychange',tapa);try{D.close();}catch(e){}D.remove();listo(t);}
    function llego(t){if(!vivo||!t)return false;if(op.valido&&!op.valido(t)){dice(op.noEs||'Ese QR no es de la app.');return false;}try{if(navigator.vibrate)navigator.vibrate(80);}catch(e){}fin(t);return true;}
    function tapa(){if(document.hidden&&flujo)fin(null);}
    document.addEventListener('visibilitychange',tapa);
    D.addEventListener('cancel',function(e){e.preventDefault();fin(null);});q('.c').onclick=function(){fin(null);};
    q('.f').onclick=function(){foto.click();};
    foto.onchange=function(){var f=foto.files&&foto.files[0];foto.value='';if(!f)return;dice('Leyendo la foto…');deFoto(f).then(function(t){if(!t)dice('No se encontró el QR en la foto. Probá más cerca y con luz.');else llego(t);}).catch(function(e){dice(e&&e.message||'No se pudo leer la foto.');});};
    function sinCamara(e){D.classList.add('sin');q('.f').classList.add('x');var n=e&&e.name;dice(n==='NotAllowedError'||n==='SecurityError'?'La cámara no tiene permiso en esta app. Sacale una foto al cartel y la app lo lee.':n==='NotFoundError'?'Este equipo no tiene cámara. Elegí una foto del cartel.':'No se pudo abrir la cámara. Sacale una foto al cartel y la app lo lee.');}
    async function mira(){if(!vivo)return;var a=Date.now();if(a-ult>130&&v.readyState>=2&&v.videoWidth){ult=a;vuelta++;var t=null,W=v.videoWidth,H=v.videoHeight;
        if(det)try{var r=await det.detect(v);t=r[0]&&r[0].rawValue;}catch(e){det=null;}
        if(!t&&(!det||vuelta%4===0))t=vuelta%3?conApp(v,(W-Math.min(W,H)*.8)/2,(H-Math.min(W,H)*.8)/2,Math.min(W,H)*.8,Math.min(W,H)*.8,560):conApp(v,0,0,W,H,900);
        if(t&&llego(t))return;}
      if(vivo)requestAnimationFrame(mira);}
    (async function(){try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('sin cámara');var pide=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});await detector();var baja=lib().catch(function(e){if(!det)throw e;});baja.catch(function(){});
        var s=await pide;if(!vivo){s.getTracks().forEach(function(x){x.stop();});return;}flujo=s;v.srcObject=s;try{await v.play();}catch(e){}
        var p=s.getVideoTracks()[0],c=p.getCapabilities?p.getCapabilities():{};if(c.focusMode&&c.focusMode.indexOf('continuous')>=0)p.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(function(){});
        if(c.torch){luz.hidden=false;luz.onclick=function(){prende=!prende;p.applyConstraints({advanced:[{torch:prende}]}).then(function(){luz.textContent=prende?'Apagar luz':'Prender luz';}).catch(function(){luz.hidden=true;});};}
        try{await baja;}catch(e){dice(e.message);return;}dice('Apuntá al QR del cartel');mira();}catch(e){if(vivo)sinCamara(e);}})();
  });};
})();

