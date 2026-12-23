
// 07/12/2026: naves
async function layoutAdminCrearNave_(){
 const req=layoutAdminBaseReq_();req.nave=String(document.getElementById("laNaveNueva").value||"").trim().toUpperCase();
 const txt=String(document.getElementById("laNavePasillos").value||"").toUpperCase();
 req.pasillos=txt.split(/[,;]+/).map(function(x){const m=x.trim().match(/^([A-Z0-9]+)\s*[=:]\s*(\d+)\s*(?:[X×*]\s*(\d+))?$/);return m?{pasillo:m[1],cantidad:Number(m[2]),aPiso:m[3]?Number(m[3]):0}:null;}).filter(Boolean);
 if(!req.nave)return alert("Escribí el nombre de la nave nueva.");
 if(!req.pasillos.length)return alert("Escribí los pasillos así: A=63, B=40");
 const total=req.pasillos.reduce(function(a,p){return a+p.cantidad;},0);
 if(!(await t24Confirmar("¿Crear la nave "+req.nave+" en "+req.deposito+" con "+req.pasillos.length+" pasillo(s) y "+total+" posiciones?")))return;
 layoutAdminEjecutar_("layoutAdminCrearNaveApp",req);
 setTimeout(function(){try{layoutAdminCargar_("deposito");}catch(e){}},4000);
}
async function layoutAdminNaveHabilitar_(hab){
 const req=layoutAdminBaseReq_();if(!req.nave)return alert("Elegí la nave arriba.");req.habilitada=hab;
 if(!(await t24Confirmar((hab?"¿Habilitar":"¿Deshabilitar")+" toda la nave "+req.nave+" de "+req.deposito+"?")))return;
 layoutAdminEjecutar_("layoutAdminNaveHabilitadaApp",req);
}

