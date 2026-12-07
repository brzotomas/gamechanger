/* Česká čísla a skloňování. */
export const pl = (n, one, few, many) => { n = Math.abs(n); return n === 1 ? one : n >= 2 && n <= 4 && n % 1 === 0 ? few : many; };
export const N = " ";
export const dni = n => n + N + pl(n, "den", "dny", "dní");
export const cz = (v, d = 1) => Number(v).toFixed(d).replace(".", ",");
export const cz0 = v => String(Math.round(v * 100) / 100).replace(".", ",");
export const kc = v => Math.round(v).toLocaleString("cs-CZ").replace(/\s/g, N) + N + "Kč";
export const km = v => cz(v) + N + "km";
export const num = v => { const n = parseFloat(String(v).replace(/\s/g, "").replace(",", ".")); return isFinite(n) ? n : null; };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " a " + a[a.length - 1];
export const uid = () => Math.random().toString(36).slice(2, 9);
export const low = s => s ? s[0].toLowerCase() + s.slice(1) : s;
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
/* Jednopísmenná předložka nezůstane viset na konci řádku. */
export const nb = t => String(t || "").split(" ").reduce((a, w, i, q) => a + w + (i === q.length - 1 ? "" : /^([aikosuvz]|\d+\.)$/i.test(w) ? N : " "), "");
