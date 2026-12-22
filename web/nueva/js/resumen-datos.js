// Resumen: trae cada dato de donde ya vive en la app y lo deja listo por mes y depósito.
// Nada se carga a mano. Lo de un mes cerrado se guarda en el equipo y no se vuelve a pedir.
import { servidor, leer, guardar, contexto } from './datos.js';
export const DEPS = ['CAMPANA', 'ESCOBAR 2'];
export const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'], MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const p2 = (v) => String(v).padStart(2, '0'), VER = 1;
export const num = (v) => v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v);
export const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const aFecha = (s) => { let m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)/); if (m) return new Date(+m[1], m[2] - 1, +m[3]); m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (!m) return null; const y = +m[3]; return new Date(y < 100 ? y + 2000 : y, m[2] - 1, +m[1]); };
// Semana del año (lunes a domingo, la misma que numera FEFO).
export function semana(d) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() + 3 - (t.getDay() + 6) % 7); const e = new Date(t.getFullYear(), 0, 4); return { a: t.getFullYear(), n: 1 + Math.round(((t - e) / 864e5 - 3 + (e.getDay() + 6) % 7) / 7) }; }
export function lunesDe(a, n) { const e = new Date(a, 0, 4); e.setDate(e.getDate() - (e.getDay() + 6) % 7 + (n - 1) * 7); return e; }
const sk = (d) => { const s = semana(d); return s.a + '-' + p2(s.n); };

// ---------- Período ----------
export const LARGO = { M: 1, T: 3, S: 6, A: 12 };
const ORD = ['Primer', 'Segundo', 'Tercer', 'Cuarto'];
export function periodo(tipo, anio, i, hoy = new Date()) {
  const L = LARGO[tipo], ini = i * L, actual = iso(hoy).slice(0, 7), todos = Array.from({ length: L }, (_, k) => `${anio}-${p2(ini + k + 1)}`), meses = todos.filter((m) => m <= actual);
  const nombre = tipo === 'M' ? `${MESL[ini]} ${anio}` : tipo === 'T' ? `${ORD[i]} trimestre ${anio}` : tipo === 'S' ? `${ORD[i]} semestre ${anio}` : `Año ${anio}`;
  const finMes = new Date(anio, ini + L, 0), curso = iso(hoy) <= iso(finMes), total = Math.round((finMes - new Date(anio, ini, 1)) / 864e5) + 1, van = curso ? Math.max(1, Math.round((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - new Date(anio, ini, 1)) / 864e5) + 1) : total;
  return { tipo, anio, i, nombre, meses, todos, curso, total, van, desde: `${anio}-${p2(ini + 1)}-01`, hasta: iso(finMes) };
}
export const anterior = (p) => { const N = 12 / LARGO[p.tipo]; return p.i ? periodo(p.tipo, p.anio, p.i - 1) : periodo(p.tipo, p.anio - 1, N - 1); };
export const siguiente = (p) => { const N = 12 / LARGO[p.tipo]; return p.i < N - 1 ? periodo(p.tipo, p.anio, p.i + 1) : periodo(p.tipo, p.anio + 1, 0); };

// ---------- Pedidos: pocos a la vez para no frenar la app; Red Bull de a uno ----------
const cola = (max) => { let van = 0; const esp = []; const sig = () => { if (van >= max || !esp.length) return; van++; const [f, ok, mal] = esp.shift(); f().then(ok, mal).finally(() => { van--; sig(); }); }; return (f) => new Promise((ok, mal) => { esp.push([f, ok, mal]); sig(); }); };
const general = cola(3), unoAUno = cola(1);
const pedir = async (fn, req) => { const r = await servidor(fn, req); if (!r || r.status !== 'OK') throw new Error((r && r.message) || 'Sin respuesta'); return r; };
const finDe = (m) => iso(new Date(+m.slice(0, 4), +m.slice(5), 0));
const bul = (v) => Math.round((Number(v) || 0) * 100) / 100;

// Derrame guarda el motivo escrito de cada rotura (CALIDAD, REPROCESO…); el histórico sólo dice operativa o estiba.
const base = new Map();
const derrame = (dep) => { const b = base.get(dep); if (b && Date.now() - b.ts < 6e5) return b.p; const p = pedir('consultarDerrameApp', { deposito: dep }).then((r) => r.rows || []); base.set(dep, { ts: Date.now(), p }); p.catch(() => base.delete(dep)); return p; };
const F = { // f(dep, mes o año) → dato ya resumido
  viajes: async (dep, m) => {
    const r = await pedir('consultarHistoricoIngresosEgresos', { ctx: contexto(), deposito: dep, desde: m + '-01', hasta: finDe(m) }), v = new Map();
    (r.rows || []).forEach((x) => { const t = /EGR|SAL/.test(x.tipo) ? 'e' : 'i', k = t + (x.viajeId || x.dt || x.fecha); if (!v.has(k)) v.set(k, { t, s: x.fechaOrden ? sk(new Date(x.fechaOrden)) : '' }); });
    if (!v.size) return null; const o = { i: 0, e: 0, s: {} }; v.forEach((x) => { o[x.t]++; if (x.s) { const w = o.s[x.s] || (o.s[x.s] = { i: 0, e: 0 }); w[x.t]++; } }); return o;
  },
  pallets: async (_, m) => {
    const r = await pedir('movPalletsMovidosApp', { ctx: contexto(), mes: m, deposito: 'TODOS' }), o = {};
    DEPS.forEach((d) => { const x = (r.resumen || []).find((q) => q.deposito === d) || {}; o[d] = { i: x.entradas || 0, e: x.salidas || 0, s: {} }; });
    (r.semanas || []).forEach((x) => { const f = aFecha(x.desde + '/' + m.slice(0, 4)); if (f && o[x.deposito]) o[x.deposito].s[sk(f)] = { i: x.entradas, e: x.salidas }; }); return o;
  },
  perm: async (dep, m) => {
    const r = await pedir('ccPermDatosApp', { deposito: dep, desde: m + '-01', hasta: finDe(m) }), x = r.resumen || {}; if (!x.registrados) return null;
    const o = { reg: x.registrados, cont: x.contados, suma: 0, exc: x.excedidos + x.pendientesAnalisis + x.noReconocidos, pend: x.pendientesAnalisis, lim: r.limiteMin || 120, s: {}, tr: [] };
    (r.dias || []).forEach((d) => { const s = (d.promedioMin || 0) * d.contados, k = sk(aFecha(d.fecha)), w = o.s[k] || (o.s[k] = { n: 0, suma: 0, exc: 0 }); o.suma += s; w.n += d.contados; w.suma += s; w.exc += (d.excedidos || 0) + (d.aConfirmar || 0); });
    const T = {}; (r.viajes || []).forEach((v) => { if (v.minutos > o.lim) T[v.transportista || 'Sin dato'] = (T[v.transportista || 'Sin dato'] || 0) + 1; }); o.tr = Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 8); return o;
  },
  rot: async (dep, m) => {
    const [r, B] = await Promise.all([pedir('rmConsultarRoturasMenu', { deposito: dep, desde: m + '-01', hasta: finDe(m) }), derrame(dep).catch(() => [])]), M = {};
    const k = (f, c, b) => iso(f) + '|' + c + '|' + bul(b); B.forEach((x) => { const f = aFecha(x.fecha); if (f && /^ROTURA/.test(x.origen) && x.motivo && !/^(OPERATIVA|ESTIBA)/.test(x.motivo)) M[k(f, x.codigo, x.bultosOrigen)] = x.motivo; });
    return (r.rows || []).filter((x) => Number(x.bultosRotos) > 0).map((x) => ({ s: x.fechaMs ? sk(new Date(x.fechaMs)) : '', c: String(x.codigo || ''), d: x.descripcion || '', t: (x.tipo !== 'IP' && x.fechaMs && M[k(new Date(x.fechaMs), String(x.codigo || ''), x.bultosRotos)]) || x.tipo, b: bul(x.bultosRotos) }));
  },
  ven: async (dep, m) => (await derrame(dep)).filter((x) => /VENCID/.test(x.motivo || '') && !/^RECIBIDO/.test(x.origen || '')).map((x) => ({ c: x.codigo, d: x.descripcion || '', f: aFecha(x.vencimiento) || aFecha(x.fecha), b: Number(x.bultosReporte) || Number(x.bultosOrigen) || 0, e: /ENVIADO/.test(x.estado || '') })).filter((x) => x.f && iso(x.f).slice(0, 7) === m).map((x) => ({ ...x, f: iso(x.f), s: sk(x.f) })),
  rb: async (_, m) => {
    const r = await pedir('consultarRedBullStockDiarioWebHtml', { anio: +m.slice(0, 4), mes: +m.slice(5) }), hoy = iso(new Date()), D = [];
    (r.header || []).slice(2).forEach((h, k) => { const f = `${m}-${p2(k + 1)}`; if (f <= hoy) D.push({ f, v: (r.data || []).reduce((s, x) => s + (Number(x.dias[k]) || 0), 0) }); });
    return D.length && D.some((x) => x.v) ? { D, top: (r.data || []).map((x) => ({ c: x.codigo, d: x.descripcion, v: x.dias.slice(0, D.length).reduce((s, q) => s + (Number(q) || 0), 0) / D.length })).filter((x) => x.v >= .5).sort((a, b) => b.v - a.v).slice(0, 12) } : null;
  },
  foto: async (dep, m) => { const r = await pedir('fotoStockResumenApp', { ctx: contexto(), deposito: dep, desde: m + '-01', hasta: finDe(m) }); return r.dias.length ? { dias: r.dias, casos: r.casos, primera: r.primera, ultima: r.ultima } : null; },
  extra: async (dep, m, forzar) => { const r = await pedir('resumenMesExtraApp', { ctx: contexto(), deposito: dep, mes: m, recalcular: !!forzar }); return { stock: r.stock, rot: r.roturas && r.roturas.map((x) => ({ s: sk(aFecha(x.f)), c: x.c, t: x.t, b: x.b })), rb: r.rb, err: r.errores || [] }; },
  ocup: async (dep) => { const r = await pedir('resumenOcupacionApp', { ctx: contexto(), deposito: dep }); return { ...r, naves: r.naves || [] }; },
  // Por año
  kx: async (dep, a) => (await pedir('consultarKxmilInternasWebHtml', { deposito: dep, anio: +a })).data.filter((x) => num(x.salidasMesBultos) > 0).map((x) => ({ m: `${a}-${p2(x.mes)}`, sal: x.salidasMesBultos, op: x.operativaBultos, es: x.estibaBultos, di: x.diferenciaInventarioBultos, tot: x.totalGlobalBultos, lim: x.limiteBultos, limP: x.limiteValor * 100, d: x.fechaInvAnterior, h: x.fechaInvActual, ab: x.periodoAbierto })),
  cmq: async (dep, a) => ((await pedir('kxmilCmqPanelApp', { ctx: contexto(), deposito: dep, anio: +a, cantidadAnios: 2 })).series[a] || []).filter((x) => num(x.kxmilPorcentaje) !== null).map((x) => ({ m: `${a}-${p2(x.mes)}`, v: Number(x.kxmilPorcentaje), o: x.observacion || '' })),
  conf: async (dep, a) => ((await pedir('consultarPanelConfiabilidadWeb', { deposito: dep, anio: +a, cantidadAnios: 2 })).series[a] || []).filter((x) => num(x.confiabilidad) !== null).map((x) => { const q = (v) => (v <= 1.5 ? v * 100 : v); return { m: `${a}-${p2(x.mes)}`, v: q(Number(x.confiabilidad)), o: q(Number(x.objetivo) || .995), f: x.fechaInventario }; }),
  fefo: async (_, a) => { const r = await pedir('kpiFefoPanelApp', { ctx: contexto(), anio: +a, deposito: _ }), o = {}; Object.keys(r.paneles || {}).forEach((d) => { o[d] = (r.paneles[d].semanas || []).filter((x) => num(x.porcentaje) !== null).map((x) => { const j = lunesDe(+a, x.semana); j.setDate(j.getDate() + 3); return { m: iso(j).slice(0, 7), s: `${a}-${p2(x.semana)}`, v: Number(x.porcentaje), det: x.detalle || [], com: (x.comentariosSemana || []).map((c) => c.texto) }; }); }); return o; },
  der: async (dep, a) => (await pedir('rdsSalidasApp', { ctx: contexto(), deposito: dep, anio: +a })).viajes.filter((v) => !v.ignorado).map((v) => { const f = aFecha(v.fecha), D = v.detalle || []; return { m: iso(f).slice(0, 7), f: iso(f), s: sk(f), n: v.viajes || 1, box: num(v.box), b: D.reduce((s, x) => s + (x.bultos || 0), 0), it: D.reduce((s, x) => s + (x.items || 0), 0), de: D.map((x) => x.destino).filter(Boolean).join(' / '), ref: v.referencia || '' }; }),
};
const COMUN = { pallets: 1, rb: 1 }, ANUAL = ['kx', 'cmq', 'conf', 'fefo', 'der'], MENSUAL = ['viajes', 'pallets', 'perm', 'rot', 'ven', 'rb', 'foto', 'extra'];
export const faltaServidor = { extra: false, foto: false, ocup: false };
const NUEVAS = /^(extra|foto|ocup)$/; // funciones que pueden no estar todavía en el servidor
const mem = new Map(), curso = new Map();
async function traer(src, dep, k, forzar) {
  const id = `res${VER}|${src}|${COMUN[src] ? 'TODOS' : dep}|${k}`;
  if (curso.has(id)) return curso.get(id);
  const hoy = iso(new Date()), ahora = k === 'ahora', anual = k.length === 4, cerrado = !ahora && !anual && iso(new Date(+k.slice(0, 4), +k.slice(5), 6)) < hoy, vale = ahora ? 6e5 : cerrado ? 30 * 864e5 : anual ? 36e5 : 2 * 36e5;
  const tarea = (async () => {
    if (!forzar) { const c = mem.get(id) || await leer(id); if (c && Date.now() - c.ts < vale) { mem.set(id, c); return c.v; } }
    if (NUEVAS.test(src) && faltaServidor[src]) return null;
    try { const v = await (src === 'rb' ? unoAUno : general)(() => F[src](dep, k, forzar)), c = { ts: Date.now(), v }; mem.set(id, c); guardar(id, c); return v; }
    catch (e) {
      if (NUEVAS.test(src) && /no permitida/i.test(e.message)) { faltaServidor[src] = true; return null; }
      const c = mem.get(id) || await leer(id); if (c) return c.v; throw e; // sin conexión: lo último guardado
    }
  })();
  curso.set(id, tarea); try { return await tarea; } finally { curso.delete(id); }
}
/** Carga un período. avisa(datos, hechos, total) después de cada parte. liviano: sólo lo barato (para comparar contra semestres y años). */
export async function cargar(p, deps, avisa, { forzar = false, liviano = false } = {}) {
  const D = {}; deps.forEach((d) => { D[d] = { errores: [] }; }); const L = [];
  deps.forEach((d) => { if (!liviano) L.push(['ocup', d, 'ahora']); ANUAL.forEach((s) => L.push([s, d, String(p.anio)])); (liviano ? ['rot'] : MENSUAL).forEach((s) => p.meses.forEach((m) => L.push([s, d, m]))); });
  let n = 0; const visto = {};
  await Promise.all(L.map(async ([s, d, k]) => {
    let v = null; const f1 = forzar && !(COMUN[s] && visto[s + k]); visto[s + k] = 1;
    try { v = await traer(s, d, k, f1); } catch (e) { D[d].errores.push(`${s} ${k}: ${e.message}`); }
    const o = D[d]; if (s === 'fefo') v = (v || {})[d] || []; if (s === 'pallets' && v) v = v[d];
    if (k === 'ahora') o[s] = v; else if (k.length === 4) o[s] = (v || []).filter((x) => p.todos.includes(x.m)); else (o[s] || (o[s] = {}))[k] = v;
    n++; avisa(D, n, L.length);
  }));
  return D;
}

// ---------- Cuentas del período (con totales; no se promedian porcentajes que tienen total) ----------
/** Confiabilidad y KXMIL de los 12 meses que terminan en el período: {CAMPANA: {kx, conf}}. */
export async function doce(p, deps) {
  const u = p.meses.at(-1), M = Array.from({ length: 12 }, (_, i) => iso(new Date(+u.slice(0, 4), +u.slice(5) - 12 + i, 1)).slice(0, 7)), a = [...new Set(M.map((m) => m.slice(0, 4)))], o = { M };
  await Promise.all(deps.map(async (d) => { o[d] = {}; for (const s of ['kx', 'conf']) { const q = await Promise.all(a.map((y) => traer(s, d, y).catch(() => []))); o[d][s] = q.flatMap((x) => x || []); } })); return o;
}
const vals = (o) => Object.values(o || {}).filter(Boolean), suma = (L, f) => L.reduce((s, x) => s + (f(x) || 0), 0);
export const tipoRot = (t) => /^OPERATIVA/.test(t) ? 'op' : /^ESTIBA/.test(t) ? 'es' : t === 'IP' ? 'ip' : 'ot';
export function resumir(D, deps, p) {
  const J = (k) => deps.flatMap((d) => vals(D[d] && D[d][k])), A = (k) => deps.flatMap((d) => ((D[d] && D[d][k]) || []).map((x) => ({ ...x, dep: d }))), r = {};
  const v = J('viajes'); r.viajes = v.length ? { i: suma(v, (x) => x.i), e: suma(v, (x) => x.e) } : null;
  const q = J('pallets').filter((x) => x.i || x.e); r.pallets = q.length ? { i: suma(q, (x) => x.i), e: suma(q, (x) => x.e) } : null;
  const w = J('perm'), c = suma(w, (x) => x.cont); r.perm = w.length ? { min: c ? suma(w, (x) => x.suma) / c : null, lim: w[0].lim, reg: suma(w, (x) => x.reg), exc: suma(w, (x) => x.exc), pend: suma(w, (x) => x.pend), tr: junta(w.flatMap((x) => x.tr)) } : null;
  // Roturas: si el servidor da el tipo exacto se usa ése; los incidentes IP siempre salen del histórico.
  const R = []; deps.forEach((d) => p.meses.forEach((m) => { const h = D[d] && D[d].rot && D[d].rot[m], x = D[d] && D[d].extra && D[d].extra[m]; const L = x && x.rot ? x.rot.concat((h || []).filter((z) => z.t === 'IP')) : h; (L || []).forEach((z) => R.push({ ...z, m, dep: d, k: tipoRot(z.t) })); }));
  if (deps.some((d) => D[d] && D[d].rot && vals(D[d].rot).length)) { const P = {}; R.forEach((z) => { const o = P[z.c] || (P[z.c] = { c: z.c, d: '', op: 0, es: 0, ip: 0, ot: 0, m: new Set() }); if (z.d) o.d = z.d; o[z.k] += z.b; if (z.k === 'op' || z.k === 'es') o.m.add(z.m); }); const t = (k) => suma(R, (z) => z.k === k ? z.b : 0); r.rot = { L: R, op: t('op'), es: t('es'), ip: t('ip'), ot: t('ot'), otros: junta(R.filter((z) => z.k === 'ot').map((z) => [z.t, z.b])), prod: Object.values(P).map((x) => ({ ...x, t: x.op + x.es, n: x.m.size })).sort((a, b) => b.t - a.t) }; }
  const K = A('kx'); if (K.length) { const s = suma(K, (x) => x.sal), t = suma(K, (x) => x.tot), l = suma(K, (x) => x.lim); r.kx = { v: t / s * 100, lim: l / s * 100, tot: t, limB: l, sal: s, op: suma(K, (x) => x.op), es: suma(K, (x) => x.es), di: suma(K, (x) => x.di), L: K, cmq: A('cmq') }; }
  const C = A('conf'); if (C.length) r.conf = { v: suma(C, (x) => x.v) / C.length, o: C[0].o, L: C };
  const E0 = A('fefo'), E = E0.filter((x) => x.v <= 100); r.fefoMal = E0.filter((x) => x.v > 100); if (E.length) r.fefo = { v: suma(E, (x) => x.v) / E.length, L: E, mal: E.filter((x) => x.v > 0).sort((a, b) => b.v - a.v) };
  const Q = A('der'); if (Q.length) r.der = { n: suma(Q, (x) => x.n), box: suma(Q, (x) => x.box), b: suma(Q, (x) => x.b), sin: Q.filter((x) => x.box === null).length, L: Q.sort((a, b) => a.f < b.f ? -1 : 1) };
  const X = deps.flatMap((d) => p.meses.map((m) => ({ d, m, x: D[d] && D[d].extra && D[d].extra[m] })).filter((z) => z.x));
  const Oc = deps.map((d) => D[d] && D[d].ocup).filter(Boolean); if (Oc.length === deps.length) r.ocup = { pal: suma(Oc, (x) => x.pal), cap: suma(Oc, (x) => x.cap), hora: Oc[0].hora, fuera: suma(Oc, (x) => x.fuera), naves: Oc.flatMap((x, i) => x.naves.map((n) => ({ ...n, dep: deps[i] }))) };
  const S = X.filter((z) => z.x.stock && z.x.stock.dias.length); if (S.length) {
    const G = {}; S.forEach((z) => z.x.stock.dias.forEach((y) => { const o = G[y.fecha] || (G[y.fecha] = { v: 0, n: 0 }); o.v += y.pallets; o.n++; })); const dias = Object.keys(G).sort().filter((f) => G[f].n === new Set(S.map((z) => z.d)).size).map((f) => ({ f, v: G[f].v }));
    const P = {}; S.forEach((z) => z.x.stock.prod.forEach((y) => { const n = z.x.stock.dias.length, o = P[y.c] || (P[y.c] = { c: y.c, d: y.d, cat: y.cat, pd: 0, sal: 0, dd: {}, rev: 0 }); o.pd += y.prom * n; o.sal += y.sal; o.rev |= y.rev; }));
    const N = dias.length, cp = {}; S.forEach((z) => { cp[z.d] = z.x.stock.cap; }); if (N) r.stock = { cap: suma(Object.values(cp), (x) => x), real: S.flatMap((z) => z.x.stock.dias).filter((y) => y.real).map((y) => y.fecha).sort()[0] || '', dias, prom: suma(dias, (x) => x.v) / N, max: dias.reduce((a, b) => b.v > a.v ? b : a), min: dias.reduce((a, b) => b.v < a.v ? b : a), prod: Object.values(P).map((o) => ({ c: o.c, d: o.d, cat: o.cat, sal: o.sal, prom: o.pd / N, dias: !o.rev && o.sal >= 1 ? o.pd / o.sal : null, rev: o.rev })) };
  }
  const Z = X.filter((z) => z.x.rb).map((z) => z.x.rb), T = {}; if (Z.length) ['contenedores', 'palletsIngresados', 'palletsReprocesados', 'bultosReprocesados', 'rotContenedor', 'rotReproceso', 'rotOperativa'].forEach((k) => { T[k] = suma(Z, (x) => x[k]); });
  const B = p.meses.map((m) => D[deps[0]] && D[deps[0]].rb && D[deps[0]].rb[m]).filter(Boolean), bd = B.flatMap((x) => x.D);
  if (bd.length || Object.values(T).some(Boolean)) r.rb = { dias: bd, prom: bd.length ? suma(bd, (x) => x.v) / bd.length : null, max: bd.length ? bd.reduce((a, b) => b.v > a.v ? b : a) : null, top: B.length === 1 ? B[0].top : [], ...(Object.values(T).some(Boolean) ? { det: T } : {}) };
  const Fo = deps.flatMap((d) => p.meses.map((m) => ({ d, x: D[d] && D[d].foto && D[d].foto[m] })).filter((z) => z.x)); if (Fo.length) {
    const casos = {}; Fo.forEach((z) => z.x.casos.forEach((y) => { const k = z.d + y.codigo + y.vto, o = casos[k]; casos[k] = o ? { ...y, dep: z.d, desde: o.desde, vencioEl: o.vencioEl || y.vencioEl, bultos: Math.max(o.bultos, y.bultos) } : { ...y, dep: z.d }; }));
    const H = Object.values(casos), wk = {}; Fo.forEach((z) => z.x.dias.forEach((y) => { const k = sk(aFecha(y.fecha)), o = wk[k] || (wk[k] = {}); o[z.d] = Object.entries(y.estados).reduce((s, [e, q]) => s + (e === 'W' ? 0 : q.bultos), 0); }));
    r.crit = { desde: Fo.map((z) => z.x.primera).sort()[0], L: H.sort((a, b) => b.bultos - a.bultos), n: H.length, res: H.filter((x) => x.resuelto).length, ven: H.filter((x) => x.vencioEl), s: Object.entries(wk).sort().map(([k, o]) => [k, suma(Object.values(o), (x) => x)]) };
  }
  const V = deps.flatMap((d) => vals(D[d] && D[d].ven).flat().map((x) => ({ ...x, dep: d }))); if (V.length) r.ven = V.sort((a, b) => b.b - a.b);
  r.err = X.flatMap((z) => (z.x.err || []).map((e) => ({ ...e, dep: z.d }))).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  return r;
}
const junta = (L) => { const o = {}; L.forEach(([k, v]) => { o[k] = (o[k] || 0) + v; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
