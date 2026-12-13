/* Pravidla hry. Čisté funkce, bez obrazovky, aby šly samostatně otestovat.
   Metr: držený den +1 cm, první držený den po dvou a více tichých dnech +2 cm (bonus za návrat),
   tichý den -1 cm a nic víc, nahlášený prázdný den 0. V pauze se ticho nepočítá.
   Držený den = aspoň tři splněné věci a večer uzavřený. */
import { add, diff, dow, mins, nowMins, today, monday, plus } from "./time.js";
import { avg, pl } from "./text.js";

export const MIN_THINGS = 3;
export const day = (s, d) => s.days[d] || {};

/* ---------- ráno ---------- */
export const steps = (s, d) => { const mini = day(s, d).mode === "mini"; return s.reg.morning.filter(x => mini ? x.mini !== "full" : x.mini !== "only"); };
export const morning = (s, d) => { const st = steps(s, d), got = day(s, d).steps || {}, n = st.filter(x => got[x.id]).length; return { n, of: st.length, done: n === st.length }; };

/* ---------- budíček ---------- */
/* Posun: od dne from každých every dní o step minut dřív, až na čas to. Ručně nastavený den má přednost. */
export function wakePlan(s, d) {
  const r = s.reg.ramp; if (!r || d < r.from) return s.reg.wake;
  return plus("12:00", Math.max(mins(r.to), mins(s.reg.wake) - r.step * (Math.floor(diff(r.from, d) / r.every) + 1)) - 720);
}
export const wakeAt = (s, d) => day(s, d).wake || wakePlan(s, d);

/* ---------- kilometry ---------- */
export function walk(s, td) {
  const w = s.cfg.walk; if (!w || !(w.km > 0)) return null;
  let total = 0, before = 0;
  for (const d in s.days) { const v = s.days[d].km || 0; if (d >= w.from && d <= w.to) { total += v; if (d < td) before += v; } }
  const days = Math.max(1, diff(td < w.from ? w.from : td, w.to) + 1), over = td > w.to;
  const target = over || td < w.from ? 0 : Math.max(0, Math.ceil((w.km - before) / days * 10 - 1e-6) / 10);
  return { total, left: Math.max(0, w.km - total), target, days, over, done: total >= w.km };
}

/* ---------- plán dne ---------- */
export function plan(s, d) {
  const x = day(s, d), ms = x.missions || [], mini = x.mode === "mini", w = dow(d), got = x.done || {}, wk = walk(s, d);
  const rows = [{ type: "morning", id: "rano", time: wakeAt(s, d), name: "Ráno", key: true, done: morning(s, d).done }];
  /* Vstáváš dřív nebo později než obvykle? Dopolední bloky se posunou s budíčkem. */
  const shift = mins(wakeAt(s, d)) - mins(s.reg.wake);
  const blocks = s.reg.blocks.filter(b => !b.days || b.days.includes(w)).map(b => shift && mins(b.time) < 720 ? { ...b, time: plus(b.time, shift) } : b).sort((a, b) => mins(a.time) - mins(b.time));
  let k = 0, last = 0;
  for (const b of blocks) {
    if (b.kind === "mission") {
      const m = ms[k];
      if (m) rows.push({ type: "mission", id: "m:" + m.id, m, n: k, block: b, time: b.time, name: m.t, key: !!b.key && !mini, done: !!m.done });
      else if (k === 0) rows.push({ type: "pick", id: b.id, block: b, time: b.time, name: b.name, key: false, done: false });
      else continue;
      k++; last = rows.length; continue;
    }
    if (mini && b.kind !== "close") continue;
    if (b.kind === "info") { rows.push({ type: "info", id: b.id, block: b, time: b.time, name: b.name, key: false, done: false }); continue; }
    const auto = b.kind === "walk" && b.key && wk && wk.target > 0 && (x.km || 0) >= wk.target - 1e-6;
    rows.push({ type: b.kind === "close" ? "close" : "block", id: b.id, block: b, time: b.time, name: b.name, key: !!b.key, done: b.kind === "close" ? !!x.closedAt : !!got[b.id] || !!auto, auto });
  }
  const extra = ms.slice(k).map((m, i) => ({ type: "mission", id: "m:" + m.id, m, n: k + i, time: "", name: m.t, key: false, done: !!m.done }));
  rows.splice(last || 1, 0, ...extra);
  return rows;
}
/* Počítá i kroky splněné před přepnutím na minimum. */
export const things = (s, d) => s.reg.morning.filter(x => (day(s, d).steps || {})[x.id]).length + plan(s, d).filter(r => r.done && r.type !== "morning" && r.type !== "close").length;
export const keys = (s, d) => plan(s, d).filter(r => r.key && r.type !== "close");
export const keyDone = (s, d) => keys(s, d).every(r => r.done);
/* ---------- typ dne a minimum ---------- */
/* Typ se vybírá večer na zítřek a ráno jde změnit. Minimum podle typu: běžný den pohyb a hlavní mise,
   velký úkol ten úkol, rehabilitace a nemoc jen uzávěrka. Minimum na blbý den: tři malé věci. */
export const TYPES = [["bezny", "Běžný"], ["rehab", "Rehab"], ["ukol", "Velký úkol"], ["nemoc", "Nemoc"]];
export const typeOf = (s, d) => day(s, d).type || "bezny";
/* Pohyb: trénink, ranní cvičení, nebo rehabilitace. */
export const moved = (s, d) => { const x = day(s, d); return !!(x.train || []).length || s.reg.morning.some(k => k.kind === "workout" && (x.steps || {})[k.id]) || typeOf(s, d) === "rehab"; };
/* Co chybí do minima. Prázdné pole = minimum je hotové a zbývá jen uzávěrka. */
export function need(s, d) {
  const x = day(s, d), t = typeOf(s, d), main = !!((x.missions || [])[0] || {}).done, out = [];
  if (x.mode === "mini") { const k = MIN_THINGS - things(s, d); return k > 0 ? [k + " " + pl(k, "malá věc", "malé věci", "malých věcí")] : []; }
  if (t === "bezny" && !moved(s, d)) out.push("pohyb");
  if ((t === "bezny" || t === "ukol") && !main) out.push(t === "ukol" ? "velký úkol" : "hlavní mise");
  return out;
}
export const grade = (s, d) => need(s, d).length ? "zero" : day(s, d).mode !== "mini" && keyDone(s, d) ? "full" : "min";
/* Pauza: od cfg.pause.from se tiché dny nepočítají, dokud zase neuzavřeš nějaký den. */
export function pauseEnd(s) { const p = s.cfg.pause; if (!p || !p.from) return null; let e = "9999-12-31"; for (const d in s.days) if (d >= p.from && s.days[d].closedAt && d < e) e = d; return e; }
export const paused = (s, d) => { const e = pauseEnd(s); return !!e && d >= s.cfg.pause.from && d < e; };
export const outcome = (s, d) => { const x = day(s, d); return x.closedAt ? x.res || grade(s, d) : x.skip ? "skip" : paused(s, d) ? "pause" : "silent"; };
/* Žolík: jeden na týden (pondělí až neděle). Den se žolíkem nebo z rezervy metr nehne a série běží dál. */
export const jokerFree = (s, d) => { const a = monday(d); for (let i = 0; i < 7; i++) { const k = add(a, i); if (k !== d && (s.days[k] || {}).skip === "zolik") return false; } return true; };

/* ---------- metr ---------- */
/* Rezerva = dny, které si můžeš vědomě vzít volno. Na začátku je to rozdíl mezi dny do cíle a délkou metru.
   Ticho ji nebere, ubývá jen vědomým čerpáním (den se skip "rezerva"). */
export function tape(s, td) {
  const g = s.cfg.goal || {}, o = { len: 0, streak: 0, best: 0, full: 0, held: 0, silent: [], back: [], path: [] };
  let gap = 0;
  for (let d = s.cfg.start; d <= td; d = add(d, 1)) {
    const r = outcome(s, d);
    if (d === td && r === "silent") break;
    if (r === "silent") { o.len = Math.max(0, o.len - 1); o.streak = 0; o.silent.push(d); gap++; }
    else if (r === "zero") o.streak = 0;
    else if (r !== "pause" && r !== "skip") { const b = gap >= 2 ? 1 : 0; if (b) o.back.push(d); o.len += 1 + b; o.held++; o.streak++; gap = 0; if (r === "full") o.full++; o.best = Math.max(o.best, o.streak); }
    o.path.push([d, o.len, r]);
  }
  const closed = !!day(s, td).closedAt, next = td < s.cfg.start ? s.cfg.start : closed ? add(td, 1) : td;
  o.goal = g.len || 100; o.left = Math.max(0, o.goal - o.len);
  o.days = g.date ? Math.max(0, diff(next, g.date)) : null;
  o.used = Object.keys(s.days).filter(d => d >= s.cfg.start && d <= td && s.days[d].skip === "rezerva" && !s.days[d].closedAt).length;
  o.reserve = g.date ? Math.max(0, diff(s.cfg.start, g.date) - o.goal) - o.used : null;
  return o;
}
/* Tiché dny, které ještě neviděl. */
export const unseen = (s, td) => tape(s, td).silent.filter(d => !s.ack || d > s.ack);
export const silentRun = (s, td) => { let n = 0; for (let d = add(td, -1); d >= s.cfg.start && outcome(s, d) === "silent"; d = add(d, -1)) n++; return n; };
/* Včerejšek jde dohnat do poledne. */
export const canCatch = (s, td, now = new Date()) => { const y = add(td, -1); return y >= s.cfg.start && !day(s, y).closedAt && now.getHours() < 12 && now.getHours() >= 4; };

/* ---------- odměna: odemkne ji minimum dne, ne ranní rutina ---------- */
export function reward(s, d) { const miss = need(s, d); return { open: !miss.length, miss }; }

/* ---------- co je teď na řadě ---------- */
export function nowCard(s, now = new Date()) {
  const td = today(now), t = nowMins(now), x = day(s, td), rows = plan(s, td), m = morning(s, td);
  if (td < s.cfg.start) return { kind: "pre" };
  if (x.closedAt) return { kind: "closed" };
  const close = rows.find(r => r.type === "close"), ct = close ? mins(close.time) : 1230;
  if (t >= ct - 30) return { kind: "close" };
  const since = x.startedAt ? t - mins(x.startedAt) : null;
  const wake = mins(wakeAt(s, td));
  if (!m.done && (t < 720 || (since != null && since < 150))) return { kind: "morning", over: !m.n && t - wake > 20 ? wakeAt(s, td) : null };
  if (!m.done && !m.n) return { kind: "morning", late: true };
  const first = rows.find(r => r.type === "mission" && !r.done), pick = rows.find(r => r.type === "pick");
  if (pick) return { kind: "pick" };
  const open = rows.filter(r => !r.done && r.type === "block" && mins(r.time) < ct), due = open.filter(r => mins(r.time) <= t + 5 && t - mins(r.time) < 90).pop();
  if (first && first.n === 0) return { kind: "mission", row: first, over: first.time && t - mins(first.time) > 60 ? first.time : null };
  if (due) return { kind: "block", row: due };
  if (first && (!first.time || mins(first.time) <= t + 15 || !open.some(r => mins(r.time) > t))) return { kind: "mission", row: first };
  const next = rows.find(r => !r.done && r.time && r.type !== "morning" && r.type !== "info" && mins(r.time) > t);
  /* Je rozjetý a do dalšího bloku je čas: nabídni další misi hned. */
  if (first && !(x.later || []).includes(first.m.id) && (!next || mins(next.time) - t > 40)) return { kind: "mission", row: first, early: true };
  return next && next.type !== "close" ? { kind: "next", row: next, wait: mins(next.time) - t } : { kind: "free", at: close ? close.time : "20:30" };
}

/* ---------- týden ---------- */
export function week(s, d, td) {
  const a = monday(d), ds = Array.from({ length: 7 }, (_, i) => add(a, i)).filter(x => x >= s.cfg.start && x <= td);
  const v = k => ds.map(x => day(s, x)[k]).filter(x => x != null), res = ds.map(x => outcome(s, x));
  const lost = {};
  for (const x of ds) { const got = day(s, x).steps || {}; if (day(s, x).mode !== "mini" && day(s, x).closedAt) for (const st of s.reg.morning) if (st.mini !== "only" && !got[st.id]) lost[st.name] = (lost[st.name] || 0) + 1; }
  const worst = Object.entries(lost).sort((p, q) => q[1] - p[1])[0];
  const ms = ds.flatMap(x => day(s, x).missions || []);
  return { from: a, days: ds.length, held: res.filter(r => r === "full" || r === "min").length, full: res.filter(r => r === "full").length, silent: ds.filter((x, i) => res[i] === "silent" && x < td).length, km: v("km").reduce((p, q) => p + q, 0), energy: avg(v("energy")), mood: avg(v("mood")), sleep: avg(v("sleep")), train: ds.filter(x => (day(s, x).train || []).length).length, done: ms.filter(m => m.done).length, of: ms.length, worst };
}

/* ---------- co funguje: průměrná energie ve dnech s něčím a bez toho ---------- */
export function works(s) {
  const ds = Object.keys(s.days).filter(d => s.days[d].closedAt && s.days[d].energy != null).map(d => ({ d, ...s.days[d] }));
  const wk = s.reg.morning.filter(k => k.kind === "workout").map(k => k.id);
  const tests = [
    ["když jsi ráno odstartoval do devíti", x => x.startedAt ? mins(x.startedAt) <= 540 : false],
    ["když jsi spal aspoň 7,5 hodiny", x => x.sleep == null ? null : x.sleep >= 7.5],
    ["když jsi ušel aspoň 3 km", x => (x.km || 0) >= 3],
    ["když jsi cvičil", x => !!(x.train || []).length || wk.some(k => (x.steps || {})[k])],
    ["když jsi splnil první misi", x => (x.missions || []).length ? !!x.missions[0].done : null]
  ];
  return tests.map(([name, f]) => { const a = [], b = []; for (const x of ds) { const r = f(x); if (r === true) a.push(x.energy); else if (r === false) b.push(x.energy); } return { name, n: a.length, m: b.length, a: avg(a), b: avg(b) }; })
    .filter(r => r.n >= 3 && r.m >= 3 && Math.abs(r.a - r.b) >= 0.5).sort((p, q) => Math.abs(q.a - q.b) - Math.abs(p.a - p.b));
}
/* Těžké dny: appka mluví měkčeji a nabídne pomoc. */
export const rough = (s, td) => { const a = [td, add(td, -1)].map(d => day(s, d)); return a.some(x => (x.mood != null && x.mood <= 2) || x.mode === "mini"); };
/* Nízká nálada: 3 z posledních 5 dní na 3 a míň, nebo 7 ze 14 dní na 4 a míň (rešerše: pak k odborníkovi). */
export const lowMood = (s, td) => { let n = 0, k = 0; for (let i = 0; i < 14; i++) { const m = day(s, add(td, -i)).mood; if (m == null) continue; if (i < 5 && m <= 3) n++; if (m <= 4) k++; } return n >= 3 || k >= 7; };

/* Sedmidenní průměr ranní váhy končící dnem d. Méně než tři vážení = bez průměru. */
export function kgAvg(s, d) {
  const v = []; for (let i = 0; i < 7; i++) { const k = (s.days[add(d, -i)] || {}).kg; if (k > 0) v.push(+k); }
  return v.length >= 3 ? { avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10, n: v.length } : null;
}

/* Za týden od pondělí k: minuty zapsaného pohybu a večery v posteli do 22:30 podle iPhonu. */
export function weekBody(s, k) {
  let min = 0, nights = 0, early = 0, sum = 0;
  for (let i = 0; i < 7; i++) {
    const x = s.days[add(k, i)] || {}; min += (x.train || []).reduce((a, t) => a + (+t.min || 0), 0);
    if (x.bed && x.bed.from) { let m = mins(x.bed.from); if (m < 720) m += 1440; nights++; sum += m; if (m <= 1350) early++; }
  }
  return { min, nights, early, bed: nights ? Math.round(sum / nights) % 1440 : null };
}
/* Atributy a měsíční boss se odemknou na 25 cm (výzkum 5). Do té doby jen metr a návyky. */
export const UNLOCK = 25;
export const heroOn = (s, t) => !!s.cfg.heroOpen || t.len >= UNLOCK;
