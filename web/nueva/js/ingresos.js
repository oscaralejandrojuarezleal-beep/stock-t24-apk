import { estado } from './datos.js';
import { $, $$, esc, n, corto, fecha, dia, ddmm, hhmm, hace, plt, aviso, hoja, rueda } from './util.js';
import { evaluar, controlCabecera, armar, naves, posiciones, claveStock, articulo, num } from './movimiento.js';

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
  else if (vista === 'inicio') { if (que !== 'sinc') pintarDatos(); } else if (['layout', 'meta', 'maestro', 'todo'].includes(que)) recalcular();
}
function pintar() { clearInterval(girar); document.body.dataset.vista = vista; if (vista !== 'inicio') return pintarCarga();
  caja.innerHTML = `<div id="cinta" class="cinta" aria-label="Novedades"></div>
  <section class="hoy" id="hoy"></section>
  <section class="acciones"><button class="accion in" data-ir="INGRESO"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg><b>Ingreso</b><span>Entra mercadería</span></button><button class="accion out" data-ir="EGRESO"><svg viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5M4 20h16"/></svg><b>Egreso</b><span>Sale mercadería</span></button></section>
  <div id="borrador"></div><div id="colgados"></div>
  <section><h2>En curso <i id="nAb"></i></h2><div id="abiertos"></div></section>
  <section class="cal"><div class="cal-cab"><h2 id="calT"></h2><div class="puntos" id="calP"></div></div><div id="calesita" class="rueda graf"></div></section>
  <section><h2>Últimos 7 días</h2><div id="dias" class="dias"></div><label class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 5 5"/></svg><input id="busca" type="search" placeholder="DT, código, patente u origen" value="${esc(buscar)}" aria-label="Buscar viaje"></label><div id="historia"></div><button class="b" id="planilla">Descargar planilla</button></section>`;
  $$('[data-ir]', caja).forEach((b) => b.onclick = () => empezar(b.dataset.ir)); $('#busca').oninput = (e) => { buscar = e.target.value.trim(); historia(); }; $('#planilla').onclick = planilla;
  pintarDatos(); girar = setInterval(() => { if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches && Date.now() - tocado > 15000) { cal = (cal + 1) % 3; calesita(); } }, 8000);
}
let tocado = 0;
function pintarDatos() {
  const l = viajes(), h = dia(new Date()), de = (t) => l.filter((v) => dia(v.dia) === h && v.tipo === t), i = de('INGRESO'), e = de('EGRESO'), s = (x) => x.reduce((a, v) => a + v.p, 0), ab = l.filter((v) => v.estado === 'ABIERTO'), cargando = !estado.viajesRev;
  $('#hoy').innerHTML = [['in', 'Entró hoy', s(i), i.length], ['out', 'Salió hoy', s(e), e.length]].map(([c, t, p, v]) => `<div class="cifra ${c}"><span>${t}</span><b>${cargando ? '—' : n(p)}</b><small>pallets · ${cargando ? '—' : v} ${v === 1 ? 'viaje' : 'viajes'}</small></div>`).join('');
  $('#nAb').textContent = cargando ? '' : ab.length;
  $('#abiertos').innerHTML = cargando ? '<div class="hueco"></div><div class="hueco"></div>' : ab.length ? ab.map(tarjeta).join('') : '<p class="nada">No hay viajes abiertos.</p>';
  $('#borrador').innerHTML = hayCarga() ? `<button class="aviso-fijo" id="seguir"><b>${C.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} sin terminar</b><span>${C.cab.dt ? 'DT ' + esc(C.cab.dt) + ' · ' : ''}${C.items.length} ${C.items.length === 1 ? 'producto' : 'productos'} · Seguir</span></button>` : ''; if ($('#seguir')) $('#seguir').onclick = () => { vista = C.paso; pintar(); };
  $('#colgados').innerHTML = estado.colgados.length ? `<details class="aviso-fijo"><summary><b>${estado.colgados.length} ${estado.colgados.length === 1 ? 'viaje cerrado solo' : 'viajes cerrados solos'}</b><span>Por falta de actividad. Tocá para ver</span></summary>${estado.colgados.map((x) => `<p><b>DT ${esc(x.dt)}</b> ${esc(x.destino)} · ${x.noControlado ? 'sin controlar' : 'controlado'} · ${esc(x.ultimo)}</p>`).join('')}</details>` : '';
  tocar($('#abiertos')); cinta(l, ab); calesita(); dias(l); historia();
}
const tarjeta = (v) => { const [c, t] = pildora(v); return `<button class="viaje ${v.tipo === 'INGRESO' ? 'in' : 'out'}" data-v="${esc(v.id)}"><span class="v1"><b>${esc(v.lugar || 'Sin origen')}</b><em class="${c}">${t}</em></span><span class="v2">${v.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} · DT ${esc(v.dt || '—')} · ${esc(v.patente || 'sin patente')}</span><span class="v3"><b>${plt(v.p, v.b) || 'Sin mercadería'}</b><span>${v.skus} ${v.skus === 1 ? 'producto' : 'productos'}${v.naves.length ? ' · Nave ' + esc(v.naves.join(', ')) : ''}</span><span>${v.estado === 'ABIERTO' ? hace(v.abre) : ddmm(v.dia) + ' ' + hhmm(v.ult)}</span></span></button>`; };
const tocar = (r) => $$('[data-v]', r).forEach((b) => b.onclick = () => detalle(b.dataset.v));
function cinta(l, ab) {
  const t = [], h = dia(new Date()), viejo = ab.filter((v) => v.abre).sort((a, b) => a.abre - b.abre)[0], rot = l.filter((v) => dia(v.dia) === h).flatMap((v) => v.filas).filter((r) => r.rota).reduce((s, r) => s + r.pallets, 0), ctrl = ab.filter((v) => v.control !== 'CONTROLADO').length, u = l[0];
  if (ctrl) t.push(ctrl === 1 ? '1 viaje a controlar' : ctrl + ' viajes a controlar'); if (viejo && Date.now() - viejo.abre > 36e5) t.push(`El más demorado: DT ${viejo.dt}, abierto hace ${hace(viejo.abre)}`); if (rot) t.push(`${n(rot)} pallets rotos ingresados hoy`); if (u) t.push(`Último movimiento: ${u.tipo === 'INGRESO' ? 'ingreso' : 'egreso'} de ${u.lugar || 'DT ' + u.dt}, hace ${hace(u.ult)}`);
  const top = {}; l.filter((v) => dia(v.dia) === h && v.tipo === 'EGRESO').forEach((v) => v.filas.forEach((r) => { top[r.descripcion || r.codigo] = (top[r.descripcion || r.codigo] || 0) + r.pallets; })); const k = Object.entries(top).sort((a, b) => b[1] - a[1])[0]; if (k && k[1]) t.push(`Lo que más salió hoy: ${corto(k[0])}, ${n(k[1])} pallets`);
  const e = $('#cinta'), txt = t.map((x) => `<span>${esc(x)}</span>`).join(''); e.hidden = !t.length; if (e._t === txt) return; e._t = txt; e.innerHTML = `<div class="corre" style="animation-duration:${Math.max(18, t.join('').length / 5)}s">${txt}<div aria-hidden="true">${txt}</div></div>`; e.onclick = () => e.classList.toggle('quieta');
}

// ---------- Calesita de gráficos ----------
const G = { t: ['Pallets por día', 'Pallets por nave', 'Lo que más se movió'] };
function barras(filas, serie2) {
  const max = Math.max(1, ...filas.flatMap((f) => [f.i, f.e])), W = 320, H = 168, b = 138, w = W / filas.length, a = Math.min(18, w / 2 - 4);
  const bar = (x, v, c) => { const h = v / max * 112; return v ? `<path class="${c}" d="M${x} ${b}v${-Math.max(0, h - 4)}q0-4 4-4h${a - 8}q4 0 4 4v${Math.max(0, h - 4)}z"/>` : ''; };
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ingresos y egresos"><path class="eje" d="M0 ${b}H${W}"/>` + filas.map((f, k) => { const x = k * w + w / 2, mx = Math.max(f.i, f.e); return `<g tabindex="-1"><title>${esc(f.t)}: entró ${n(f.i)}, salió ${n(f.e)} pallets</title><rect x="${k * w}" width="${w}" height="${H}" fill="transparent"/>${bar(x - a - 1, f.i, 'gi')}${bar(x + 1, f.e, 'ge')}<text x="${x}" y="156">${esc(f.t)}</text>${mx === max && mx > 0 ? `<text class="val" x="${x}" y="${b - 118}">${n(mx)}</text>` : ''}</g>`; }).join('') + '</svg><p class="leyenda"><i class="gi"></i>Entró <i class="ge"></i>Salió</p>';
}
function calesita() {
  const l = viajes(), d = {}, na = {}, pr = {}, hoy = new Date(); for (let k = 6; k >= 0; k--) { const x = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - k); d[dia(x)] = { t: k ? 'DLMMJVS'[x.getDay()] + ' ' + x.getDate() : 'Hoy', i: 0, e: 0 }; }
  l.forEach((v) => { const D = d[dia(v.dia)]; if (!D) return; const q = v.tipo === 'INGRESO' ? 'i' : 'e'; v.filas.forEach((r) => { D[q] += r.pallets; const k = M(r.nave) || '-'; if (k !== '-') (na[k] = na[k] || { t: k.length > 5 ? k.slice(0, 5) : k, i: 0, e: 0 })[q] += r.pallets; (pr[r.codigo] = pr[r.codigo] || { t: corto(r.descripcion) || r.codigo, v: 0 }).v += r.pallets; }); });
  const N = Object.values(na).sort((a, b) => b.i + b.e - a.i - a.e).slice(0, 6), P = Object.values(pr).sort((a, b) => b.v - a.v).slice(0, 5), vacio = '<p class="nada">Sin movimientos todavía.</p>', mp = P.length ? P[0].v || 1 : 1;
  const it = [{ html: barras(Object.values(d)) }, { html: N.length ? barras(N) : vacio }, { html: P.length ? '<ol class="top">' + P.map((p) => `<li><span>${esc(p.t)}</span><b>${n(p.v)}</b><i style="width:${p.v / mp * 100}%"></i></li>`).join('') + '</ol><p class="leyenda">Pallets, entrada más salida</p>' : vacio }];
  const ir = (k) => { cal = k; tocado = Date.now(); calesita(); }; $('#calT').textContent = G.t[cal]; $('#calP').innerHTML = G.t.map((t, k) => `<button aria-label="${t}" ${k === cal ? 'aria-current="true"' : ''}></button>`).join(''); $$('#calP button').forEach((b, k) => b.onclick = () => ir(k)); rueda($('#calesita'), it, cal, ir);
}

// ---------- Últimos 7 días ----------
function dias(l) { const h = new Date(); $('#dias').innerHTML = [0, 1, 2, 3, 4, 5, 6].map((k) => { const x = new Date(h.getFullYear(), h.getMonth(), h.getDate() - k); return `<button data-d="${k}" ${k === verDia ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${k ? (k === 1 ? 'Ayer' : 'DLMMJVS'[x.getDay()] + ' ' + x.getDate()) : 'Hoy'}<small>${l.filter((v) => dia(v.dia) === dia(x)).length}</small></button>`; }).join(''); $$('#dias button').forEach((b) => b.onclick = () => { verDia = +b.dataset.d; dias(l); historia(); }); }
function filtrados() { const q = M(buscar), h = new Date(), D = dia(new Date(h.getFullYear(), h.getMonth(), h.getDate() - verDia)); return viajes().filter((v) => q ? M([v.dt, v.ol, v.patente, v.lugar, ...v.filas.flatMap((r) => [r.codigo, r.descripcion])].join(' ')).includes(q) : dia(v.dia) === D); }
function historia() { const l = filtrados(); $('#dias').hidden = !!buscar; $('#historia').innerHTML = l.length ? l.map(tarjeta).join('') : `<p class="nada">${buscar ? 'No hay viajes con “' + esc(buscar) + '” en los últimos 7 días.' : 'Sin movimientos ese día.'}</p>`; tocar($('#historia')); }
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
