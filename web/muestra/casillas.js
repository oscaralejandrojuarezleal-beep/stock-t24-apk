// CASILLAS: pasar de una a otra con Enter, Tab o el mouse sin que la pantalla se redibuje abajo de la mano.
// Al cambiar una cantidad la pantalla se vuelve a dibujar; acá se espera a que termine el toque y el cursor queda en la casilla que se eligió.
const CASB='#dil,#vit,#vel',CASI='input:not([type=checkbox]):not([type=file]):not([type=radio]):not([readonly]):not(:disabled)';
let casD=0,casQ=null;
addEventListener('pointerdown',()=>casD=1,true);['pointerup','pointercancel','dragend'].forEach(t=>addEventListener(t,()=>{casD=0;if(casQ){const f=casQ;casQ=null;setTimeout(f,40)}},true));
// El camino hasta una casilla: producto, posición y dato. Sirve para volver a encontrarla después de redibujar
const casK=a=>{const A=e=>[...e.attributes].filter(x=>/^data-(a|b|k|l|p|q|v|z|pq)$/.test(x.name)).map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join(''),L=[];if(!A(a))return'';L.push(a.tagName+A(a));for(let e=a.parentElement;e&&!e.matches(CASB);e=e.parentElement)if(e.dataset.i!=null)L.unshift(`[data-i="${CSS.escape(e.dataset.i)}"]`);else if(e.dataset.j!=null)L.unshift(`[data-j="${CSS.escape(e.dataset.j)}"]`);return L.join(' ')};
let casT=0;
function casR(q,pin){const box=q.closest(CASB);if(!box)return pin();clearTimeout(casT);const go=()=>{if(!box.isConnected)return;if(casD){casQ=go;return}
  const a=document.activeElement,en=a&&a!==box&&box.contains(a);
  // si ya está escribiendo en la otra casilla, o tiene una lista abierta, se redibuja recién cuando la deja
  if(en&&(a.tagName==='SELECT'||a.matches(CASI)&&a.value!==a.defaultValue)){a.addEventListener('blur',()=>casT=setTimeout(go,0),{once:true});return}
  const k=en?casK(a):'',y=en?a.getBoundingClientRect().top:0;pin();if(!k)return;const n=box.querySelector(k);if(!n)return;n.focus({preventScroll:true});if(n.select)n.select();const dy=n.getBoundingClientRect().top-y,s=n.closest('dialog');if(Math.abs(dy)>1)(s||window).scrollBy(0,dy)};
 casT=setTimeout(go,0)}
addEventListener('focusin',e=>{const i=e.target;if(i.matches&&i.matches(CASI)&&i.closest(CASB)&&/^(numeric|decimal)$/.test(i.inputMode))setTimeout(()=>{if(document.activeElement===i&&i.value===i.defaultValue)i.select()},0)});
addEventListener('keydown',e=>{const i=e.target;if(e.key!=='Enter'||e.defaultPrevented||e.isComposing||!i.matches||!i.matches(CASI))return;const b=i.closest(CASB);if(!b)return;e.preventDefault();
 // en la rueda, con el código completo, Enter pasa al que sigue
 if(b.id==='dil'&&ruEnt())return;
 const T=$$(CASI,b).filter(x=>x.offsetWidth),n=T[T.indexOf(i)+1];if(n)return n.focus();
 // si todavía falta y hay otro mes o nave cerrado más abajo, lo abre y sigue ahí
 if(b.id==='dil'){const ar=i.closest('.dit'),x=diS().it[+ar.dataset.i],g=ruT(x).ok?0:[...$$('.dgr [data-g]',ar)].slice([...$$('.dgr',ar)].indexOf(i.closest('.dgr'))+1).find(q=>q.getAttribute('aria-expanded')==='false');if(g){const n=+g.dataset.g,k=ar.dataset.i;i.blur();setTimeout(()=>{const q=$(`#dil [data-i="${k}"] [data-g="${n}"]`);if(!q)return;if(q.getAttribute('aria-expanded')==='false')q.click();const s=$(`#dil [data-i="${k}"] [data-g="${n}"]`),c=s&&$('input[data-a]',s.closest('.dgr'));if(c){c.focus({preventScroll:true});c.scrollIntoView({block:'center',behavior:'smooth'})}},60);return}}
 if(b.id==='dil'&&ruEnt(1))return;const s=b.id==='vit'&&$('#vrg [data-d="1"]');i.blur();if(s)setTimeout(()=>{s.click();const p=$(CASI,b);if(p)p.focus({preventScroll:true})},60)});
