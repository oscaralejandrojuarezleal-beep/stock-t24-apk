
// Se ejecuta al abrir la pantalla (después de definir las funciones de arriba).
(function(){const ahora=new Date();const anio=document.getElementById("movHistStockAnio");const mes=document.getElementById("movHistStockMes");if(anio){anio.value=ahora.getFullYear();}if(mes){mes.value=String(ahora.getMonth()+1);}})();

