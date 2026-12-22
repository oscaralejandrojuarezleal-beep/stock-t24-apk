
// Se ejecuta al abrir la pantalla (en este punto de la carga).
document.addEventListener("DOMContentLoaded",function(){const modalAjuste=document.getElementById("modalAjusteFrescura");if(!modalAjuste)return;modalAjuste.addEventListener("show.bs.modal",function(){const navLayout=document.getElementById("layoutNavFlotante");if(navLayout){navLayout.style.display="none";}});});

