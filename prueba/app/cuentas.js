/* Lee lo que mandó el servidor (medPanelApp) y arma las tablas del menú "Velocidad y límites". El mismo archivo en la clásica y en la nueva. */
(function () {
  var H = [50, 100, 200, 300, 500, 800, 1200, 2000, 3000, 5000, 8000, 15000, 30000, 60000];
  var ENT = { GOOGLE: 'Link viejo de Google', WEB: 'Clásica en GitHub', APK: 'APK', NUEVA: 'App nueva' };
  // Límites publicados al 23/12/2026: firebase.google.com/pricing y developers.google.com/apps-script/guides/services/quotas
  var LIM = { con: 100, bajaMes: 10 * 1048576, lec: 50000, esc: 20000, host: 360 * 1024, eje: 30 };
  var GUARDA = /^(guardar|registrar|layoutProc|layoutRot|eliminar|anular|crear|cerrar|marcar|aeAsig|aeEst|aeQui|rm[A-Z]\w*Guardar|modificar|mover|aprobar|reabrir|cambiar|actualizarStock)/i;
  function suma(o) { return (o || []).reduce(function (a, b) { return a + (b || 0); }, 0); }
  /** Tiempo por debajo del cual quedó esa parte de los casos (0.5 = el típico, 0.9 = uno de cada diez tarda más). */
  function pc(h, p, max) { var n = suma(h), q = n * p, a = 0; if (!n) return null; for (var i = 0; i < H.length; i++) { var x = (h || [])[i] || 0; if (a + x >= q && x) { var d = i ? H[i - 1] : 0, t = d + (H[i] - d) * (q - a) / x; return max ? Math.min(t, max) : t; } a += x; } return max || null; }
  function une(A, B) { Object.keys(B || {}).forEach(function (k) { var v = B[k]; if (typeof v === 'number') A[k] = /^(mx|mv|mc|tm)$/.test(k) ? Math.max(A[k] || 0, v) : (A[k] || 0) + v; else if (Array.isArray(v)) { A[k] = A[k] || []; v.forEach(function (z, i) { A[k][i] = (A[k][i] || 0) + (z || 0); }); } else if (v && typeof v === 'object') A[k] = une(A[k] || {}, v); }); return A; }
  function lee(R, ent, nom) {
    nom = nom || function (m) { return m; }; var E = {}, r = R.r, dias = Math.max(1, Object.keys(r.dias || {}).length); Object.keys(r.e).forEach(function (k) { if (!ent || ent === k) une(E, r.e[k]); });
    var M = Object.keys(E.m || {}).map(function (k) { var x = E.m[k], t = (E.x || {})[k] || {}; return { k: k, n: nom(k), ve: x.n, v: pc(x.v, .5, x.mv), c: pc(x.c, .5, x.mc), c9: pc(x.c, .9, x.mc), mx: x.mc || x.mv, lo: x.n ? x.lo / x.n : 0, ll: x.n ? x.ll / x.n : 0, sa: x.sa }; }).sort(function (a, b) { return (b.c9 || b.v || 0) * b.ve - (a.c9 || a.v || 0) * a.ve; });
    var F = Object.keys(E.f || {}).map(function (k) { var x = E.f[k], me = Object.keys(x.me || {}).sort(function (a, b) { return x.me[b] - x.me[a]; }), q = (E.q || {})[k] || [0, 0], sv = x.ns ? x.sv / x.ns : null; return { k: k, n: x.n, dia: x.n / dias, e: x.e, t: pc(x.h, .5, x.mx), t9: pc(x.h, .9, x.mx), mx: x.mx, sv: sv, red: sv === null ? null : Math.max(0, x.s / x.n - sv), kb: x.re / 1024 / x.n, kbT: (x.re + x.en) / 1024 / dias, min: x.s / 60000 / dias, ca: q[0] + q[1] ? q[0] / (q[0] + q[1]) : null, me: me.slice(0, 3).map(nom).join(', '), fi: x.fi, b: x.b, en: x.en }; }).sort(function (a, b) { return b.min - a.min; });
    var T = Object.keys(E.x || {}).map(function (k) { var x = E.x[k]; return { k: k, n: nom(k), tr: x.n, l: x.l, s: x.s / 1000, mx: x.mx, tq: x.tq, le: suma(x.h), pl: x.tq ? Math.min(1, suma(x.h) / x.tq) : 0, tm: x.tm }; }).filter(function (x) { return x.tr || x.le; }).sort(function (a, b) { return b.s - a.s; });
    var U = Object.keys(r.u || {}).map(function (k) { var p = k.split('|'), x = r.u[k]; return { u: p[0], e: ENT[p[2]] || p[2], ek: p[2], eq: x.eq, ac: x.ac, ll: x.ll, kb: x.kb, t: x.ll ? x.ms / x.ll : 0, tr: x.tr / 1000 }; }).filter(function (x) { return !ent || x.ek === ent; }).sort(function (a, b) { return b.ac - a.ac; });
    // Límites: siempre con todas las entradas, porque el cupo es uno solo
    var Z = {}; Object.keys(r.e).forEach(function (k) { une(Z, r.e[k]); }); var kb = 0, fi = 0, bl = 0, es = 0, ll = 0, er = 0; Object.keys(Z.f || {}).forEach(function (k) { var x = Z.f[k]; ll += x.n; er += x.e; if (GUARDA.test(k)) es += x.n; else { kb += x.re / 1024; fi += x.fi; bl += x.b; } });
    var g = Z.g || [0, 0], nov = (g[0] - g[1]) / dias, ap = (Z.w || [0])[0] / 1024 / dias;
    function L(t, u, l, un, q, d) { return { t: t, u: u, l: l, p: l ? u / l : 0, un: un, q: q, d: d }; }
    var LI = [
      L('Equipos conectados a la vez', r.pc, LIM.con, '', 'Firebase · aviso de cambios al instante', r.pcD ? 'El pico fue el ' + r.pcD : ''),
      L('Avisos de cambios por mes', nov * 30 / 1, LIM.bajaMes, 'KB', 'Firebase · aviso de cambios al instante', 'Cuenta 1 KB por aviso. Hoy ' + Math.round(nov).toLocaleString('es-AR') + ' veces por día un equipo preguntó y había algo nuevo'),
      L('Datos bajados por mes', kb / dias * 30, LIM.bajaMes, 'KB', 'Firebase · si los datos se leyeran de Realtime Database', 'Bajando lo mismo que se baja hoy'),
      L('Lecturas por día, un registro por documento', fi / dias, LIM.lec, '', 'Firebase · si los datos estuvieran en Firestore', 'La forma más simple de pasarlo y la que más gasta'),
      L('Lecturas por día, en bloques', bl / dias, LIM.lec, '', 'Firebase · si los datos estuvieran en Firestore', 'Guardando cada consulta como un bloque ya armado'),
      L('Guardados por día', es / dias, LIM.esc, '', 'Firebase · si los datos estuvieran en Firestore', 'Se cuenta uno por operación; varias escriben más de un dato'),
      L('Descarga de la app por día', ap, LIM.host, 'KB', 'Firebase · si las pantallas estuvieran en su hosting', 'Lo que hoy baja de GitHub'),
      L('Llamadas trabajando a la vez', r.ps, LIM.eje, '', 'Google Apps Script · lo que usamos hoy', r.psD ? 'Promedio de los 5 minutos más cargados, el ' + r.psD : '')
    ];
    var i = E.i || [], fn = 0; Object.keys(E.f || {}).forEach(function (k) { fn += E.f[k].n; });
    return { M: M, F: F, T: T, U: U, L: LI, dias: dias, lotes: r.lotes, ab: i[3] ? i[1] / i[3] : null, ll: fn / dias, sin: (E.g || [0])[0] ? E.g[1] / E.g[0] : null, glo: (E.g || [0])[0] / dias, er: Object.keys(r.er || {}).map(function (k) { return [k, r.er[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), ent: Object.keys(r.e) };
  }
  function ms(v) { return v === null || v === undefined || isNaN(v) ? '–' : v < 995 ? Math.round(v / 10) * 10 + ' ms' : (v / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' s'; }
  function kb(v) { return v === null || isNaN(v) ? '–' : v < 1000 ? Math.round(v) + ' KB' : v < 1048576 ? (v / 1024).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' MB' : (v / 1048576).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' GB'; }
  window.T24_CUENTAS = { lee: lee, ms: ms, kb: kb, ENT: ENT, LIM: LIM };
})();
