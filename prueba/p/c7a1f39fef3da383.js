
// Se ejecuta al abrir la pantalla (en este punto de la carga).
let afLimiteFilasAnalisisFrescuraIndex=AF_FILAS_ANALISIS_INICIAL;

var T24_MENUS_SUPERVISOR_=["FRESCURA","REPORTE_FRESCURA","BUSQUEDA_STOCK","DESPACHO_INGRESO","INGRESOS_EGRESOS","ROTURAS","HISTORICO_ROTURAS","MAPA_ESTIBAS"],T24_MENUS_VERIFICADOR_=T24_MENUS_SUPERVISOR_.slice(),T24_MENUS_ADMINISTRATIVO_=["REPORTE_FRESCURA","BUSQUEDA_STOCK","DESPACHO_INGRESO","INGRESOS_EGRESOS","ROTURAS","HISTORICO_ROTURAS","MAPA_ESTIBAS"],T24_MENUS_ADMIN_DEPOSITO_=["CONTROL_OPERATIVO","LAYOUT_ADMIN","DASHBOARD","REPORTE_FRESCURA","BUSQUEDA_STOCK","HISTORICO_ROTURAS","CRITICOS","INGRESOS_EGRESOS","MAPA_ESTIBAS"];

var perfilesApp={ADMIN:{clave:"ADMIN",nombre:"ADMIN",rol:"ADMIN",deposito:"CAMPANA",depositoOriginal:"TODOS",puedeCambiarDeposito:true,menus:["DASHBOARD","FRESCURA","DESPACHO_INGRESO","INGRESOS_EGRESOS","MAPA_ESTIBAS","MOVIMIENTOS_PRODUCTO","ROTURAS","HISTORICO_ROTURAS","REPORTE_FRESCURA","RED_BULL","CRITICOS","KPIS","KXMIL","KPI_CONFIABILIDAD","INVENTARIOS","PENDIENTES","STOCK_MENU","DIFERENCIAS_INVENTARIO","ANALISIS_FRESCURA","FEFO","ENVIOS_REPORTES","FRENTES_ESTIBA","ACTUALIZAR_BASE","CIRCUITO_CAMIONES","CIRCUITO_CONCILIACION","CONFIG"]},PABLO:{clave:"PABLO",nombre:"PABLO",rol:"SUPERVISOR",deposito:"CAMPANA",depositoOriginal:"CAMPANA",puedeCambiarDeposito:false,menus:T24_MENUS_SUPERVISOR_.concat(["CONTROL_OPERATIVO"])},CAMILA_ESCOBAR:{clave:"CAMILA_ESCOBAR",nombre:"CAMILA",rol:"SUPERVISOR",deposito:"ESCOBAR 2",depositoOriginal:"ESCOBAR 2",puedeCambiarDeposito:false,menus:T24_MENUS_SUPERVISOR_.concat(["KPIS","FRENTES_ESTIBA","CONTROL_OPERATIVO","CIRCUITO_CAMIONES"])},LUCIO:{clave:"LUCIO",nombre:"LUCIO",rol:"SUPERVISOR",deposito:"ESCOBAR 2",depositoOriginal:"ESCOBAR 2",puedeCambiarDeposito:false,menus:T24_MENUS_SUPERVISOR_.concat(["KPIS","FRENTES_ESTIBA","CONTROL_OPERATIVO"])},CAMILA_CAMPANA:{clave:"CAMILA_CAMPANA",nombre:"CAMILA",rol:"ADMINISTRATIVO",deposito:"CAMPANA",depositoOriginal:"CAMPANA",puedeCambiarDeposito:false,menus:T24_MENUS_ADMINISTRATIVO_.concat(["CONTROL_OPERATIVO"])},JUAN:{clave:"JUAN",nombre:"JUAN",rol:"VERIFICADOR",deposito:"CAMPANA",depositoOriginal:"CAMPANA",puedeCambiarDeposito:false,menus:T24_MENUS_VERIFICADOR_},SERGIO:{clave:"SERGIO",nombre:"SERGIO",rol:"VERIFICADOR",deposito:"CAMPANA",depositoOriginal:"CAMPANA",puedeCambiarDeposito:false,menus:T24_MENUS_VERIFICADOR_.concat(["FRENTES_ESTIBA"])},JOEL:{clave:"JOEL",nombre:"JOEL",rol:"VERIFICADOR",deposito:"CAMPANA",depositoOriginal:"CAMPANA",puedeCambiarDeposito:false,menus:T24_MENUS_VERIFICADOR_.concat(["FRENTES_ESTIBA"])},FEDERICO:{clave:"FEDERICO",nombre:"FEDERICO",rol:"VERIFICADOR",deposito:"ESCOBAR 2",depositoOriginal:"ESCOBAR 2",puedeCambiarDeposito:false,menus:T24_MENUS_VERIFICADOR_},ANDRES:{clave:"ANDRES",nombre:"ANDRES",rol:"ADMIN_DEPOSITO",deposito:"CAMPANA",depositoOriginal:"CAMPANA",puedeCambiarDeposito:false,menus:T24_MENUS_ADMIN_DEPOSITO_.concat(["KPIS","TRAZABILIDAD"])},MARCELO:{clave:"MARCELO",nombre:"MARCELO",rol:"ADMIN_DEPOSITO",deposito:"ESCOBAR 2",depositoOriginal:"ESCOBAR 2",puedeCambiarDeposito:false,menus:T24_MENUS_ADMIN_DEPOSITO_.concat(["KPIS","TRAZABILIDAD"])}};

/* 08/12/2026: la app arranca cuando el almacén grande (IndexedDB) ya cargó a memoria lo guardado (milisegundos; máximo 4 s). */
(function(){function arrancar(){var a=window.t24Almacen&&window.t24Almacen.listo;if(a&&typeof a.then==="function")a.then(iniciarAplicacionT24_,iniciarAplicacionT24_);else iniciarAplicacionT24_();}if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",arrancar,{once:true});}else{arrancar();}})();

var T24_SECCION_CARGA_TOKEN_=0,
T24_GLOBAL_OBS_TIMER_=null,
T24_GLOBAL_OBS_EN_CURSO_=false,
T24_GLOBAL_OBS_ULTIMO_=null,
T24_GLOBAL_VIAJES_ABIERTOS_={},
T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_={},
T24_HIST_DIA_ACELERADOR_INSTALADO_=false,
T24_GLOBAL_AUD_ULTIMO_ENVIO_=0,
T24_GLOBAL_EXT_ULTIMO_=0,
T24_GLOBAL_OBS_PENDIENTE_=false,
T24_GLOBAL_OBS_PENDIENTE_FORZADA_=false,
T24_GLOBAL_OBS_WATCHDOG_=null,
T24_GLOBAL_OBS_TOKEN_=0,
T24_GLOBAL_HABILITADA_=false,
T24_GLOBAL_COORD_OK_=false,
T24_GLOBAL_BC_=null,
T24_GLOBAL_TAB_ID_="T24_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2),
T24_GLOBAL_LIDER_DEP_="",
T24_GLOBAL_LIDER_TTL_MS_=7000,
T24_GLOBAL_LIDER_TIMER_=null,
T24_GLOBAL_RESP_TS_={},
T24_GLOBAL_BC_BWC_META_={},
T24_GLOBAL_EVENTOS_INSTALADOS_=false;

(function(){const tipo=document.documentElement.getAttribute("data-t24-dispositivo")||"";if(tipo!=="CELULAR"&&tipo!=="TABLET")return;let y0=0;document.addEventListener("touchstart",function(e){if(e.touches&&e.touches.length)y0=e.touches[0].clientY;},{passive:true});document.addEventListener("touchmove",function(e){if(!e.touches||!e.touches.length)return;if(e.target&&e.target.closest&&e.target.closest("#menuDropdownOriginal .t24-mobile-menu-panel"))return;const y=e.touches[0].clientY;if(window.scrollY<=0&&y>y0)e.preventDefault();},{passive:false});})();

