
// Se ejecuta al abrir la pantalla (después de definir las funciones de arriba).
// 29/11/2026: Portal de Empleados dentro de Stock. Menú al final, por ahora solo ADMIN.
(function GP_agregarMenuPortal_(){function esAdmin(){try{return !!(usuarioActivo&&String(usuarioActivo.rol||"").toUpperCase()==="ADMIN");}catch(e){return false;}}function poner(){if(document.getElementById("menuItemPortalEmpleados"))return true;const ref=document.getElementById("menuItemConfig");if(!ref||!ref.parentNode)return false;const li=document.createElement("li");li.id="menuItemPortalEmpleados";li.style.display="none";li.innerHTML='<button class="dropdown-item" type="button" onclick="cambiarSeccion(\'portal-empleados\')"> 👥 Portal de Empleados </button>';ref.parentNode.appendChild(li);return true;}function revisar(){if(!poner())return;const li=document.getElementById("menuItemPortalEmpleados");const ver=esAdmin();if(li&&(li.style.display==="none")===ver)li.style.display=ver?"":"none";}revisar();setInterval(revisar,2000);})();

(function GP_observarPortal_(){const sec=document.getElementById("sec-portal-empleados");if(!sec){return;}const observer=new MutationObserver(function(){if(sec.classList.contains("activa")){GP_cargarPortalStock_(false);}});observer.observe(sec,{attributes:true,attributeFilter:["class"]});})();

