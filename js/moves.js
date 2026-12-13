/* Sestavy cviků: zámek, délka, souhrn a zápis textem. Čisté funkce bez obrazovky. */
/* Sestava s ok: 1 čeká, dokud ji nepovolí doktor. */
export const full = s => !!s.cfg.ok.lekar;
export const free = (s, w) => !w.ok || full(s);
/* Dočasná vrstva: dokud doktor nedá souhlas, cvik s alt se cvičí v bezpečnější variantě a cvik s d: 1 se přeskočí. */
export const safe = (s, w) => !w || full(s) ? w : { ...w, items: w.items.filter(i => i.d !== 1).map(i => i.alt ? { ...i, ...i.alt, alt: undefined } : i) };
export const altered = (s, w) => !!w && !full(s) && w.items.some(i => i.alt || i.d === 1);

/* Cvik: s = vteřiny, nebo r = opakování (to = horní mez, u = „na každou ruku“). */
export const reps = i => i.r + (i.to > i.r ? "–" + i.to : "");
const sec = i => i.s || (i.r ? (i.r + (i.to || i.r)) / 2 * 4 * (i.u ? 2 : 1) + 8 : 30);
export const len = w => Math.max(1, Math.round(w.items.reduce((a, i) => a + sec(i), 0) / 60));
export const base = n => n.replace(/ podruhé$| \d+\. série$/, "");
/* Každý cvik jednou a k němu počet sérií. */
export function moves(w) {
  const m = new Map();
  for (const i of w.items) if (!i.rest) { const k = base(i.n), x = m.get(k); if (x) x.sets++; else m.set(k, { ...i, n: k, sets: 1 }); }
  return [...m.values()];
}

/* Sestava jako text: každý cvik na řádek, „Most 40s“, „Klik o zeď 3x10“ nebo „Dřep 3x8-12“. */
export const toText = w => w.items.map(i => i.rest ? "Pauza " + i.s + "s" : i.n + (i.s ? " " + i.s + "s" : i.r ? " " + reps(i).replace("–", "-") + "x" + (i.u ? " " + i.u : "") : "") + (i.h ? " | " + i.h : "")).join("\n");
const cap = (v, m) => Math.min(m, +v || 0);
const rep = (a, b, u, h) => ({ r: cap(a, 200), ...(+b > +a ? { to: cap(b, 200) } : {}), ...(u ? { u } : {}), h });
const sets = (n, k, x, rest) => Array.from({ length: k }, (_, i) => [{ n: n + (k > 1 ? " " + (i + 1) + ". série" : ""), ...x }, ...(i < k - 1 ? [{ n: "Pauza", s: rest, rest: true }] : [])]).flat();
export function fromText(t) {
  return String(t).split("\n").map(l => l.trim()).filter(Boolean).slice(0, 80).flatMap(l => {
    const [a, ...b] = l.split("|"), h = b.join("|").trim(), n = a.trim(); let m;
    if ((m = n.match(/^pauza\s*(\d+)?/i))) return [{ n: "Pauza", s: cap(m[1] || 30, 600), rest: true }];
    if ((m = n.match(/^(.*?)\s*(\d+)\s*[x×]\s*(\d+)\s*s$/i)) && m[1]) return sets(m[1], Math.max(1, cap(m[2], 10)), { s: cap(m[3], 3600), h }, 45);
    if ((m = n.match(/^(.*?)\s*(\d+)\s*[x×]\s*(\d+)(?:\s*[-–]\s*(\d+))?(?:\s+(na .+))?$/i)) && m[1]) return sets(m[1], Math.max(1, cap(m[2], 10)), rep(m[3], m[4], m[5], h), 60);
    if ((m = n.match(/^(.*?)\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*[x×](?:\s+(na .+))?$/i)) && m[1]) return [{ n: m[1], ...rep(m[2], m[3], m[4], h) }];
    if ((m = n.match(/^(.*?)\s*(\d+)\s*min$/i)) && m[1]) return [{ n: m[1], s: cap(m[2] * 60, 3600), h }];
    if ((m = n.match(/^(.*?)\s*(\d+)\s*s$/i)) && m[1]) return [{ n: m[1], s: cap(m[2], 3600), h }];
    return [{ n, r: 10, h }];
  });
}
