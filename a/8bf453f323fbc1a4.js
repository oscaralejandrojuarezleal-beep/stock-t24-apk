
// El usuario ADMIN se muestra como OSCAR en pantalla, Excel, WhatsApp e impresión. Los datos y los permisos no cambian: siguen siendo ADMIN.
(function(){
  if(window.t24Oscar)return;
  var RE0=/(^|[^A-Za-z0-9_.@\/=-])(ADMIN|Admin)(?![A-Za-z0-9_@=]|\.[a-z])/g,SALTA={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1};
  function osc(s){return s==null?s:String(s).replace(RE0,function(m,a,b){return a+(b==="ADMIN"?"OSCAR":"Oscar");});}
  window.t24Oscar=osc;
  function hay(s){return s.indexOf("ADMIN")>=0||s.indexOf("Admin")>=0;}
  function nodo(n){var p=n.parentNode,v=n.nodeValue;if(!v||!hay(v)||p&&(SALTA[p.nodeName]||p.isContentEditable))return;var x=osc(v);if(x===v)return;if(p&&p.nodeName==="OPTION"&&!p.hasAttribute("value"))p.setAttribute("value",p.value);n.nodeValue=x;}
  function rama(e){if(e.nodeType===3)return nodo(e);if(e.nodeType!==1||SALTA[e.nodeName]||!hay(e.textContent))return;var w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),L=[],n;while(n=w.nextNode())L.push(n);L.forEach(nodo);}
  function iniciar(){rama(document.body);new MutationObserver(function(M){for(var i=0;i<M.length;i++){if(M[i].type==="characterData")nodo(M[i].target);else for(var j=0,A=M[i].addedNodes;j<A.length;j++)rama(A[j]);}}).observe(document.body,{childList:true,subtree:true,characterData:true});}
  if(document.body)iniciar();else document.addEventListener("DOMContentLoaded",iniciar);
  // Excel que se arma en el equipo
  function excel(){var X=window.XLSX;if(!X||X.__oscar||!X.writeFile)return;try{var o=X.writeFile;X.writeFile=function(w){try{Object.keys(w.Sheets).forEach(function(h){var s=w.Sheets[h];Object.keys(s).forEach(function(k){var c=s[k];if(k[0]!=="!"&&c&&typeof c.v==="string"&&hay(c.v)){c.v=osc(c.v);delete c.w;delete c.r;delete c.h;}});});}catch(e){}return o.apply(this,arguments);};X.__oscar=1;}catch(e){}}
  document.addEventListener("click",excel,true);window.t24OscarExcel=excel;
  // Mensajes de WhatsApp y para compartir
  var ab=window.open;window.open=function(u){try{if(typeof u==="string"&&/wa\.me|whatsapp\.com|^mailto:/.test(u))arguments[0]=u.replace(/([?&](?:text|body|subject)=)([^&]*)/g,function(m,a,b){return a+encodeURIComponent(osc(decodeURIComponent(b)));});}catch(e){}return ab.apply(window,arguments);};
  try{if(navigator.share){var sh=navigator.share.bind(navigator);navigator.share=function(d){if(d&&d.text){d=Object.assign({},d);d.text=osc(d.text);}return sh(d);};}}catch(e){}
})();

