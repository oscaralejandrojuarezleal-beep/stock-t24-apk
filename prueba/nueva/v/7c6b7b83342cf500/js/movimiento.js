// Reglas de un movimiento, sin pantalla: controla cada producto, calcula dónde va y arma el registro para guardar.
import { sugerir } from './ubicaciones.js';
import { fecha } from './util.js';
const M = (v) => String(v ?? '').trim().toUpperCase();
export const num = (v) => { const x = Number(String(v ?? '').trim().replace(',', '.')); return isFinite(x) && x > 0 ? x : 0; };
export const nuevoId = (dep) => 'VJ_LOCAL_' + dep.replace(/\W/g, '') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 11);
export const articulo = (c, ctx) => (c && ctx.maestro && ctx.maestro[c]) || null;
export const bppDe = (a) => Number(a && (a.bultosPorPallet || a.cantPorPallet)) || 0;
export const totalLinea = (l, bpp) => Math.round(Number(l.totalBultos) || (Number(l.cantPallets) || 0) * (Number(l.cantPorPallet) || bpp || 0) + (Number(l.bultos) || 0));
const hoy0 = () => { const h = new Date(); h.setHours(0, 0, 0, 0); return h; };
const mas = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const vtoValido = (s) => { const m = String(s || '').match(/^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/); if (!m) return null; const d = fecha(s); return d && d.getDate() === +m[1] && d.getMonth() === m[2] - 1 ? d : null; };

export function recorrer(layout, f) { for (const n in layout || {}) { if (n === '_orden') continue; for (const p in layout[n] || {}) { if (p === '_orden') continue; for (const u in layout[n][p] || {}) { const l = layout[n][p][u]; if (u !== '_orden' && Array.isArray(l)) f(n, p, u, l); } } } }
export function conStock(codigo, ctx) {
  const o = []; recorrer(ctx.layout, (nave, pasillo, posicion, l) => l.forEach((x) => {
    if (!x || String(x.codigo || '').trim() !== codigo) return; const total = totalLinea(x, bppDe(articulo(codigo, ctx))); if (!(total > 0)) return;
    o.push({ nave, pasillo, posicion, vencimiento: String(x.vencimiento || ''), vencimientoClave: String(x.vencimientoClave || ''), lote: String(x.lote || '').trim(), total, bloqueado: M(x.bloqueado) === 'SI', id: String(x.idLineaLayout || ''), fila: Number(x.filaFrescura || x.fila_json) || 0 });
  }));
  return o.sort((a, b) => (a.vencimientoClave || '9999').localeCompare(b.vencimientoClave || '9999') || [a.nave, a.pasillo, a.posicion].join('|').localeCompare([b.nave, b.pasillo, b.posicion].join('|'), 'es', { numeric: true }));
}
export const claveStock = (o) => [o.nave, o.pasillo, o.posicion, o.id || o.fila, o.vencimiento, o.lote].join('|');
export const naves = (ctx) => { const c = ctx.meta && ctx.meta.catalogo; return (c ? c.naves.map((x) => String(x.nave)) : Object.keys(ctx.layout || {})).filter((x) => x !== '_orden' && M(x) !== 'ZONA_X' && M(x) !== 'X'); };
export function posiciones(ctx, nave) { const o = []; ((ctx.meta && ctx.meta.catalogo && ctx.meta.catalogo.naves) || []).filter((n) => M(n.nave) === M(nave)).forEach((n) => (n.pasillos || []).forEach((p) => (p.posiciones || []).forEach((x) => o.push(Object.assign({ nave: n.nave, pasillo: p.pasillo }, x))))); return o; }
function pri(ctx, nave) {
  const m = new Map(), ag = (n, p, u) => { if (M(u) === 'PRI' && M(n) === M(nave)) m.set(n + '|' + p, { nave: String(n), pasillo: String(p), posicion: 'PRI' }); };
  ((ctx.meta && ctx.meta.catalogo && ctx.meta.catalogo.naves) || []).forEach((n) => (n.pasillos || []).forEach((p) => (p.posiciones || []).forEach((z) => ag(n.nave, p.pasillo, z.posicion))));
  recorrer(ctx.layout, ag); return m.size === 1 ? [...m.values()][0] : null;
}
export function frescura(a, d, codigo, vto, pallets, bultos) {
  if (!a || !d) return null; const v = Number(a.vidaUtil) || 0, ip = Number(a.frescuraIP) || 0, cd = Number(a.frescuraCD) || 0; if (v <= 0 || ip <= 0 || cd <= 0) return null;
  const prod = mas(d, -v), h = hoy0(), w = a.waivers && a.waivers[iso(d)], wf = w && fecha(w + 'T00:00'), conW = !!wf && wf > h, bIP = h >= mas(prod, ip), bCD = h >= mas(prod, cd);
  if (!bIP && !bCD) return null;
  const [tipoAlerta, mensaje] = d < h ? ['VENCIDO', 'Producto vencido.'] : bCD ? (conW ? ['CD_CON_WAIVER', 'Bloqueado para CD, con waiver vigente.'] : ['CD_SIN_WAIVER', 'Bloqueado para CD, sin waiver.']) : ['IP_BLOQUEADO', 'Bloqueado para interplanta.'];
  return { codigo, descripcion: a.descripcion || '', vencimiento: vto, tipoAlerta, mensaje, pallets, bultos };
}

// Mira toda la carga en orden: lo que ocupa un producto ya no se le ofrece al siguiente.
export function evaluar(c, ctx) {
  let layout = ctx.layout; const reservado = new Set(), egr = {};
  const ocupar = (p, it) => {
    if (!layout || !layout[p.nave] || !layout[p.nave][p.pasillo]) return;
    if (!reservado.size) layout = { ...layout };
    const kn = p.nave, kp = p.nave + '|' + p.pasillo; if (!reservado.has(kn)) { layout[p.nave] = { ...layout[p.nave] }; reservado.add(kn); } if (!reservado.has(kp)) { layout[p.nave][p.pasillo] = { ...layout[p.nave][p.pasillo] }; reservado.add(kp); }
    const l = layout[p.nave][p.pasillo][p.posicion]; layout[p.nave][p.pasillo][p.posicion] = (Array.isArray(l) ? l : []).concat({ codigo: it.codigo, vencimiento: it.vto, totalBultos: p.total });
  };
  return c.items.map((it) => {
    const a = articulo(it.codigo, ctx), bpp = bppDe(a), pallets = num(it.pallets), bultos = num(it.bultos), ing = c.tipo === 'INGRESO', r = { a, bpp, pallets, bultos, total: Math.round(pallets * bpp + bultos), falta: '', avisos: [], pasos: [], plan: null, vacio: !it.codigo && !it.pallets && !it.bultos && !it.vto };
    const no = (t) => { r.falta = t; return r; };
    if (!it.codigo) return no('Falta el código');
    if (!a && ctx.maestro) r.avisos.push('El código no está en la base de productos.');
    let vto = it.vto;
    if (!ing && c.mueve) {
      const op = conStock(it.codigo, ctx), o = r.stock = op.find((x) => claveStock(x) === it.pos) || null; r.opciones = op;
      if (!op.length) return no('No hay stock de este código');
      if (!o) return no('Elegí de qué posición sale'); vto = o.vencimiento;
    }
    if (pallets <= 0 && bultos <= 0) return no('Falta la cantidad');
    if (it.tieneLote && !String(it.lote || '').trim() && !(r.stock)) return no('Falta el lote');
    if (bpp > 0 && bultos >= bpp) return no('Los bultos sueltos llegan a un pallet (' + bpp + ')');
    if (ing) {
      const d = vtoValido(it.vto); if (!it.vto) return no('Falta el vencimiento'); if (!d) return no('El vencimiento no es una fecha válida');
      if (pallets > 0 && bpp <= 0) return no('Este código no tiene bultos por pallet en la base');
      const v = Number(a && a.vidaUtil) || 0; if (d < hoy0()) r.confirmar = 'Está vencido (' + it.vto + ').'; else if (v > 0 && d > mas(hoy0(), v)) r.confirmar = 'El vencimiento supera la vida útil del producto (' + v + ' días).';
      if (r.confirmar) r.avisos.push(r.confirmar);
      r.alerta = frescura(a, d, it.codigo, it.vto, pallets, bultos); if (r.alerta && r.alerta.tipoAlerta !== 'VENCIDO') r.avisos.push(r.alerta.mensaje);
    }
    const rot = r.rotura = it.rotura ? num(it.rotP) : 0;
    if (it.rotura && (!Number.isInteger(rot) || rot < 1 || rot > pallets)) return no('Revisá los pallets rotos');
    if (!it.nave && !(r.stock)) return no('Elegí la nave');
    if (!ing) {
      if (!c.mueve) return r;
      if (bpp <= 0) return no('Este código no tiene bultos por pallet en la base'); const o = r.stock;
      if (o.bloqueado) return no('Esa posición está bloqueada');
      const k = claveStock(o), queda = o.total - (egr[k] || 0); if (egr[k]) return no('Esa línea de stock ya está usada en otro producto de la carga'); if (r.total > queda) return no('En esa posición hay ' + queda + ' bultos y pediste ' + r.total);
      egr[k] = r.total; return r;
    }
    if (!c.mueve) return r;
    const sano = Math.max(0, pallets - rot), totalSano = Math.round(sano * bpp + bultos);
    if (totalSano > 0) {
      if (it.modo === 'ZONA_X') { r.plan = { modo: 'ZONA_X', pasos: [] }; const x = ctx.dep === 'CAMPANA'; r.pasos = [{ nave: x ? 'X' : 'ZONA_X', pasillo: x ? 'X' : '-', posicion: x ? 'X' : 'ZONA_X_DESCARGA', total: totalSano }]; }
      else if (it.modo === 'MANUAL') {
        const cat = posiciones(ctx, it.nave), pasos = []; for (const m of it.manual || []) { const z = cat.find((x) => x.clave === m.clave), t = Math.round(num(m.p) * bpp + num(m.b)); if (!t) continue; if (!z) return no('Elegí la posición'); pasos.push({ accion: 'GUARDAR', nave: z.nave, pasillo: z.pasillo, posicion: z.posicion, clave: z.clave, estibaId: z.estibaId || '', tipoUnidad: '', lado: z.lado || '', pareja: z.pareja || '', nivel: 'MANUAL', total: t }); }
        const dist = pasos.reduce((s, p) => s + p.total, 0); r.dist = dist; if (dist !== totalSano) return no(dist < totalSano ? 'Faltan ubicar ' + (totalSano - dist) + ' bultos' : 'Ubicaste ' + (dist - totalSano) + ' bultos de más');
        r.plan = { modo: 'MANUAL', pasos }; r.pasos = pasos;
      } else {
        if (!ctx.layout || !ctx.meta) return no('Esperando el layout del depósito…');
        if (!(Number(a.apilabilidad) > 0)) return no('El producto no tiene apilabilidad: elegí la posición a mano');
        const s = r.sug = sugerir({ layout, meta: ctx.meta, articulo: a, solicitud: { codigo: it.codigo, tipoMov: 'INGRESO', modo: 'SUGERIDO', deposito: ctx.dep, vencimiento: it.vto, pallets: sano, bultos, navePreferida: it.nave, incluirSimilares: !!it.similares, filtrarPorNave: true, limitarVacias: true } });
        if (!s) return no('No se pudo calcular la ubicación'); if (s.plan.status !== 'OK') return no('No entra en la nave ' + it.nave + ': faltan ' + s.plan.faltante + ' bultos por ubicar');
        r.pasos = s.plan.pasos; r.plan = { modo: 'SUGERIDO', pasos: r.pasos };
      }
    } else r.plan = { modo: 'ZONA_X', pasos: [] };
    if (rot) { r.pri = pri(ctx, it.nave); if (!r.pri) return no('La nave ' + it.nave + ' no tiene una única posición PRI para la rotura'); }
    r.pasos.forEach((p) => ocupar(p, it)); return r;
  });
}

export function controlCabecera(c, ctx) {
  const f = c.cab; if (!String(f.origenDestino || '').trim()) return ['origenDestino', c.tipo === 'INGRESO' ? 'Falta el origen' : 'Falta el destino'];
  if (!String(f.dt || '').trim()) return ['dt', 'Falta la DT']; if (!String(f.ol || '').trim()) return ['ol', 'Falta la OL']; if (!String(f.patente || '').trim()) return ['patente', 'Falta la patente'];
  if (!f.hoy && !vtoValido(f.fecha)) return ['fecha', 'La fecha del movimiento no es válida'];
  if (!c.viajeId) { const dt = String(f.dt).replace(/\D/g, ''), v = ctx.todos.find((x) => String(x.dt || '').replace(/\D/g, '') === dt); if (v) return ['dt', 'La DT ' + dt + ' ya está cargada', v]; }
  return null;
}

// El registro que se guarda: mismos campos que usa la app actual.
export function armar(c, ctx, ev = evaluar(c, ctx)) {
  const d = ctx.dep, id = c.viajeId || nuevoId(d), ing = c.tipo === 'INGRESO', hoy = new Date().toLocaleDateString('es-AR'), up = (v) => String(v || '').trim().toUpperCase();
  const cab = { deposito: d, tipoMov: c.tipo, fechaEsHoy: !!c.cab.hoy, fechaMovimiento: c.cab.hoy ? hoy : c.cab.fecha, origenDestino: String(c.cab.origenDestino).trim(), dt: String(c.cab.dt).trim(), ol: up(c.cab.ol), patente: up(c.cab.patente), usuario: ctx.usuario, viajeAbierto: c.sigue ? 'SI' : 'NO' };
  const items = c.items.map((it, i) => {
    const r = ev[i], o = r.stock, cuerpo = { lineaId: nuevoId(d), codigo: it.codigo, descripcion: String((r.a && r.a.descripcion) || ''), vencimiento: o ? o.vencimiento : it.vto, tieneLote: o ? !!o.lote : !!it.tieneLote, lote: o ? o.lote : it.tieneLote ? String(it.lote).trim() : '', pallets: r.pallets, bultos: r.bultos, chep: ing ? (it.chepOn ? num(it.chep === '' || it.chep == null ? Math.floor(r.pallets) : it.chep) : 0) : num(it.chep), bpp: r.bpp, roturaPallets: r.rotura || 0, modoUbicacion: 'DEFECTO', naveMovimiento: it.nave || (o && o.nave) || '-', nave: o ? o.nave : it.nave || '-', pasillo: o ? o.pasillo : '-', posicion: o ? o.posicion : '-', posSugerida: 'ZONA_X_DESCARGA', fefoExacto: true, planUbicacion: null };
    if (ing && c.mueve) { const pasos = r.pasos.map((p) => ({ ...p, pallets: Math.floor(p.total / r.bpp), bultos: p.total % r.bpp, idLineaLayout: nuevoId(d), lote: cuerpo.lote })); if (r.rotura) pasos.push({ ...r.pri, idLineaLayout: nuevoId(d), total: r.rotura * r.bpp, pallets: r.rotura, bultos: 0, lote: cuerpo.lote, bloqueado: 'SI', rotulo: 'ROTURA INGRESO', accion: 'INGRESO_ROTURA_PRI_BLOQ' }); cuerpo.planUbicacion = { ...r.plan, pasos }; }
    return cuerpo;
  });
  const rows = items.flatMap((x) => {
    const pasos = ing && x.planUbicacion ? x.planUbicacion.pasos.filter((p) => p.total > 0) : []; if (!pasos.length) return [x]; let chep = x.chep;
    const { planUbicacion, ...x0 } = x, f = pasos.map((p, i) => { const rota = p.bloqueado === 'SI', ch = rota ? 0 : Math.min(chep, p.pallets); chep -= ch; return { ...x0, lineaId: i ? nuevoId(d) : x.lineaId, pallets: p.pallets, bultos: p.bultos, totalBultos: p.total, chep: ch, roturaPallets: rota ? p.pallets : 0, nave: String(p.nave), pasillo: String(p.pasillo), posicion: String(p.posicion), idLineaLayout: p.idLineaLayout, bloqueado: rota ? 'SI' : '', accionLayout: rota ? 'INGRESO_ROTURA_PRI_BLOQ' : '', observaciones: rota ? 'ROTURA INGRESO' : '' }; });
    if (chep > 0) f[0].chep += chep; return f;
  });
  const stock = !c.mueve ? null : ing ? { tipo: 'INGRESO', planes: items.map((x) => ({ codigo: x.codigo, descripcion: x.descripcion, vencimiento: x.vencimiento, bpp: x.bpp, pasos: x.planUbicacion.pasos })) } : { tipo: 'EGRESO', cambios: ev.map((r, i) => ({ nave: r.stock.nave, pasillo: r.stock.pasillo, posicion: r.stock.posicion, idLineaLayout: r.stock.id, fila: r.stock.fila, codigo: items[i].codigo, vencimiento: r.stock.vencimiento, lote: r.stock.lote, bpp: r.bpp, totalOriginal: r.stock.total, totalFinal: r.stock.total - r.total })) };
  return { cabecera: cab, items, viaje: { viajeId: id, deposito: d, tipo: c.tipo, origenViaje: 'FORMULARIO', ...cab, estado: c.sigue ? 'ABIERTO' : 'CERRADO', estadoControl: c.mueve && ing ? 'PENDIENTE' : 'CONTROLADO', rows }, alertas: ev.map((r) => r.alerta).filter(Boolean), carteles: c.items.map((it, i) => ing && it.cartel ? { indiceItem: i, cantidadCarteles: num(it.cartelN) || 1 } : null).filter(Boolean), stock };
}
