// Borra del sitio las partes que ya no usa ninguna de las últimas versiones publicadas.
// Se guardan las 6 últimas: así un equipo que todavía tiene una versión anterior la sigue abriendo sin problema.
import { readdirSync, readFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
const dir = join(process.argv[2] || ".", "a"), GUARDAR = 6;
const versiones = readdirSync(dir).filter((n) => /^v-.+\.json$/.test(n))
  .map((n) => ({ n, v: JSON.parse(readFileSync(join(dir, n), "utf8")) }))
  .sort((a, b) => String(b.v.armado).localeCompare(String(a.v.armado)));
const vivas = new Set();
versiones.slice(0, GUARDAR).forEach(({ n, v }) => { vivas.add(n); vivas.add(v.app.replace(/^a\//, "")); vivas.add(`completa-${v.build}.html`); v.partes.forEach((p) => vivas.add(p.replace(/^a\//, ""))); });
let borradas = 0;
for (const n of readdirSync(dir)) if (!vivas.has(n)) { unlinkSync(join(dir, n)); borradas++; }
console.log(`Versiones guardadas: ${Math.min(versiones.length, GUARDAR)} · archivos viejos borrados: ${borradas}`);
