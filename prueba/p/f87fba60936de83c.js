
// ===== Layout: pendientes que no deben quedar trabados =====
// Las operaciones de Layout son idempotentes por ID en el servidor (bitácora _t24OperacionesSyncLayout):
// reenviar un ID ya aplicado devuelve YA_APLICADO y no duplica nada. Por eso un corte de conexión o una
// respuesta perdida se reintenta sola. Si el servidor RECHAZA la operación (dato inválido, línea movida por
// otro equipo, etc.) se copia al Centro de pendientes (queda como ERROR_TECNICO para revisión del admin),
// se quita del dispositivo y el Layout local se vuelve a bajar del servidor.
const T24_LAYOUT_MAX_REINTENTOS_ = 15;

function pendOpEsLayout_(p) {
  const t = String(p && p.tipo || "").trim().toUpperCase();
  return t === "GUARDAR_POSICION" || t === "MOVER_POSICION" || t === "ELIMINAR_POSICION";
}

function pendOpLayoutErrorTransitorio_(msg) {
  return /incierto|sin confirmaci|no lleg[oó] confirmaci|no confirm[oó]|servidor ocupado|lock|bloqueo|tiempo de espera|timeout|network|conexi[oó]n|failed to fetch|sin respuesta/i.test(String(msg || ""));
}

function pendOpLayoutForzarRecarga_(depositos) {
  (depositos || []).forEach(function(dep) {
    dep = String(dep || "").trim().toUpperCase();
    if (!dep) return;
    try { if (typeof layoutGuardarRevisionLocal_ === "function") layoutGuardarRevisionLocal_(dep, 0); } catch (e) {}
    try { localStorage.removeItem("T24_LAYOUT_ULTIMO_COMPLETO|" + dep); } catch (e) {}
  });
  if (typeof t24GlobalForzar_ === "function") setTimeout(t24GlobalForzar_, 800);
}

// Transitorio: queda PENDIENTE para reintento automático (hasta T24_LAYOUT_MAX_REINTENTOS_).
async function pendOpLayoutMarcarReintento_(items, motivo) {
  let agotados = 0;
  for (const item of (items || [])) {
    const intentos = (Number(item && item.intentosSync) || 0) + 1;
    /* 18/11/2026: un corte o demora (resultado incierto, sin respuesta) NUNCA agota los reintentos: el servidor reconoce el ID y no duplica, así que se sigue reintentando solo. Sólo un rechazo real pasa al Centro de pendientes. */
    const agotado = intentos >= T24_LAYOUT_MAX_REINTENTOS_ && !pendOpLayoutErrorTransitorio_(motivo);
    if (agotado) agotados++;
    await actualizarPendienteLocal(item.id, {
      estado: agotado ? "ERROR_SYNC" : "PENDIENTE",
      intentosSync: intentos,
      ultimoError: String(motivo || ""),
      fechaError: new Date().toISOString()
    });
  }
  return agotados;
}

// Definitivo: se protege en el Centro de pendientes y recién ahí se quita del dispositivo.
async function pendOpLayoutCentralizarYQuitar_(items, motivoPorId, contexto) {
  items = (items || []).filter(Boolean);
  if (!items.length) return 0;
  const ahora = new Date().toISOString();
  const envio = items.map(function(p) {
    const motivo = (motivoPorId && motivoPorId[p.id]) || p.ultimoError || "Rechazado por el servidor.";
    return Object.assign({}, p, { estado: "ERROR_SYNC", ultimoError: motivo, fechaError: ahora });
  });
  for (const p of envio) {
    await actualizarPendienteLocal(p.id, { estado: "ERROR_SYNC", ultimoError: p.ultimoError, fechaError: ahora });
  }
  let res = null;
  try {
    res = await googleScriptRunPromise_("pendOpRegistrarLoteApp", envio.slice(0, 30), contexto);
  } catch (e) {
    console.error("No se pudo centralizar ERROR_SYNC de Layout:", e);
    return 0;
  }
  const confirmados = (res && res.status === "OK" && Array.isArray(res.confirmados)) ? res.confirmados.map(String) : [];
  if (!confirmados.length) return 0;
  try { if (typeof t24LayoutAvisarRechazos_ === "function") t24LayoutAvisarRechazos_(envio.filter(function(p) { return confirmados.indexOf(String(p.id)) >= 0; })); } catch (eAviso) {}
  await borrarPendientesLocalesPorIds(confirmados);
  const deps = {};
  envio.forEach(function(p) {
    if (confirmados.indexOf(String(p.id)) >= 0) deps[String(p.datos && p.datos.deposito || "CAMPANA").trim().toUpperCase()] = true;
  });
  pendOpLayoutForzarRecarga_(Object.keys(deps));
  return confirmados.length;
}

// Limpia los ERROR_SYNC de Layout que quedaron trabados en el dispositivo (versiones anteriores).
async function pendOpLayoutRecuperarErrores_(contexto) {
  const lista = (await leerPendientesLocales()).filter(function(p) {
    return pendOpEsLayout_(p) && String(p.estado || "").trim().toUpperCase() === "ERROR_SYNC";
  });
  if (!lista.length) return 0;
  const transitorios = [], definitivos = [];
  lista.forEach(function(p) {
    if (pendOpLayoutErrorTransitorio_(p.ultimoError)) transitorios.push(p); // 18/11/2026: lo transitorio siempre se reintenta (el servidor no duplica por ID).
    else definitivos.push(p);
  });
  for (const p of transitorios) {
    await actualizarPendienteLocal(p.id, { estado: "PENDIENTE", fechaReintento: new Date().toISOString() });
  }
  let quitados = 0;
  for (let i = 0; i < definitivos.length; i += 30) {
    quitados += await pendOpLayoutCentralizarYQuitar_(definitivos.slice(i, i + 30), null, contexto);
  }
  return transitorios.length + quitados;
}

