/* Před každým nahráním: node tools/stamp.mjs
   Spočítá verzi z obsahu a zapíše ji do js/version.js a sw.js, aby se appka v telefonu sama aktualizovala. */
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const walk = d => readdirSync(join(root, d)).flatMap(f => { const p = d ? d + "/" + f : f; return statSync(join(root, p)).isDirectory() ? walk(p) : [p]; });
const files = ["index.html", "manifest.webmanifest", ...["css", "js", "vendor", "fonts", "icons"].flatMap(walk)].filter(f => !/\.txt$/.test(f)).sort();
const h = createHash("sha1");
for (const f of files) if (f !== "js/version.js") h.update(f).update(readFileSync(join(root, f)));
const d = new Date(), ver = `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()} (${h.digest("hex").slice(0, 6)})`;
writeFileSync(join(root, "js/version.js"), `export const VERSION = ${JSON.stringify(ver)};\n`);
const list = ["./", ...files.filter(f => f !== "index.html").map(f => "./" + f)];
if (!files.includes("js/version.js")) list.push("./js/version.js");
writeFileSync(join(root, "sw.js"), readFileSync(join(root, "tools/sw.template.js"), "utf8").replace("__VERSION__", JSON.stringify(ver)).replace("__FILES__", JSON.stringify(list, null, 1)));
console.log(ver, list.length + " souborů");
