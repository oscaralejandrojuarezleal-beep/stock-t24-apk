// COPIAR Y PEGAR ESTIBAS
// Celular: se deja apretada una posición. Computadora: botón Copiar o clic derecho. Después se tocan una o más posiciones y se pega.
// Pegar SUMA stock (cada estiba pegada es una carga nueva, igual que hacerla a mano). Al pegar, cancelar, cambiar de depósito o de menú, el portapapeles se vacía.
let CLP=null,pgU=null,pgA=0;const CLV=10*60*1000,posK=(k,d=dep)=>POSI(d).find(p=>cPos(p)===k),
 cnt=l=>[l.plt?F(l.plt)+(l.plt===1?' pallet':' pallets'):'',l.su?F(l.su)+' sueltos':''].filter(Boolean).join(' + ')||F(l.b)+' bultos';
function menCop(p){
 if(!p.L.length)return avisar('Está vacía: no hay nada para copiar');
 const d=ventana(`${nav(p.n)} ${p.id}`,`<div class="pgl">${p.L.map((l,i)=>`<div><p><b>${esH(l.d)}</b><small>${l.c}${l.v?' · vence '+fI(l.v):''}${l.lote?' · lote '+esH(l.lote):''} · ${cnt(l)}</small></p>${p.L.length>1?`<button class="b s" data-cp="${i}">Copiar</button>`:''}</div>`).join('')}</div>${bots([[p.L.length>1?`Copiar las ${p.L.length} líneas`:'Copiar',()=>copiaE(p,p.L),'x'],['Cancelar',cierra]])}`);
 $$('[data-cp]',d).forEach(b=>b.onclick=()=>copiaE(p,[p.L[+b.dataset.cp]]))}
function copiaE(p,L){cierra();pgA=0;if(pgU)pgU();CLP={d:dep,k:cPos(p),id:p.id,n:p.n,L:L.map(l=>({c:l.c,d:l.d,v:l.v||'',lote:l.lote||'',plt:+l.plt||0,su:+l.su||0,b:l.b,rot:l.rot,bl:l.bl})),S:new Set,t:Date.now()};ancT=cPos(p);redib()}
function sueltaC(){if(!CLP)return;CLP=null;marcaC()}
// Pone las marcas sobre lo que ya está dibujado; no redibuja la lista
function marcaC(){
 const w=$('#wli');if(CLP&&(CLP.d!==dep||vista!=='layout'||Date.now()-CLP.t>CLV))CLP=null;
 if(w)w.classList.toggle('pgm',!!CLP);
 $$('#wli .pz,[data-ce]').forEach(e=>{const k=e.dataset.pk||e.dataset.ce,s=!!CLP&&CLP.S.has(k);e.classList.toggle('sel',s);e.classList.toggle('ori',!!CLP&&k===CLP.k);if(e.dataset.pk){if(CLP&&k!==CLP.k){e.tabIndex=0;e.setAttribute('role','checkbox');e.setAttribute('aria-checked',s)}else{e.removeAttribute('tabindex');e.removeAttribute('role');e.removeAttribute('aria-checked')}}});
 let b=$('#pgb');if(!CLP){if(b&&!b.dataset.un)b.remove();return}
 if(!b||b.dataset.un){if(b)b.remove();b=document.createElement('div');b.id='pgb';b.setAttribute('role','region');b.setAttribute('aria-label','Pegar lo copiado');b.innerHTML='<p aria-live="polite"><b></b><span></span></p><button class="b s" data-no>Cancelar</button><button class="b x" data-si>Pegar</button>';document.body.append(b);$('[data-no]',b).onclick=sueltaC;$('[data-si]',b).onclick=pegaC}
 const n=CLP.S.size;$('p b',b).textContent=n?`${n} ${n===1?'elegida':'elegidas'}`:'Tocá dónde pegar';$('p span',b).textContent=CLP.L.length>1?`${CLP.L.length} líneas de ${CLP.id}`:`${CLP.L[0].c} · ${cnt(CLP.L[0])}`;$('[data-si]',b).disabled=!n}
function eligeC(k){if(!CLP)return;if(k===CLP.k)return avisar('Es la que copiaste: elegí otra');CLP.t=Date.now();CLP.S.has(k)?CLP.S.delete(k):CLP.S.add(k);marcaC()}
function pegaC(){
 const C=CLP;if(!C||!C.S.size)return;const P=[...C.S].map(k=>posK(k)).filter(Boolean),una=C.L.length===1,l0=C.L[0],oc=P.filter(p=>p.L.length),cr=C.L.some(l=>critO(l.c,l.v,l.bl,false).bloqueado);
 const d=ventana('Pegar estiba',`<p><b>${una?esH(l0.d):C.L.length+' líneas de '+C.id}</b>${una?`<br><span style="color:var(--s)">${l0.c}${l0.v?' · vence '+fI(l0.v):' · sin vencimiento'}${l0.lote?' · lote '+esH(l0.lote):''}${l0.rot?'':' · falta rótulo'}</span>`:''}</p>${una?`<form class="cam" id="pgf" style="margin-top:14px"><label>Pallets en cada una<input name="p" data-calc inputmode="text" autocomplete="off" value="${l0.plt}"></label><label>Bultos sueltos en cada una<input name="s" data-calc inputmode="text" autocomplete="off" value="${l0.su}"></label></form>`:''}${cr?'<p class="aten" style="margin-top:12px">Por el vencimiento o porque ya estaba bloqueado, entra bloqueado.</p>':''}<div class="pgl">${P.map((p,i)=>`<div><p><b>${nav(p.n)} ${p.id}</b><small data-de="${i}"></small></p>${p.L.length?`<label><input type="checkbox" data-oc="${i}">Agregar igual</label>`:''}</div>`).join('')}</div><p class="gz" id="pgt" style="margin-top:14px"></p><p style="color:var(--s);font-size:13.5px">Suma stock nuevo. No lo saca de ${C.id}.</p>${bots([['Pegar',()=>va(),'x'],['Volver',cierra]])}`),f=$('#pgf',d),
  val=()=>{if(!una)return{L:C.L};const n=x=>resolverCampoCalculadoraFrescura_(f.elements[x].value,true),a=n('p'),b=n('s');return a.ok&&b.ok?{L:[{...l0,plt:+a.valor||0,su:+b.valor||0}]}:{mal:(a.ok?b:a).message}},
  van=()=>P.filter((p,i)=>!p.L.length||$(`[data-oc="${i}"]`,d).checked),bul=l=>una?l.plt*((PP[l.c]||{}).bpp||0)+l.su:l.b,
  pin=()=>{const v=val(),V=van(),b=$('.acs .x',d);P.forEach((p,i)=>{const T=[];if(p.L.length){const q=new Set(p.L.map(l=>l.c));T.push(`Ya tiene ${F(suma(p.L,fisP))} pallet${suma(p.L,fisP)===1?'':'s'} de ${q.size===1?p.L[0].c:q.size+' códigos'}`)}else T.push('Libre');if(!v.mal&&p.cap&&V.includes(p)){const t=suma(p.L,fisP)+suma(v.L,l=>fisP({...l,b:bul(l)}));if(t>p.cap)T.push(`quedaría con ${F(t)} y entran ${F(p.cap)}`)}const e=$(`[data-de="${i}"]`,d);e.textContent=T.join(' · ');e.style.color=T.length>1?'var(--na)':''});
   const pl=v.mal?0:suma(v.L,l=>l.plt)*V.length,su=v.mal?0:suma(v.L,bul)*V.length;$('#pgt',d).innerHTML=v.mal?esH(v.mal):`${F(pl)} <small>pallets · ${F(su)} bultos en ${V.length} ${V.length===1?'posición':'posiciones'}</small>`;b.disabled=!!v.mal||!V.length||!su;b.textContent=V.length?`Pegar en ${V.length}`:'Pegar'};
 if(f){f.oninput=pin;f.onsubmit=e=>{e.preventDefault();va()}}$$('[data-oc]',d).forEach(x=>x.onchange=pin);pin();
 function va(){const v=val(),V=van();if(v.mal||!V.length||!suma(v.L,bul)||CLP!==C)return;const O=[],U=[];
  // si mientras tanto alguien cargó algo en una que estaba libre, se avisa y no se pega encima
  const oc2=P.filter(p=>!p.L.length).filter(p=>{const q=posK(cPos(p));return q&&q.L.length});if(oc2.length){pegaC();return avisar(oc2.map(p=>p.id).join(', ')+': la ocuparon recién')}
  V.forEach(p=>v.L.forEach(l=>{const q=PP[l.c],z=FR(l.c),id=idNu();O.push({t:'GUARDAR_POSICION',deposito:DN0[dep],nave:p.n,pasillo:p.pa,posicion:p.id,modoLayout:'ALTA',idLineaLayout:id,codigo:l.c,descripcion:l.d,vencimiento:l.v,lote:l.lote,cantPorPallet:q?q.bpp:0,cantPallets:l.plt,bultos:l.su,rotulo:l.rot?'':'SI',permitirVencimientoLibre:!!(l.v&&z&&z.vida>0&&dqI(l.v)>z.vida),...critO(l.c,l.v,l.bl,false)});U.push([p,{id,c:l.c,v:l.v}])}));
  CLP=null;cierra();op(O,`Pegado en ${V.length} ${V.length===1?'posición':'posiciones'}`);marcaC();
  const b=document.createElement('div');b.id='pgb';b.dataset.un=1;b.innerHTML=`<p role="status"><b>Pegado en ${V.length} ${V.length===1?'posición':'posiciones'}</b><span>${esH(V.map(p=>p.id).join(', '))}</span></p><button class="b s">Deshacer</button>`;document.body.append(b);
  const t=setTimeout(()=>pgU&&pgU(),12000),de=dep;pgU=()=>{clearTimeout(t);pgU=null;b.remove()};$('button',b).onclick=()=>{pgU();if(dep!==de)return avisar('Volvé al depósito donde pegaste para deshacerlo');op(U.map(([p,l])=>opQui(p,l)),'Pegado deshecho')}}}
// Dejar apretado, clic derecho y toques
{let tm=0,x0=0,y0=0;const no=()=>{clearTimeout(tm);tm=0},car=e=>e.target.closest&&e.target.closest('#wli .pz'),
  abre=c=>{no();if(CLP||Date.now()-pgA<900||$('.dlg[open]'))return;pgA=Date.now();const p=posK(c.dataset.pk);if(!p)return;try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}menCop(p)};
 addEventListener('pointerdown',e=>{no();const c=car(e);if(!c||e.pointerType==='mouse'||e.target.closest('input'))return;x0=e.clientX;y0=e.clientY;tm=setTimeout(()=>abre(c),480)},true);
 addEventListener('pointermove',e=>{if(tm&&Math.hypot(e.clientX-x0,e.clientY-y0)>10)no()},true);['pointerup','pointercancel','scroll'].forEach(v=>addEventListener(v,no,{capture:true,passive:true}));
 addEventListener('contextmenu',e=>{const c=car(e);if(!c||e.target.closest('input'))return;e.preventDefault();if(CLP)return;abre(c)},true);
 addEventListener('click',e=>{if(pgA&&Date.now()-pgA<900&&car(e)){e.preventDefault();e.stopPropagation();return}if(!CLP)return;const c=car(e)||e.target.closest('[data-ce]');if(!c)return;if(e.target.closest('[data-w="abre"]'))return;e.preventDefault();e.stopPropagation();eligeC(c.dataset.pk||c.dataset.ce)},true);
 addEventListener('keydown',e=>{if(!CLP||$('.dlg[open]'))return;if(e.key==='Escape')return sueltaC();const c=(e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('#wli .pz')&&e.target;if(c){e.preventDefault();eligeC(c.dataset.pk)}});
 let pe=0;new MutationObserver(()=>{if(pe||!CLP&&!$('.pgm'))return;pe=1;queueMicrotask(()=>{pe=0;marcaC()})}).observe($('#m'),{childList:true,subtree:true});setInterval(()=>{if(CLP)marcaC()},20000)}
