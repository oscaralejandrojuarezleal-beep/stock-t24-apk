// Arma la app NUEVA (web/muestra + web/app) en <salida>/app. Las pantallas de la clásica se arman en main (armar-real.mjs).
// Uso: node armar-prueba.mjs <carpeta de salida>
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const PRU = join(dirname(fileURLToPath(import.meta.url)), "..", "prueba"), SAL = process.argv[2];
if (!SAL) { console.error("Falta la carpeta de salida"); process.exit(1); }
const cfg = JSON.parse(readFileSync(join(PRU, "config.json"), "utf8")), hash = (t) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const resguardo = readFileSync(join(PRU, "prueba.js"), "utf8").replace("/*LEER*/", readFileSync(join(PRU, "leer.txt"), "utf8").trim().split(/\s+/).join(" "));
rmSync(SAL, { recursive: true, force: true }); mkdirSync(SAL, { recursive: true });
cpSync(join(PRU, "sw.js"), join(SAL, "sw.js"));
const irA = (d) => `<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${d}"><title>Stock T24</title><a href="${d}">Abrir la app nueva</a>`;
writeFileSync(join(SAL, "index.html"), irA("app/")); mkdirSync(join(SAL, "muestra")); writeFileSync(join(SAL, "muestra", "index.html"), irA("../app/"));
{ // App conectada: las mismas pantallas de la muestra + real.js. Sólo lectura (resguardo) y sólo ADMIN → /prueba/app/
  const M = join(SAL, "app"); cpSync(join(PRU, "..", "muestra"), M, { recursive: true }); for (const f of ["sinred.js", "medicion.js", "cuentas.js", "real.js", "guarda.js", "cola.js", "preparar.js", "velocidad.js", "lector.js", "qr.js", "permisos.js", "abrir.js"]) cpSync(join(PRU, "..", "app", f), join(M, f)); writeFileSync(join(M, "prueba.js"), resguardo);
  const n = hash(readdirSync(M).sort().map((f) => readFileSync(join(M, f)).toString("base64")).join("|")).slice(0, 10), i = join(M, "index.html");
  const h = readFileSync(i, "utf8").replace('<script src="arranque.js"></script>', '<script src="arranque.js"></script><script src="sinred.js"></script><script src="medicion.js"></script><script src="cuentas.js"></script><script src="real.js"></script><script src="guarda.js"></script><script src="cola.js"></script><script src="preparar.js"></script><script src="velocidad.js"></script><script src="lector.js"></script><script src="qr.js"></script><script src="permisos.js"></script>').replace("<title>Muestra · Stock T24</title>", "<title>Stock T24 · nueva</title>");
  if (!h.includes('src="real.js"')) throw new Error("La app conectada perdió real.js");
  writeFileSync(i, h.replace(/(src|href)="([\w]+\.(js|css))"/g, `$1="$2?v=${n}"`).replace("<head>", () => `<head><script>window.MV="${n}";window.T24_REAL=1;window.T24_API_URL=${JSON.stringify(cfg.api)};window.T24_PRUEBA_BASE=location.href.split(/[?#]/)[0].replace(/app\\/[^/]*$/,'')</script><script src="prueba.js?v=${n}"></script>`)
    // Todo en un solo archivo: antes eran 25 pedidos cada vez que se abría
    .replace(/<script src="([\w-]+\.js)\?v=[^"]*"><\/script>/g, (_, a) => `<script>${readFileSync(join(M, a), "utf8").replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--")}\n</script>`)
    .replace(/<link rel="stylesheet" href="([\w-]+\.css)\?v=[^"]*">/g, (_, a) => `<style>${readFileSync(join(M, a), "utf8")}</style>`)
    // Las letras van adentro: si se piden a internet, con mala señal la app se queda esperando sin dibujar nada
    .replace(/url\(([\w-]+\.woff2)\)/g, (_, a) => `url(data:font/woff2;base64,${readFileSync(join(M, a)).toString("base64")})`)); writeFileSync(join(M, "version.txt"), n);
}
console.log("App nueva armada · versión " + readFileSync(join(SAL, "app", "version.txt"), "utf8"));
