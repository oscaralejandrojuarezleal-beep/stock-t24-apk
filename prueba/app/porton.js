// Presentación al abrir la app nueva: el portón del muelle. Atrás ya está la app cargando; el semáforo pasa a verde cuando llegaron los datos y el portón sube.
// La primera vez espera a que se elija cómo entrar (nueva oscura, nueva clara o clásica); después entra solo con lo elegido y se puede cambiar ahí mismo o en Vista.
// Con el saludo de año nuevo pendiente, el portón queda cerrado hasta que termina. No agrega espera: sube a los 2,3 segundos si los datos están, y a los 3,6 como mucho. Un toque lo abre enseguida. No se repite dentro de los 10 minutos, salvo que la app se haya reiniciado por una versión nueva.
const ptListo=()=>{try{return !window.T24_REAL||!falta(vista).length&&!$('#carga')}catch(e){return true}},ptK='T24_PORTON',
 ptHola=()=>{const h=new Date().getHours();return h>=6&&h<13?'Buen día':h>=13&&h<20?'Buenas tardes':'Buenas noches'},
 ptDato=()=>{try{if(!ptListo())return'';const p=pltT(dep),k=capT(dep),c=new Set(crit().map(x=>x.c)).size;return[...(k?[[pct(p,k),'ocupación']]:[]),[F(p),'pallets'],[F(c),c===1?'SKU crítico':'SKU críticos']].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}catch(e){return''}};
let ptYa=0,ptSigue=null;
// Cómo entra cada uno en este equipo: 'nueva' o 'clasica'. Lo leen también la clásica (app-vistas-admin-ambar-aurora) y la página de carga (index.html de main).
const ptVis=v=>{try{if(v)localStorage.setItem('T24_VISTA',v);return localStorage.getItem('T24_VISTA')||''}catch(e){return v||'nueva'}},
 ptSal=()=>!!RE&&salVig()&&!salVisto(),ptElige=()=>!!RE&&!ptVis(),ptPend=()=>!navigator.webdriver||window.T24_PRUEBA_PORTON?ptSal()||ptElige():false;
function portonEntra(){if(ptYa)return;ptYa=1;try{if(!window.T24_PRUEBA_PORTON&&navigator.webdriver)return;if(!ptPend()&&!window.T24_REINICIO&&Date.now()-sessionStorage.getItem(ptK)<6e5)return}catch(e){}porton()}
function porton(){
 if($('.pto-pt:not(.ok)')||$('.pto-so'))return;const n=RE&&RE.nombre?RE.nombre():'Oscar',q=matchMedia('(prefers-reduced-motion:reduce)').matches,o=document.createElement('div'),f=new Date().toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:"long"}).replace(",","");
 let sal=ptPend()&&ptSal(),eli=ptElige();const act=()=>eli?'':ptVis()==='clasica'?'clasica':document.documentElement.dataset.tema==='claro'?'claro':'oscuro';
 try{sessionStorage.setItem(ptK,Date.now())}catch(e){}
 o.className='pto-pt pto-so';o.setAttribute('role','dialog');o.setAttribute('aria-label','Entrada a la app');o.tabIndex=-1;
 o.innerHTML=`<div class="pto-ph"><i class="pto-pn24" aria-hidden="true">T24</i><div class="pto-ptx"><p>${ptHola()}</p><h1>${esH(t24Oscar(TI(n)))}</h1><small>${DEP[dep]}, ${f}</small><div class="pto-pd" aria-live="polite"></div>${RE?'<div class="pto-op" hidden></div>':''}</div><div class="pto-pz"></div></div><div class="pto-ps" aria-hidden="true"><i></i><i></i></div><p class="pto-pe" role="status">Preparando el muelle</p>`;
 document.body.append(o);const so=document.body.style.overflow;document.body.style.overflow='hidden';
 let t0=Date.now(),ab=0,ok=0;
 const ops=()=>{const z=$('.pto-op',o);if(!z||sal)return;z.hidden=false;z.innerHTML=`<p>${eli?'¿Cómo querés entrar?':'Entrar con'}</p><div>${[['oscuro','Nueva oscura'],['claro','Nueva clara'],['clasica','Clásica']].map(([k,t])=>`<button data-pv="${k}" aria-pressed="${k===act()}">${t}</button>`).join('')}</div>${RE&&RE.salir?`<button class="pto-no" data-no>¿No sos ${esH(t24Oscar(TI(n)))}? Cambiar de usuario</button>`:''}`;const nb=$('[data-no]',z);if(nb)nb.onclick=e=>{e.stopPropagation();RE.salir()};$$('[data-pv]',z).forEach(b=>b.onclick=e=>{e.stopPropagation();va(b.dataset.pv)})},
 va=k=>{if(ab)return;if(k==='clasica'){ab=1;clearInterval(t);ptVis('clasica');$('.pto-pe',o).textContent='Abriendo la clásica';return aClas()}ptVis('nueva');eli=0;if(k!==document.documentElement.dataset.tema){temaA(k);redib()}abre()},
 listo=()=>{if(ok)return;ok=Date.now();o.classList.add('ok');$('.pto-pd',o).innerHTML=ptDato();$('.pto-pe',o).textContent=eli&&!sal?'Listo. Elegí cómo entrar':'Listo, adelante'},
 abre=()=>{if(ab||sal||eli)return;ab=1;clearInterval(t);document.removeEventListener('keydown',te);o.classList.remove('pto-so');o.classList.add('ok','ab');document.body.style.overflow=so;setTimeout(()=>o.remove(),q?250:1150)},
 te=e=>{if($('.sal')||e.target.closest&&e.target.closest('.pto-op'))return;if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();abre()}},
 tic=()=>{const m=Date.now()-t0;if(m>700&&ptListo())listo();if(sal||eli)return;if(ok&&m>2300&&Date.now()-ok>900||m>3600)abre()};let t=setInterval(tic,100);
 // Termina el saludo: si eligió ahí cómo seguir, entra; si lo omitió, elige acá
 ptSigue=v=>{ptSigue=null;sal=0;t0=Date.now();document.body.style.overflow='hidden';if(v)return va(v==='clasica'?v:document.documentElement.dataset.tema==='claro'?'claro':'oscuro');ops();if(ok&&eli)$('.pto-pe',o).textContent='Listo. Elegí cómo entrar'};
 if(!sal)ptSigue=null;ops();o.onclick=abre;document.addEventListener('keydown',te)}
