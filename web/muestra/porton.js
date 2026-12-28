// Presentación al abrir la app nueva: el portón del muelle. Atrás ya está la app cargando; el semáforo pasa a verde cuando llegaron los datos y el portón sube.
// No agrega espera: sube a los 2,3 segundos si los datos están, y a los 3,6 como mucho. Un toque lo abre enseguida. No se repite dentro de los 10 minutos, salvo que la app se haya reiniciado por una versión nueva.
const ptListo=()=>{try{return !window.T24_REAL||!falta(vista).length&&!$('#carga')}catch(e){return true}},ptK='T24_PORTON',
 ptHola=()=>{const h=new Date().getHours();return h>=6&&h<13?'Buen día':h>=13&&h<20?'Buenas tardes':'Buenas noches'},
 ptDato=()=>{try{if(!ptListo())return'';const p=pltT(dep),k=capT(dep),c=new Set(crit().map(x=>x.c)).size;return[...(k?[[pct(p,k),'ocupación']]:[]),[F(p),'pallets'],[F(c),c===1?'SKU crítico':'SKU críticos']].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}catch(e){return''}};
let ptYa=0;
function portonEntra(){if(ptYa)return;ptYa=1;try{if(!window.T24_REINICIO&&(navigator.webdriver||Date.now()-sessionStorage.getItem(ptK)<6e5))return}catch(e){}porton()}
function porton(){
 if($('.pto-pt'))return;const n=RE&&RE.nombre?RE.nombre():'Oscar',q=matchMedia('(prefers-reduced-motion:reduce)').matches,o=document.createElement('div'),f=new Date().toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:"long"}).replace(",","");
 try{sessionStorage.setItem(ptK,Date.now())}catch(e){}
 o.className='pto-pt';o.setAttribute('role','button');o.setAttribute('aria-label','Entrar a la app');o.tabIndex=0;
 o.innerHTML=`<div class="pto-ph"><i class="pto-pn24" aria-hidden="true">T24</i><div class="pto-ptx"><p>${ptHola()}</p><h1>${esH(t24Oscar(TI(n)))}</h1><small>${DEP[dep]}, ${f}</small><div class="pto-pd" aria-live="polite"></div></div><div class="pto-pz"></div></div><div class="pto-ps" aria-hidden="true"><i></i><i></i></div><p class="pto-pe" role="status">Preparando el muelle</p>`;
 document.body.append(o);const so=document.body.style.overflow;document.body.style.overflow='hidden';
 const t0=Date.now();let ab=0,ok=0;
 const listo=()=>{if(ok)return;ok=Date.now();o.classList.add('ok');$('.pto-pd',o).innerHTML=ptDato();$('.pto-pe',o).textContent='Listo, adelante'},
 abre=()=>{if(ab)return;ab=1;clearInterval(t);document.removeEventListener('keydown',te);o.classList.add('ab');document.body.style.overflow=so;setTimeout(()=>o.remove(),q?250:1150)},
 te=e=>{if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();abre()}},
 t=setInterval(()=>{const m=Date.now()-t0;if(m>700&&ptListo())listo();if(ok&&m>2300&&Date.now()-ok>900||m>3600)abre()},100);
 o.onclick=abre;document.addEventListener('keydown',te)}
