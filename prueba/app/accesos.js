// ACCESOS DE ARRIBA: siempre los mismos y en el mismo orden (todos los menús), girando despacio.
// Lo mueve la placa de video con una sola animación: no corre nada por cuadro. Con el mouse encima se frena; rueda, arrastre o flechas lo llevan para los dos lados.
let giNA=null,giNM=0,giNV='',giNS='',giNT=0,giNU=0,giNW=0;const giNX=26,/* píxeles por segundo */giNQ=matchMedia('(prefers-reduced-motion:reduce)');
function navP(){const n=$('#nav'),L=GRP.flatMap(g=>Object.values(MEN).filter(m=>m.g===g&&!m.oc)),s=L.map(m=>m.id+m.n).join(),act=vista==='despachos'?'ingresos':semL().length>1&&semL().some(([k])=>k===vista)?semP():vista;semB();
 if(s!==giNS||!$('.nvt',n)){giNS=s;const h=c=>L.map(m=>`<button data-v="${m.id}" ${c?'tabindex="-1" aria-hidden="true"':''}>${m.n}</button>`).join('');n.innerHTML=`<button class="nvf" data-p="-1" aria-label="Accesos anteriores">‹</button><div class="nvw"><div class="nvt">${h(0)}${h(1)}</div></div><button class="nvf" data-p="1" aria-label="Accesos siguientes">›</button>`;
  const w=$('.nvw',n),t=$('.nvt',n);giNA=null;let x0=null,mo=0;
  $$('.nvt button',n).forEach(b=>{b.onclick=()=>{if(!mo)ir(b.dataset.v)};b.onfocus=()=>{if(!b.matches(':focus-visible'))return;giNF(1);w.scrollLeft=0;giNPone(b.offsetLeft-w.clientWidth/2+b.offsetWidth/2)}});
  $$('.nvf',n).forEach(b=>b.onclick=()=>giNAnda(+b.dataset.p*w.clientWidth*.7));
  n.onpointerenter=e=>{if(e.pointerType==='mouse')giNF(1)};n.addEventListener('pointermove',()=>{giNU=Date.now()},{passive:true});n.onpointerleave=e=>{if(e.pointerType==='mouse'&&x0==null)giNF(0)};n.addEventListener('focusout',()=>giNF(0));
  w.addEventListener('wheel',e=>{e.preventDefault();giNAnda(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,0)},{passive:false});
  w.onpointerdown=e=>{x0=e.clientX;mo=0;giNF(1)};w.onpointermove=e=>{if(x0==null)return;if(e.pointerType==='mouse'&&!e.buttons){/* se soltó fuera de la ventana */x0=null;mo=0;return}const d=x0-e.clientX;if(!mo&&Math.abs(d)<6)return;if(!mo){mo=1;try{w.setPointerCapture(e.pointerId)}catch(x){}}x0=e.clientX;giNAnda(d,0)};
  const fin=e=>{if(x0==null)return;x0=null;setTimeout(()=>mo=0,60);if(e.pointerType!=='mouse'||!n.matches(':hover'))giNF(0)};w.onpointerup=fin;w.onpointercancel=fin;w.ondragstart=()=>false}
 $$('.nvt button',n).forEach(b=>{const o=b.dataset.v===act;b.classList.toggle('on',o);o&&!b.hasAttribute('aria-hidden')?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
 giNMide();if(giNV!==act){giNV=act;const b=$('.nvt .on',n),w=$('.nvw',n);if(b)giNPone(b.offsetLeft-Math.min(90,w.clientWidth/3))}}
// La lista va dos veces seguidas: al terminar la primera empieza la segunda y no se nota el salto
function giNMide(){const t=$('.nvt');if(!t||!t.animate)return;const m=t.scrollWidth/2;if(!m||giNA&&Math.abs(m-giNM)<1)return;const p=giNA?giNPos():0;giNM=m;giNHace(t,p);if(giNQ.matches)giNA.pause()}
// Al retomar se arma de nuevo desde donde estaba, en vez de «reanudar»: en algunos equipos la placa de video deja quieta una animación pausada aunque figure andando
function giNHace(t,p){if(giNA)giNA.cancel();giNA=t.animate([{transform:'translateX(0)'},{transform:`translateX(${-giNM}px)`}],{duration:giNM/giNX*1000,iterations:Infinity});giNPone(p)}
function giNSigue(){const t=$('.nvt');if(!giNA||!t||!giNM||giNQ.matches)return;clearTimeout(giNW);giNHace(t,giNPos())}
const giND=()=>giNM/giNX*1000,giNPos=()=>giNA?(Number(giNA.currentTime||0)%giND())/1000*giNX:0;
function giNPone(p){if(giNA)giNA.currentTime=((p%giNM+giNM)%giNM)/giNX*1000}
function giNAnda(d,suave=1){if(!giNA)return;giNF(1);clearTimeout(giNT);const a=giNPos();if(!suave||giNQ.matches){giNPone(a+d)}else{const t0=performance.now(),f=t=>{const x=Math.min(1,(t-t0)/280);giNPone(a+d*(1-(1-x)**3));if(x<1)requestAnimationFrame(f)};requestAnimationFrame(f)}if(!giNQ.matches&&!(matchMedia('(hover:hover)').matches&&$('#nav').matches(':hover')))giNF(0)}
// Frena enseguida; al salir espera menos de un segundo antes de seguir
// Red de seguridad: si por lo que sea no llega el aviso de que el mouse salió, a los 4 segundos sin movimiento encima sigue solo
function giNG(){clearTimeout(giNW);if(giNQ.matches)return;giNW=setTimeout(()=>{if(!giNA||giNA.playState==='running')return;if(Date.now()-giNU<3900)return giNG();giNSigue()},1000)}
function giNF(si){if(!giNA)return;clearTimeout(giNT);if(si){giNU=Date.now();giNA.pause();giNG()}else if(!giNQ.matches)giNT=setTimeout(giNSigue,700)}
addEventListener('resize',()=>giNMide());if(document.fonts)document.fonts.ready.then(()=>{if($('.nvt'))giNMide()});
document.head.insertAdjacentHTML('beforeend','<style>#nav{display:flex;align-items:center;gap:4px;overflow:visible;padding:0;-webkit-mask:none;mask:none;min-width:0}.nvw{flex:1;min-width:0;overflow:hidden;touch-action:pan-y;cursor:grab;-webkit-mask:linear-gradient(90deg,transparent,#000 22px,#000 calc(100% - 22px),transparent);mask:linear-gradient(90deg,transparent,#000 22px,#000 calc(100% - 22px),transparent)}.nvt{display:flex;width:max-content;will-change:transform;user-select:none}.nvt button{flex:none}.nvt button:hover{color:var(--m)}.nvw:active{cursor:grabbing}#nav .nvf{flex:none;width:38px;padding:0;font-size:22px;border-radius:10px}#nav .nvf:hover{background:var(--x255_255_255_035)}@media(max-width:1560px){#nav{order:5;flex-basis:100%}}@media(min-width:901px) and (max-width:1560px){#dep{margin-left:auto}}@media print{#nav{display:none}}</style>');
