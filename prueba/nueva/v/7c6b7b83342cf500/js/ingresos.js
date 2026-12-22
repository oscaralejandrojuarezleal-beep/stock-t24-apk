import { estado } from './datos.js';
import { $, $$, esc, n, corto, fecha, dia, ddmm, hhmm, hace, plt, aviso, hoja, rueda } from './util.js';
import { evaluar, controlCabecera, armar, naves, posiciones, claveStock, articulo, num, recorrer, bppDe, totalLinea } from './movimiento.js';

const M = (v) => String(v ?? '').trim().toUpperCase();
let caja, C = null, ev = [], foco = 0, vista = 'inicio', verDia = 0, buscar = '', cal = 0, girar;
const kC = () => 'T24_NUEVA_CARGA|' + estado.dep;
export const hayCarga = () => !!C && (C.items.some((i) => i.codigo || i.pallets) || !!C.cab.dt);
export function limpiar() { C = null; vista = 'inicio'; }
const nuevoItem = (x = {}) => ({ codigo: '', vto: '', pallets: '', bultos: '', tieneLote: false, lote: '', chepOn: true, chep: '', rotura: false, rotP: '', nave: C && C.items.length ? C.items.at(-1).nave : '', modo: 'SUGERIDO', similares: false, manual: [], cartel: false, cartelN: '', pos: '', ...x });

// ---------- Viajes en una sola forma ----------
const deLinea = (d) => ({ fecha: d[0], tipo: d[2], codigo: String(d[10] || ''), descripcion: d[11], vencimiento: d[12], pallets: +d[13] || 0, bultos: +d[14] || 0, total: +d[15] || 0, nave: d[17], pasillo: d[18], posicion: d[19], observaciones: d[21], chep: d[22], lote: d[23], rota: /ROTURA/i.test((d[20] || '') + (d[21] || '')) });
let memo = null, memoK = null;
function viajes() {
  if (memoK === estado.viajes && memo && memo.r === estado.recientes) return memo.l;
  const m = new Map();
  (estado.recientes || []).forEach((v) => { const c = v.cabecera || []; m.set(String(v.viajeId || c[0]), { id: String(v.viajeId || c[0]), estado: M(c[2]), tipo: M(c[3]), dt: String(c[4] || ''), ol: String(c[5] || ''), patente: String(c[6] || ''), lugar: String(c[7] || ''), abre: fecha(c[8]), ult: fecha(c[9]) || fecha(c[8]), usuario: String(c[11] || ''), control: M(c[13]) || (c[14] === 'PRE_DESPACHO' ? 'PENDIENTE' : 'CONTROLADO'), origen: M(c[14]), filas: (v.lineas || []).map((x) => deLinea(x.datos || [])) }); });
  (estado.viajes || []).forEach((v) => { const f = ((v.rows && v.rows.length ? v.rows : v.plan) || []).map((r) => ({ ...r, total: +r.totalBultos || 0, pallets: +r.pallets || 0, bultos: +r.bultos || 0, rota: /ROTURA/i.test((r.accionLayout || '') + (r.observaciones || '')) })); m.set(String(v.viajeId), { id: String(v.viajeId), estado: 'ABIERTO', tipo: M(v.tipo), dt: String(v.dt || ''), ol: String(v.ol || ''), patente: String(v.patente || ''), lugar: String(v.origenDestino || ''), abre: fecha(v.fechaApertura), ult: fecha(v.ultimaActualizacion) || fecha(v.fechaApertura), usuario: String(v.usuarioUltimo || ''), control: M(v.estadoControl), origen: M(v.origenViaje), filas: f }); });
  const l = [...m.values()].map((v) => { const f0 = v.filas.length && fecha(v.filas[0].fecha); v.dia = f0 || v.abre; v.p = v.filas.reduce((s, r) => s + r.pallets, 0); v.b = v.filas.reduce((s, r) => s + r.bultos, 0); v.skus = new Set(v.filas.map((r) => r.codigo).filter(Boolean)).size; v.naves = [...new Set(v.filas.map((r) => String(r.nave || '')).filter((x) => x && x !== '-'))]; return v; }).sort((a, b) => (b.ult || 0) - (a.ult || 0));
  memoK = estado.viajes; memo = { r: estado.recientes, l }; return l;
}
const ctx = () => ({ dep: estado.dep, layout: estado.layout, meta: estado.meta, maestro: estado.maestro, todos: viajes(), usuario: String((estado.usuario && (estado.usuario.clave || estado.usuario.nombre)) || '').trim() });
const pildora = (v) => v.estado !== 'ABIERTO' ? ['cerrado', 'Cerrado'] : v.control === 'CONTROLADO' ? ['sigue', 'Continúa la carga'] : v.origen === 'PRE_DESPACHO' ? ['espera', 'Precargado'] : ['espera', 'A controlar'];

// ---------- Inicio ----------
export function montar(el) { caja = el; pintar(); }
export function actualizar(que) {
  if (que === 'deposito') { try { C = JSON.parse(localStorage.getItem(kC()) || 'null'); } catch { C = null; } vista = 'inicio'; verDia = 0; buscar = ''; pintar(); }
  else if (vista === 'inicio') { if (['layout', 'meta', 'maestro'].includes(que)) calesita(); else if (que !== 'sinc') pintarDatos(); } else if (['layout', 'meta', 'maestro', 'todo'].includes(que)) recalcular();
}
function pintar() { clearInterval(girar); document.body.dataset.vista = vista; if (vista !== 'inicio') return pintarCarga();
  caja.innerHTML = `<section class="vidrio heroe"><div id="hoy"></div>
  <div class="acciones"><button class="b pri" data-ir="INGRESO">Ingreso <span aria-hidden="true">→</span></button><button class="b" data-ir="EGRESO">Egreso <span aria-hidden="true">→</span></button></div></section>
  <div id="cinta" class="cinta" aria-label="Novedades"></div>
  <div id="borrador"></div><div id="colgados"></div>
  <section class="vidrio ahora"><div class="cab"><span class="rot-t">Ahora</span><em id="nAb"></em></div><div id="abiertos"></div></section>
  <section class="cal"><div class="puntos" id="calP"></div><div id="calesita" class="rueda graf"></div><div id="panelR" class="panel-r"></div></section>
  <section class="vidrio hist"><h2>Últimos 7 días</h2><div id="dias" class="dias"></div><label class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 5 5"/></svg><input id="busca" type="search" placeholder="DT, código, patente u origen" value="${esc(buscar)}" aria-label="Buscar viaje"></label><div id="historia"></div><button class="b" id="planilla">Descargar planilla</button></section>`;
  $$('[data-ir]', caja).forEach((b) => b.onclick = () => empezar(b.dataset.ir)); $('#busca').oninput = (e) => { buscar = e.target.value.trim(); historia(); }; $('#planilla').onclick = planilla;
  pintarDatos(); girar = setInterval(() => { if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches && Date.now() - tocado > 15000) { cal = (cal + 1) % 5; calesita(); } }, 8000);
}
let tocado = 0;
function pintarDatos() {
  const l = viajes(), h = dia(new Date()), de = (t) => l.filter((v) => dia(v.dia) === h && v.tipo === t), i = de('INGRESO'), e = de('EGRESO'), s = (x) => x.reduce((a, v) => a + v.p, 0), ab = l.filter((v) => v.estado === 'ABIERTO'), cargando = !estado.viajesRev;
  const hoyL = i.concat(e), rot = hoyL.flatMap((v) => v.filas).filter((r) => r.rota).reduce((a, r) => a + r.pallets, 0), D = new Date(), st = (v, t, c = '') => `<div class="${c}"><b>${cargando ? '—' : n(v)}</b><span>${t}</span></div>`;
  $('#hoy').innerHTML = `<p class="rot-t punto">${esc(estado.dep)} · ${D.toLocaleDateString('es-AR', { weekday: 'long' })} ${ddmm(D)}</p><p class="gigante">${cargando ? '—' : n(s(hoyL))}</p><p class="gig-t">Pallets movidos hoy</p><div class="stats">${st(s(i), 'Entraron', 'in')}${st(s(e), 'Salieron', 'out')}${st(hoyL.length, 'Viajes')}${st(rot, 'Rotos', rot ? 'mal' : '')}</div>`;
  $('#nAb').textContent = cargando ? '' : ab.length + (ab.length === 1 ? ' viaje abierto' : ' viajes abiertos');
  $('#abiertos').innerHTML = cargando ? '<div class="hueco"></div><div class="hueco"></div>' : ab.length ? ab.map((v) => tarjeta(v)).join('') : '<p class="nada">No hay viajes abiertos.</p>';
  $('#borrador').innerHTML = hayCarga() ? `<button class="aviso-fijo" id="seguir"><b>${C.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} sin terminar</b><span>${C.cab.dt ? 'DT ' + esc(C.cab.dt) + ' · ' : ''}${C.items.length} ${C.items.length === 1 ? 'producto' : 'productos'} · Seguir</span></button>` : ''; if ($('#seguir')) $('#seguir').onclick = () => { vista = C.paso; pintar(); };
  $('#colgados').innerHTML = estado.colgados.length ? `<details class="critico"><summary><b>${estado.colgados.length}</b><span><strong>${estado.colgados.length === 1 ? 'Viaje cerrado solo' : 'Viajes cerrados solos'}</strong>Por falta de actividad</span><i aria-hidden="true">→</i></summary>${estado.colgados.map((x) => `<p><strong>DT ${esc(x.dt)}</strong> ${esc(x.destino)} · ${x.noControlado ? 'sin controlar' : 'controlado'} · ${esc(x.ultimo)}</p>`).join('')}</details>` : '';
  tocar($('#abiertos')); cinta(l, ab); calesita(); dias(l); historia();
}
const tarjeta = (v) => { const [c, t] = pildora(v), ing = v.tipo === 'INGRESO'; return `<button class="viaje" data-v="${esc(v.id)}"><span class="v1"><b>${esc(v.lugar || 'Sin origen')}</b><i class="${ing ? 'in' : 'out'}">${ing ? 'Ingreso' : 'Egreso'}</i></span><span class="v2">DT ${esc(v.dt || '—')} · ${esc(v.patente || 'sin patente')} · ${v.estado === 'ABIERTO' ? 'abierto hace ' + hace(v.abre) : ddmm(v.dia) + ' ' + hhmm(v.ult)}</span><span class="v3"><b>${plt(v.p, v.b) || 'Sin mercadería'}</b><span>${v.skus} ${v.skus === 1 ? 'producto' : 'productos'}${v.naves.length ? ' · Nave ' + esc(v.naves.join(', ')) : ''}</span>${v.estado === 'ABIERTO' ? `<em class="${c}">${t}</em>` : ''}</span></button>`; };
const tocar = (r) => $$('[data-v]', r).forEach((b) => b.onclick = () => detalle(b.dataset.v));
function cinta(l, ab) {
  const t = [], h = dia(new Date()), viejo = ab.filter((v) => v.abre).sort((a, b) => a.abre - b.abre)[0], rot = l.filter((v) => dia(v.dia) === h).flatMap((v) => v.filas).filter((r) => r.rota).reduce((s, r) => s + r.pallets, 0), ctrl = ab.filter((v) => v.control !== 'CONTROLADO').length, u = l[0];
  if (ctrl) t.push(ctrl === 1 ? '1 viaje a controlar' : ctrl + ' viajes a controlar'); if (viejo && Date.now() - viejo.abre > 36e5) t.push(`El más demorado: DT ${viejo.dt}, abierto hace ${hace(viejo.abre)}`); if (rot) t.push(`${n(rot)} pallets rotos ingresados hoy`); if (u) t.push(`Último movimiento: ${u.tipo === 'INGRESO' ? 'ingreso' : 'egreso'} de ${u.lugar || 'DT ' + u.dt}, hace ${hace(u.ult)}`);
  const top = {}; l.filter((v) => dia(v.dia) === h && v.tipo === 'EGRESO').forEach((v) => v.filas.forEach((r) => { top[r.descripcion || r.codigo] = (top[r.descripcion || r.codigo] || 0) + r.pallets; })); const k = Object.entries(top).sort((a, b) => b[1] - a[1])[0]; if (k && k[1]) t.push(`Lo que más salió hoy: ${corto(k[0])}, ${n(k[1])} pallets`);
  const e = $('#cinta'), txt = t.map((x) => `<span>${esc(x).replace(/(\d+(?:[.,]\d+)*(?: h(?: \d+ min)?| min| pallets| viajes?| días?)?)/g, '<b>$1</b>')}</span>`).join(''); e.hidden = !t.length; if (e._t === txt) return; e._t = txt; e.innerHTML = `<strong>Novedades</strong><div class="ven"><div class="corre" style="animation-duration:${Math.max(18, t.join('').length / 5)}s">${txt}<div aria-hidden="true">${txt}</div></div></div>`; e.onclick = () => e.classList.toggle('quieta');
}

// ---------- Ronda de gráficos: el que está de frente cambia el panel ----------
const RONDA = ['Pallets por día', 'Por hora', 'Lugar por nave', 'Lo que más sale', 'Lo que más entra'];
let diaSel = 6, indice = { k: '' };
// Una sola pasada por el layout: ocupación por nave y stock de cada código por vencimiento.
function delLayout() {
  const k = estado.dep + estado.layoutRev + !!estado.maestro + !!estado.layout; if (indice.k === k) return indice;
  const na = {}, sk = {}; recorrer(estado.layout, (nv, pa, po, l) => {
    if (/^(X|ZONA_X)$/.test(M(nv)) || M(po) === 'PRI') return; const q = l.filter((x) => x && String(x.codigo || '').trim()), a = na[nv] = na[nv] || { t: nv, lleno: 0, tot: 0 }; a.tot++; if (q.length) a.lleno++;
    q.forEach((x) => { const c = String(x.codigo).trim(), b = bppDe(articulo(c, { maestro: estado.maestro })) || +x.cantPorPallet || 0, p = b ? totalLinea(x, b) / b : +x.cantPallets || 0, S = sk[c] = sk[c] || { p: 0, v: {} }, v = S.v[x.vencimientoClave || x.vencimiento || ''] = S.v[x.vencimientoClave || x.vencimiento || ''] || { t: vtoTxt(x.vencimiento), p: 0, l: 0 }; S.p += p; v.p += p; v.l++; });
  });
  return indice = { k, naves: Object.values(na).sort((a, b) => a.t.localeCompare(b.t, 'es', { numeric: true })), sk };
}
const curva = (P) => P.map((p, k) => { if (!k) return `M${p[0]} ${p[1]}`; const q = P[k - 1], m = (p[0] - q[0]) / 2.4; return `C${q[0] + m} ${q[1]} ${p[0] - m} ${p[1]} ${p[0]} ${p[1]}`; }).join('');
// Regla de todos los gráficos: se dibujan a la medida real de la tarjeta, nacen abajo y la ocupan entera.
let W = 320, H = 240;
function medir() { const pc = innerWidth >= 900, cw = Math.round(pc ? Math.min(760, innerWidth * .62) : Math.min(460, innerWidth * .88)), ch = pc ? 400 : 290, c = $('#calesita'); c.style.setProperty('--cw', cw + 'px'); c.style.setProperty('--ch', ch + 'px'); W = cw - 22; H = ch - 22; }
const lienzo = (t, x) => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t}">${x}</svg>`;
function gDias(D) {
  const b = H - 40, max = Math.max(1, ...D.flatMap((d) => [d.i, d.e])), w = W / 7, a = Math.min(40, w * .36), g = Math.min(5, w * .06);
  const bar = (x, v, c) => { const h = Math.max(5, v / max * (b - 6)), r = Math.min(6, h / 2, a / 2); return v ? `<path class="ba ${c}" d="M${x} ${b}v${r - h}q0-${r} ${r}-${r}h${a - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ''; };
  return lienzo('Pallets que salieron y entraron por día', `<rect class="foco" x="${diaSel * w}" y="0" width="${w}" height="${H}" rx="12"/><path class="gr" d="M0 ${b}H${W}"/>${D.map((d, k) => { const x = k * w + w / 2; return `${bar(x - a - g / 2, d.e, 'out')}${bar(x + g / 2, d.i, 'in')}<text class="${k === diaSel ? 'sel' : ''}" x="${x}" y="${H - 23}">${esc(d.t)}</text><text class="num" x="${x}" y="${H - 7}">${n(d.e)}·${n(d.i)}</text><rect data-k="${k}" x="${k * w}" width="${w}" height="${H}"/>`; }).join('')}`);
}
function gHoras(V) {
  const p1 = V.findIndex((x) => x), p2 = 23 - [...V].reverse().findIndex((x) => x), d0 = Math.min(p1, 7), d1 = Math.max(p2, 18), max = Math.max(...V), b = H - 24, X = (h) => 8 + (h - d0) * (W - 16) / (d1 - d0), Y = (v) => b - v / max * (b - 28), pico = V.indexOf(max), P = []; for (let h = d0; h <= d1; h++) P.push([X(h), Y(V[h])]); const l = curva(P);
  return lienzo('Viajes por hora, pico a las ' + pico, `<defs><linearGradient id="gh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s-out" stop-opacity=".55"/><stop offset="1" class="s-out" stop-opacity=".04"/></linearGradient></defs><path class="gr" d="M0 ${b}H${W}"/><path d="${l}V${b}H8Z" fill="url(#gh)" stroke="none"/><path class="lin out" d="${l}"/><circle class="pico" cx="${X(pico)}" cy="${Y(max)}" r="5.5"/><text class="gran2" x="${Math.min(W - 24, Math.max(24, X(pico)))}" y="16">${pico} h</text>${[0, .25, .5, .75, 1].map((f) => { const h = Math.round(d0 + f * (d1 - d0)); return `<text x="${Math.min(W - 10, Math.max(10, X(h)))}" y="${H - 5}">${h}</text>`; }).join('')}`);
}
function gNaves(N) {
  const L = N.reduce((s, x) => s + x.lleno, 0), T = N.reduce((s, x) => s + x.tot, 0) || 1, g = Math.round(H * .1), r = (Math.min(W, H) - g) / 2 - 4, q = 2 * Math.PI * r, x = W / 2, y = H / 2;
  return lienzo('Posiciones ocupadas: ' + Math.round(L / T * 100) + ' por ciento', `<circle class="aro" cx="${x}" cy="${y}" r="${r}" stroke-width="${g}"/><circle class="arc" cx="${x}" cy="${y}" r="${r}" stroke-width="${g}" stroke-dasharray="${Math.max(.1, L / T * q)} ${q}" transform="rotate(-90 ${x} ${y})"/><text class="gran" x="${x}" y="${y + 10}">${Math.round(L / T * 100)}%</text><text class="rt" x="${x}" y="${y + 32}">OCUPADO</text>`);
}
const gTop = (P, c) => `<ol class="top ${c}">${P.map((p) => `<li><span>${esc(p.t)}</span><b>${n(p.v)}</b><i><u style="width:${Math.max(3, p.v / (P[0].v || 1) * 100)}%"></u></i></li>`).join('')}</ol>`;
const cargando = (t) => `<p class="nada medio">${t}</p>`;
function calesita() {
  medir();
  const l = viajes(), hoy = new Date(), D = [], ix = {}, sale = {}, entra = {}, h3 = dia(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 2));
  for (let k = 6; k >= 0; k--) { const x = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - k); ix[dia(x)] = D.length; D.push({ t: k ? 'DLMMJVS'[x.getDay()] + ' ' + x.getDate() : 'Hoy', i: 0, e: 0, vi: 0, ve: 0 }); }
  l.forEach((v) => { const d = D[ix[dia(v.dia)]], ing = v.tipo === 'INGRESO'; if (!d) return; d[ing ? 'i' : 'e'] += v.p; d[ing ? 'vi' : 've']++; const m = ing ? entra : sale; if (dia(v.dia) >= h3) v.filas.forEach((r) => { if (r.codigo) (m[r.codigo] = m[r.codigo] || { c: r.codigo, t: corto(r.descripcion) || r.codigo, v: 0 }).v += r.pallets; }); });
  const HV = Array(24).fill(0), dest = {}; let conH = 0; l.forEach((v) => { if (v.abre && ix[dia(v.abre)] !== undefined) { HV[v.abre.getHours()]++; conH++; } if (v.lugar && D[ix[dia(v.dia)]]) dest[v.lugar] = (dest[v.lugar] || 0) + 1; });
  const top = (m) => Object.values(m).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 5), S = top(sale), E = top(entra), Y = delLayout(), N = Y.naves, hay = estado.viajesRev, esp = 'Trayendo los datos…';
  const it = [{ html: hay ? gDias(D) : cargando(esp) }, { html: hay ? (HV.some((x) => x) ? gHoras(HV) : cargando('Sin viajes esta semana')) : cargando(esp) }, { html: N.length ? gNaves(N) : cargando(esp) }, { html: S.length ? gTop(S, 'out') : cargando(hay ? 'Sin egresos en los últimos 3 días' : esp) }, { html: E.length ? gTop(E, 'in') : cargando(hay ? 'Sin ingresos en los últimos 3 días' : esp) }];
  const ir = (k) => { cal = k; tocado = Date.now(); calesita(); }, d = D[diaSel], sk = (c) => Y.sk[c];
  const panelR = [
    () => `<div class="par"><p><i class="out"></i>Salió<b>${n(d.e)}</b><small>${d.ve} ${d.ve === 1 ? 'viaje' : 'viajes'}</small></p><p><i class="in"></i>Entró<b>${n(d.i)}</b><small>${d.vi} ${d.vi === 1 ? 'viaje' : 'viajes'}</small></p><p>Diferencia<b>${d.i - d.e > 0 ? '+' : ''}${n(d.i - d.e)}</b><small>${d.t === 'Hoy' ? 'hoy' : esc(d.t)}</small></p></div>`,
    () => conH ? `<p class="txt">Pico: <b>${HV.indexOf(Math.max(...HV))} h, ${Math.max(...HV)} viajes</b> · ${conH} viajes en 7 días</p><p class="rot-t">Orígenes y destinos más frecuentes</p>` + Object.entries(dest).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, v]) => `<div class="fila"><span>${esc(t)}</span><b>${v}</b></div>`).join('') : '',
    () => `<div class="naves">${N.map((x) => `<div style="--f:${x.lleno / x.tot}"><span class="rot-t">${/^\d+$/.test(x.t) ? 'Nave ' : ''}${esc(x.t)}</span><p><b>${n(x.lleno)}</b> / ${n(x.tot)}</p><i><u style="width:${x.lleno / x.tot * 100}%"></u></i><small>${n(x.tot - x.lleno)} libres</small></div>`).join('')}</div>`,
    () => S.map((p) => `<div class="fila"><span>${esc(p.t)}</span><small>salieron ${n(p.v)}</small><b>${sk(p.c) ? 'quedan ' + n(sk(p.c).p) : 'sin stock'}</b></div>`).join(''),
    () => E.map((p) => { const q = sk(p.c); return `<div class="fila alta"><span>${esc(p.t)}</span><b>${n(p.v)} plt</b><small>${q ? 'En el layout: ' + Object.entries(q.v).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 3).map(([, v]) => `vto ${v.t}, ${n(v.p)} plt en ${v.l} ${v.l === 1 ? 'lugar' : 'lugares'}`).join(' · ') : 'Sin stock en el layout'}</small></div>`; }).join('')][cal]();
  $('#calP').innerHTML = RONDA.map((t, k) => `<button ${k === cal ? 'aria-current="true"' : ''}>${t}</button>`).join(''); $$('#calP button').forEach((b, k) => { b.onclick = () => ir(k); if (k === cal && b.parentNode._k !== cal) { b.parentNode._k = cal; b.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); } });
  rueda($('#calesita'), it, cal, ir); $$('#calesita .frente [data-k]').forEach((r) => r.onclick = () => { diaSel = +r.dataset.k; tocado = Date.now(); calesita(); });
  $('#panelR').innerHTML = panelR ? `<h2>${RONDA[cal]}</h2><p class="sub">${['Últimos 7 días. Tocá un día para ver el detalle', 'Hora en que se abrió cada viaje', 'Posiciones ocupadas y totales, ahora', 'Últimos 3 días, en pallets', 'Últimos 3 días, con los vencimientos que ya hay'][cal]}</p>` + panelR : ''; $('#panelR').hidden = !panelR;
}

// ---------- Últimos 7 días ----------
function dias(l) { const h = new Date(); $('#dias').innerHTML = [0, 1, 2, 3, 4, 5, 6].map((k) => { const x = new Date(h.getFullYear(), h.getMonth(), h.getDate() - k); return `<button data-d="${k}" ${k === verDia ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${k ? (k === 1 ? 'Ayer' : 'DLMMJVS'[x.getDay()] + ' ' + x.getDate()) : 'Hoy'}<small>${l.filter((v) => dia(v.dia) === dia(x)).length}</small></button>`; }).join(''); $$('#dias button').forEach((b) => b.onclick = () => { verDia = +b.dataset.d; dias(l); historia(); }); }
function filtrados() { const q = M(buscar), h = new Date(), D = dia(new Date(h.getFullYear(), h.getMonth(), h.getDate() - verDia)); return viajes().filter((v) => q ? M([v.dt, v.ol, v.patente, v.lugar, ...v.filas.flatMap((r) => [r.codigo, r.descripcion])].join(' ')).includes(q) : dia(v.dia) === D); }
function historia() { const l = filtrados(); $('#dias').hidden = !!buscar; $('#historia').innerHTML = l.length ? l.map((v) => tarjeta(v)).join('') : `<p class="nada">${buscar ? 'No hay viajes con “' + esc(buscar) + '” en los últimos 7 días.' : 'Sin movimientos ese día.'}</p>`; tocar($('#historia')); }
function planilla() {
  const l = filtrados(); if (!l.length) return aviso('No hay movimientos para descargar');
  const q = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"', f = [['Fecha', 'Tipo', 'Estado', 'DT', 'OL', 'Patente', 'Origen/Destino', 'Código', 'Descripción', 'Vencimiento', 'Pallets', 'Bultos', 'Total bultos', 'Nave', 'Pasillo', 'Posición', 'CHEP', 'Lote', 'Usuario']];
  l.forEach((v) => v.filas.forEach((r) => f.push([ddmm(v.dia), v.tipo, v.estado, v.dt, v.ol, v.patente, v.lugar, r.codigo, r.descripcion, r.vencimiento, r.pallets, r.bultos, r.total, r.nave, r.pasillo, r.posicion, r.chep, r.lote, v.usuario])));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + f.map((x) => x.map(q).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = 'movimientos-' + estado.dep.toLowerCase().replace(' ', '-') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Detalle ----------
const lugarDe = (r) => [r.nave && r.nave !== '-' ? 'Nave ' + r.nave : '', r.pasillo && r.pasillo !== '-' ? r.pasillo : '', r.posicion && r.posicion !== '-' ? r.posicion : ''].filter(Boolean).join(' · ') || 'Sin ubicación';
const vtoTxt = (v) => { const d = fecha(v); return d ? ddmm(d) + '/' + String(d.getFullYear()).slice(2) : '—'; };
function textoViaje(v) { return `*${v.tipo === 'INGRESO' ? 'INGRESO' : 'EGRESO'} · DT ${v.dt}*\n${v.lugar}\nPatente ${v.patente || '-'} · OL ${v.ol || '-'}\n` + v.filas.map((r) => `\n*${r.codigo}* ${corto(r.descripcion)}\n${plt(r.pallets, r.bultos)} · Vto ${vtoTxt(r.vencimiento)}\n${lugarDe(r)}${r.rota ? ' · ROTURA' : ''}`).join('\n') + `\n\n*Total: ${plt(v.p, v.b)}*`; }
function detalle(id) {
  const v = viajes().find((x) => x.id === id); if (!v) return; const [c, t] = pildora(v);
  const d = hoja((v.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso') + ' · DT ' + (v.dt || '—'), `<p class="det-l">${esc(v.lugar)}<em class="${c}">${t}</em></p><dl class="datos"><div><dt>Patente</dt><dd>${esc(v.patente || '—')}</dd></div><div><dt>OL</dt><dd>${esc(v.ol || '—')}</dd></div><div><dt>Cargó</dt><dd>${esc(v.usuario || '—')}</dd></div><div><dt>Actualizado</dt><dd>${ddmm(v.ult)} ${hhmm(v.ult)}</dd></div></dl>
  <ul class="lineas">${v.filas.map((r) => `<li class="${r.rota ? 'rota' : ''}"><b>${esc(corto(r.descripcion) || r.codigo)}</b><strong>${plt(r.pallets, r.bultos)}</strong><span>${esc(r.codigo)} · Vto ${vtoTxt(r.vencimiento)}${r.lote ? ' · Lote ' + esc(r.lote) : ''}${+r.chep ? ' · ' + n(r.chep) + ' CHEP' : ''}</span><span>${esc(lugarDe(r))}${r.rota ? ' · Rotura' : ''}</span></li>`).join('') || '<li>Sin mercadería cargada.</li>'}</ul><p class="total"><span>Total</span><b>${plt(v.p, v.b)}</b></p>
  <div class="botones">${v.estado === 'ABIERTO' ? '<button class="b pri" data-otra>Cargar otra nave</button>' : ''}<a class="b" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(textoViaje(v))}">Enviar por WhatsApp</a><button class="b" data-imp>Imprimir</button></div>`);
  $('[data-imp]', d).onclick = () => imprimir(v); const o = $('[data-otra]', d); if (o) o.onclick = () => { if (hayCarga() && !confirm('Hay una carga sin terminar. ¿Descartarla?')) return; d.close(); empezar(v.tipo, v); };
}
function imprimir(v) {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.append(f); const w = f.contentWindow;
  w.document.write(`<!DOCTYPE html><meta charset="utf-8"><title>DT ${esc(v.dt)}</title><style>body{font:13px Arial;padding:12px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #444;padding:6px;text-align:left}th{background:#eee}</style><h1>${v.tipo} · DT ${esc(v.dt)} · ${v.estado}</h1><p>${esc(v.lugar)} · Patente ${esc(v.patente)} · OL ${esc(v.ol)}</p><table><tr><th>OK</th><th>Código</th><th>Descripción</th><th>Vto</th><th>Ubicación</th><th>Cantidad</th></tr>${v.filas.map((r) => `<tr><td>☐</td><td>${esc(r.codigo)}</td><td>${esc(r.descripcion)}</td><td>${vtoTxt(r.vencimiento)}</td><td>${esc(lugarDe(r))}${r.rota ? ' · ROTURA' : ''}</td><td>${plt(r.pallets, r.bultos)}</td></tr>`).join('')}</table><p><b>Total: ${plt(v.p, v.b)}</b></p>`); w.document.close(); w.focus(); w.print(); setTimeout(() => f.remove(), 60000);
}

// ---------- Carga ----------
function empezar(tipo, v) {
  if (!v && hayCarga()) { if (C.tipo === tipo) { vista = C.paso; return pintar(); } if (!confirm('Hay un ' + C.tipo.toLowerCase() + ' sin terminar. ¿Descartarlo y empezar otro?')) return; }
  C = null; C = { tipo, paso: v ? 'items' : 'datos', mueve: tipo === 'INGRESO', viajeId: v ? v.id : '', sigue: false, cab: v ? { origenDestino: v.lugar, dt: v.dt, ol: v.ol, patente: v.patente, hoy: true, fecha: '' } : { origenDestino: '', dt: '', ol: '', patente: '', hoy: true, fecha: '' }, items: [] };
  C.items.push(nuevoItem()); foco = 0; vista = C.paso; pintar(); scrollTo(0, 0);
}
let tg; const guardarBorrador = () => { clearTimeout(tg); tg = setTimeout(() => { try { hayCarga() ? localStorage.setItem(kC(), JSON.stringify(C)) : localStorage.removeItem(kC()); } catch {} }, 250); };
function ir(p) { C.paso = vista = p; guardarBorrador(); pintar(); scrollTo(0, 0); }
function pintarCarga() {
  const pasos = [['datos', 'Camión'], ['items', 'Productos'], ['revision', 'Revisión']];
  caja.innerHTML = `<div class="carga ${C.tipo === 'INGRESO' ? 'in' : 'out'}"><div class="carga-cab"><button class="ico" id="volver" aria-label="Volver al inicio"><svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg></button><h2>${C.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'}${C.cab.dt ? ' · DT ' + esc(C.cab.dt) : ''}</h2><button class="link" id="tirar">Descartar</button></div><nav class="pasos">${pasos.map(([k, t]) => `<button data-p="${k}" ${k === vista ? 'aria-current="step"' : ''}>${t}</button>`).join('')}</nav><div id="paso"></div></div>`;
  $('#volver').onclick = () => { vista = 'inicio'; pintar(); }; $('#tirar').onclick = () => { if (!hayCarga() || confirm('¿Descartar esta carga?')) { C = null; localStorage.removeItem(kC()); vista = 'inicio'; pintar(); } };
  $$('.pasos button').forEach((b) => b.onclick = () => { if (b.dataset.p === 'revision' && !revisable()) return; ir(b.dataset.p); });
  ({ datos: pasoDatos, items: pasoItems, revision: pasoRevision })[vista]();
}
const abajo = (t, f, extra = '') => { const p = document.createElement('div'); p.className = 'abajo'; p.innerHTML = extra + `<button class="b pri">${t}</button>`; $('#paso').append(p); $('.pri', p).onclick = f; return p; };
const ponerFecha = (i) => { const v = i.value.replace(/\D/g, '').slice(0, 6); i.value = v.length > 4 ? v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4) : v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; };

function pasoDatos() {
  const f = C.cab, fijo = C.viajeId ? 'readonly' : '', ing = C.tipo === 'INGRESO', rec = [...new Set(viajes().filter((v) => v.tipo === C.tipo).map((v) => v.lugar).filter(Boolean))].slice(0, 12);
  $('#paso').innerHTML = `${C.viajeId ? '<p class="nota">Seguís un viaje abierto: los datos del camión no se cambian.</p>' : ''}
  <label>${ing ? 'Origen' : 'Destino'}<input name="origenDestino" list="lug" ${fijo} value="${esc(f.origenDestino)}" autocomplete="off"></label><datalist id="lug">${rec.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
  <div class="dos"><label>DT<input name="dt" inputmode="numeric" ${fijo} value="${esc(f.dt)}" autocomplete="off"></label><label>OL<input name="ol" class="may" ${fijo} value="${esc(f.ol)}" autocomplete="off"></label></div>
  <label>Patente<input name="patente" class="may" ${fijo} value="${esc(f.patente)}" autocomplete="off"></label>
  <label class="llave"><span>El movimiento es de hoy</span><input type="checkbox" role="switch" name="hoy" ${f.hoy ? 'checked' : ''}></label><label id="cFecha" ${f.hoy ? 'hidden' : ''}>Fecha del movimiento<input name="fecha" inputmode="numeric" placeholder="DD/MM/AA" value="${esc(f.fecha)}"></label>
  <label class="llave"><span>${ing ? 'Ubicar en el layout' : 'Descontar del stock'}<small>${ing ? 'Apagado: se registra el viaje y no cambia el stock' : 'Apagado: se registra el viaje sin tocar el stock'}</small></span><input type="checkbox" role="switch" name="mueve" ${C.mueve ? 'checked' : ''}></label><p class="error" role="alert"></p>`;
  $$('#paso input').forEach((i) => i.oninput = () => { if (i.name === 'mueve') { C.mueve = i.checked; } else if (i.type === 'checkbox') { f.hoy = i.checked; $('#cFecha').hidden = f.hoy; } else { if (i.name === 'dt') i.value = i.value.replace(/\D/g, ''); if (i.name === 'fecha') ponerFecha(i); f[i.name] = i.value; } i.classList.remove('mal'); $('#paso .error').textContent = ''; guardarBorrador(); });
  abajo('Seguir con los productos', () => { const x = controlCabecera(C, ctx()); if (x) return errorCab(x); ir('items'); });
}
function errorCab(x) { const i = $(`#paso [name=${x[0]}]`); $('#paso .error').innerHTML = esc(x[1]) + (x[2] ? '. <button class="link" id="verDt">Ver ese viaje</button>' : ''); if (i) { i.classList.add('mal'); i.focus(); } if ($('#verDt')) $('#verDt').onclick = () => detalle(x[2].id); }

// Rotor: un producto por vez, con su OK o lo que le falta.
const est = (r) => r.falta ? (r.vacio ? 'nueva' : 'falta') : r.avisos.length ? 'ojo' : 'bien';
const cara = (it, r, k) => { const a = r.a; return { clase: est(r), html: `<span class="rk">${k + 1} de ${C.items.length}</span><b>${esc(a ? corto(a.descripcion) : it.codigo || 'Producto nuevo')}</b><span class="rc">${it.codigo ? esc(it.codigo) : 'Cargá el código'}</span><strong>${plt(r.pallets, r.bultos) || '—'}</strong><em>${r.falta ? esc(r.falta) : 'Listo' + (r.pasos.length ? ' · ' + r.pasos.length + (r.pasos.length === 1 ? ' posición' : ' posiciones') : '')}</em>` }; };
function recalcular() { if (!C) return; ev = evaluar(C, ctx()); if (vista === 'items') { rotor(); panel(); } else if (vista === 'revision' && ev.some((r) => r.falta)) ir('items'); }
function rotor() {
  rueda($('#rotor'), C.items.map((it, k) => cara(it, ev[k], k)), foco, irA); const ok = ev.filter((r) => !r.falta).length; $('#avance').innerHTML = `<i style="width:${ok / ev.length * 100}%"></i>`; $('#cuenta').textContent = ok + ' de ' + ev.length + ' listos · ' + plt(ev.reduce((s, r) => s + r.pallets, 0), ev.reduce((s, r) => s + r.bultos, 0));
  const p = $('.abajo .pri'), f = ev[foco] && ev[foco].falta; if (p) { const sig = ev.findIndex((r, k) => k !== foco && r.falta); p.textContent = f ? f : sig >= 0 ? 'OK, siguiente' : 'Revisar y guardar'; p.dataset.a = f ? '' : sig >= 0 ? sig : 'rev'; p.disabled = !!f; }
}
function irA(k) { foco = k; rotor(); formulario(); }
function pasoItems() {
  foco = Math.min(foco, C.items.length - 1); ev = evaluar(C, ctx());
  $('#paso').innerHTML = `<div class="avance" id="avance"></div><p class="cuenta" id="cuenta"></p><div class="rueda rot" id="rotor"></div><div id="form"></div>`;
  const p = abajo('', (e) => { const a = $('.abajo .pri').dataset.a; a === 'rev' ? (revisable() && ir('revision')) : irA(+a); }, '<button class="b mas">+ Producto</button>'); $('.mas', p).onclick = () => { C.items.push(nuevoItem()); foco = C.items.length - 1; ev = evaluar(C, ctx()); rotor(); formulario(); $('#form [name=codigo]').focus(); guardarBorrador(); };
  rotor(); formulario();
}
function formulario() {
  const it = C.items[foco], ing = C.tipo === 'INGRESO', N = naves(ctx()), conS = !ing && C.mueve; const ll = (nm, t) => `<label class="llave"><span>${t}</span><input type="checkbox" role="switch" name="${nm}" ${it[nm] ? 'checked' : ''}></label>`;
  $('#form').innerHTML = `<label>Código<input name="codigo" inputmode="numeric" value="${esc(it.codigo)}" autocomplete="off" list="cods"></label><datalist id="cods"></datalist><p class="desc" id="desc"></p>
  ${conS ? '<div id="stock"></div>' : `<label>Vencimiento<input name="vto" inputmode="numeric" placeholder="DD/MM/AA" value="${esc(it.vto)}"></label>`}
  <div class="dos"><label>Pallets<input name="pallets" inputmode="decimal" value="${esc(it.pallets)}" autocomplete="off"></label><label>Bultos sueltos<input name="bultos" inputmode="numeric" value="${esc(it.bultos)}" autocomplete="off"></label></div><p class="desc" id="tot"></p>
  ${conS ? '' : `<div class="campo"><span>Nave</span><div class="chips" id="naves">${N.map((x) => `<button data-n="${esc(x)}" aria-pressed="${x === it.nave}">${esc(x)}</button>`).join('') || '<small>Esperando las naves…</small>'}</div></div>`}
  ${ing && C.mueve ? `<div class="campo"><span>Ubicación</span><div class="seg" id="modo">${[['SUGERIDO', 'Sugerida'], ['MANUAL', 'Elegir'], ['ZONA_X', 'Zona X']].map(([k, t]) => `<button data-m="${k}" aria-pressed="${k === it.modo}">${t}</button>`).join('')}</div></div>` : ''}<div id="panel"></div>
  <details class="mas-datos" ${it.tieneLote || it.rotura || it.cartel || it.chep ? 'open' : ''}><summary>Lote, CHEP${ing ? ', rotura y cartel' : ''}</summary>
  ${conS ? '' : ll('tieneLote', 'Tiene lote') + `<label data-si="tieneLote">Lote<input name="lote" value="${esc(it.lote)}"></label>`}
  ${ing ? ll('chepOn', 'Paletas CHEP') : ''}<label ${ing ? 'data-si="chepOn"' : ''}>Cantidad de CHEP<input name="chep" inputmode="numeric" placeholder="${ing ? 'Igual a los pallets' : '0'}" value="${esc(it.chep)}"></label>
  ${ing ? ll('rotura', 'Llegó con rotura') + `<label data-si="rotura">Pallets rotos<input name="rotP" inputmode="numeric" value="${esc(it.rotP)}"><small>Van a la posición PRI de la nave, bloqueados.</small></label>` + ll('cartel', 'Imprimir cartel') + `<label data-si="cartel">Cantidad de carteles<input name="cartelN" inputmode="numeric" placeholder="1" value="${esc(it.cartelN)}"></label>` : ''}</details>
  <div class="botones">${ing && it.codigo ? '<button class="b" id="otroVto">Mismo código, otro vencimiento</button>' : ''}${C.items.length > 1 ? '<button class="b rojo" id="quitar">Quitar producto</button>' : ''}</div>`;
  const cambio = () => { ev = evaluar(C, ctx()); rotor(); panel(); guardarBorrador(); }, si = () => $$('[data-si]', $('#form')).forEach((e) => e.hidden = !it[e.dataset.si]); si();
  $$('#form input[name]').forEach((i) => i.oninput = () => { if (i.type === 'checkbox') { it[i.name] = i.checked; si(); } else { if (i.name === 'vto') ponerFecha(i); if (i.name === 'codigo') { i.value = i.value.replace(/\D/g, ''); if (it.codigo !== i.value) it.pos = ''; sugerencias(i.value); } it[i.name] = i.value.trim(); } cambio(); });
  $$('#naves button').forEach((b) => b.onclick = () => { it.nave = b.dataset.n; it.manual = []; $$('#naves button').forEach((x) => x.setAttribute('aria-pressed', x === b)); cambio(); });
  $$('#modo button').forEach((b) => b.onclick = () => { it.modo = b.dataset.m; if (it.modo === 'MANUAL' && !it.manual.length) it.manual = desdeSugerido(it, ev[foco]); $$('#modo button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#panel')._k = ''; cambio(); });
  if ($('#quitar')) $('#quitar').onclick = () => { if (it.codigo && !confirm('¿Quitar este producto?')) return; C.items.splice(foco, 1); foco = Math.max(0, foco - 1); ev = evaluar(C, ctx()); rotor(); formulario(); guardarBorrador(); };
  if ($('#otroVto')) $('#otroVto').onclick = () => { C.items.splice(foco + 1, 0, nuevoItem({ codigo: it.codigo, nave: it.nave, modo: it.modo === 'MANUAL' ? 'SUGERIDO' : it.modo, similares: it.similares, chepOn: it.chepOn })); foco++; ev = evaluar(C, ctx()); rotor(); formulario(); $('#form [name=vto]').focus(); guardarBorrador(); };
  $('#panel')._k = ''; panel();
}
const desdeSugerido = (it, r) => r.pasos.length && it.nave ? r.pasos.filter((p) => p.clave).map((p) => ({ clave: p.clave, p: String(Math.floor(p.total / r.bpp) || ''), b: String(p.total % r.bpp || '') })) : [{ clave: '', p: '', b: '' }];
function sugerencias(v) { const d = $('#cods'); if (v.length < 3 || !estado.maestro) { d.innerHTML = ''; return; } let h = '', k = 0; for (const c in estado.maestro) if (c.startsWith(v)) { h += `<option value="${esc(c)}">${esc(corto(estado.maestro[c].descripcion))}</option>`; if (++k > 14) break; } d.innerHTML = h; }
const paso = (p, bpp) => `<li><b>${esc(p.pasillo)} · ${esc(p.posicion)}</b><span>${p.nivel === 'COMPATIBLE' ? 'completa estiba' : p.lado && p.lado !== 'UNICO' ? 'lado ' + esc(p.lado) : ''}</span><strong>${plt(Math.floor(p.total / bpp), p.total % bpp)}</strong></li>`;
function panel() {
  const it = C.items[foco], r = ev[foco]; if (!r || !$('#desc')) return; const ing = C.tipo === 'INGRESO';
  $('#desc').innerHTML = r.a ? `<b>${esc(corto(r.a.descripcion))}</b> · ${n(r.bpp)} bultos por pallet${+r.a.apilabilidad ? ' · apila ' + n(r.a.apilabilidad, 1) : ''}` : it.codigo.length > 3 && estado.maestro ? 'No está en la base de productos' : '';
  $('#tot').textContent = r.total && r.bpp ? n(r.total) + ' bultos en total' : '';
  if ($('#stock')) {
    const o = r.opciones || [], k = it.codigo + '|' + it.pos + '|' + o.length + '|' + estado.layoutRev; if ($('#stock')._k !== k) { $('#stock')._k = k; $('#stock').innerHTML = o.length ? `<div class="campo"><span>¿De dónde sale?</span><div class="opciones">${o.slice(0, 40).map((x, j) => `<button data-o="${j}" aria-pressed="${claveStock(x) === it.pos}" ${x.bloqueado ? 'disabled' : ''}><b>${esc([x.nave, x.pasillo, x.posicion].join(' · '))}</b><strong>${plt(Math.floor(x.total / (r.bpp || 1)), r.bpp ? x.total % r.bpp : 0)}</strong><span>Vto ${vtoTxt(x.vencimiento)}${x.lote ? ' · Lote ' + esc(x.lote) : ''}${x.bloqueado ? ' · Bloqueado' : j === 0 ? ' · Vence primero' : ''}</span></button>`).join('')}</div></div>` : ''; $$('#stock button').forEach((b) => b.onclick = () => { it.pos = claveStock(o[+b.dataset.o]); ev = evaluar(C, ctx()); rotor(); panel(); guardarBorrador(); }); }
  }
  const P = $('#panel'), av = r.avisos.map((x) => `<p class="ojo">${esc(x)}</p>`).join('');
  if (!ing || !C.mueve) { P.innerHTML = av; return; }
  if (it.modo === 'MANUAL') {
    const k = 'M' + it.nave + it.manual.length; if (P._k !== k) {
      P._k = k; const z = posiciones(ctx(), it.nave), usa = (x) => { const a = estado.layout && estado.layout[x.nave] && estado.layout[x.nave][x.pasillo] && estado.layout[x.nave][x.pasillo][x.posicion], q = (a || []).filter((y) => y && String(y.codigo || '').trim()); return q.length ? ' · ocupada' : ''; }, op = z.map((x) => [x.clave, `${x.pasillo} · ${x.posicion}${usa(x)}`]);
      P.innerHTML = (it.nave ? it.manual.map((m, j) => `<div class="tres"><select data-j="${j}" data-c="clave" aria-label="Posición"><option value="">Posición</option>${op.map(([c, t]) => `<option value="${esc(c)}" ${c === m.clave ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><input data-j="${j}" data-c="p" inputmode="numeric" placeholder="Plt" aria-label="Pallets" value="${esc(m.p)}"><input data-j="${j}" data-c="b" inputmode="numeric" placeholder="Bul" aria-label="Bultos" value="${esc(m.b)}"><button class="ico" data-x="${j}" aria-label="Quitar posición">✕</button></div>`).join('') + '<button class="b" id="otraPos">+ Otra posición</button>' : '<p class="nota">Elegí la nave para ver las posiciones.</p>') + '<div id="pav"></div>';
      const c = () => { ev = evaluar(C, ctx()); rotor(); panel(); guardarBorrador(); }; $$('[data-c]', P).forEach((e) => e.oninput = () => { it.manual[+e.dataset.j][e.dataset.c] = e.value.trim(); c(); }); $$('[data-x]', P).forEach((e) => e.onclick = () => { it.manual.splice(+e.dataset.x, 1); P._k = ''; c(); }); if ($('#otraPos')) $('#otraPos').onclick = () => { it.manual.push({ clave: '', p: '', b: '' }); P._k = ''; c(); };
    } $('#pav').innerHTML = av; return;
  }
  P._k = ''; const sim = it.modo === 'SUGERIDO' ? `<label class="llave"><span>Completar estibas del mismo producto<small>Vencimiento a 7 días o menos</small></span><input type="checkbox" role="switch" id="sim" ${it.similares ? 'checked' : ''}></label>` : '';
  P.innerHTML = av + sim + (it.modo === 'ZONA_X' ? '<p class="nota">Queda en Zona X para ubicarlo después.</p>' : r.pasos.length ? `<ul class="plan">${r.pasos.map((p) => paso(p, r.bpp)).join('')}${r.pri ? `<li class="rota"><b>PRI</b><span>rotura, bloqueado</span><strong>${plt(r.rotura, 0)}</strong></li>` : ''}</ul>` : '');
  if ($('#sim')) $('#sim').onchange = (e) => { it.similares = e.target.checked; ev = evaluar(C, ctx()); rotor(); panel(); guardarBorrador(); };
}
function revisable() {
  const x = controlCabecera(C, ctx()); if (x) { ir('datos'); errorCab(x); return false; }
  if (C.items.length > 1) { const antes = C.items.length; C.items = C.items.filter((it) => it.codigo || it.pallets || it.bultos || it.vto); if (!C.items.length) C.items.push(nuevoItem()); if (antes !== C.items.length) foco = 0; }
  ev = evaluar(C, ctx()); const k = ev.findIndex((r) => r.falta); if (k >= 0) { foco = k; ir('items'); aviso(ev[k].falta, 'mal'); return false; } return true;
}

// ---------- Revisión ----------
function pasoRevision() {
  ev = evaluar(C, ctx()); const tp = ev.reduce((s, r) => s + r.pallets, 0), tb = ev.reduce((s, r) => s + r.bultos, 0), conf = ev.map((r, k) => r.confirmar && (C.items[k].codigo + ': ' + r.confirmar)).filter(Boolean);
  $('#paso').innerHTML = `<div class="remito"><p class="det-l">${esc(C.cab.origenDestino)}</p><dl class="datos"><div><dt>DT</dt><dd>${esc(C.cab.dt)}</dd></div><div><dt>OL</dt><dd>${esc(M(C.cab.ol))}</dd></div><div><dt>Patente</dt><dd>${esc(M(C.cab.patente))}</dd></div><div><dt>Fecha</dt><dd>${C.cab.hoy ? 'Hoy' : esc(C.cab.fecha)}</dd></div></dl>
  <ul class="lineas">${C.items.map((it, k) => { const r = ev[k], a = r.a; return `<li><b>${esc(a ? corto(a.descripcion) : it.codigo)}</b><strong>${plt(r.pallets, r.bultos)}</strong><span>${esc(it.codigo)} · Vto ${r.stock ? vtoTxt(r.stock.vencimiento) : esc(it.vto || '—')}</span><span>${r.stock ? esc(lugarDe(r.stock)) : r.pasos.length ? esc('Nave ' + r.pasos[0].nave + ' · ' + r.pasos.map((p) => p.pasillo + ' ' + p.posicion).join(', ')) : 'Nave ' + esc(it.nave)}${r.rotura ? ' · ' + r.rotura + ' rotos a PRI' : ''}</span>${r.avisos.map((x) => `<span class="ojo">${esc(x)}</span>`).join('')}</li>`; }).join('')}</ul><p class="total"><span>Total</span><b>${plt(tp, tb)}</b></p></div>
  ${C.mueve ? '' : '<p class="nota">Se registra el viaje sin cambiar el stock.</p>'}<label class="llave"><span>El camión sigue en otra nave<small>El viaje queda abierto</small></span><input type="checkbox" role="switch" id="sigue" ${C.sigue ? 'checked' : ''}></label>${conf.length ? `<label class="llave ojo"><span>Revisé los vencimientos<small>${esc(conf.join(' '))}</small></span><input type="checkbox" role="switch" id="conf"></label>` : ''}`;
  $('#sigue').onchange = (e) => { C.sigue = e.target.checked; guardarBorrador(); };
  abajo('Guardar ' + (C.tipo === 'INGRESO' ? 'ingreso' : 'egreso'), () => {
    if ($('#conf') && !$('#conf').checked) return aviso('Confirmá que revisaste los vencimientos', 'mal');
    const reg = armar(C, ctx(), ev); window.T24_ULTIMO_REGISTRO = reg;
    // Prueba en solo lectura: el registro se arma completo y termina acá. No se guarda en cola ni se envía.
    const d = hoja('El registro quedó armado', `<p>En la prueba no se guarda ni se envía nada. Esto es lo que se guardaría:</p><dl class="datos"><div><dt>Viaje</dt><dd>${reg.viaje.estado === 'ABIERTO' ? 'Queda abierto' : 'Se cierra'}</dd></div><div><dt>Líneas</dt><dd>${reg.viaje.rows.length}</dd></div><div><dt>Stock</dt><dd>${reg.stock ? (C.tipo === 'INGRESO' ? 'Suma ' : 'Descuenta ') + n(ev.reduce((s, r) => s + r.total, 0)) + ' bultos' : 'No cambia'}</dd></div><div><dt>Alertas</dt><dd>${reg.alertas.length || 'Ninguna'}</dd></div></dl><div class="botones"><button class="b pri" id="fin">Terminar</button><button class="b" id="seguirE">Seguir editando</button></div>`);
    $('#fin', d).onclick = () => { d.close(); C = null; localStorage.removeItem(kC()); vista = 'inicio'; pintar(); scrollTo(0, 0); }; $('#seguirE', d).onclick = () => d.close();
  });
}

let tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { if (vista === 'inicio' && $('#calesita')) calesita(); }, 150); });
export const soltar = () => clearInterval(girar);
