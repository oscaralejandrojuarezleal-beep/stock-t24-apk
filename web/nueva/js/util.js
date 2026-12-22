export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const n = (v, d = 0) => Number(v || 0).toLocaleString('es-AR', { maximumFractionDigits: d });
export const corto = (s) => String(s || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim();
export function fecha(s) { s = String(s || '').trim(); let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\D+(\d{1,2}):(\d{2}))?/); if (m) { let y = +m[3]; if (y < 100) y += 2000; return new Date(y, m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)); } const t = Date.parse(s); return isNaN(t) ? null : new Date(t); }
export const dia = (d) => d ? d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate() : 0;
export const ddmm = (d) => d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') : '—';
export const hhmm = (d) => d ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
export function hace(d) { if (!d) return ''; const m = Math.max(0, Math.round((Date.now() - d) / 6e4)); return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '') : Math.floor(m / 1440) + (m < 2880 ? ' día' : ' días'); }
export const plt = (p, b) => (p || !b ? n(p, 1) + ' plt' : '') + (p && b ? ' + ' : '') + (b ? n(b) + ' bul' : '');
let ta; export function aviso(t, tipo = '') { let e = $('#aviso'); e.className = 'aviso ver ' + tipo; e.textContent = t; clearTimeout(ta); ta = setTimeout(() => e.classList.remove('ver'), 4200); }
export function hoja(titulo, cuerpo) {
  const d = $('#hoja'); d.innerHTML = `<div class="hoja-cab"><h2>${esc(titulo)}</h2><button class="ico" data-cerrar aria-label="Cerrar">✕</button></div><div class="hoja-cuerpo">${cuerpo}</div>`;
  $('[data-cerrar]', d).onclick = () => d.close(); d.onclick = (e) => { if (e.target === d) d.close(); }; if (!d.open) d.showModal(); return d;
}
// Rueda: una tarjeta de frente y las vecinas a los costados. La usan el rotor de carga y la calesita de gráficos.
export function rueda(caja, items, i, alIr) {
  const N = items.length, w = caja.clientWidth || 340, paso = Math.min(w * .44, 300);
  const cambio = caja._n !== N; if (cambio) { caja.innerHTML = ''; caja._n = N; }
  items.forEach((it, k) => {
    let e = caja.children[k]; if (!e) { e = document.createElement('div'); e.className = 'rueda-t'; caja.appendChild(e); }
    if (e._h !== it.html) { e.innerHTML = it.html; e._h = it.html; }
    let o = k - i; if (o > N / 2) o -= N; if (o < -N / 2) o += N; const a = Math.abs(o);
    e.className = 'rueda-t ' + (it.clase || '') + (a ? '' : ' frente'); e.style.transform = `translate(-50%,0) translateX(${o * paso}px) translateZ(${-a * 160}px) rotateY(${-o * 32}deg)`; e.style.opacity = a > 1 ? 0 : a ? .42 : 1; e.style.zIndex = 9 - a; e.style.pointerEvents = a > 1 ? 'none' : 'auto'; e.setAttribute('aria-hidden', a ? 'true' : 'false');
    e.onclick = a ? () => alIr(k) : null;
  });
  if (!caja._t) { caja._t = 1; let x = null; caja.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; }, { passive: true }); caja.addEventListener('touchend', (e) => { if (x === null) return; const d = e.changedTouches[0].clientX - x; x = null; if (Math.abs(d) > 40) caja._ir(d < 0 ? 1 : -1); }, { passive: true }); }
  caja._ir = (d) => alIr((i + d + N) % N);
}
