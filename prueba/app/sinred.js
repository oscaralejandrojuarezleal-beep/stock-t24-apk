// TRABAJAR SIN CONEXIÓN
// El mismo botón de wifi que tiene la clásica: corta a mano la comunicación aunque haya señal. Se ve lo guardado en este equipo y los cambios esperan acá.
// Va antes que todo lo que pide datos: con el modo puesto, la app entera ve «sin conexión» y no sale ningún pedido.
const kSR='T24_NUEVA_SIN_CONEXION';let sinR=0;try{sinR=localStorage.getItem(kSR)==='SI'?1:0}catch(e){}
{const g=Object.getOwnPropertyDescriptor(Navigator.prototype,'onLine').get;Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>g.call(navigator)&&!sinR});
 const f0=window.fetch.bind(window);window.fetch=function(u,o){const d=String(u&&u.url||u);return sinR&&!/^(blob|data):/.test(d)?Promise.reject(new TypeError('Estás en modo sin conexión')):f0(u,o)}}
function ponSR(v,mudo){sinR=v?1:0;try{localStorage.setItem(kSR,v?'SI':'NO')}catch(e){}pinSR();
 if(!v){/* al volver, lo que había fallado se pide de nuevo, sin esperar */Object.values(EST0).forEach(e=>{if(e.er){e.er='';e.nf=0;e.et=0}});if(navigator.onLine){dispatchEvent(new Event('online'));if(USU){carga();fondo()}}if(USU&&$('#carga'))redib()}
 linea();if(mudo)return;
 v?avisa('Modo sin conexión','Ves lo que ya está guardado en este equipo.\n\nLayout, viajes, inventario, análisis y bultos rotos se pueden cargar igual: quedan acá y se mandan solos al volver a conectarte.\n\nLos mails, los reportes y lo demás necesitan conexión.'):avisar(navigator.onLine?'Conectado de nuevo':'Todavía no hay señal')}
function pinSR(){const b=$('#bRed');if(!b)return;b.setAttribute('aria-pressed',!!sinR);b.title=sinR?'Volver a conectarse':'Trabajar sin conexión';b.setAttribute('aria-label',b.title);$('#linea').classList.toggle('corte',!navigator.onLine)}
addEventListener('DOMContentLoaded',()=>{
 $('#bTema').insertAdjacentHTML('afterend','<button class="ham" id="bRed" type="button"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M2 8.500a15 15 0 0 1 20 0M5.500 12.300a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.500" r=".8" fill="currentColor"/><path class="ray" d="M4 3l16 18"/></svg></button>');
 $('#bRed').onclick=()=>{if(USU)ponSR(!sinR)};
 const l0=linea;linea=function(){l0();pinSR();const e=$('#linea');if(sinR&&e){const n=miQ().length;e.textContent=n?`Sin conexión · ${n} sin mandar`:'Sin conexión'}};
 const e0=entrada;entrada=function(m){if(sinR)ponSR(0,1);/* para entrar hace falta el servidor */return e0(m)};
 if(sinR&&!USU)ponSR(0,1);addEventListener('online',pinSR);addEventListener('offline',()=>linea());linea()});
document.head.insertAdjacentHTML('beforeend','<style>#bRed{padding-inline:12px}#bRed .ray{display:none}#bRed[aria-pressed=true]{background:#ffc107;border-color:#ffc107;color:#1a1400}#bRed[aria-pressed=true] .ray{display:block}#linea.corte{color:#ffb4aa!important}.top #linea.corte::before{background:#ff5a4d!important;box-shadow:0 0 10px #ff5a4d!important}</style>');
