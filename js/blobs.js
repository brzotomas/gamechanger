/* Hlasové vzkazy a fotka. Ukládají se do telefonu jako bajty, ať to snese i starší iPhone. */
import { useState, useEffect } from "../vendor/preact-htm.js";
import { add, today } from "./time.js";

let db;
const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open("gc", 1); r.onupgradeneeded = () => r.result.createObjectStore("b"); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; }));
const tx = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction("b", mode), q = f(t.objectStore("b")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
const subs = new Set(), ping = () => subs.forEach(f => f());

export async function putBlob(key, blob) { const buf = await blob.arrayBuffer(); await tx("readwrite", s => s.put({ type: blob.type, buf }, key)); ping(); }
export async function getBlob(key) { try { const x = await tx("readonly", s => s.get(key)); return x ? new Blob([x.buf], { type: x.type }) : null; } catch (e) { return null; } }
export async function delBlob(key) { try { await tx("readwrite", s => s.delete(key)); } catch (e) {} ping(); }
/* Vzkazy starší než týden pryč. */
export async function sweep() { try { const ks = await tx("readonly", s => s.getAllKeys()), old = add(today(), -7); for (const k of ks) if (k.startsWith("voice:") && k.slice(6) < old) await delBlob(k); } catch (e) {} }

/* URL uloženého souboru, nebo null. */
export function useBlob(key) {
  const [url, set] = useState(null), [n, again] = useState(0);
  useEffect(() => { const f = () => again(x => x + 1); subs.add(f); return () => subs.delete(f); }, []);
  useEffect(() => { let u, live = true; if (!key) { set(null); return; } getBlob(key).then(b => { if (!live) return; u = b ? URL.createObjectURL(b) : null; set(u); }); return () => { live = false; if (u) setTimeout(() => URL.revokeObjectURL(u), 2000); }; }, [key, n]);
  return url;
}
/* Fotku zmenší, ať nezabere místo. */
export async function shrink(file, max = 1400) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, "image/jpeg", .82));
  } finally { URL.revokeObjectURL(url); }
}
