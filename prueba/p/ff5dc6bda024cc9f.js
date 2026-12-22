
    (function(){const h=new Date(),i=new Date(h.getTime()-6*86400000),f=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};const a=document.getElementById("diagDlDesde"),b=document.getElementById("diagDlHasta");if(a&&!a.value)a.value=f(i);if(b&&!b.value)b.value=f(h);})();
    function diagDescargarRango_(btn){const est=document.getElementById("diagDlEstado"),t=btn.textContent;btn.disabled=true;btn.textContent="⏳ Armando…";est.textContent="Juntando las semanas del rango…";
     const ctx=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;
     google.script.run.withSuccessHandler(function(r){btn.disabled=false;btn.textContent=t;if(!r||r.status!=="OK"){est.textContent=r&&r.message||"No se pudo bajar.";return;}
      const bin=atob(r.base64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const blob=new Blob([u],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=r.nombre;document.body.appendChild(a);a.click();a.remove();
      est.textContent="✅ "+r.registros+" registros y "+r.llamadas+" filas de llamadas.";}).withFailureHandler(function(e){btn.disabled=false;btn.textContent=t;est.textContent="Error: "+(e&&e.message||e);}).diagDescargarRangoApp({ctx:ctx,desde:document.getElementById("diagDlDesde").value,hasta:document.getElementById("diagDlHasta").value});}
    
