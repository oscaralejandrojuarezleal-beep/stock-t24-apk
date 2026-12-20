// Arma la versión web rápida a partir de la app que entrega Apps Script (T24_apiAppApk).
// NO cambia la lógica: cada bloque <script> y <style> pasa a un archivo propio, en el MISMO orden y lugar.
// Así el navegador los guarda por separado y, cuando se publica una versión nueva,
// cada equipo baja solo los archivos que cambiaron (no la app entera).
//
// Uso: node armar.mjs <html de entrada> <carpeta de salida> <huella>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const [entrada, salida, huella] = process.argv.slice(2);
if (!entrada || !salida || !huella) { console.error("Uso: node armar.mjs entrada.html carpeta huella"); process.exit(1); }

let html = readFileSync(entrada, "utf8");
mkdirSync(join(salida, "a"), { recursive: true });
const partes = new Set();
const hash = (t) => createHash("sha256").update(t, "utf8").digest("hex").slice(0, 16);
function guardar(contenido, ext) {
  const nombre = `a/${hash(contenido)}.${ext}`;
  if (!partes.has(nombre)) { writeFileSync(join(salida, nombre), contenido); partes.add(nombre); }
  return nombre;
}
const esJs = (attrs) => {
  const t = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1];
  return !t || /^(text|application)\/(javascript|ecmascript)$/i.test(t);
};

// Los comentarios HTML se dejan tal cual (lo que haya adentro no se toca).
const trozos = html.split(/(<!--[\s\S]*?-->)/);
let scripts = 0, estilos = 0, inline = 0;
for (let i = 0; i < trozos.length; i += 2) {
  trozos[i] = trozos[i]
    // <script> sin src, de JavaScript y sin id -> <script src="a/xxx.js"></script>
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (todo, attrs, cuerpo) => {
      if (/\bsrc\s*=/i.test(attrs) || /\bid\s*=/i.test(attrs) || !esJs(attrs) || !cuerpo.trim()) { inline++; return todo; }
      // async/defer no aplican a un script en línea: se sacan para que se ejecute en el mismo momento que antes.
      const resto = attrs.replace(/\s(async|defer)(?=[\s>]|$)/gi, "").trim();
      scripts++;
      // El final de línea evita que un comentario "//" en la última línea se una con otra cosa.
      return `<script${resto ? " " + resto : ""} src="${guardar(cuerpo + "\n", "js")}"></script>`;
    })
    // <style> sin id -> <link rel="stylesheet"> (los que tienen id se dejan: alguien podría buscarlos)
    .replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, (todo, attrs, cuerpo) => {
      if (/\bid\s*=/i.test(attrs) || !cuerpo.trim()) { inline++; return todo; }
      const media = (attrs.match(/\bmedia\s*=\s*("[^"]*"|'[^']*')/i) || [])[1];
      estilos++;
      return `<link rel="stylesheet" href="${guardar(cuerpo, "css")}"${media ? " media=" + media : ""}>`;
    });
}
html = trozos.join("");

// La app guardada lleva t24-web.js (avisos de versión nueva), igual que hoy.
html = html.replace(/<head[^>]*>/i, (m) => m + '<script src="t24-web.js"></script>');
// Los nombres llevan la huella de Apps Script: cada versión tiene archivos propios y nunca se confunde con otra.
const app = `a/app-${huella}.html`;
writeFileSync(join(salida, app), html);
const version = { build: huella, armado: new Date().toISOString(), app, partes: [...partes].sort() };
writeFileSync(join(salida, `a/v-${huella}.json`), JSON.stringify(version));
writeFileSync(join(salida, "version.json"), JSON.stringify(version));
console.log(`Listo: ${scripts} scripts y ${estilos} estilos en archivos propios, ${inline} quedaron en la página. Página ${Math.round(html.length / 1024)} KB.`);
