
(function () {
  var FILAS = [], ACTUAL = null, CONTEOS = {};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ctx() { return typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; }

  function achicar(file) {
    return new Promise(function (ok) {
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
          var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
          var d = c.toDataURL("image/jpeg", 0.72); ok({ base64: d.slice(d.indexOf(",") + 1), mime: "image/jpeg" });
        };
        img.onerror = function () { ok(null); };
        img.src = r.result;
      };
      r.onerror = function () { ok(null); };
      r.readAsDataURL(file);
    });
  }

  function botones() {
    var tbody = document.querySelector("#rmTabla tbody"); if (!tbody) return;
    Array.prototype.forEach.call(tbody.rows, function (tr, i) {
      var row = FILAS[i]; if (!row || !tr.cells.length) return;
      var celda = tr.cells[tr.cells.length - 1];
      if (celda.querySelector(".rm-ev-btn")) return;
      var n = CONTEOS[row.id] || 0;
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn btn-outline-dark btn-sm w-100 mt-1 rm-ev-btn";
      b.innerHTML = "📷 Evidencia" + (n ? ' <span class="badge bg-secondary">' + n + "</span>" : "");
      b.onclick = function () { abrir(row); };
      celda.appendChild(b);
    });
  }

  function cargarConteos() {
    var ids = FILAS.slice(0, 400).map(function (r) { return r.id; });
    if (!ids.length || typeof google === "undefined") return;
    google.script.run.withSuccessHandler(function (r) {
      if (!r || r.status !== "OK") return;
      CONTEOS = r.conteos || {};
      document.querySelectorAll("#rmTabla .rm-ev-btn").forEach(function (b) { b.remove(); });
      botones();
    }).withFailureHandler(function () {}).rmEvidenciaConteosApp(ids);
  }

  function abrir(row) {
    ACTUAL = row;
    document.getElementById("rmEvInfo").innerHTML = "<b>" + esc(row.deposito) + "</b> · " + esc(row.fecha) + " · " + esc(row.tipo) + "<br><b>" + esc(row.codigo) + "</b> " + esc(row.descripcion) +
      (row.bultosRotos !== "" && row.bultosRotos != null ? " · " + esc(row.bultosRotos) + " bultos rotos" : "");
    document.getElementById("rmEvFotos").value = "";
    document.getElementById("rmEvPrevia").innerHTML = "";
    document.getElementById("rmEvComentario").value = "";
    document.getElementById("rmEvEstado").textContent = "";
    document.getElementById("rmEvGuardar").disabled = false;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("rmEvModal")).show();
  }

  document.addEventListener("change", function (e) {
    if (!e.target || e.target.id !== "rmEvFotos") return;
    var prev = document.getElementById("rmEvPrevia"); prev.innerHTML = "";
    Array.prototype.slice.call(e.target.files || [], 0, 12).forEach(function (f) {
      var u = URL.createObjectURL(f);
      prev.insertAdjacentHTML("beforeend", '<img src="' + u + '" style="width:56px;height:56px;object-fit:cover;border-radius:6px">');
    });
  });

  document.addEventListener("click", function (e) {
    if (!e.target || e.target.id !== "rmEvGuardar" || !ACTUAL) return;
    var btn = e.target, est = document.getElementById("rmEvEstado");
    var files = Array.prototype.slice.call(document.getElementById("rmEvFotos").files || [], 0, 12);
    var comentario = String(document.getElementById("rmEvComentario").value || "").trim();
    if (!files.length && !comentario) { est.className = "small mt-2 text-danger"; est.textContent = "Agregá al menos una foto o un comentario."; return; }
    btn.disabled = true; est.className = "small mt-2 text-muted"; est.textContent = "Preparando fotos…";
    Promise.all(files.map(achicar)).then(function (fotos) {
      fotos = fotos.filter(Boolean);
      est.textContent = "Subiendo " + fotos.length + " foto(s) y enviando mail…";
      var u = window.usuarioActivo || {};
      google.script.run.withSuccessHandler(function (r) {
        if (!r || r.status !== "OK") { btn.disabled = false; est.className = "small mt-2 text-danger"; est.textContent = r && r.message ? r.message : "No se pudo guardar."; return; }
        CONTEOS[ACTUAL.id] = r.total || ((CONTEOS[ACTUAL.id] || 0) + fotos.length);
        est.className = "small mt-2 " + (r.mail === "OK" ? "text-success" : "text-warning");
        est.textContent = r.message + (r.mail === "OK" ? " Mail enviado." : " " + r.mail);
        document.querySelectorAll("#rmTabla .rm-ev-btn").forEach(function (b) { b.remove(); });
        botones();
        setTimeout(function () { bootstrap.Modal.getOrCreateInstance(document.getElementById("rmEvModal")).hide(); }, 1500);
      }).withFailureHandler(function (err) { btn.disabled = false; est.className = "small mt-2 text-danger"; est.textContent = "Error: " + (err && err.message ? err.message : err); })
        .rmEvidenciaGuardarApp({ ctx: ctx(), nombre: String(u.nombre || ""), id: ACTUAL.id, comentario: comentario, fotos: fotos, esperado: { codigo: ACTUAL.codigo, fecha: ACTUAL.fecha, tipo: ACTUAL.tipo } });
    });
  });

  // Se engancha a la tabla del histórico: después de dibujarla, agrega el botón en cada línea.
  var n = 0;
  (function enganchar() {
    if (typeof window.rmRenderTablaHistorico_ !== "function") { if (n++ < 400) setTimeout(enganchar, 300); return; }
    if (window.rmRenderTablaHistorico_.__ev) return;
    var orig = window.rmRenderTablaHistorico_;
    window.rmRenderTablaHistorico_ = function (rows) {
      var r = orig.apply(this, arguments);
      var cambio = FILAS !== rows;
      FILAS = Array.isArray(rows) ? rows : [];
      try { botones(); if (cambio) cargarConteos(); } catch (e) { console.warn("Evidencia roturas:", e); }
      return r;
    };
    window.rmRenderTablaHistorico_.__ev = true;
  })();
})();

