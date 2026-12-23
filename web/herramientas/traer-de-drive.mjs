// Trae a web/pantallas las pantallas que se cambiaron por la carpeta de Drive (las importa Apps Script).
// web/datos/vistas.json guarda qué versión de cada pantalla se vio por última vez en Apps Script:
//   · en Apps Script no cambió            → manda lo de GitHub
//   · cambió y es igual a lo de GitHub    → es la misma mejora llegando por el otro lado: solo se anota
//   · cambió allá y no acá                → se trae
//   · cambió en los dos lados y difieren  → NO se pisa nada: queda lo de GitHub y el proceso avisa con error
// Uso: node traer-de-drive.mjs <url del servidor>
import { readFileSync, writeFileSync, readdirSync, existsSync, appendFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const WEB = join(dirname(fileURLToPath(import.meta.url)), ".."), ORI = join(WEB, "pantallas"), VIS = join(WEB, "datos", "vistas.json"), API = process.argv[2];
const h = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n").trim(), "utf8").digest("hex").slice(0, 16), V = JSON.parse(readFileSync(VIS, "utf8"));
const sal = (k, v) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
async function pide(args) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ fn: "T24_apiPantallas", args: [args] }) }), d = JSON.parse(await r.text());
  if (!d.ok || !d.r || !d.r.ok) throw new Error((d.r && d.r.error) || d.error || "sin respuesta"); return d.r;
}
const lee = (n) => existsSync(join(ORI, n + ".html")) ? readFileSync(join(ORI, n + ".html"), "utf8") : null;
try {
  const a = await pide({}); // Se importa primero y se publica unos minutos después: durante 2 horas se sigue mirando aunque la importación sea la misma.
  const hace = Date.now() - Date.parse(String(a.version).split("|")[1] || 0); if (a.version === V.version && !(hace < 72e5)) { console.log("Nada nuevo por Drive."); process.exit(0); }
  let nombres = readdirSync(ORI).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)); const traidas = [], choques = [], hechas = new Set();
  for (let vuelta = 0; vuelta < 6 && nombres.length; vuelta++) {
    const H = {}; for (let i = 0; i < nombres.length; i += 100) Object.assign(H, (await pide({ huellas: nombres.slice(i, i + 100) })).huellas);
    const cambiadas = []; nombres.forEach((n) => { hechas.add(n); const s = H[n], mia = lee(n); if (!s || s === V.h[n]) return; if (mia !== null && h(mia) === s) { V.h[n] = s; return; } if (mia !== null && V.h[n] && h(mia) !== V.h[n]) { choques.push(n); return; } cambiadas.push(n); });
    const nuevas = new Set();
    for (let i = 0; i < cambiadas.length; i += 10) { const T = (await pide({ textos: cambiadas.slice(i, i + 10) })).textos; for (const n of Object.keys(T)) { if (h(T[n]) !== H[n]) throw new Error("Llegó distinta: " + n); writeFileSync(join(ORI, n + ".html"), T[n]); V.h[n] = H[n]; traidas.push(n); for (const m of T[n].matchAll(/include\(\s*['"]([^'"]+)['"]\s*\)/g)) if (!hechas.has(m[1]) && lee(m[1]) === null) nuevas.add(m[1]); } }
    nombres = [...nuevas];
  }
  V.version = a.version; writeFileSync(VIS, JSON.stringify(V, null, 1) + "\n"); sal("cambio", "si"); sal("traidas", traidas.join(" "));
  console.log("Traídas de Drive: " + (traidas.join(", ") || "ninguna")); if (choques.length) { sal("choques", choques.join(" ")); console.log("::warning::Cambiaron en los dos lados: " + choques.join(", ")); }
} catch (e) { console.log("::warning::No se pudo revisar Drive en esta vuelta: " + e.message); }
