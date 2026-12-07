/* Slučování dat z víc zařízení. Data se dělí na díly: každý den zvlášť a nastavení po kouskách.
   Když se stejný díl změní na dvou místech, porovná se s poslední společnou podobou a sloučí se jen to, co se opravdu změnilo. */
const obj = x => !!x && typeof x === "object" && !Array.isArray(x);
export const CORE = ["cfg", "reg", "workouts", "bag", "weeks", "marks", "food", "road", "ack"];

/* Stejný obsah = stejný text, i když má databáze klíče v jiném pořadí. */
export const canon = x => x === undefined ? "" : JSON.stringify(x, (k, v) => obj(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
const same = (a, b) => canon(a) === canon(b);

export function split(s) {
  const o = {}; for (const k of CORE) if (s[k] != null) o[k] = s[k];
  for (const d in s.days) o["d:" + d] = s.days[d]; return o;
}
export function put(s, n, v) { if (n.startsWith("d:")) s.days[n.slice(2)] = v; else if (CORE.includes(n)) s[n] = v; }

/* b = poslední společná podoba, m = moje, t = cizí. Co změnil jen jeden, platí. Když oba totéž, platí moje. */
export function merge(b, m, t) {
  if (same(m, t) || same(t, b)) return m;
  if (same(m, b)) return t;
  if (obj(m) && obj(t)) {
    const o = {}, q = obj(b) ? b : {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) { const v = merge(q[k], m[k], t[k]); if (v !== undefined) o[k] = v; }
    return o;
  }
  if (Array.isArray(m) && Array.isArray(t)) {
    const key = x => obj(x) && x.id != null ? "#" + x.id : canon(x), map = a => new Map((Array.isArray(a) ? a : []).map(x => [key(x), x])), B = map(b), M = map(m), T = map(t);
    if (M.size !== m.length || T.size !== t.length) return m; /* opakované položky nejde spárovat */
    const keep = k => x => !B.has(k) || !same(B.get(k), x), out = [];
    for (const [k, x] of M) if (T.has(k)) out.push(merge(B.get(k), x, T.get(k))); else if (keep(k)(x)) out.push(x);
    for (const [k, x] of T) if (!M.has(k) && keep(k)(x)) out.push(x);
    return out;
  }
  return m;
}
export const mergePart = (n, b, m, t) => n === "ack" ? (String(t) > String(m) ? t : m) : merge(b, m, t);
