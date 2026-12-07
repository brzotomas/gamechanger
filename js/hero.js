/* Postava: šest atributů od 0 do 100. Počítají se samy z toho, co v appce stejně je, a z testů.
   Nálada ani bolest do nich nevstupují. Ty se mají zapisovat poctivě, ne výhodně. */
import { day, outcome, wakeAt, walk } from "./logic.js";
import { add, diff, mins } from "./time.js";
import { proteinGoal, sum } from "./data/food.js";
import { cz0, km, N, pl } from "./text.js";
import { full } from "./moves.js";

export const ATTRS = [["sila", "Síla"], ["vydrz", "Výdrž"], ["telo", "Tělo"], ["hlava", "Hlava"], ["penize", "Peníze"], ["lide", "Lidi"]];
export const fmt = v => cz0(v).replace(/\B(?=(\d{3})+$)/g, N);
/* Body podle lomené čáry [hodnota, body]. Hodnoty jdou vzestupně. */
export function pts(v, p) {
  if (v == null || isNaN(v)) return 0; if (v <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (v <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (v - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
  return p[p.length - 1][1];
}
/* ok = až po souhlasu lékaře a fyzia, low = méně je lépe, wh = body podle poměru k výšce (pod 0,42 už nic nepřibývá) */
export const TESTS = {
  most: { n: "Most na zádech", u: "s", max: 240, step: 5, start: 40, p: [[0, 0], [30, 15], [60, 35], [120, 70], [180, 100]], how: "Lehni si na záda, pokrč nohy, zvedni pánev a drž. Skonči, když pánev klesne nebo když něco zabolí." },
  zidle: { n: "Vstát ze židle za 30 vteřin", u: "×", max: 45, step: 1, start: 12, p: [[0, 0], [10, 20], [20, 60], [30, 100]], how: "Pevná židle, ruce zkřížené na prsou. Počítej, kolikrát vstaneš. Bolí koleno? Nech to na jindy." },
  kliky: { n: "Kliky v kuse", u: "×", max: 100, step: 1, start: 10, ok: 1, p: [[0, 0], [10, 20], [25, 50], [50, 85], [70, 100]], how: "Rovné tělo, hrudník skoro na zem. Poslední čistý se počítá." },
  shyby: { n: "Shyby v kuse", u: "×", max: 40, step: 1, start: 1, ok: 1, p: [[0, 0], [1, 20], [5, 50], [12, 85], [20, 100]], how: "Z visu, brada nad hrazdu, bez kopání." },
  plank: { n: "Prkno", u: "s", max: 300, step: 5, start: 45, ok: 1, p: [[0, 0], [60, 40], [120, 70], [240, 100]], how: "Na předloktích, rovná záda. Skonči, když se prohneš." },
  pet: { n: "5 km na čas", u: "min", min: 15, max: 90, step: 1, start: 55, low: 1, p: [[20, 100], [25, 80], [30, 65], [45, 35], [60, 15], [75, 0]], how: "Po rovině, klidně chůzí. Když něco bolí, zastav." },
  tep: { n: "Klidový tep", u: "/min", min: 35, max: 100, step: 1, start: 65, low: 1, p: [[45, 100], [50, 85], [60, 55], [70, 30], [85, 0]], how: "Ráno vleže, než vstaneš. Počítej 30 vteřin a vynásob dvěma." },
  pas: { n: "Obvod pasu", u: "cm", min: 55, max: 140, step: .5, start: 85, low: 1, wh: [[.42, 100], [.45, 85], [.5, 50], [.55, 20], [.6, 0]], how: "Ráno před jídlem, přes pupek, po výdechu. Nezatahuj břicho. Nemáš krejčovský metr? Omotej provázek a ten změř." },
  mam: { n: "Kolik mám", u: "Kč", cash: 1, how: "Účet a hotovost dohromady." },
  treba: { n: "Kolik měsíčně potřebuju", u: "Kč", cash: 1, how: "Bydlení, jídlo, telefon, splátky." }
};
const H = s => s.cfg.hero || {};
export const last = (s, id) => { const a = (H(s).tests || {})[id]; return a && a.length ? a[a.length - 1].v : null; };
const scale = (s, id) => TESTS[id].wh ? TESTS[id].wh.map(([a, b]) => [a * (s.cfg.height || 178), b]) : TESTS[id].p;
export const allowed = (s, id) => !TESTS[id].ok || full(s);
const days = (s, td, n) => Array.from({ length: n }, (_, i) => add(td, -i)).filter(d => d >= s.cfg.start), count = (s, td, n, f) => days(s, td, n).filter(d => f(s, d)).length;
const HELD = (s, d) => ["min", "full"].includes(outcome(s, d)), FIRST = (s, d) => !!((day(s, d).missions || [])[0] || {}).done, EARLY = (s, d) => { const x = day(s, d); return !!x.startedAt && mins(x.startedAt) <= mins(wakeAt(s, d)) + 20; };
const PROT = (s, d) => sum(day(s, d).food || []).p >= proteinGoal(s) * .9, PPL = (s, d) => day(s, d).ppl > 0;

/* Z čeho se atribut skládá: jméno, co je teď, body a váha. */
export function parts(s, td) {
  const t = (id, w) => ({ id, test: id, n: TESTS[id].n, now: last(s, id) == null ? (allowed(s, id) ? "nezměřeno" : "čeká na OK od doktora a fyzia") : fmt(last(s, id)) + N + TESTS[id].u, v: last(s, id) == null || !scale(s, id) ? 0 : pts(last(s, id), scale(s, id)), w });
  const wk = days(s, td, 7), kms = wk.reduce((a, d) => a + (day(s, d).km || 0), 0), far = Math.max(0, ...days(s, td, 30).map(d => day(s, d).km || 0)), sl = wk.map(d => day(s, d).sleep).filter(v => v != null), zz = sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : null;
  const e = count(s, td, 7, EARLY), p = count(s, td, 7, PROT), f = count(s, td, 14, FIRST), h = count(s, td, 30, HELD), l = count(s, td, 7, PPL), m = last(s, "mam"), n = last(s, "treba"), mo = m != null && n > 0 ? m / n : null;
  return {
    sila: ["most", "zidle", "kliky", "shyby", "plank"].map(i => t(i, 20)),
    vydrz: [{ n: "Kilometry za 7 dní", now: km(kms), v: pts(kms, [[0, 0], [10, 20], [17, 35], [35, 65], [60, 100]]), w: 30 }, { n: "Nejdelší den za měsíc", now: km(far), v: pts(far, [[0, 0], [5, 20], [10, 40], [21, 75], [42, 100]]), w: 20 }, t("pet", 30), t("tep", 20)],
    telo: [{ n: "Spánek, průměr za týden", now: zz == null ? "nezapsáno" : cz0(Math.round(zz * 4) / 4) + " h", v: zz == null ? 0 : pts(zz, [[4, 0], [6, 35], [7, 70], [8, 100]]), w: 35 }, { n: "Ráno včas", now: e + " ze 7 dní", v: e / 7 * 100, w: 25 }, { n: "Dost bílkovin", now: p + " ze 7 dní", v: p / 7 * 100, w: 20 }, t("pas", 20)],
    hlava: [{ n: "První mise splněná", now: f + " ze 14 dní", v: f / 14 * 100, w: 50 }, { n: "Držené dny", now: h + " ze 30", v: h / 30 * 100, w: 50 }],
    penize: [{ n: "Na jak dlouho vystačíš", now: mo == null ? "nezapsáno" : (x => cz0(x) + N + (x % 1 ? "měsíce" : pl(x, "měsíc", "měsíce", "měsíců")))(Math.round(mo * 10) / 10), v: pts(mo, [[0, 0], [1, 20], [3, 40], [6, 60], [12, 80], [24, 100]]), w: 100 }, { ...t("mam", 0), v: null }, { ...t("treba", 0), v: null }],
    lide: [{ n: "Dny s někým mimo domov", now: l + " ze 7", v: pts(l, [[0, 0], [1, 25], [2, 50], [4, 100]]), w: 100 }]
  };
}
export function hero(s, td) {
  const p = parts(s, td), a = {}; for (const [k] of ATTRS) a[k] = Math.round(p[k].reduce((q, x) => q + (x.v || 0) * x.w, 0) / 10) / 10;
  return { a, level: Math.round(ATTRS.reduce((q, [k]) => q + a[k], 0) / ATTRS.length) };
}
/* Jedna věc, která teď posune nejvíc. Nejdřív změřit, co se dá, pak nejslabší místo. */
export function tip(s, td) {
  const { a } = hero(s, td), w = walk(s, td), no = id => last(s, id) == null && allowed(s, id);
  if (no("mam") || no("treba")) return ["penize", "Zapiš, kolik máš a kolik měsíčně potřebuješ. Dvě čísla."]; if (no("tep")) return ["vydrz", "Změř si ráno klidový tep, než vstaneš."]; if (no("most")) return ["sila", "Změř most na zádech. Tři minuty."]; if (no("pas")) return ["telo", "Změř si pas. Váha ti tuk neukáže."];
  const T = { sila: "Změř znovu to, co jde. Nebo dej cviky.", vydrz: w && !w.over && w.target ? "Dneska " + km(w.target) + "." : "Dneska delší procházka.", telo: "Včas do postele a ráno hned nohy na zem.", hlava: "První mise hned po ránu.", penize: "Dej do misí jednu věc, která přinese peníze.", lide: "Zavolej jednomu člověku mimo domov." };
  const k = ATTRS.map(x => x[0]).filter(x => x !== "penize").sort((x, y) => a[x] - a[y])[0]; return [k, T[k]];
}

/* ---------- vlastní cíle ---------- */
export const GOALS = {
  held: { n: "Držené dny", u: "dní", f: HELD }, first: { n: "První mise splněná", u: "dní", f: FIRST }, rano: { n: "Ráno včas na nohou", u: "dní", f: EARLY }, prot: { n: "Dost bílkovin", u: "dní", f: PROT }, lide: { n: "Dny s někým mimo domov", u: "dní", f: PPL },
  km: { n: "Nachozené kilometry", u: "km", max: 300 }, mam: { n: "Peníze stranou", u: "Kč" }, most: { n: "Most na zádech", u: "s" }, pas: { n: "Obvod pasu", u: "cm" }, pet: { n: "5 km na čas", u: "min" }, kliky: { n: "Kliky v kuse", u: "×" }, own: { n: "Vlastní", u: "×" }
};
export function goal(s, g, td) {
  const m = GOALS[g.m] || GOALS.own, end = td < g.by ? td : g.by, n = Math.max(0, diff(g.start, end) + 1), ds = Array.from({ length: n }, (_, i) => add(g.start, i)), low = (TESTS[g.m] || {}).low;
  const v = g.m === "own" ? g.n || 0 : g.m === "km" ? Math.round(ds.reduce((a, d) => a + (day(s, d).km || 0), 0) * 10) / 10 : m.f ? ds.filter(d => m.f(s, d)).length : last(s, g.m);
  const base = m.f || g.m === "km" || g.m === "own" ? 0 : g.from == null ? (low ? g.to * 2 : 0) : g.from, done = v != null && (low ? v <= g.to : v >= g.to), pct = done ? 1 : v == null || g.to === base ? 0 : Math.min(.99, Math.max(0, (v - base) / (g.to - base)));
  return { v, pct, done, left: Math.max(0, diff(td, g.by) + 1), over: !done && td > g.by };
}
