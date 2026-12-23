
// stock-portal-empleados — funciones de Index (origen: Index). Sin cambios de lógica.
var GP_PORTAL_STOCK_CARGADO_=false;
// 23/12/2026: la pantalla del Portal sale de GitHub y los datos siguen en Stock. El pase va después del # para que no viaje a GitHub.
function GP_urlGithub_(url){const m=String(url||"").match(/[?&]sso=([^&#]+)/);return m?"https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/portal/#sso="+m[1]:url;}

function GP_cargarPortalStock_(forzar){if(!usuarioActivo){return;}if(GP_PORTAL_STOCK_CARGADO_&&!forzar){return;}const frame=document.getElementById("gpPortalFrameStock");const estado=document.getElementById("gpPortalEstadoStock");if(!frame){return;}if(estado){estado.className="alert alert-info py-2 small";estado.innerText="Conectando con Gestión de Personal...";}google.script.run.withSuccessHandler(function(res){if(!res||res.status!=="OK"||!res.url){if(estado){estado.className="alert alert-danger py-2 small";estado.innerText="No se pudo abrir el Portal.";}return;}GP_PORTAL_STOCK_CARGADO_=true;frame.src=GP_urlGithub_(res.url);if(estado){estado.className="alert alert-success py-2 small";estado.innerText="Portal conectado. Ingresá tu contraseña.";}}).withFailureHandler(function(err){GP_PORTAL_STOCK_CARGADO_=false;if(estado){estado.className="alert alert-danger py-2 small";estado.innerText=err&&err.message?err.message:String(err);}}).GP_obtenerUrlPortalApp(usuarioActivo);}

function GP_recargarPortalStock_(){GP_PORTAL_STOCK_CARGADO_=false;const frame=document.getElementById("gpPortalFrameStock");if(frame){frame.src="about:blank";}GP_cargarPortalStock_(true);}

