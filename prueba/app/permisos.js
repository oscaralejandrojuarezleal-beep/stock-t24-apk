// QUIÉN ENTRA A LA APP NUEVA Y QUÉ VE. ADMIN ve todo. Los demás ven los mismos menús que tienen en la clásica (salen de su perfil, que se maneja en
// Configuraciones › Usuarios), en su depósito, y mandan solo lo que esos menús mandan. El servidor vuelve a controlar cada pedido con la sesión de cada uno.
const PRV_MENU={FRESCURA:'layout',BUSQUEDA_STOCK:'busqueda',INGRESOS_EGRESOS:'ingresos',MAPA_ESTIBAS:'mapa',ROTURAS:'roturas',HISTORICO_ROTURAS:'histrot',REPORTE_FRESCURA:'repfrescura',FRENTES_ESTIBA:'frentes'},
 // En la clásica los tienen todos los usuarios
 PRV_TODOS=['retiros','fretiros','criticos','circuito','revisiones'],
 PRV_FN={layout:'GUARDAR_POSICION ELIMINAR_POSICION MOVER_ESTIBA ROTULO',busqueda:'busquedaStockDescargarLayoutCompletoApp',ingresos:'VIAJE_GUARDAR VIAJE_BORRAR descargarIngresosEgresosExcelApp t24IncidenciaRegistrarApp dtReservarApp dtSoltarApp',mapa:'',
  roturas:'guardarRoturaOperativaUnica guardarRoturaIncidenteIPUnica ingRotIPEnviarParte rmEvidenciaGuardarApp',histrot:'rmGuardarBultosRotosMenu rmEvidenciaGuardarApp ingRotIPEnviarParte rmEnviarHistoricoRoturasMail',repfrescura:'descargarReporteFrescuraDepositoApp frescuraCsvFefoApp',
  frentes:'generarPdfFrentesEstiba enviarMailFrentesEstiba ROTULO',retiros:'retirosAccionApp',fretiros:'retirosEnviarSolicitudPublico',criticos:'critAccionGuardarApp critAccionBorrarApp',revisiones:'revAccionApp GUARDAR_POSICION ELIMINAR_POSICION',
  circuito:'ccPermDecidirApp ccDescargarExcelPeriodoApp ccReporteEnviarSeleccionApp ccGuardarProyeccionMasivaApp ccSubirCsvCircuitoApp ccActualizarSoloComparacionesApp'},
 // Botones de esos menús que en la clásica son de ADMIN
 PRV_NO={layout:['excel del momento'],mapa:['editar plano','cuánto entra a piso','cambiar cuánto entra'],repfrescura:['enviar por mail','actualizar el reporte','actualizar solo este depósito'],criticos:['enviar revisión'],
  ingresos:['histórico completo','aprobar eliminación','rechazar eliminación','traer solicitudes de otros','cerrar viajes viejos','cerrar precargas sin movimiento','marcar resuelto']};
let PRV=null;
const prvLibre=()=>!USU||esAdm(USU),prvSi=v=>prvLibre()||!PRV||PRV.v.has(v),puedeFN=n=>prvLibre()||!!PRV&&PRV.fn.has(n);
function prvArma(){if(PRV||prvLibre())return;const M=[...new Set((USU.menus||[]).map(m=>PRV_MENU[m]).filter(Boolean))];PRV={v:new Set([...M,...PRV_TODOS]),d:String(USU.deposito||'').toUpperCase()==='ESCOBAR 2'?1:0,visto:new Set};
 PRV.fn=new Set([...PRV.v].flatMap(v=>(PRV_FN[v]||'').split(' ')).concat('cambiarClavePropiaApp','medGuardarApp').filter(Boolean));PRV.ini=['layout','ingresos','busqueda','repfrescura','retiros'].find(v=>PRV.v.has(v));
 for(const k in MEN)if(!PRV.v.has(k))MEN[k].oc=1;for(const k in NEC)if(!PRV.v.has(k))delete NEC[k];if(NEC.ingresos)NEC.ingresos='';if('revisiones'in NEC)NEC.revisiones='';dep=PRV.d;
 // Revisiones: solo las que le mandaron, como «Mis revisiones» de la clásica
 MEN.revisiones.n='Mis revisiones';const f0=MEN.revisiones.f;MEN.revisiones.f=d=>{const r=f0(d);r.acc=r.acc.slice(-2);r.bl=r.bl.slice(0,1);return r};
 document.head.insertAdjacentHTML('beforeend','<style>#dep,#nov{display:none!important}</style>');document.documentElement.dataset.pm='1';
 const mira=()=>{const N=PRV_NO[vista]||[],t=b=>b.textContent.replace(/\s+/g,' ').trim().toLowerCase();document.querySelectorAll('#m button,dialog button,.ov button').forEach(b=>{const no=N.some(x=>t(b).startsWith(x))||b.dataset.ir&&!prvSi(b.dataset.ir);if(no&&!b.hidden){b.hidden=true;b.style.display='none'}})};
 new MutationObserver(()=>{cancelAnimationFrame(PRV.r);PRV.r=requestAnimationFrame(mira)}).observe(document.body,{childList:true,subtree:true});
 // Aviso de una revisión nueva, en cualquier menú
 const avisaR=()=>{const R=RV2[PRV.d],yo=R&&R.usuario,N=R?R.items.filter(r=>r.a===yo&&r.e>=0&&r.e<2&&!PRV.visto.has(r.id)):[];let b=$('#pmr');if(!N.length||vista==='revisiones'){if(b)b.remove();if(vista==='revisiones')N.forEach(r=>PRV.visto.add(r.id));return}if(b)return;
  b=document.createElement('div');b.id='pmr';b.setAttribute('role','status');b.innerHTML=`<p><b>${esH(TI(N[0].por))} te mandó una revisión</b><span>${N[0].c.length} ${N[0].c.length===1?'código':'códigos'}${N.length>1?` y ${N.length-1} más`:''}</span></p><button class="b x">Abrir</button><button class="b" aria-label="Más tarde">✕</button>`;const[x,z]=b.querySelectorAll('button');x.onclick=()=>{b.remove();ir('revisiones')};z.onclick=()=>{N.forEach(r=>PRV.visto.add(r.id));b.remove()};document.body.append(b)};
 document.head.insertAdjacentHTML('beforeend','<style>#pmr{position:fixed;z-index:60;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));margin:auto;max-width:520px;display:flex;gap:10px;align-items:center;padding:12px 14px;border:1px solid var(--m);border-radius:18px;background:var(--x0b1c17);color:var(--t);box-shadow:0 14px 40px #0009}#pmr p{flex:1;margin:0;display:grid;gap:2px}#pmr span{color:var(--s);font-size:13.5px}#pmr .b{min-height:44px}</style>');
 const busca=()=>{if(document.hidden||!navigator.onLine)return avisaR();Promise.resolve(rvTrae(PRV.d,1)).then(avisaR,()=>{})};PRV.avisa=avisaR;setTimeout(busca,2500);setInterval(busca,20000)}
const prvIr=ir;ir=function(v){if(!prvSi(v))return avisar('Ese menú no está en tu usuario');return prvIr(v)};
// Lo del otro depósito no se pide
const prvTr=trae;trae=function(f,d,z){if(!prvLibre()&&PRV&&FU[f]&&!FU[f][2]&&d!==PRV.d)return Promise.resolve();return prvTr(f,d,z)};
const prvPi=pinta;pinta=function(){if(USU)prvArma();if(PRV){dep=PRV.d;if(!prvSi(vista)){vista=PRV.ini;history.replaceState(null,'','#'+vista)}}const r=prvPi();if(PRV&&PRV.avisa)PRV.avisa();return r};
const prvNo=novedades;novedades=function(){if(PRV)return;return prvNo()};
if(USU)prvArma();
