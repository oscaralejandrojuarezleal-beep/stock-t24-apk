// Arma la app REAL desde web/pantallas. Hace lo mismo que doGet() + include() + T24_APK_armarHtml_() en Apps Script.
// Deja <salida>/completa.html y <salida>/huella.txt. Si falta una pantalla o una variable, corta: nunca se publica algo a medias.
// Uso: node armar-real.mjs <carpeta de salida>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const WEB = join(dirname(fileURLToPath(import.meta.url)), ".."), ORI = join(WEB, "pantallas"), SAL = process.argv[2];
if (!SAL) { console.error("Falta la carpeta de salida"); process.exit(1); }
const img = "https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/img/";
const vars = {
  logoT24DataUri: "data:image/gif;base64," + readFileSync(join(WEB, "datos", "logo-t24.gif")).toString("base64"), flotaT24DataUri: "", trabajoT24DataUri: "",
  inicioPcT24DataUri: img + "inicio-pc-v1.webp", inicioMovilT24DataUri: img + "inicio-movil-v1.webp", loginPcT24DataUri: img + "login-pc-v1.webp", loginMovilT24DataUri: img + "login-pc-v1.webp",
  presentacionPcT24DataUri: img + "presentacion-pc-v1.webp", presentacionMovilT24DataUri: img + "presentacion-movil-v1.webp",
};
const usados = new Set();
export function armar(nombre, pila = []) {
  if (pila.includes(nombre)) throw new Error("Inclusión en círculo: " + [...pila, nombre].join(" > "));
  let t; try { t = readFileSync(join(ORI, nombre + ".html"), "utf8"); } catch { throw new Error(`Falta la pantalla "${nombre}" (la pide ${pila.at(-1) || "Index"})`); }
  usados.add(nombre);
  return t.replace(/<\?(!?=)([\s\S]*?)\?>/g, (todo, tipo, exp) => {
    exp = exp.trim().replace(/;$/, "").trim();
    const inc = exp.match(/^include\(\s*['"]([^'"]+)['"]\s*\)$/); if (inc) return armar(inc[1], [...pila, nombre]);
    if (exp in vars) return vars[exp];
    throw new Error(`Variable sin resolver en ${nombre}: ${exp}`);
  });
}
const transporte = armar("cliente-transporte-apk"); let html = armar("Index");
if (!/<head(\s[^>]*)?>/i.test(html)) throw new Error("Index no tiene <head>");
html = html.replace(/<head(\s[^>]*)?>/i, (m) => m + '\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' + transporte);
// Controles: cada <script> tiene que ser JavaScript válido y el tamaño razonable.
let n = 0; const { Script } = await import("node:vm");
for (const m of html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, (x) => x.startsWith("<!--") ? "" : x).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
  if (/\bsrc\s*=/i.test(m[1]) || (/\btype\s*=/i.test(m[1]) && !/javascript/i.test(m[1]))) continue;
  try { new Script(m[2]); n++; } catch (e) { throw new Error("Script con error: " + e.message + " · " + m[2].trim().slice(0, 120)); }
}
if (html.length < 2000000 || !html.includes("T24_ENTORNO") || !html.includes("function cambiarSeccion(")) throw new Error("La app quedó incompleta");
const huella = "g" + createHash("sha256").update(html, "utf8").digest("base64url").slice(0, 20);
mkdirSync(SAL, { recursive: true }); writeFileSync(join(SAL, "completa.html"), html); writeFileSync(join(SAL, "huella.txt"), huella);
console.log(`${usados.size} pantallas · ${n} scripts revisados · ${Math.round(html.length / 1024)} KB · ${huella}`);
