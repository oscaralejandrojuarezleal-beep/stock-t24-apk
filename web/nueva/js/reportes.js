// Reportes semanales › Resumen: mes, trimestre, semestre o año; por depósito o general.
import { estado, servidor, contexto, esAdmin, puedeCambiarDep } from './datos.js';
import { $, $$, esc, n, corto, aviso, hoja, ddmm, rueda } from './util.js';
import { DEPS, MES, MESL, LARGO, periodo, anterior, siguiente, cargar, resumir, doce, semana, lunesDe, aFecha, iso, faltaServidor } from './resumen-datos.js';

const G = 'T24_REPORTES', g0 = (() => { try { return JSON.parse(localStorage.getItem(G) || '{}'); } catch { return {}; } })();
let caja, tipo = LARGO[g0.tipo] ? g0.tipo : 'M', todos = false, P, D = null, DA = null, D12 = null, R, A, hechos = 0, total = 0, turno = 0, ronda = 0, vueltas = new Set(), pinto = 0, abiertos = new Set(['rot']), verPct = true;
const recordar = () => localStorage.setItem(G, JSON.stringify({ tipo }));
const nomDep = (d) => d === 'CAMPANA' ? 'Campana' : 'Escobar 2', deps = () => todos ? DEPS : [estado.dep], donde = () => todos ? 'Campana y Escobar 2' : nomDep(estado.dep);
const inicial = () => { const h = new Date(), m = new Date(h.getFullYear(), h.getMonth() - 1, 1); P = tipo === 'M' ? periodo('M', m.getFullYear(), m.getMonth()) : periodo(tipo, h.getFullYear(), Math.floor(h.getMonth() / LARGO[tipo])); };
const f1 = (v, d = 0) => v === null || v === undefined || isNaN(v) ? '—' : Number(v).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
const hm = (m) => m === null ? '—' : m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : Math.round(m) + ' min';
const nom = (c, d) => corto(d || (estado.maestro && estado.maestro[c] && estado.maestro[c].descripcion) || c), mesT = (m) => MES[+m.slice(5) - 1], mesL = (m) => MESL[+m.slice(5) - 1].toLowerCase();
const f2 = (s) => ddmm(aFecha(s)), semT = (k) => { const [a, s] = k.split('-').map(Number), l = lunesDe(a, s), h = new Date(l); h.setDate(h.getDate() + 6); return `Semana ${s} · ${ddmm(l)} al ${ddmm(h)}`; };

export function montar(e) { caja = e; if (!P) inicial(); marco(); }
export const hayCarga = () => false;
export function limpiar() { D = DA = null; vueltas.clear(); }
export function actualizar(q) { if (!caja || !caja.isConnected) return; if (q === 'deposito') { todos = false; marco(); } else if (q === 'maestro') pintar(); }

function marco() { turno++; caja.innerHTML = '<div id="rep"></div>'; resumen(); }

// Suma por producto para no repetirlo en los textos.
const porProd = (L, c, d, b) => { const o = new Map(); L.forEach((x) => { const t = nom(x[c], x[d]); o.set(t, (o.get(t) || 0) + x[b]); }); return [...o].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([t, v]) => `${t} (${f1(v)})`).join(' · '); };
const tabla = (cab, L) => `<div class="tab"><table><thead><tr>${cab.map((c) => c[0] === '>' ? `<th class="r">${c.slice(1)}` : `<th>${c}`).join('')}</tr></thead><tbody>${L.map((f) => `<tr>${f.map((c, i) => `<td${cab[i][0] === '>' ? ' class="r"' : ''}>${c}`).join('')}</tr>`).join('')}</tbody></table></div>`;

// ---------- Resumen ----------
function resumen() {
  $('#rep').innerHTML = `<div class="ctrl"><div class="seg4" role="group" aria-label="Período">${[['M', 'Mes'], ['T', 'Trimestre'], ['S', 'Semestre'], ['A', 'Año']].map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === tipo}">${t}</button>`).join('')}</div>
  <div class="paso"><button class="ico" data-p="-1" aria-label="Período anterior"><svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg></button><b id="perN"></b><button class="ico" data-p="1" aria-label="Período siguiente"><svg viewBox="0 0 24 24"><path d="m10 6 6 6-6 6"/></svg></button></div>
  ${puedeCambiarDep() ? `<div class="seg4 dos2" role="group" aria-label="Alcance"><button data-a="0" aria-pressed="${!todos}">Solo ${nomDep(estado.dep)}</button><button data-a="1" aria-pressed="${todos}">General</button></div>` : ''}</div><div id="cargando" class="cargando" role="status"></div><div id="res"></div>`;
  $$('[data-k]').forEach((b) => b.onclick = () => { tipo = b.dataset.k; recordar(); inicial(); resumen(); });
  $$('[data-a]').forEach((b) => b.onclick = () => { todos = b.dataset.a === '1'; resumen(); });
  $$('[data-p]').forEach((b) => b.onclick = () => { const x = b.dataset.p < 0 ? anterior(P) : siguiente(P); if (!x.meses.length || x.anio < 2026) return; P = x; pedir(); });
  pedir();
}
async function pedir(forzar) {
  const t = ++turno; D = DA = D12 = R = A = null; vueltas.clear(); ronda = 0; hechos = 0; total = 1;
  $('#perN').textContent = P.nombre; $('[data-p="1"]').disabled = !siguiente(P).meses.length; $('[data-p="-1"]').disabled = anterior(P).anio < 2026;
  $('#res').innerHTML = '<div class="hueco alto"></div><div class="hueco"></div>'; progreso();
  const av = (k) => (d, h, tt) => { if (t !== turno) return; if (k) { DA = d; if (h === tt) pronto(); } else { D = d; hechos = h; total = tt; progreso(); pronto(); } };
  await cargar(P, deps(), av(0), { forzar }); if (t !== turno) return;
  doce(P, deps()).then((x) => { if (t === turno) { D12 = x; pronto(); } });
  const q = anterior(P); if (q.anio >= 2026) await cargar(q, deps(), av(1), { liviano: P.tipo === 'S' || P.tipo === 'A' });
}
const pronto = () => { clearTimeout(pinto); pinto = setTimeout(pintar, 90); };
function progreso() { const e = $('#cargando'); if (!e) return; e.hidden = hechos >= total; e.innerHTML = `<span>Juntando los datos · ${hechos} de ${total}</span><i style="width:${hechos / total * 100}%"></i>`; }

// Comparación contra el período anterior. menos = bajar es bueno; null = ni bueno ni malo.
function contra(v, a, dec, menos, u = '') { if (v === null || v === undefined || a === null || a === undefined || isNaN(a) || P.curso) return ''; const d = v - a; if (Math.abs(d) < 10 ** -dec / 2) return 'Igual que el anterior'; const c = menos === null ? '' : (d < 0) === menos ? 'bien' : 'peor'; return `<span class="${c}">${d > 0 ? '▲' : '▼'} ${f1(Math.abs(d), dec)}${u}</span> contra el anterior`; }
const objetivos = (r) => [r.kx && ['KXMIL', r.kx.v <= r.kx.lim], r.conf && ['Confiabilidad', r.conf.v >= r.conf.o], r.fefo && ['FEFO', r.fefo.v <= 2], r.perm && r.perm.min !== null && ['Permanencia', r.perm.min <= r.perm.lim]].filter(Boolean);
const top = (L) => L.length ? L.slice(0, 3).map(([a, b]) => [a, b]) : [['Sin casos en el período', '']];

function tarjetas(r, a) {
  const x = a || {}, T = [], F = { via: 'viajes', pal: 'pallets', per: 'perm' };
  // Si a algún mes le falta el dato, se dice: el total no es de todo el período.
  const pon = (id, t, v, s, h, L, c) => { if (hechos >= total && F[id]) { const m = P.meses.filter((q) => deps().every((d) => { const o = D[d][F[id]], y = o && o[q]; return y && (id !== 'pal' || y.i || y.e); })).length; if (m < P.meses.length) s = `Con datos de ${m} de ${P.meses.length} meses`; } T.push({ id, t, v, s, h, L, c }); };
  if (r.viajes) pon('via', 'Viajes', f1(r.viajes.i + r.viajes.e), contra(r.viajes.i + r.viajes.e, x.viajes && x.viajes.i + x.viajes.e, 0, null) || 'Cargados en la app', 'Viajes de la app', [['Ingresos', f1(r.viajes.i)], ['Egresos', f1(r.viajes.e)]], 'a');
  if (r.pallets) pon('pal', 'Pallets movidos', f1(r.pallets.i + r.pallets.e), contra(r.pallets.i + r.pallets.e, x.pallets && x.pallets.i + x.pallets.e, 0, null) || 'Según SAP', 'Según movimientos SAP', [['Entraron', f1(r.pallets.i)], ['Salieron', f1(r.pallets.e)], ['Diferencia', f1(r.pallets.i - r.pallets.e)]], 'a');
  if (r.stock) pon('sto', 'Stock promedio', f1(r.stock.prom), contra(r.stock.prom, x.stock && x.stock.prom, 0, null) || `Pallets · ${f1(r.stock.prom / r.stock.cap * 100, 1)}% de ocupación`, 'Pallets por día', [['Máximo · ' + f2(r.stock.max.f), f1(r.stock.max.v)], ['Mínimo · ' + f2(r.stock.min.f), f1(r.stock.min.v)]], 'm');
  if (r.perm && r.perm.min !== null) pon('per', 'Permanencia de camiones', hm(r.perm.min), contra(r.perm.min, x.perm && x.perm.min, 0, true, ' min') || 'Promedio · límite ' + hm(r.perm.lim), `${f1(r.perm.exc)} de ${f1(r.perm.reg)} fuera del límite`, top(r.perm.tr.map(([q, v]) => [q, f1(v)])), r.perm.min > r.perm.lim ? 'r' : 'm');
  if (r.rot) pon('rot', 'Bultos rotos', f1(r.rot.op + r.rot.es), contra(r.rot.op + r.rot.es, x.rot && x.rot.op + x.rot.es, 0, true) || 'Operativa + estiba', 'Lo que más se rompió', top(r.rot.prod.filter((q) => q.t).map((q) => [nom(q.c, q.d), f1(q.t)])), 'y');
  if (r.kx) pon('kx', 'KXMIL', f1(r.kx.v, 3) + '%', contra(r.kx.v, x.kx && x.kx.v, 3, true) || 'Límite ' + f1(r.kx.lim, 3) + '%', `Límite ${f1(r.kx.lim, 3)}% · ${f1(r.kx.limB)} bultos`, [['Operativa', f1(r.kx.op)], ['Estiba', f1(r.kx.es)], ['Diferencia 4003', f1(r.kx.di)]], r.kx.v > r.kx.lim ? 'r' : 'm');
  if (r.conf) pon('con', 'Confiabilidad', f1(r.conf.v, 2) + '%', contra(r.conf.v, x.conf && x.conf.v, 2, false) || 'Objetivo ' + f1(r.conf.o, 1) + '%', r.conf.L.length > 1 ? 'Inventarios más bajos' : 'Inventario', [...r.conf.L].sort((p, q) => p.v - q.v).slice(0, 3).map((q) => [(todos ? nomDep(q.dep) + ' · ' : '') + (q.f || mesT(q.m)), f1(q.v, 2) + '%']), r.conf.v < r.conf.o ? 'r' : 'm');
  if (r.fefo) pon('fef', 'Errores FEFO', f1(r.fefo.v, 2) + '%', contra(r.fefo.v, x.fefo && x.fefo.v, 2, true) || 'Promedio semanal · límite 2%', `${r.fefo.mal.length} de ${r.fefo.L.length} semanas con error`, top(r.fefo.mal.map((q) => [(todos ? nomDep(q.dep) + ' · ' : '') + 'Semana ' + +q.s.slice(5), f1(q.v, 2) + '%'])), r.fefo.v > 2 ? 'r' : r.fefo.mal.length ? 'y' : 'm');
  if (r.crit) pon('cri', 'Críticos', f1(r.crit.n), `Desde el ${f2(r.crit.desde)} · ${f1(r.crit.res)} resueltos`, 'Con más bultos', top(r.crit.L.map((q) => [nom(q.codigo, q.descripcion), f1(q.bultos)])), 'n');
  if (r.crit && r.crit.ven.length) pon('ven', 'Vencidos', f1(r.crit.ven.length), `${f1(r.crit.ven.reduce((s, q) => s + q.bultos, 0))} bultos`, 'Qué venció', top(r.crit.ven.map((q) => [nom(q.codigo, q.descripcion), f1(q.bultos)])), 'r');
  else if (r.ven) pon('ven', 'Vencidos a derrame', f1(r.ven.length), `${f1(r.ven.reduce((s, q) => s + q.b, 0))} bultos con vencimiento en el período`, 'Qué venció', top(r.ven.map((q) => [nom(q.c, q.d), f1(q.b)])), 'r');
  if (r.der) pon('der', 'Derrames', f1(r.der.n), `${r.der.n === 1 ? 'Viaje' : 'Viajes'} · ${f1(r.der.box)} box`, 'Salidas', top([...r.der.L].reverse().map((q) => [f2(q.f) + (q.de ? ' · ' + q.de : ''), q.box === null ? 's/d' : f1(q.box) + ' box'])), 'n');
  if (r.rb && r.rb.prom !== null) pon('rb', 'Red Bull por día', f1(r.rb.prom), 'Pallets promedio de la cuenta', 'Pallets de la cuenta', [['Máximo · ' + f2(r.rb.max.f), f1(r.rb.max.v)], ...(r.rb.det ? [['Contenedores', f1(r.rb.det.contenedores)], ['Reprocesados', f1(r.rb.det.palletsReprocesados)]] : r.rb.top.slice(0, 2).map((q) => [corto(q.d), f1(q.v)]))], 'a');
  return T;
}

// ---------- Conclusiones: cada una con su número. Primero lo que está mal ----------
function conclusiones(r, a) {
  const L = [], pon = (peso, c, t, s) => L.push({ peso, c, t, s }), N = P.meses.length, corre = P.curso && P.van < P.total;
  if (r.kx) {
    const m = r.kx.limB - r.kx.tot, x = r.kx.L.filter((q) => q.tot > q.lim), ult = r.kx.L;
    if (r.kx.v > r.kx.lim) pon(100, 'r', `KXMIL por encima del límite: ${f1(r.kx.v, 3)}% contra ${f1(r.kx.lim, 3)}%`, `Se perdieron ${f1(r.kx.tot)} bultos; el máximo era ${f1(r.kx.limB)}.`);
    else pon(x.length ? 60 : 20, x.length ? 'y' : 'm', `KXMIL dentro del límite: ${f1(r.kx.v, 3)}%`, `${corre ? 'Hasta ahora quedan' : 'Quedaron'} ${f1(m)} bultos de margen.${x.length && N > 1 ? ' Se pasó en ' + x.map((q) => mesL(q.m) + (todos ? ' (' + nomDep(q.dep) + ')' : '')).join(', ') + '.' : ''}`);
    if (!todos && ult.length >= 3) { const k = ult.slice(-3).map((q) => q.tot / q.sal); if (k[0] < k[1] && k[1] < k[2] && k[2] * 100 > r.kx.lim / 2) pon(75, 'y', 'El KXMIL sube hace tres inventarios', `De ${f1(k[0] * 100, 3)}% en ${mesL(ult.at(-3).m)} a ${f1(k[2] * 100, 3)}% en ${mesL(ult.at(-1).m)}.`); else if (k[0] > k[1] && k[1] > k[2]) pon(35, 'm', 'El KXMIL baja hace tres inventarios', `De ${f1(k[0] * 100, 3)}% en ${mesL(ult.at(-3).m)} a ${f1(k[2] * 100, 3)}% en ${mesL(ult.at(-1).m)}.`); }
  }
  if (r.rot && r.rot.op + r.rot.es) {
    const t = r.rot.op + r.rot.es, q = r.rot.prod[0], rep = r.rot.prod.filter((x) => x.n >= Math.max(2, Math.ceil(N / 2))).slice(0, 3), pm = P.meses.map((m) => [m, r.rot.L.reduce((s, z) => s + (z.m === m && (z.k === 'op' || z.k === 'es') ? z.b : 0), 0)]);
    if (N > 1) { const o = [...pm].sort((x, y) => y[1] - x[1]); if (o[0][1] > o.at(-1)[1]) pon(48, 'a', `${MESL[+o[0][0].slice(5) - 1]} fue el mes con más rotura: ${f1(o[0][1])} bultos`, `El mejor fue ${mesL(o.at(-1)[0])}, con ${f1(o.at(-1)[1])}.${corre && P.van > 20 ? ` A este ritmo, el período cerraría cerca de ${f1(t / P.van * P.total)}.` : ''}`); }
    if (N > 1 && rep.length) pon(70, 'y', `Se rompe seguido: ${nom(rep[0].c, rep[0].d)}`, `Tuvo rotura en ${rep[0].n} de ${N} meses (${f1(rep[0].t)} bultos).${rep.length > 1 ? ' También ' + rep.slice(1).map((x) => nom(x.c, x.d)).join(' y ') + '.' : ''}`);
    else if (q && q.t / t >= .3 && q.t >= 10) pon(65, 'y', `${nom(q.c, q.d)} explica el ${f1(q.t / t * 100)}% de la rotura`, `${f1(q.t)} de ${f1(t)} bultos: ${f1(q.es)} de estiba y ${f1(q.op)} operativa.`);
    const ra = a && a.rot && a.rot.op + a.rot.es; if (!P.curso && ra > 20 && Math.abs(t / ra - 1) >= .25) pon(t > ra ? 62 : 38, t > ra ? 'y' : 'm', `La rotura ${t > ra ? 'subió' : 'bajó'} ${f1(Math.abs(t / ra - 1) * 100)}%`, `De ${f1(ra)} a ${f1(t)} bultos contra el período anterior.`);
  }
  if (r.conf) { const b = r.conf.L.filter((x) => x.v < x.o); if (b.length) pon(90, 'r', `Confiabilidad por debajo del objetivo en ${b.length} de ${r.conf.L.length} ${r.conf.L.length === 1 ? 'inventario' : 'inventarios'}`, b.slice(0, 3).map((x) => `${todos ? nomDep(x.dep) + ', ' : ''}${mesL(x.m)}: ${f1(x.v, 2)}%`).join(' · ')); else pon(18, 'm', `Confiabilidad en objetivo: ${f1(r.conf.v, 2)}%`, `${r.conf.L.length} ${r.conf.L.length === 1 ? 'inventario' : 'inventarios'}, todos en ${f1(r.conf.o, 1)}% o más.`); }
  if (r.fefo && r.fefo.mal.length) { const m = r.fefo.mal[0], s = r.fefo.mal.filter((x) => x.v > 2); pon(s.length ? 85 : 45, s.length ? 'r' : 'y', `${r.fefo.mal.length} ${r.fefo.mal.length === 1 ? 'semana' : 'semanas'} con errores FEFO`, `La peor fue la ${+m.s.slice(5)}${todos ? ' en ' + nomDep(m.dep) : ''}, con ${f1(m.v, 2)}%${m.det[0] ? ': ' + corto(m.det[0].descripcion || m.det[0].codigo) : ''}.`); }
  if (r.perm && r.perm.min !== null) { const p = r.perm.exc / r.perm.reg * 100; r.perm.min > r.perm.lim ? pon(80, 'r', `Los camiones estuvieron ${hm(r.perm.min)} en promedio`, `El límite es ${hm(r.perm.lim)}. ${f1(r.perm.exc)} de ${f1(r.perm.reg)} viajes lo pasaron o están sin revisar.`) : pon(p > 10 ? 50 : 15, p > 10 ? 'y' : 'm', `Permanencia dentro del límite: ${hm(r.perm.min)}`, `${f1(p)}% de los viajes pasó el límite o está sin revisar${r.perm.tr[0] ? '; el transportista con más casos es ' + r.perm.tr[0][0] : ''}.`); }
  if (r.crit && r.crit.ven.length) pon(95, 'r', `Vencieron ${f1(r.crit.ven.reduce((s, x) => s + x.bultos, 0))} bultos`, porProd(r.crit.ven, 'codigo', 'descripcion', 'bultos'));
  else if (r.ven) pon(88, 'r', `Vencieron ${f1(r.ven.reduce((s, x) => s + x.b, 0))} bultos que pasaron a derrame`, porProd(r.ven, 'c', 'd', 'b'));
  if (r.stock) {
    const pr = r.stock.prom / r.stock.cap * 100, mx = r.stock.max.v / r.stock.cap * 100, pa = a && a.stock && a.stock.prom / a.stock.cap * 100;
    if (pr >= 85) pon(pr >= 95 ? 92 : 72, pr >= 95 ? 'r' : 'y', `Ocupación alta: ${f1(pr, 1)}% promedio`, `Llegó a ${f1(mx, 1)}% el ${f2(r.stock.max.f)} (${f1(r.stock.max.v)} pallets de ${f1(r.stock.cap)}).`);
    else { const M = porMes(r); if (N > 1 && M.length > 1 && Math.abs(M.at(-1)[1] - M[0][1]) >= 10) pon(52, 'a', `La ocupación ${M.at(-1)[1] > M[0][1] ? 'subió' : 'bajó'} de ${f1(M[0][1], 1)}% a ${f1(M.at(-1)[1], 1)}%`, `Promedio de ${mesL(M[0][0])} contra ${mesL(M.at(-1)[0])}. El pico fue ${f1(mx, 1)}%, el ${f2(r.stock.max.f)}.`); else if (N === 1 && !P.curso && pa && Math.abs(pr - pa) >= 5) pon(52, 'a', `La ocupación ${pr > pa ? 'subió' : 'bajó'} de ${f1(pa, 1)}% a ${f1(pr, 1)}%`, `El pico fue ${f1(mx, 1)}%, el ${f2(r.stock.max.f)}.`); }
    const l = r.stock.prod.filter((x) => x.prom >= 50 && !x.rev && !/RED BULL|ENVASE|ESQUELETO/.test(x.cat || '') && (x.dias === null || x.dias > 180)).sort((x, y) => y.prom - x.prom)[0]; if (l) pon(55, 'y', `Casi no rota: ${nom(l.c, l.d)}`, `${f1(l.prom)} pallets promedio y salieron ${f1(l.sal)}.`); }
  return L.sort((x, y) => y.peso - x.peso).slice(0, 5);
}

// ---------- Gráficos ----------
const COL = { a: 'var(--in)', m: 'var(--out)', y: 'var(--outT)', r: 'var(--mal)' };
const lienzo = (W, H, t, x) => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t)}">${x}</svg>`;
function barras(W, H, t, lab, S, o = {}) { // S: [{c, v[]}] lado a lado, o apiladas
  const b = H - 20, N = lab.length, tot = lab.map((_, i) => o.api ? S.reduce((s, x) => s + (x.v[i] || 0), 0) : Math.max(...S.map((x) => x.v[i] || 0))), M = Math.max(...tot, o.lim || 0) || 1, k = (b - 18) / M, w = W / N, an = Math.min(o.api || S.length === 1 ? 54 : 60, w * .76), fm = o.f || ((v) => v >= 10000 ? f1(v / 1000, 1) + 'k' : f1(v, o.d || 0)); let x = '';
  lab.forEach((l, i) => {
    const cx = w * (i + .5); let y = b;
    S.forEach((s, j) => { const v = s.v[i]; if (!v) return; const h = Math.max(2, v * k), aw = o.api ? an : an / S.length - (S.length > 1 ? 2 : 0), bx = o.api ? cx - an / 2 : cx - an / 2 + j * an / S.length + (S.length > 1 ? 1 : 0); y = o.api ? y - h : b - h; const r = Math.min(5, aw / 2, h); x += `<path class="ba" style="fill:${COL[o.col ? o.col(v, i) : s.c]}" d="M${bx} ${y + h}v${r - h}q0-${r} ${r}-${r}h${aw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`; if (!o.api && (o.siempre || N * S.length <= 14 || aw > 24)) x += `<text class="num"${o.fs ? ` style="font-size:${o.fs}px"` : ''} x="${bx + aw / 2}" y="${y - 5}">${fm(v)}</text>`; });
    if (o.api && tot[i]) x += `<text class="num" x="${cx}" y="${y - 5}">${fm(tot[i])}</text>`; x += `<text x="${cx}" y="${H - 4}">${l}</text>`;
  });
  if (o.lim) { const y = b - o.lim * k; x += `<path style="stroke:var(--ojo);stroke-width:1.6;stroke-dasharray:6 4" d="M0 ${y}H${W}"/><text class="num" style="fill:var(--ojo);text-anchor:start" x="2" y="${y - 5}">${o.lt}</text>`; }
  return lienzo(W, H, t, x);
}
function area(W, H, t, L, c = 'm', { d = 0, u = '' } = {}) { const b = H - 20, V = L.map((x) => x.v), M = Math.max(...V) || 1, k = (b - 22) / M, X = (i) => 6 + i * (W - 12) / Math.max(1, L.length - 1), p = L.map((x, i) => `${X(i).toFixed(1)} ${(b - x.v * k).toFixed(1)}`).join('L'), a = V.indexOf(M), z = V.length - 1, fin = (i) => i < 3 ? 'start' : i > z - 3 ? 'end' : 'middle'; const pr = V.reduce((s, v) => s + v, 0) / V.length, yp = b - pr * k;
  return lienzo(W, H, t, `<path style="fill:${COL[c]};opacity:.2;stroke:none" d="M${p}L${X(z)} ${b}L6 ${b}Z"/><path style="stroke:${COL[c]};stroke-width:2.6" d="M${p}"/><path style="stroke:var(--ojo);stroke-width:1.4;stroke-dasharray:6 4" d="M0 ${yp}H${W}"/><text class="num" style="fill:var(--ojo);text-anchor:start" x="2" y="${yp + 14}">Promedio ${f1(pr, d)}${u}</text><circle class="pico" cx="${X(a)}" cy="${b - M * k}" r="4"/><text class="num" style="text-anchor:${fin(a)}" x="${X(a)}" y="${b - M * k - 8}">${f1(M, d)}${u}</text><text style="text-anchor:start" x="2" y="${H - 4}">${f2(L[0].f)}</text><text style="text-anchor:end" x="${W - 2}" y="${H - 4}">${f2(L[z].f)}</text>`); }
// Eje de tiempo: semanas en un mes; meses en lo demás.
function eje(f) { if (P.tipo !== 'M') return { lab: P.meses.map(mesT), k: P.meses }; const s = new Set(), e = new Date(P.anio, P.i + 1, 0), h = new Date(); for (let d = new Date(P.anio, P.i, 1); d <= e && d <= h; d.setDate(d.getDate() + 1)) { const x = semana(d); s.add(x.a + '-' + String(x.n).padStart(2, '0')); } const k = [...s]; return { lab: k.map((x) => 'S' + +x.slice(5)), k }; }
function serieDe(src, f, fs) { const E = eje(); return E.k.map((k) => deps().reduce((s, d) => { const o = (D[d] && D[d][src]) || {}; if (P.tipo !== 'M') return s + (o[k] ? f(o[k]) || 0 : 0); return s + Object.values(o).reduce((q, x) => q + (x && x.s && x.s[k] ? fs(x.s[k]) || 0 : 0), 0); }, 0)); }
function graficos(r) {
  const E = eje(), L = [], cu = P.tipo === 'M' ? 'por semana' : 'por mes', pon = (t, s, l, g) => L.push({ t, s, l, g });
  if (r.viajes) pon('Viajes', cu, [['a', 'Ingresos'], ['m', 'Egresos']], (W, H) => barras(W, H, 'Viajes', E.lab, [{ c: 'a', v: serieDe('viajes', (x) => x.i, (x) => x.i) }, { c: 'm', v: serieDe('viajes', (x) => x.e, (x) => x.e) }]));
  if (r.pallets) pon('Pallets', cu + ' · SAP', [['a', 'Entraron'], ['m', 'Salieron']], (W, H) => barras(W, H, 'Pallets', E.lab, [{ c: 'a', v: serieDe('pallets', (x) => x.i, (x) => x.i) }, { c: 'm', v: serieDe('pallets', (x) => x.e, (x) => x.e) }]));
  if (r.rot && r.rot.op + r.rot.es) { const s = (k) => E.k.map((e) => r.rot.L.reduce((q, z) => q + (z.k === k && (P.tipo === 'M' ? z.s : z.m) === e ? z.b : 0), 0)); pon('Roturas', 'bultos ' + cu, [['m', 'Operativa'], ['a', 'Estiba']], (W, H) => barras(W, H, 'Bultos rotos', E.lab, [{ c: 'm', v: s('op') }, { c: 'a', v: s('es') }], { api: 1 })); }
  if (D12) {
    const dd = deps(), lab = D12.M.map(mesT), un = dd.length === 1, pl = (d, i) => un ? 'm' : i ? 'a' : 'm', le = un ? [['m', 'En objetivo'], ['r', 'Fuera']] : [['m', 'Campana'], ['a', 'Escobar 2']], S = (k, f) => dd.map((d, i) => ({ c: pl(d, i), v: D12.M.map((m) => { const x = D12[d][k].find((q) => q.m === m); return x ? f(x) : 0; }) }));
    const C = S('conf', (x) => x.v), K = S('kx', (x) => x.tot / x.sal * 100), ob = 99.5, todosC = C.flatMap((s) => s.v).filter(Boolean), piso = Math.min(ob, Math.floor(Math.min(...todosC, 100) * 10) / 10) - .1, lk = un && D12[dd[0]].kx.at(-1);
    if (todosC.length) pon('Confiabilidad', '12 meses · objetivo 99,5%', le, (W, H) => barras(W, H, 'Confiabilidad de 12 meses', lab, C.map((s) => ({ c: s.c, v: s.v.map((v) => v ? Math.max(.001, v - piso) : 0) })), { siempre: un, lim: ob - piso, lt: '', fs: W < 420 ? 8.6 : 0, f: (v) => f1(v + piso, 2), col: un ? (v) => v + piso < ob ? 'r' : 'm' : null }));
    if (K.some((s) => s.v.some(Boolean))) pon('KXMIL', '12 meses' + (lk ? ' · límite ' + f1(lk.limP, 2) + '%' : ' · % por inventario'), le, (W, H) => barras(W, H, 'KXMIL de 12 meses', lab, K, { siempre: un, fs: W < 420 ? 8.6 : 0, f: (v) => f1(v, 3), ...(lk ? { lim: lk.limP, lt: '', col: (v) => v > lk.limP ? 'r' : 'm' } : {}) }));
  } else if (r.kx && P.tipo !== 'M') { const K = P.meses.map((m) => { const q = r.kx.L.filter((x) => x.m === m), s = q.reduce((a, x) => a + x.sal, 0); return s ? q.reduce((a, x) => a + x.tot, 0) / s * 100 : 0; }); pon('KXMIL', '% por inventario', [['m', 'Dentro'], ['r', 'Fuera']], (W, H) => barras(W, H, 'KXMIL por mes', E.lab, [{ c: 'm', v: K }], { d: 3, lim: r.kx.lim, lt: 'Límite ' + f1(r.kx.lim, 3) + '%', col: (v) => v > r.kx.lim ? 'r' : 'm' })); }
  if (r.perm && r.perm.min !== null) { const s = serieDe('perm', (x) => x.suma, (x) => x.suma), c = serieDe('perm', (x) => x.cont, (x) => x.n); pon('Permanencia', 'minutos promedio ' + cu, [['m', 'Dentro'], ['r', 'Fuera']], (W, H) => barras(W, H, 'Permanencia', E.lab, [{ c: 'm', v: s.map((x, i) => c[i] ? x / c[i] : 0) }], { lim: r.perm.lim, lt: 'Límite 2 h', col: (v) => v > r.perm.lim ? 'r' : 'm' })); }
  if (r.fefo && r.fefo.mal.length) { const M = r.fefo.mal.slice(0, 6); pon('FEFO', 'semanas con error', [['y', 'Hasta 2%'], ['r', 'Más de 2%']], (W, H) => `<ul class="top">${M.map((x) => `<li><span>Semana ${+x.s.slice(5)}${todos ? ' · ' + nomDep(x.dep) : ''}</span><b>${f1(x.v, 2)}%</b><i><u style="width:${Math.max(3, x.v / M[0].v * 100)}%;background:${COL[x.v > 2 ? 'r' : 'y']}"></u></i></li>`).join('')}</ul>`); }
  if (r.crit && r.crit.s.length > 1) pon('Críticos', 'bultos por semana', [['y', 'Bultos en riesgo']], (W, H) => barras(W, H, 'Críticos', r.crit.s.map(([k]) => 'S' + +k.slice(5)), [{ c: 'y', v: r.crit.s.map((x) => x[1]) }]));
  if (r.rb && r.rb.dias.length > 1) pon('Red Bull', 'pallets por día · toda la cuenta', [['a', 'Pallets']], (W, H) => area(W, H, 'Red Bull por día', r.rb.dias, 'a'));
  return L;
}
let GR = [];
function rondar() {
  const c = $('#ronR'); if (!c || !GR.length) return; ronda = ((ronda % GR.length) + GR.length) % GR.length; const an = c.clientWidth || 340, W = Math.round(Math.min(an - 34, 660)), H = 296; c.style.setProperty('--cw', W + 'px'); c.style.setProperty('--ch', H + 'px');
  rueda(c, GR.map((g) => ({ html: `<div class="g-cab"><b>${g.t}</b><small>${g.s}</small><p>${g.l.map(([k, t]) => `<i style="background:${COL[k]}"></i>${t}`).join(' ')}</p></div>` + g.g(W - 22, H - 78) })), ronda, (i) => { ronda = i; rondar(); });
  $$('#ronP button').forEach((b, i) => { i === ronda ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (i === ronda) { const q = b.parentNode; q.scrollLeft = b.offsetLeft - q.clientWidth / 2 + b.clientWidth / 2; } });
}

// ---------- Qué pasó y cuándo ----------
function linea(r) {
  const o = {}, pon = (k, c, t) => { if (k) (o[k] || (o[k] = [])).push([c, t]); }, M = P.tipo === 'M', q = (d) => todos ? ` <small>${nomDep(d)}</small>` : '';
  if (r.fefo) r.fefo.mal.forEach((x) => pon(M ? x.s : x.m, x.v > 2 ? 'r' : 'y', `Error FEFO ${f1(x.v, 2)}%${M ? '' : ' en la semana ' + +x.s.slice(5)}${x.det.length ? ': ' + x.det.slice(0, 2).map((y) => esc(corto(y.descripcion || y.codigo))).join(', ') : ''}${x.com[0] ? ` <em>“${esc(x.com[0])}”</em>` : ''}${q(x.dep)}`));
  if (r.rot) { const s = {}; r.rot.L.forEach((z) => { if (z.k !== 'op' && z.k !== 'es') return; const k = M ? z.s : z.m, y = s[k] || (s[k] = { t: 0, p: {} }); y.t += z.b; y.p[z.c] = (y.p[z.c] || 0) + z.b; }); const V = Object.values(s).map((x) => x.t), me = V.reduce((a, b) => a + b, 0) / (V.length || 1); Object.entries(s).forEach(([k, y]) => { if (y.t < 10) return; const [c, b] = Object.entries(y.p).sort((a, z) => z[1] - a[1])[0], d = (r.rot.prod.find((x) => x.c === c) || {}).d; pon(k, y.t > me * 1.3 ? 'y' : 'a', `${f1(y.t)} bultos rotos. Lo más: ${esc(nom(c, d))} (${f1(b)})`); }); }
  const E = eje(); if (r.perm) { const s = serieDe('perm', (x) => x.suma, (x) => x.suma), c = serieDe('perm', (x) => x.cont, (x) => x.n), e = serieDe('perm', (x) => x.exc, (x) => x.exc); const ep = e.reduce((a, b) => a + b, 0) / (e.filter(Boolean).length || 1); E.k.forEach((k, i) => { if (c[i] && s[i] / c[i] > r.perm.lim) pon(k, 'r', `Permanencia promedio ${hm(s[i] / c[i])}, arriba del límite`); else if (M && e[i] >= 5 && e[i] > ep * 1.4) pon(k, 'y', `${f1(e[i])} camiones con más de 2 h o sin revisar, arriba de lo habitual`); }); }
  if (r.kx && !M) r.kx.L.filter((x) => x.tot > x.lim).forEach((x) => pon(x.m, 'r', `KXMIL ${f1(x.tot / x.sal * 100, 3)}%, arriba del límite${q(x.dep)}`));
  if (r.conf) r.conf.L.forEach((x) => { const f = aFecha(x.f), k = M ? (f && f.getMonth() === P.i ? (() => { const y = semana(f); return y.a + '-' + String(y.n).padStart(2, '0'); })() : null) : x.m; if (M || x.v < x.o) pon(k, x.v < x.o ? 'r' : 'm', `Inventario del ${esc(x.f)}: confiabilidad ${f1(x.v, 2)}%${q(x.dep)}`); });
  if (r.der) r.der.L.forEach((x) => pon(M ? x.s : x.m, 'a', `Derrame el ${f2(x.f)}${x.box ? ': ' + f1(x.box) + ' box' : ''}${x.de ? ' a ' + esc(x.de) : ''}${q(x.dep)}`));
  if (r.crit) r.crit.ven.forEach((x) => { const y = semana(aFecha(x.vencioEl)); pon(M ? y.a + '-' + String(y.n).padStart(2, '0') : x.vencioEl.slice(0, 7), 'r', `Venció ${esc(nom(x.codigo, x.descripcion))}: ${f1(x.bultos)} bultos${q(x.dep)}`); });
  else if (r.ven) r.ven.forEach((x) => pon(M ? x.s : x.f.slice(0, 7), 'r', `Venció ${esc(nom(x.c, x.d))}: ${f1(x.b)} bultos${q(x.dep)}`));
  r.err.forEach((x) => { const y = semana(aFecha(x.fecha)); pon(M ? y.a + '-' + String(y.n).padStart(2, '0') : x.fecha.slice(0, 7), 'r', `Error de depósito: ${esc(x.texto)}${q(x.dep)}`); });
  return E.k.filter((k) => o[k]).map((k) => [M ? semT(k) : MESL[+k.slice(5) - 1], o[k]]);
}

const pleg = (id, t, s, x) => `<details class="vidrio pleg" data-id="${id}"${abiertos.has(id) ? ' open' : ''}><summary><h2>${t}</h2><span>${s}</span></summary>${x}</details>`;
function detalles(r) {
  const d = (x) => todos ? [nomDep(x.dep)] : [], cd = todos ? ['Depósito'] : [], L = [];
  if (r.rot && r.rot.prod.length) L.push(pleg('rot', 'Roturas por producto', f1(r.rot.op + r.rot.es) + ' bultos', tabla(['Producto', '>Operativa', '>Estiba', '>Total'], r.rot.prod.filter((x) => x.t).slice(0, 12).map((x) => [esc(nom(x.c, x.d)), f1(x.op), f1(x.es), `<b>${f1(x.t)}</b>`])) + (r.rot.ip || r.rot.otros.length ? `<p class="nota">Aparte, sin contar en rotura: ${[...(r.rot.ip ? [['Incidentes IP', r.rot.ip]] : []), ...r.rot.otros].map(([k, v]) => `${esc(k.charAt(0) + k.slice(1).toLowerCase().replace(/^ncidentes ip/, 'ncidentes IP'))}, ${f1(v)} bultos`).join(' · ')}.</p>` : '')));
  if (r.stock) { const V = r.stock.prod.filter((x) => x.sal >= 1 || x.prom >= 15), q = V.slice().sort((a, b) => b.sal - a.sal).slice(0, 10), l = V.filter((x) => !x.rev && x.prom >= 15 && !/RED BULL|ENVASE|ESQUELETO/.test(x.cat || '') && !q.includes(x)).sort((a, b) => (b.dias || 9999) - (a.dias || 9999) || b.prom - a.prom).slice(0, 8), f = (x) => [esc(nom(x.c, x.d)), f1(x.sal), f1(x.prom), x.rev ? '<em class="espera">revisar</em>' : x.dias === null ? 'sin salida' : x.dias > 365 ? '+365' : f1(x.dias)], c = ['Producto', '>Salió', '>Stock', '>Días']; L.push(pleg('gir', 'Rotación por producto', 'pallets', `<p class="rot-t sep">Los que más salen</p>${tabla(c, q.map(f))}${l.length ? `<p class="rot-t sep">Los que menos rotan</p>${tabla(c, l.map(f))}` : ''}<p class="nota">En pallets. Stock es el promedio del período; Días es ese stock dividido por lo que sale por día, y es aproximado.</p>`)); }
  if (r.fefo && r.fefo.mal.length) L.push(pleg('fef', 'Errores FEFO', r.fefo.mal.length + (r.fefo.mal.length === 1 ? ' semana' : ' semanas'), r.fefo.mal.map((x) => `<div class="fila alta"><span>Semana ${+x.s.slice(5)}${todos ? ' · ' + nomDep(x.dep) : ''}</span><b class="${x.v > 2 ? 'rojo' : ''}">${f1(x.v, 2)}%</b>${x.det.map((y) => `<small>${esc(corto(y.descripcion || y.codigo))}: salió ${esc(y.vtoSalio)} y debía salir ${esc(y.vtoDebio)}${y.cantidad ? ` · ${f1(y.cantidad)} bultos` : ''}${y.observacion ? ' · ' + esc(y.observacion) : ''}</small>`).join('')}${x.com.map((c) => `<small>“${esc(c)}”</small>`).join('')}</div>`).join('')));
  if (r.conf || r.kx) { const K = new Map(); (r.conf ? r.conf.L : []).forEach((x) => K.set(x.dep + x.m, { dep: x.dep, m: x.m, c: x })); (r.kx ? r.kx.L : []).forEach((x) => { const o = K.get(x.dep + x.m) || { dep: x.dep, m: x.m }; o.k = x; K.set(x.dep + x.m, o); }); const cq = (o) => r.kx && r.kx.cmq.find((x) => x.dep === o.dep && x.m === o.m);
    L.push(pleg('inv', 'Inventarios y KXMIL', K.size + (K.size === 1 ? ' inventario' : ' inventarios'), tabla(['Inventario', '>Confiab.', '>KXMIL', '>CMQ'], [...K.values()].sort((a, b) => a.m < b.m ? -1 : 1).map((o) => [`${mesT(o.m)}${todos ? ' · ' + nomDep(o.dep) : ''}<br><small>${o.k ? `${f2(o.k.d)} al ${o.k.ab ? 'sin cerrar' : f2(o.k.h)} · límite ${f1(o.k.limP, 2)}%` : esc(o.c.f)}</small>`, o.c ? `<span class="${o.c.v < o.c.o ? 'rojo' : ''}">${f1(o.c.v, 2)}%</span>` : '—', o.k ? `<span class="${o.k.tot > o.k.lim ? 'rojo' : ''}">${f1(o.k.tot / o.k.sal * 100, 3)}%</span>` : '—', cq(o) ? f1(cq(o).v, 3) + '%' : '—'])) + '<p class="nota">CMQ: el KXMIL que informa CMQ, cargado a mano. KXMIL y confiabilidad se miden de inventario a inventario, no por mes calendario.</p>' + (r.kx ? r.kx.cmq.filter((x) => x.o).map((x) => `<p class="nota">${mesT(x.m)}${todos ? ' · ' + nomDep(x.dep) : ''}: “${esc(x.o)}”</p>`).join('') : ''))); }
  if (r.crit) L.push(pleg('cri', 'Críticos y vencidos', `desde el ${f2(r.crit.desde)}`, tabla(['Producto', '>Bultos', 'Cómo quedó'], r.crit.L.slice(0, 20).map((x) => [`${esc(nom(x.codigo, x.descripcion))}<br><small>${todos ? nomDep(x.dep) + ' · ' : ''}vence ${ddmm(aFecha(x.vto))}/${x.vto.slice(2, 4)}</small>`, f1(x.bultos), x.vencioEl ? `<span class="rojo">Venció el ${f2(x.vencioEl)}</span>` : x.resuelto ? `Resuelto el ${f2(x.hasta)}` : { B: 'Bloqueado CD', W: 'Waiver vigente', N: 'Necesita waiver', Q: 'Bloquea en 15 días', P: 'Vence en 30 días' }[x.estado] || '']))));
  else if (r.ven) L.push(pleg('cri', 'Vencidos que pasaron a derrame', f1(r.ven.reduce((s, x) => s + x.b, 0)) + ' bultos', tabla(['Producto', ...cd, 'Venció', '>Bultos', 'Estado'], r.ven.map((x) => [esc(nom(x.c, x.d)), ...d(x), f2(x.f), f1(x.b), x.e ? 'Enviado' : 'En depósito']))));
  if (r.der) L.push(pleg('der', 'Derrames', r.der.n + (r.der.n === 1 ? ' viaje' : ' viajes'), tabla(['Fecha', ...cd, 'Destino', '>Bultos', '>Box'], r.der.L.map((x) => [f2(x.f), ...d(x), esc(x.de) || '—', x.b ? f1(x.b) : '—', x.box === null ? 's/d' : f1(x.box)]))));
  if (r.rb) { const t = r.rb.det; L.push(pleg('rb', 'Red Bull', r.rb.prom === null ? '' : f1(r.rb.prom) + ' pallets por día', (t ? `<dl class="datos">${[['Contenedores ingresados', t.contenedores], ['Pallets ingresados', t.palletsIngresados], ['Pallets reprocesados', t.palletsReprocesados], ['Rotura por reproceso', t.rotReproceso], ['Rotura operativa', t.rotOperativa], ['Rotura de contenedor', t.rotContenedor]].map(([k, v]) => `<div><dt>${k}</dt><dd>${f1(v)}${/Rotura/.test(k) ? ' bultos' : ''}</dd></div>`).join('')}</dl>` : '') + (r.rb.top.length ? tabla(['Producto', '>Pallets por día'], r.rb.top.map((x) => [esc(corto(x.d)), f1(x.v, 1)])) : '') + '<p class="nota">El stock diario es el de toda la cuenta Red Bull, como en Histórico Red Bull.</p>')); }
  if (r.err.length) L.push(pleg('err', 'Errores de depósito', r.err.length, r.err.map((x) => `<div class="fila alta"><span>${esc(x.texto)}</span><b>${f2(x.fecha)}</b><small>${todos ? nomDep(x.dep) + ' · ' : ''}${esc(x.comentario || x.usuario)}</small></div>`).join('')));
  return L.join('');
}
function comparar() {
  const [a, b] = DEPS.map((d) => resumir(D, [d], P)), F = [];
  const pon = (t, k, f, mejor) => { if (!a[k] && !b[k]) return; const x = a[k] ? f(a[k]) : null, y = b[k] ? f(b[k]) : null, g = mejor && x && y && x[0] !== y[0] ? ((x[0] < y[0]) === (mejor < 0) ? 0 : 1) : -1; F.push([t, ...[x, y].map((v, i) => v ? (g === i ? `<b class="gana">${v[1]}</b>` : v[1]) : '—')]); };
  pon('Viajes', 'viajes', (x) => [x.i + x.e, f1(x.i + x.e)]); pon('Pallets que entraron', 'pallets', (x) => [x.i, f1(x.i)]); pon('Pallets que salieron', 'pallets', (x) => [x.e, f1(x.e)]); pon('Ocupación ahora', 'ocup', (x) => [x.pal, f1(x.pal / x.cap * 100, 1) + '%']); pon('Ocupación promedio', 'stock', (x) => [x.prom, f1(x.prom / x.cap * 100, 1) + '%']); pon('Stock promedio', 'stock', (x) => [x.prom, f1(x.prom)]);
  pon('Permanencia', 'perm', (x) => [x.min, hm(x.min)], -1); pon('Bultos rotos', 'rot', (x) => [x.op + x.es, f1(x.op + x.es)]); pon('KXMIL', 'kx', (x) => [x.v, f1(x.v, 3) + '%'], -1); pon('Confiabilidad', 'conf', (x) => [x.v, f1(x.v, 2) + '%'], 1); pon('Errores FEFO', 'fefo', (x) => [x.v, f1(x.v, 2) + '%'], -1); pon('Críticos', 'crit', (x) => [x.n, f1(x.n)]); pon('Viajes de derrame', 'der', (x) => [x.n, f1(x.n)]);
  return `<section class="vidrio"><h2>Lado a lado</h2>${tabla(['', '>Campana', '>Escobar 2'], F)}<p class="nota">En verde, el mejor de los dos cuando la comparación es justa.</p></section>`;
}

// ---------- Ocupación: la de ahora y cómo evolucionó, en % y en pallets ----------
function porMes(r) { const o = {}; r.stock.dias.forEach((x) => { const k = x.f.slice(0, 7), y = o[k] || (o[k] = [0, 0]); y[0] += x.v; y[1]++; }); return Object.keys(o).sort().map((k) => [k, o[k][0] / o[k][1] / r.stock.cap * 100, o[k][0] / o[k][1]]); }
const nave = (x) => (x.rack ? 'Racks' : 'Nave ' + x.n) + (todos ? ' · ' + nomDep(x.dep) : ''), tono = (p) => p >= 95 ? 'r' : p >= 85 ? 'y' : 'm';
function ocupacion(r) {
  if (!r.ocup && !r.stock) return ''; const o = r.ocup, s = r.stock, p = o && o.pal / o.cap * 100;
  return `<section class="vidrio ocu"><h2>Ocupación</h2>${o ? `<div class="ocu-a"><div><p class="ocu-n" style="color:${COL[tono(p)]}">${f1(p, 1)}<small>%</small></p><p class="sub">Ahora · ${f1(o.pal)} de ${f1(o.cap)} pallets</p></div><div class="ocu-n2">${s ? `<p><b>${f1(s.prom / s.cap * 100, 1)}%</b>Promedio · ${f1(s.prom)} pallets</p><p><b>${f1(s.max.v / s.cap * 100, 1)}%</b>Pico el ${f2(s.max.f)} · ${f1(s.max.v)}</p>` : ''}</div></div>
  <ul class="ocu-b">${o.naves.map((x) => `<li><span>${esc(nave(x))}</span><b>${f1(x.pct, 1)}%</b><i><u style="width:${Math.min(100, x.pct)}%;background:${COL[tono(x.pct)]}"></u></i><small>${f1(x.pal)} de ${f1(x.cap)}</small></li>`).join('')}</ul>` : ''}
  ${s ? `<div class="ocu-c"><h3>${P.tipo === 'M' ? 'Día por día' : 'Promedio de cada mes'}</h3><div class="seg4 dos2" role="group" aria-label="Unidad"><button data-u="1" aria-pressed="${verPct}">%</button><button data-u="0" aria-pressed="${!verPct}">Pallets</button></div></div><div id="evo" class="graf evo"></div><p class="nota">${s.real ? `Desde el ${f2(s.real)} es el Layout real de cada mañana. Lo anterior se estima` : 'Se estima'} con los movimientos de SAP, sin insumos, y se emparejó con el Layout real.</p>` : ''}</section>`;
}
function evolucion() {
  const e = $('#evo'); if (!e || !R || !R.stock) return; const s = R.stock, W = e.clientWidth, H = 230, k = verPct ? 100 / s.cap : 1, u = verPct ? '%' : '', d = verPct ? 1 : 0;
  if (P.tipo === 'M' && s.dias.length > 1) e.innerHTML = area(W, H, 'Ocupación por día', s.dias.map((x) => ({ f: x.f, v: x.v * k })), 'm', { d, u });
  else { const M = porMes(s ? R : null); e.innerHTML = barras(W, H, 'Ocupación por mes', M.map((x) => mesT(x[0])), [{ c: 'm', v: M.map((x) => x[verPct ? 1 : 2]) }], { f: (v) => verPct ? f1(v, W < 420 && M.length > 7 ? 0 : 1) + (M.length > 7 && W < 420 ? '' : '%') : W < 420 && M.length > 7 ? Math.round(v / 1000) + 'k' : f1(v), col: (v, i) => tono(M[i][1]), siempre: 1 }); }
}

function pintar() {
  const e = $('#res'); if (!e || !D) return;
  R = resumir(D, deps(), P); A = DA ? resumir(DA, deps(), anterior(P)) : null; const T = tarjetas(R, A), O = objetivos(R), C = conclusiones(R, A), listo = hechos >= total; GR = graficos(R);
  if (!T.length) { if (listo) e.innerHTML = `<section class="vidrio"><p class="nada">No hay datos de ${esc(P.nombre)} en ${donde()}.</p></section>`; return; }
  const bien = O.filter((x) => x[1]).length, LT = linea(R), mal = [...new Set(deps().flatMap((d) => D[d].errores.map((x) => x.split(' ')[0])))], y = scrollY, NF = { viajes: 'viajes', pallets: 'pallets movidos', perm: 'permanencia', rot: 'roturas', rb: 'Red Bull', kx: 'KXMIL', cmq: 'KXMIL de CMQ', conf: 'confiabilidad', fefo: 'FEFO', der: 'derrames', ven: 'vencidos', extra: 'stock y rotación', foto: 'críticos', ocup: 'ocupación' };
  e.innerHTML = `<section class="vidrio heroe${O.length && bien < O.length ? ' alerta' : ''}"><p class="rot-t punto">${esc(P.nombre)} · ${donde()}${P.curso ? ` · va por el día ${P.van} de ${P.total}` : ''}</p>${O.length ? `<p class="gigante">${bien}<small>/${O.length}</small></p><p class="gig-t">Indicadores en objetivo</p><div class="chips ob">${O.map(([t, b]) => `<em class="${b ? 'si' : 'no'}">${b ? '✓' : '✕'} ${t}</em>`).join('')}</div>` : `<p class="gig-t">Resumen</p>`}</section>
  ${C.length ? `<section class="vidrio"><h2>Lo más importante</h2><ol class="conc">${C.map((c) => `<li class="${c.c}"><b>${esc(c.t)}</b><span>${esc(c.s)}</span></li>`).join('')}</ol></section>` : ''}
  ${ocupacion(R)}
  <section class="giros">${T.map((t) => `<button class="giro c-${t.c}${vueltas.has(t.id) ? ' on' : ''}" data-id="${t.id}" aria-expanded="${vueltas.has(t.id)}" aria-label="${esc(t.t)}: ${esc(t.v)}. Tocar para ver el detalle"><span class="cara1"><u aria-hidden="true">✦</u><i>${t.t}</i><strong>${t.v}</strong><small>${t.s}</small></span><span class="cara2"><i>${esc(t.h)}</i>${t.L.map(([a, b]) => `<span><q>${esc(a)}</q><b>${b}</b></span>`).join('')}</span></button>`).join('')}</section>
  ${GR.length ? `<section><div class="puntos" id="ronP">${GR.map((g) => `<button>${g.t}</button>`).join('')}</div><div id="ronR" class="rueda graf"></div></section>` : ''}
  ${todos ? comparar() : ''}
  ${LT.length ? `<section class="vidrio"><h2>${P.tipo === 'M' ? 'Semana por semana' : 'Mes por mes'}</h2><div class="lt">${LT.map(([t, L]) => `<div><h3>${t}</h3><ul>${L.map(([c, x]) => `<li class="${c}">${x}</li>`).join('')}</ul></div>`).join('')}</div></section>` : ''}
  ${detalles(R)}
  ${listo ? `<div class="botones pie">${esAdmin() ? '<button class="b" id="masErr">+ Error de depósito</button>' : ''}<button class="b" id="reca">Recalcular</button></div><div class="botones pie"><button class="b pri" id="verPdf">Ver PDF</button><button class="b" id="envPdf">Enviar</button></div>${R.fefoMal && R.fefoMal.length ? `<p class="nota">${R.fefoMal.map((x) => `FEFO de la semana ${+x.s.slice(5)}${todos ? ' en ' + nomDep(x.dep) : ''}: figura ${f1(x.v, 1)}%, parece un error de carga y no se contó.`).join(' ')}</p>` : ''}${mal.length ? `<p class="nota">No se pudo leer: ${mal.map((x) => NF[x] || x).join(', ')}. Tocá Recalcular para probar de nuevo.</p>` : ''}${faltaServidor.extra && esAdmin() ? '<p class="nota">Ocupación, stock, rotación, detalle de Red Bull y errores de depósito aparecen cuando la app termine de actualizarse. Probá Recalcular en unos minutos.</p>' : ''}${!R.crit && esAdmin() ? '<p class="nota">Críticos y vencidos aparecen desde el primer día con foto diaria.</p>' : ''}` : ''}`;
  $$('.giro', e).forEach((b) => b.onclick = () => { const on = b.classList.toggle('on'); b.setAttribute('aria-expanded', on); on ? vueltas.add(b.dataset.id) : vueltas.delete(b.dataset.id); });
  $$('#ronP button').forEach((b, i) => b.onclick = () => { ronda = i; rondar(); }); $$('.pleg', e).forEach((d) => d.ontoggle = () => d.open ? abiertos.add(d.dataset.id) : abiertos.delete(d.dataset.id));
  if ($('#reca')) $('#reca').onclick = () => { faltaServidor.extra = faltaServidor.foto = faltaServidor.ocup = false; pedir(true); }; if ($('#masErr')) $('#masErr').onclick = cargarError;
  if ($('#verPdf')) { $('#verPdf').onclick = (ev) => verPdf(ev.currentTarget); $('#envPdf').onclick = (ev) => enviarPdf(ev.currentTarget); }
  $$('[data-u]', e).forEach((b) => b.onclick = () => { verPct = b.dataset.u === '1'; $$('[data-u]', e).forEach((q) => q.setAttribute('aria-pressed', q === b)); evolucion(); });
  rondar(); evolucion(); scrollTo(0, y);
}
// ---------- PDF y mail ----------
const pedidoPdf = () => ({ ctx: contexto(), deposito: todos ? 'GENERAL' : estado.dep, tipo: P.tipo, anio: P.anio, i: P.i });
async function tandas(fn, req, b) { // si faltan datos (primera carga) se espera mostrando cuánto va; el servidor sigue solo
  const t = b.textContent, L = $$('#verPdf,#envPdf'), t0 = Date.now(); L.forEach((x) => x.disabled = true); b.disabled = true; b.textContent = 'Armando…';
  try { while (Date.now() - t0 < 20 * 6e4) { const r = await servidor(fn, req); if (r && r.status === 'OK') return r; if (!r || r.status !== 'SIGUE') throw new Error((r && r.message) || 'No hubo respuesta'); b.textContent = `Preparando ${r.hechos} de ${r.total}`; await new Promise((x) => setTimeout(x, 8000)); } throw new Error('Todavía se están preparando los datos. Volvé a probar en unos minutos: sigue solo.'); }
  finally { L.forEach((x) => x.disabled = false); b.disabled = false; b.textContent = t; }
}
async function verPdf(b) { try { const r = await tandas('resumenPdfApp', pedidoPdf(), b), u = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.base64), (c) => c.charCodeAt(0))], { type: 'application/pdf' })), a = document.createElement('a'); a.href = u; a.download = r.nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); aviso('PDF descargado'); } catch (x) { aviso(x.message, 'mal'); } }
async function enviarPdf(b) {
  const req = pedidoPdf(); b.disabled = true; let q; try { q = await servidor('resumenDestinatariosApp', req); if (!q || q.status !== 'OK') throw new Error((q && q.message) || 'No hubo respuesta'); } catch (x) { return aviso(x.message, 'mal'); } finally { b.disabled = false; }
  const d = hoja('Enviar por mail', `<p>Resumen ejecutivo de ${esc(P.nombre)} · ${donde()}</p><dl class="datos" style="grid-template-columns:1fr"><div><dt>Para</dt><dd>${q.to.map(esc).join('<br>')}</dd></div>${q.cc.length ? `<div><dt>Copia</dt><dd>${q.cc.map(esc).join('<br>')}</dd></div>` : ''}${q.bcc.length ? `<div><dt>Copia oculta</dt><dd>${q.bcc.map(esc).join('<br>')}</dd></div>` : ''}</dl><p class="error" role="alert"></p><button class="b pri" id="siEnv" style="width:100%">Enviar</button>`);
  $('#siEnv', d).onclick = async (ev) => { try { const r = await tandas('resumenMailApp', { ...req, confirmado: [...q.to, ...q.cc, ...q.bcc].join(',') }, ev.currentTarget); d.close(); aviso(r.message); } catch (x) { $('.error', d).textContent = x.message; } };
}
function cargarError() {
  const d = hoja('Error de depósito', `<form id="fErr"><div class="dos"><label>Depósito<select name="d">${DEPS.map((x) => `<option value="${x}"${x === estado.dep ? ' selected' : ''}>${nomDep(x)}</option>`).join('')}</select></label><label>Fecha<input type="date" name="f" required value="${iso(new Date())}" max="${iso(new Date())}"></label></div><label>Qué pasó<input name="t" required maxlength="200"></label><label>Comentario (opcional)<input name="c" maxlength="400"></label><p class="error" role="alert"></p><button class="b pri" style="width:100%">Guardar</button></form>`);
  $('#fErr', d).onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target, b = $('button', f); b.disabled = true; try { const r = await servidor('resumenErrorGuardarApp', { ctx: contexto(), deposito: f.d.value, fecha: f.f.value, texto: f.t.value, comentario: f.c.value }); if (!r || r.status !== 'OK') throw new Error((r && r.message) || 'No se guardó'); d.close(); aviso('Error guardado'); pedir(true); } catch (x) { $('.error', f).textContent = x.message; b.disabled = false; } };
}
addEventListener('resize', () => { if (caja && caja.isConnected) { rondar(); evolucion(); } });
