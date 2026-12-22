
let rbHistUltimaConsulta = null;

function rbHistInicializar() {
  const hoy = new Date();

  const mes = document.getElementById("rbHistMes");
  const anio = document.getElementById("rbHistAnio");

  if (mes && !mes.value) {
    mes.value = hoy.getMonth() + 1;
  }

  if (anio && !anio.value) {
    anio.value = hoy.getFullYear();
  }
}

function rbHistConsultar() {
  const mes = Number(document.getElementById("rbHistMes").value);
  const anio = Number(document.getElementById("rbHistAnio").value);

  const estado = document.getElementById("rbHistEstado");
  const titulo = document.getElementById("rbHistPeriodoTitulo");

  if (estado) {
    estado.className = "alert alert-warning border small";
    estado.innerHTML = "Consultando histórico Red Bull...";
  }

  if (titulo) {
    titulo.innerText = "Consultando...";
  }

  google.script.run
    .withSuccessHandler(function(res) {
      if (!res || res.status !== "OK") {
        if (estado) {
          estado.className = "alert alert-danger border small";
          estado.innerHTML = res && res.message ? res.message : "No se pudo consultar histórico Red Bull.";
        }
        return;
      }

      rbHistUltimaConsulta = {
        anio: anio,
        mes: mes,
        res: res
      };

      rbHistRender(res);
    })
    .withFailureHandler(function(err) {
      if (estado) {
        estado.className = "alert alert-danger border small";
        estado.innerHTML = err && err.message ? err.message : String(err);
      }
    })
    .consultarRedBullStockDiarioWebHtml({
      anio: anio,
      mes: mes
    });
}

function rbHistRender(res) {
  const estado = document.getElementById("rbHistEstado");
  const titulo = document.getElementById("rbHistPeriodoTitulo");

  if (titulo) {
    titulo.innerText =
      res.periodo && res.periodo.label
        ? res.periodo.label
        : "Red Bull";
  }

  if (estado) {
    const control = res.proceso && res.proceso.control ? res.proceso.control : {};

    estado.className = "alert alert-success border small";
    estado.innerHTML =
      "<strong>Histórico Red Bull generado.</strong><br>" +
      "Filas leídas: " + (control.filasLeidas || 0) +
      " | Incluidas: " + (control.filasIncluidas || 0) +
      " | Abiertas: " + (control.filasAbiertas || 0) +
      " | Excluidas por menos de " + (control.diasMinimos || 3) + " días: " +
      (control.filasExcluidasMenos3Dias || 0) +
      rbHistRotura_(control.roturaPendiente, control.roturaPendienteAl) +
      rbHistAvisos_(control.avisosSinFecha);
  }

  const invBox = document.getElementById("rbHistInventarios");
  const invCampana = document.getElementById("rbHistInvCampana");
  const invEscobar2 = document.getElementById("rbHistInvEscobar2");

  if (invBox) invBox.classList.remove("d-none");

  if (invCampana) {
    invCampana.innerText =
      res.inventarios && res.inventarios.campana
        ? res.inventarios.campana
        : "-";
  }

  if (invEscobar2) {
    invEscobar2.innerText =
      res.inventarios && res.inventarios.escobar2
        ? res.inventarios.escobar2
        : "-";
  }

  rbHistRenderTabla(res.header || [], res.data || []);
}

// 17/12/2026: la rotura pendiente de envío se informa aparte, en bultos (suma 1 pallet cuando pasa del 50% de un pallet).
function rbHistRotura_(lista, al) {
  if (!lista || !lista.length) return "";
  return "<div class='mt-1'><strong>Rotura pendiente de envío al " + rbHistEscapar_(al) + " (en bultos; suma 1 pallet cuando pasa del 50%):</strong> " +
    lista.map(function(x) { return rbHistEscapar_(x.codigo) + ": " + rbHistEscapar_(x.bultos); }).join(" · ") + "</div>";
}

// 17/12/2026: filas de la planilla madre con documento SAP pero sin fecha de ingreso a SAP.
function rbHistAvisos_(lista) {
  if (!lista || !lista.length) return "";
  return "<div class='alert alert-warning border small mt-2 mb-0'><strong>⚠️ Falta la Fecha Ingreso a SAP (columna N) en la planilla de Red Bull:</strong><ul class='mb-0 ps-3'>" +
    lista.map(function(a) {
      return "<li>Fila " + rbHistEscapar_(a.fila) + " · " + rbHistEscapar_(a.codigo) + " " + rbHistEscapar_(a.descripcion) +
        " · doc. " + rbHistEscapar_(a.doc) + ": " +
        (a.fechaSap
          ? "se usó la fecha de SAP, " + rbHistEscapar_(a.fechaSap) + "."
          : "no se encontró el ingreso en SAP, <strong>sigue contando como stock</strong> hasta que se complete.") + "</li>";
    }).join("") + "</ul></div>";
}

function rbHistRenderTabla(header, data) {
  const tabla = document.getElementById("rbHistTabla");
  if (!tabla) return;

  if (!header.length || !data.length) {
    tabla.innerHTML =
      "<thead class='table-danger'><tr><th>Sin datos</th></tr></thead>" +
      "<tbody><tr><td>No hay datos para el período.</td></tr></tbody>";
    return;
  }

  let html = "";

  html += "<thead class='table-danger sticky-top'><tr>";

  header.forEach(function(h, i) {
    const clase = i < 2 ? "text-start" : "text-end";
    html += "<th class='" + clase + "'>" + rbHistEscapar_(h) + "</th>";
  });

  html += "</tr></thead>";
  html += "<tbody>";

  data.forEach(function(row) {
    html += "<tr>";
    html += "<td class='fw-bold'>" + rbHistEscapar_(row.codigo) + "</td>";
    html += "<td>" + rbHistEscapar_(row.descripcion) + "</td>";

    (row.dias || []).forEach(function(v) {
      const n = Number(v || 0);
      const clase = n > 0 ? "text-end fw-semibold" : "text-end text-muted";
      html += "<td class='" + clase + "'>" + (n ? n : "") + "</td>";
    });

    html += "</tr>";
  });

  html += "</tbody>";

  tabla.innerHTML = html;
}

function rbHistDescargarExcel(){const mes=Number(document.getElementById("rbHistMes").value),anio=Number(document.getElementById("rbHistAnio").value),estado=document.getElementById("rbHistEstado");if(estado){estado.className="alert alert-warning border small";estado.innerHTML="Recalculando y preparando Excel...";}google.script.run.withSuccessHandler(function(res){if(!res||res.status!=="OK"){if(estado){estado.className="alert alert-danger border small";estado.innerHTML=res&&res.message?res.message:"No se pudo generar el Excel.";}return;}rbHistDescargarBase64_(res.base64,res.nombreArchivo,res.mimeType);if(estado){estado.className="alert alert-success border small";estado.innerHTML="Excel descargado correctamente.";}rbHistConsultar();}).withFailureHandler(function(err){if(estado){estado.className="alert alert-danger border small";estado.innerHTML=err&&err.message?err.message:String(err);}}).descargarHistoricoRedBullExcelApp({anio:anio,mes:mes});}

function rbHistDescargarBase64_(base64,nombreArchivo,mimeType){const bin=atob(String(base64||"")),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const blob=new Blob([bytes],{type:mimeType||"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=nombreArchivo||"HISTORICO_RED_BULL.xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},3000);}

function rbHistEnviarMail() {
  if (!rbHistUltimaConsulta) {
    alert("Primero consultá un período.");
    return;
  }

  const mes = Number(rbHistUltimaConsulta.mes || document.getElementById("rbHistMes").value);
  const anio = Number(rbHistUltimaConsulta.anio || document.getElementById("rbHistAnio").value);

  const estado = document.getElementById("rbHistEstado");

  if (estado) {
    estado.className = "alert alert-warning border small";
    estado.innerHTML = "Preparando y enviando Histórico Red Bull...";
  }

  google.script.run
    .withSuccessHandler(function(res) {
      if (!res || res.status !== "OK") {
        if (estado) {
          estado.className = "alert alert-danger border small";
          estado.innerHTML = res && res.message ? res.message : "No se pudo enviar el mail.";
        }
        return;
      }

      if (estado) {
        estado.className = "alert alert-success border small";
        estado.innerHTML = res.message || "Histórico Red Bull enviado correctamente.";
      }

      alert("✅ Histórico Red Bull enviado correctamente.");
    })
    .withFailureHandler(function(err) {
      if (estado) {
        estado.className = "alert alert-danger border small";
        estado.innerHTML = "Error enviando mail: " + (err && err.message ? err.message : err);
      }
    })
    .enviarMailHistoricoRedBullWeb({
      anio: anio,
      mes: mes
    });
}

function rbHistEscapar_(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

