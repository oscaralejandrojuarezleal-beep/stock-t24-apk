// Arma TODAS las pantallas de Stock T24 (web/pantallas) sin pasar por Apps Script.
// Hace lo mismo que doGet() + include(): junta los archivos y completa las variables. No cambia el código de las pantallas.
// Uso: node armar-prueba.mjs <carpeta de salida>
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const WEB = join(dirname(fileURLToPath(import.meta.url)), ".."), ORI = join(WEB, "pantallas"), PRU = join(WEB, "prueba"), SAL = process.argv[2];
if (!SAL) { console.error("Falta la carpeta de salida"); process.exit(1); }
const cfg = JSON.parse(readFileSync(join(PRU, "config.json"), "utf8")), img = cfg.sitio + "img/";
const src = Object.fromEntries(readdirSync(ORI).filter((n) => n.endsWith(".html")).map((n) => [n.slice(0, -5), readFileSync(join(ORI, n), "utf8")]));
const usados = new Set(), hash = (t) => createHash("sha256").update(t).digest("hex").slice(0, 16);

function armar(nombre, vars, pila = []) {
  if (!(nombre in src)) throw new Error(`Falta la pantalla "${nombre}" (la pide ${pila.at(-1) || "doGet"})`);
  if (pila.includes(nombre)) throw new Error("Inclusión en círculo: " + [...pila, nombre].join(" > "));
  usados.add(nombre);
  return src[nombre].replace(/<\?(!?=)([\s\S]*?)\?>/g, (todo, tipo, exp) => {
    exp = exp.trim().replace(/;$/, "").trim();
    const inc = exp.match(/^include\(\s*['"]([^'"]+)['"]\s*\)$/); if (inc) return armar(inc[1], vars, [...pila, nombre]);
    if (exp in vars) return vars[exp];
    throw new Error(`Variable sin resolver en ${nombre}: ${exp}`);
  });
}
const leer = readFileSync(join(PRU, "leer.txt"), "utf8").trim().split(/\s+/);
const resguardo = readFileSync(join(PRU, "prueba.js"), "utf8").replace("/*LEER*/", leer.join(" "));
function cabecera(titulo, base) {
  return `<meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo}</title>\n` +
    `<script>window.T24_API_URL=${JSON.stringify(cfg.api)};window.T24_PRUEBA_BASE=${base};</script>\n<script>${resguardo}</script>\n` + armar("cliente-transporte-apk", {});
}
const conCab = (h, t, b) => { if (!/<head[^>]*>/i.test(h)) throw new Error("Sin <head>: " + t); return h.replace(/<head[^>]*>/i, (m) => m + "\n" + cabecera(t, b)); };

rmSync(SAL, { recursive: true, force: true }); mkdirSync(join(SAL, "p"), { recursive: true }); mkdirSync(join(SAL, "f")); mkdirSync(join(SAL, "portal"));
cpSync(join(PRU, "img"), join(SAL, "img"), { recursive: true });

// ---------- App principal ----------
let app = conCab(armar("Index", {
  logoT24DataUri: "img/logo-t24.gif", flotaT24DataUri: "", trabajoT24DataUri: "",
  inicioPcT24DataUri: img + "inicio-pc-v1.webp", inicioMovilT24DataUri: img + "inicio-movil-v1.webp", loginPcT24DataUri: img + "login-pc-v1.webp", loginMovilT24DataUri: img + "login-pc-v1.webp",
  presentacionPcT24DataUri: img + "presentacion-pc-v1.webp", presentacionMovilT24DataUri: img + "presentacion-movil-v1.webp",
}), "PRUEBA · Stock T24", "location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')");
const partes = new Set();
const parte = (t, ext) => { const n = `p/${hash(t)}.${ext}`; if (!partes.has(n)) { writeFileSync(join(SAL, n), t); partes.add(n); } return n; };
const esJs = (a) => { const t = (a.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1]; return !t || /^(text|application)\/(javascript|ecmascript)$/i.test(t); };
const trozos = app.split(/(<!--[\s\S]*?-->)/);
for (let i = 0; i < trozos.length; i += 2) trozos[i] = trozos[i]
  .replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (todo, a, c) => /\b(src|id)\s*=/i.test(a) || !esJs(a) || !c.trim() ? todo : `<script src="${parte(c + "\n", "js")}"></script>`)
  .replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, (todo, a, c) => { if (/\bid\s*=/i.test(a) || !c.trim() || /url\(\s*['"]?(?!data:|https?:|#)/i.test(c)) return todo; const m = (a.match(/\bmedia\s*=\s*("[^"]*"|'[^']*')/i) || [])[1]; return `<link rel="stylesheet" href="${parte(c, "css")}"${m ? " media=" + m : ""}>`; });
app = trozos.join("");
const cola = `if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js",{scope:"./"}).then(function(r){navigator.serviceWorker.ready.then(function(q){setTimeout(function(){q.active.postMessage("revisar")},5000)});setInterval(function(){if(!document.hidden&&r.active)r.active.postMessage("revisar")},180000)}).catch(function(){});navigator.serviceWorker.addEventListener("message",function(e){if(!e.data||e.data.t24!=="nueva"||document.getElementById("t24PruNueva"))return;var b=document.createElement("button");b.id="t24PruNueva";b.textContent="Hay una versión nueva · Actualizar";b.style.cssText="position:fixed;left:50%;bottom:38px;transform:translateX(-50%);z-index:2147483001;border:0;border-radius:999px;background:#003d32;color:#fff;font:800 14px system-ui,sans-serif;padding:12px 18px";b.onclick=function(){location.reload()};document.body.appendChild(b)})}`;
const build = hash(app + cola + readFileSync(join(PRU, "sw.js"), "utf8"));
app += `\n<script>window.T24_PRUEBA_BUILD="${build}";${cola}</script>\n`;
writeFileSync(join(SAL, "index.html"), app);
writeFileSync(join(SAL, "version.json"), JSON.stringify({ build, armado: new Date().toISOString(), partes: [...partes].sort() }));
cpSync(join(PRU, "sw.js"), join(SAL, "sw.js"));

// ---------- Formularios públicos y Portal ----------
const J = (k) => `JSON.stringify(typeof ${k} !== 'undefined' ? ${k} : '')`, foto = "%%BASE%%img/", B = JSON.stringify("%%BASE%%");
const paginas = {
  roturas: ["roturas-formulario-publico", "PRUEBA · Roturas T24", { depositoQR: "%%dep%%", "(typeof roturasSplashImageDataUri !== 'undefined' ? roturasSplashImageDataUri : '')": foto + "form-roturas.webp" }],
  retiros: ["retiros-formulario-publico", "PRUEBA · Solicitud de Retiros T24", { retDeposito: "%%dep%%", retImagenDataUri: foto + "form-retiros.webp" }],
  contenedor: ["roturas-contenedor-formulario-publico", "PRUEBA · Rotura de contenedores T24", { rcoDeposito: "%%dep%%", rcoImagenDataUri: foto + "form-contenedor.webp" }],
  control: ["control-operativo-formulario-publico", "PRUEBA · Control Operativo T24", { "(typeof coSplashImageDataUri !== 'undefined' ? coSplashImageDataUri : '')": foto + "%%coFoto%%", [J("coModo")]: "%%js:coModo%%", [J("coTipo")]: "%%js:coTipo%%", [J("coDeposito")]: "%%js:dep%%" }],
  portal: ["portal-index", "PRUEBA · Portal de Empleados T24", { appVersion: cfg.portalVersion, "JSON.stringify(appVersion)": JSON.stringify(cfg.portalVersion), "JSON.stringify(publicMode)": "%%js:publicMode%%", "JSON.stringify(publicType)": "%%js:publicType%%", "JSON.stringify(publicId)": "%%js:publicId%%", "JSON.stringify(ssoToken)": "%%js:ssoToken%%" }],
};
for (const [n, [arch, titulo, vars]] of Object.entries(paginas)) writeFileSync(join(SAL, "f", n + ".html"), conCab(armar(arch, vars), titulo, B));
const carga = readFileSync(join(PRU, "cargador.html"), "utf8");
writeFileSync(join(SAL, "formulario.html"), carga.replace("%%BASE%%", "./").replace("%%PORTAL%%", "false"));
writeFileSync(join(SAL, "portal", "index.html"), carga.replace("%%BASE%%", "../").replace("%%PORTAL%%", "true"));

// ---------- Control: tienen que estar TODAS ----------
const sobran = Object.keys(src).filter((n) => !usados.has(n));
console.log(`Pantallas en GitHub: ${Object.keys(src).length} · usadas: ${usados.size} · partes: ${partes.size} · versión ${build}`);
if (sobran.length) { console.log("No las pide ninguna pantalla: " + sobran.join(", ")); if (!process.env.PERMITIR_SOBRANTES) process.exit(2); }

// ---------- App nueva (escrita de cero): web/nueva → /prueba/nueva/ ----------
{
  const NUE = join(PRU, "..", "nueva"), cuales = ["estilo.css", "js/app.js", "js/datos.js", "js/util.js", "js/ingresos.js", "js/movimiento.js", "js/ubicaciones.js", "js/reportes.js", "js/resumen-datos.js", "img/geist.woff2", "img/grotesk.woff2"];
  const v = "v/" + hash(cuales.map((f) => readFileSync(join(NUE, f)).toString("base64")).join("|")), des = join(SAL, "nueva");
  for (const f of cuales) cpSync(join(NUE, f), join(des, v, f), { recursive: true });
  const h = readFileSync(join(NUE, "index.html"), "utf8");
  if (!h.includes("<!--RESGUARDO-->")) throw new Error("La app nueva perdió el resguardo de solo lectura");
  writeFileSync(join(des, "index.html"), h.replace("<!--RESGUARDO-->", () => `<script>window.T24_API_URL=${JSON.stringify(cfg.api)};window.T24_PRUEBA_BASE=location.href.split(/[?#]/)[0].replace(/nueva\\/[^/]*$/,'');</script>\n<script>${resguardo}</script>`).replaceAll("%%V%%", v));
}
cpSync(join(PRU, "..", "muestra"), join(SAL, "muestra"), { recursive: true }); { // Cada publicación lleva su número: así nunca se mezcla ni queda abierta una versión vieja
  const M = join(SAL, "muestra"), n = hash(readdirSync(M).sort().map((f) => readFileSync(join(M, f)).toString("base64")).join("|")).slice(0, 10), i = join(M, "index.html");
  writeFileSync(i, readFileSync(i, "utf8").replace(/(src|href)="([\w]+\.(js|css))"/g, `$1="$2?v=${n}"`).replace("<head>", `<head><script>window.MV="${n}"</script>`)); writeFileSync(join(M, "version.txt"), n);
}
{ // App conectada: las mismas pantallas de la muestra + real.js. Sólo lectura (resguardo) y sólo ADMIN → /prueba/app/
  const M = join(SAL, "app"); cpSync(join(PRU, "..", "muestra"), M, { recursive: true }); for (const f of ["medicion.js", "cuentas.js", "real.js", "guarda.js", "cola.js", "preparar.js", "velocidad.js", "lector.js", "qr.js", "abrir.js"]) cpSync(join(PRU, "..", "app", f), join(M, f)); writeFileSync(join(M, "prueba.js"), resguardo);
  const n = hash(readdirSync(M).sort().map((f) => readFileSync(join(M, f)).toString("base64")).join("|")).slice(0, 10), i = join(M, "index.html");
  const h = readFileSync(i, "utf8").replace('<script src="arranque.js"></script>', '<script src="arranque.js"></script><script src="medicion.js"></script><script src="cuentas.js"></script><script src="real.js"></script><script src="guarda.js"></script><script src="cola.js"></script><script src="preparar.js"></script><script src="velocidad.js"></script><script src="lector.js"></script><script src="qr.js"></script>').replace("<title>Muestra · Stock T24</title>", "<title>Stock T24 · nueva</title>");
  if (!h.includes('src="real.js"')) throw new Error("La app conectada perdió real.js");
  writeFileSync(i, h.replace(/(src|href)="([\w]+\.(js|css))"/g, `$1="$2?v=${n}"`).replace("<head>", () => `<head><script>window.MV="${n}";window.T24_REAL=1;window.T24_API_URL=${JSON.stringify(cfg.api)};window.T24_PRUEBA_BASE=location.href.split(/[?#]/)[0].replace(/app\\/[^/]*$/,'')</script><script src="prueba.js?v=${n}"></script>`)
    // Todo en un solo archivo: antes eran 25 pedidos cada vez que se abría
    .replace(/<script src="([\w-]+\.js)\?v=[^"]*"><\/script>/g, (_, a) => `<script>${readFileSync(join(M, a), "utf8").replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--")}\n</script>`)
    .replace(/<link rel="stylesheet" href="([\w-]+\.css)\?v=[^"]*">/g, (_, a) => `<style>${readFileSync(join(M, a), "utf8")}</style>`)); writeFileSync(join(M, "version.txt"), n);
} // Muestra de diseño: datos de ejemplo, sin servidor
