import { estado, alCambiar, restaurarSesion, entrar, salir, cargarDeposito, puedeCambiarDep } from './datos.js';
import { $, $$, esc, aviso, hoja, hace } from './util.js';
import * as ingresos from './ingresos.js';

const MENUS = [
  ['Operación', ['*Ingresos y Egresos', 'Despachos', 'Viajes pendientes', 'Roturas', 'Retiros manuales', 'Derrame']],
  ['Depósito', ['Dashboard', 'Layout', 'Mapa de estibas', 'Búsqueda de stock', 'Frentes de estiba', 'Administrar layout']],
  ['Frescura', ['Análisis de Frescura', 'Reporte Frescura', 'Críticos', 'FEFO semanal', 'Frescura Red Bull', 'Histórico Red Bull']],
  ['Stock', ['Stock y maestro', 'Inventarios', 'Revisiones', 'Pendientes', 'Movimientos', 'Trazabilidad', 'Histórico de Stock', 'Histórico de roturas']],
  ['Indicadores', ['KPI’s', 'KXMIL', 'Confiabilidad', 'FEFO rotación', 'Circuito de Camiones']],
  ['Control', ['Control Operativo', 'Novedades', 'Paletas CHEP', 'Envío de reportes', 'Actualizar base', 'Registro de actividad', 'Configuraciones', 'Portal de Empleados']],
];
const TEMA = 'T24_NUEVA_TEMA';
document.documentElement.dataset.tema = localStorage.getItem(TEMA) || 'oscuro';

function marco() {
  $('#app').innerHTML = `
  <header class="barra">
    <button class="ico" id="bMenus" aria-label="Todos los menús"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>
    <div class="barra-t"><b>Ingresos y Egresos</b><span id="sinc" role="status"></span></div>
    ${puedeCambiarDep() ? `<select id="dep" aria-label="Depósito"><option>CAMPANA</option><option>ESCOBAR 2</option></select>` : `<span class="dep">${esc(estado.dep)}</span>`}
    <button class="ico" id="bTema" aria-label="Cambiar entre claro y oscuro"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
  </header>
  <main id="pantalla"></main>`;
  const s = $('#dep'); if (s) { s.value = estado.dep; s.onchange = () => { if (ingresos.hayCarga() && !confirm('Hay una carga sin guardar. Si cambiás de depósito se pierde. ¿Cambiar igual?')) { s.value = estado.dep; return; } ingresos.limpiar(); cargarDeposito(s.value); }; }
  $('#bTema').onclick = () => { const t = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'; document.documentElement.dataset.tema = t; localStorage.setItem(TEMA, t); };
  $('#bMenus').onclick = () => {
    const d = hoja('Menús', `<p class="nota">Los nuevos se abren acá. El resto sigue en la prueba anterior hasta que esté rehecho.</p>` + MENUS.map(([g, l]) => `<h3 class="grupo">${g}</h3><div class="menus">${l.map((m) => m[0] === '*' ? `<button class="menu nuevo">${esc(m.slice(1))}<small>Nuevo</small></button>` : `<a class="menu" href="../">${esc(m)}<small>Anterior</small></a>`).join('')}</div>`).join('') + `<div class="pie-hoja"><span>${esc(estado.usuario.nombre || estado.usuario.clave)}</span><button class="b" id="bSalir">Cambiar usuario</button></div>`);
    $('.nuevo', d).onclick = () => d.close(); $('#bSalir', d).onclick = () => { if (confirm('¿Cambiar usuario?')) salir(); };
  };
  ingresos.montar($('#pantalla')); sinc();
}
function sinc() { const e = $('#sinc'); if (!e) return; const s = estado.sinc; e.className = s.ok === true ? 'ok' : s.ok === false ? 'mal' : ''; e.textContent = s.ok === true ? 'Al día' : s.ok === false ? (s.ts ? 'Sin conexión · datos de hace ' + hace(new Date(s.ts)) : s.error) : 'Conectando…'; }

function ingreso() {
  $('#app').innerHTML = `<main class="login"><form><div class="marca"><img src="../img/logo-t24.gif" alt="" width="64" height="60"><div><b>Stock T24</b><span>Al servicio de Quilmes</span></div></div>
  <label>Usuario<input name="u" autocomplete="username" autocapitalize="characters" required></label><label>Contraseña<input name="c" type="password" autocomplete="current-password" required></label>
  <p class="error" role="alert"></p><button class="b pri">Ingresar</button></form></main>`;
  $('form').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, b = $('button', f), er = $('.error', f); b.disabled = true; b.textContent = 'Ingresando…'; er.textContent = '';
    try { await entrar(f.u.value.trim(), f.c.value); arrancar(); } catch (x) { er.textContent = x.message; b.disabled = false; b.textContent = 'Ingresar'; }
  };
}
function arrancar() { marco(); cargarDeposito(estado.dep); }
alCambiar((q) => { sinc(); if ($('#pantalla')) ingresos.actualizar(q); });
setInterval(sinc, 30000);
addEventListener('beforeunload', (e) => { if (ingresos.hayCarga()) e.preventDefault(); });
restaurarSesion() ? arrancar() : ingreso();
