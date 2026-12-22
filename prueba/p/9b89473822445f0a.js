
// 07/12/2026: "Preparar pedido": menú chico con Imprimir y Enviar por WhatsApp (imagen del pedido).
// "Enviar a" queda oculto hasta que exista el menú de operarios.
var RET_PEDIDO_ENVIAR_A_VISIBLE_ = false;
var RET_PEDIDO_IMG_ = null;

function retirosPedidoHtml_(s){
 const vivas=(s.lineas||[]).filter(function(l){return l.estado!=="ANULADO";});
 const tot=vivas.reduce(function(a,l){return a+(Number(l.cantidad)||0);},0);
 return '<div style="font-family:Arial,sans-serif;color:#111;background:#fff;padding:18px;width:720px">'+
  '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0b5438;padding-bottom:8px;margin-bottom:10px">'+
  '<div><div style="font-size:12px;color:#0b5438;font-weight:bold;letter-spacing:1px">T24 LOGÍSTICA · PEDIDO DE RETIRO</div>'+
  '<div style="font-size:22px;font-weight:800;margin-top:2px">'+retEsc_(s.solicitante||"Sin nombre")+'</div>'+
  '<div style="font-size:13px;color:#444">'+retEsc_(RET_ESTADO_.dep||"")+(s.cuenta?" · Cuenta "+retEsc_(s.cuenta):"")+(s.ceco?" · Ceco "+retEsc_(s.ceco):"")+'</div></div>'+
  '<div style="text-align:right;font-size:13px"><div>Retira: <b>'+retEsc_(s.fechaRetiro||"-")+'</b></div><div>Pedido: '+retEsc_(s.marca||"-")+'</div><div style="color:#666">ID '+retEsc_(s.id||"")+'</div></div></div>'+
  '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="background:#0b5438;color:#fff"><th style="padding:6px;text-align:left">SAP</th><th style="padding:6px;text-align:left">Descripción</th><th style="padding:6px;text-align:right">Bultos</th><th style="padding:6px;width:70px">✔</th></tr>'+
  vivas.map(function(l){return '<tr><td style="padding:6px;border:1px solid #cfd8d3;font-weight:bold">'+retEsc_(l.sap||l.skuTexto||"-")+'</td><td style="padding:6px;border:1px solid #cfd8d3">'+retEsc_(l.descripcion||"")+'</td><td style="padding:6px;border:1px solid #cfd8d3;text-align:right;font-weight:bold;font-size:16px">'+retEsc_(l.cantidad)+'</td><td style="border:1px solid #cfd8d3"></td></tr>';}).join("")+
  '<tr><td colspan="2" style="padding:6px;text-align:right;font-weight:bold">Total</td><td style="padding:6px;text-align:right;font-weight:800;font-size:16px">'+tot+'</td><td></td></tr></table>'+
  (s.observaciones?'<div style="margin-top:8px;font-size:12px;color:#444">Obs.: '+retEsc_(s.observaciones)+'</div>':"")+
  '<div style="display:flex;gap:30px;margin-top:28px;font-size:12px;color:#444"><div style="flex:1;border-top:1px solid #999;padding-top:4px">Preparó</div><div style="flex:1;border-top:1px solid #999;padding-top:4px">Controló</div><div style="flex:1;border-top:1px solid #999;padding-top:4px">Retiró</div></div></div>';
}

function retirosPrepararPedido_(id){
 const s=retirosBuscarSol_(id);if(!s){alert("No encontré el pedido. Tocá Actualizar.");return;}
 RET_PEDIDO_IMG_=null;
 let m=document.getElementById("retPedidoModal");
 if(!m){m=document.createElement("div");m.id="retPedidoModal";m.className="modal fade";m.tabIndex=-1;m.innerHTML='<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header py-2"><h6 class="modal-title fw-bold">🧾 Preparar pedido</h6><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body"><div class="small text-muted mb-2" data-rp="quien"></div><div class="d-grid gap-2"><button type="button" class="btn btn-outline-dark fw-bold" data-rp="imp">🖨️ Imprimir</button><button type="button" class="btn btn-success fw-bold" data-rp="wa">🟢 Enviar por WhatsApp</button><button type="button" class="btn btn-outline-primary fw-bold d-none" data-rp="env">📤 Enviar a…</button></div><div class="small mt-2" data-rp="estado"></div></div></div></div>';document.body.appendChild(m);}
 const q=function(k){return m.querySelector("[data-rp='"+k+"']");};
 q("quien").textContent=(s.solicitante||"")+" · Retira "+(s.fechaRetiro||"-");
 q("estado").textContent="";
 q("env").classList.toggle("d-none",!RET_PEDIDO_ENVIAR_A_VISIBLE_);
 const wa=q("wa");wa.textContent="🟢 Enviar por WhatsApp";wa.disabled=false;
 q("imp").onclick=function(){retirosPedidoImprimir_(s);};
 wa.onclick=function(){retirosPedidoWhatsapp_(s,wa,q("estado"));};
 try{bootstrap.Modal.getOrCreateInstance(m).show();}catch(e){m.style.display="block";}
}

function retirosPedidoImprimir_(s){
 const w=window.open("","_blank");
 if(!w){alert("El navegador bloqueó la ventana de impresión. Permití las ventanas emergentes.");return;}
 w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Pedido '+retEsc_(s.solicitante||"")+'</title><style>@page{margin:12mm}body{margin:0}</style></head><body>'+retirosPedidoHtml_(s)+'</body></html>');
 w.document.close();
 setTimeout(function(){try{w.focus();w.print();}catch(e){}},400);
}

function retirosPedidoCargarH2C_(){
 if(window.html2canvas)return Promise.resolve();
 return new Promise(function(ok,mal){const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";sc.onload=ok;sc.onerror=function(){mal(new Error("No se pudo cargar el generador de imagen."));};document.head.appendChild(sc);});
}

async function retirosPedidoWhatsapp_(s,boton,estado){
 const esMovil=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"");
 // Segundo toque: compartir la imagen ya preparada (el celular exige que salga de un toque).
 if(RET_PEDIDO_IMG_&&RET_PEDIDO_IMG_.id===s.id){
  const f=RET_PEDIDO_IMG_.file;
  if(esMovil&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[f]}))){
   try{await navigator.share({files:[f],title:"Pedido "+(s.solicitante||""),text:"Pedido de retiro · "+(s.solicitante||"")+" · Retira "+(s.fechaRetiro||"")});estado.textContent="✅ Listo.";}catch(e){if(!e||e.name!=="AbortError")estado.textContent="No se pudo compartir: "+(e&&e.message||e);}
   return;
  }
  const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();
  window.open("https://web.whatsapp.com/","_blank");
  estado.textContent="✅ Imagen descargada. Adjuntala en el chat de WhatsApp.";
  return;
 }
 boton.disabled=true;boton.textContent="⏳ Preparando imagen...";
 try{
  await retirosPedidoCargarH2C_();
  const caja=document.createElement("div");caja.style.cssText="position:fixed;left:-10000px;top:0;background:#fff";caja.innerHTML=retirosPedidoHtml_(s);document.body.appendChild(caja);
  const canvas=await html2canvas(caja.firstChild,{backgroundColor:"#ffffff",scale:2});caja.remove();
  const blob=await new Promise(function(ok){canvas.toBlob(ok,"image/png");});
  const nombre="Pedido_"+String(s.solicitante||"retiro").replace(/[^\w]+/g,"_").slice(0,40)+".png";
  RET_PEDIDO_IMG_={id:s.id,file:new File([blob],nombre,{type:"image/png"})};
  boton.disabled=false;boton.textContent="✅ Compartir imagen por WhatsApp";
  estado.textContent="Imagen lista. Tocá el botón otra vez para enviarla.";
 }catch(e){boton.disabled=false;boton.textContent="🟢 Enviar por WhatsApp";estado.textContent="No se pudo generar la imagen: "+(e&&e.message||e);}
}

