
// app-sincronizacion-global-reposo — funciones de Index (origen: Index). Sin cambios de lógica.
function t24GlobalCoordEstado_(){const r=t24GlobalCoordEstadoV0_?t24GlobalCoordEstadoV0_():{};r.reposo=T24_GLOBAL_REPOSO_===true;r.ultimaActividadMs=Math.max(0,Date.now()-Number(T24_GLOBAL_ULTIMA_ACTIVIDAD_||Date.now()));r.reanudacionPendiente=T24_GLOBAL_REANUDACION_PENDIENTE_===true;return r;}

function t24AppEstaEnReposo_(){return T24_GLOBAL_REPOSO_===true;}

function t24ForzarReposoPrueba_(){T24_GLOBAL_ULTIMA_ACTIVIDAD_=Date.now()-(Number(T24_GLOBAL_INACTIVIDAD_MS_)||60000)-1000;t24GlobalEntrarReposo_();return window.t24GlobalCoordEstado_();}

function t24DespertarPrueba_(){t24GlobalSalirReposo_("PRUEBA_MANUAL",true);return window.t24GlobalCoordEstado_();}

