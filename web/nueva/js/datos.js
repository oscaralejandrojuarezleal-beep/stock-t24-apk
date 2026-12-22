// Datos de la app: sesión, servidor, y copia en el equipo. Las pantallas sólo leen de acá.
const API = window.T24_API_URL;
export const estado = { usuario: null, dep: 'CAMPANA', layout: null, layoutRev: 0, maestro: null, maestroRev: null, meta: null, viajes: [], recientes: [], viajesRev: 0, colgados: [], sinc: { ok: null, ts: 0, error: '' } };
const oyentes = new Set();
export const alCambiar = (f) => (oyentes.add(f), () => oyentes.delete(f));
const avisar = (que) => oyentes.forEach((f) => { try { f(que); } catch (e) { console.error(e); } });

// ---------- Servidor ----------
export async function servidor(fn, ...args) {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 120000);
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }), redirect: 'follow', signal: corte.signal });
    if (!r.ok) throw new Error('El servidor respondió ' + r.status);
    const d = JSON.parse(await r.text());
    if (d.ok !== true) throw new Error(d.error || 'Error del servidor');
    return d.r;
  } catch (e) { throw e.name === 'AbortError' ? new Error('El servidor tardó demasiado') : e; } finally { clearTimeout(reloj); }
}

// ---------- Copia en el equipo ----------
let base;
const abrir = () => base || (base = new Promise((ok, mal) => { const r = indexedDB.open('T24_NUEVA', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }));
export const leer = async (k) => { try { const db = await abrir(); return await new Promise((ok) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); }); } catch { return undefined; } };
export const guardar = async (k, v) => { try { const db = await abrir(); await new Promise((ok, mal) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = () => mal(t.error); }); } catch (e) { console.warn('No se guardó en el equipo:', k, e); } };

// ---------- Sesión ----------
const S = 'T24_USUARIO_ACTIVO';
function equipoId() { let d = localStorage.getItem('T24_DEVICE_ID'); if (!d) { d = 'WEB_' + crypto.randomUUID(); localStorage.setItem('T24_DEVICE_ID', d); } return d; }
function equipo() {
  const ua = navigator.userAgent, es = (r) => r.test(ua);
  return { deviceId: equipoId(), tipo: es(/iPad|Tablet/i) ? 'TABLET' : es(/Android/i) ? (es(/Mobile/i) ? 'CELULAR' : 'TABLET') : es(/iPhone|iPod/i) ? 'CELULAR' : 'PC', sistema: es(/Windows/i) ? 'WINDOWS' : es(/Android/i) ? 'ANDROID' : es(/iPhone|iPad|iPod/i) ? 'IOS' : es(/Mac OS X/i) ? 'MACOS' : es(/Linux/i) ? 'LINUX' : 'DESCONOCIDO',
    navegador: es(/Edg\//) ? 'EDGE' : es(/OPR\//) ? 'OPERA' : es(/Firefox\//) ? 'FIREFOX' : es(/Chrome\//) ? 'CHROME' : es(/Safari\//) ? 'SAFARI' : 'OTRO', pantalla: screen.width + 'x' + screen.height, zonaHoraria: Intl.DateTimeFormat().resolvedOptions().timeZone || '', userAgent: ua };
}
export function restaurarSesion() {
  try { const u = JSON.parse(localStorage.getItem(S) || 'null'); if (!u || !(u.clave || u.usuario) || (u._recordarHasta && Date.now() > u._recordarHasta)) return false; estado.usuario = u; } catch { return false; }
  const d = estado.usuario.clave === 'ADMIN' ? localStorage.getItem('T24_ADMIN_DEPOSITO') || estado.usuario.deposito : estado.usuario.deposito;
  estado.dep = d === 'ESCOBAR 2' ? 'ESCOBAR 2' : 'CAMPANA'; return true;
}
export async function entrar(usuario, clave) {
  const r = await servidor('validarLoginApp', usuario, clave, equipo());
  if (!r || r.status !== 'OK' || !r.usuario) throw new Error((r && r.message) || 'No se pudo ingresar');
  if (r.usuario.requiereCambioClave === true) throw new Error('Tenés que cambiar la contraseña primero. Hacelo en la app actual y volvé a entrar.');
  const u = Object.assign({}, r.usuario, { _deviceId: (r.dispositivo && r.dispositivo.deviceId) || equipoId(), _deviceSessionToken: (r.dispositivo && r.dispositivo.sessionToken) || '', _recordarHasta: Date.now() + 30 * 864e5 });
  localStorage.setItem(S, JSON.stringify(u)); restaurarSesion();
}
export function salir() { localStorage.removeItem(S); location.reload(); }
export const puedeCambiarDep = () => !!(estado.usuario && (estado.usuario.clave === 'ADMIN' || estado.usuario.puedeCambiarDeposito));

// ---------- Carga y sincronización (la misma llamada global, cada 2 segundos) ----------
const layoutValido = (l) => !!l && typeof l === 'object' && Object.keys(l).some((n) => n !== '_orden' && l[n] && typeof l[n] === 'object' && Object.keys(l[n]).length);
export async function cargarDeposito(dep) {
  estado.dep = dep; if (estado.usuario && estado.usuario.clave === 'ADMIN') localStorage.setItem('T24_ADMIN_DEPOSITO', dep);
  Object.assign(estado, { layout: null, layoutRev: 0, meta: null, viajes: [], recientes: [], viajesRev: 0, colgados: [] }); avisar('deposito');
  const [l, m, me, v] = await Promise.all([leer('layout|' + dep), leer('maestro'), leer('meta|' + dep), leer('viajes|' + dep)]);
  if (estado.dep !== dep) return;
  if (l && !estado.layout) { estado.layout = l.datos; estado.layoutRev = l.rev; }
  if (m && !estado.maestro) { estado.maestro = m.datos; estado.maestroRev = m.rev; }
  if (me && !estado.meta) estado.meta = me.datos;
  if (v && !estado.viajesRev) { estado.viajes = v.viajes; estado.recientes = v.recientes; estado.viajesRev = v.rev; }
  avisar('todo');
  if (!me || Date.now() - me.ts > 12 * 36e5) servidor('obtenerDatosIngresoRapidoEstructura', dep).then((r) => { if (r && r.status === 'OK' && r.catalogo && r.capacidades) { guardar('meta|' + dep, { ts: Date.now(), datos: r }); if (estado.dep === dep) { estado.meta = r; avisar('meta'); } } }).catch(() => {});
  if (!estado.maestro) traerMaestro(null);
  latido();
}
let pidiendoM = false, pidiendoL = false;
async function traerMaestro(rev) {
  if (pidiendoM) return; pidiendoM = true;
  try { const m = await servidor('obtenerBaseDatosCompleta'); if (m && Object.keys(m).length) { estado.maestro = m; estado.maestroRev = rev; guardar('maestro', { rev, datos: m }); avisar('maestro'); } } catch (e) { console.warn('Maestro:', e); } finally { pidiendoM = false; }
}
async function traerLayout(dep) {
  if (pidiendoL) return; pidiendoL = true;
  try {
    const r = await servidor('obtenerLayoutCambiosApp', { deposito: dep, desde: estado.layout ? estado.layoutRev : 0 });
    if (!r || r.status !== 'OK' || estado.dep !== dep) return;
    if (r.tipo === 'CAMBIOS') {
      const l = structuredClone(estado.layout); let falta = false;
      (r.cambios || []).forEach((z) => { if (!z || !z.n || !z.p || !z.u) return; const p = l[z.n] && l[z.n][z.p]; if (!p) { falta = true; return; } if (!Array.isArray(p._orden)) p._orden = []; if (!p._orden.includes(z.u)) p._orden.push(z.u); p[z.u] = Array.isArray(z.l) ? z.l : []; });
      if (falta) { estado.layoutRev = 0; estado.layout = null; return; }
      estado.layout = l;
    } else if (r.tipo === 'COMPLETO') { if (!layoutValido(r.layout)) return; estado.layout = r.layout; }
    estado.layoutRev = Number(r.hasta) || estado.layoutRev; guardar('layout|' + dep, { rev: estado.layoutRev, datos: estado.layout }); avisar('layout');
  } catch (e) { console.warn('Layout:', e); } finally { pidiendoL = false; }
}
let enCurso = false, fallas = 0, reloj;
async function latido() {
  clearTimeout(reloj);
  if (enCurso) return;
  if (!estado.usuario || document.hidden || !navigator.onLine) { if (!navigator.onLine) poner(false, 'Sin conexión'); reloj = setTimeout(latido, 2000); return; }
  enCurso = true; const dep = estado.dep;
  try {
    const r = await servidor('obtenerEstadoGlobalT24App', { deposito: dep, viajesRevisionLocal: estado.viajesRev, viajesFotoLocal: estado.viajesRev > 0, incidenciasRevisionLocal: null });
    if (!r || r.status !== 'OK') throw new Error((r && r.message) || 'Respuesta inválida');
    fallas = 0; poner(true, '');
    if (estado.dep === dep) {
      if (Array.isArray(r.viajes) && Array.isArray(r.viajes7Dias)) { estado.viajes = r.viajes; estado.recientes = r.viajes7Dias; estado.viajesRev = Number(r.viajesRevision) || 0; guardar('viajes|' + dep, { rev: estado.viajesRev, viajes: r.viajes, recientes: r.viajes7Dias }); avisar('viajes'); }
      if (Array.isArray(r.viajesColgados) && JSON.stringify(r.viajesColgados) !== JSON.stringify(estado.colgados)) { estado.colgados = r.viajesColgados; avisar('viajes'); }
      if (!estado.layout || Number(r.layoutRevision) !== estado.layoutRev) traerLayout(dep);
      if (r.maestroRev !== undefined && JSON.stringify(r.maestroRev) !== JSON.stringify(estado.maestroRev)) traerMaestro(r.maestroRev);
    }
  } catch (e) { fallas++; poner(false, e.message); }
  enCurso = false; reloj = setTimeout(latido, fallas ? Math.min(30000, 2000 * 2 ** fallas) : 2000);
}
function poner(ok, error) { const antes = estado.sinc.ok; estado.sinc = { ok, ts: ok ? Date.now() : estado.sinc.ts, error }; if (antes !== ok) avisar('sinc'); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) latido(); });
addEventListener('online', latido);
export const contexto = () => ({ usuario: String(estado.usuario.clave || estado.usuario.nombre || '').trim().toUpperCase(), deviceId: String(estado.usuario._deviceId || ''), sessionToken: String(estado.usuario._deviceSessionToken || '') });
export const esAdmin = () => !!(estado.usuario && (estado.usuario.clave === 'ADMIN' || /^ADMIN/i.test(estado.usuario.rol || '')));
