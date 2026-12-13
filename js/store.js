/* Data. Všechno je jen v telefonu (localStorage), hlas a fotka v IndexedDB. */
import { useState, useEffect } from "../vendor/preact-htm.js";
import { MORNING, BLOCKS, WORKOUTS } from "./data/defaults.js";
import { isDate, isTime, today, hm, mins, plus } from "./time.js";
import { uid, clamp } from "./text.js";
import { grade } from "./logic.js";

const KEY = "gc1";
const copy = x => JSON.parse(JSON.stringify(x));
const obj = x => x && typeof x === "object" && !Array.isArray(x);
/* Chybějící id se počítá z obsahu, aby na dvou zařízeních vyšlo stejné. */
const hash = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return "h" + h.toString(36); };
const ided = a => { const u = new Set(); return a.map(x => { let id = String(x.id || hash(String(x.t || x.name || JSON.stringify(x)))); while (u.has(id)) id += "x"; u.add(id); return { ...x, id }; }); };

export const fresh = () => ({
  v: 1,
  cfg: {
    setup: false, start: today(), why: "", tone: 1, reward: "Xbox", videos: [],
    goal: { name: "", len: 100, date: "" }, walk: null, partner: { name: "", phone: "", me: "" },
    weight: null, kgDaily: false, ok: { lekar: "" }, focus: 25, sound: true
  },
  reg: { wake: "08:30", morning: copy(MORNING), blocks: copy(BLOCKS) },
  workouts: copy(WORKOUTS),
  days: {}, bag: [], weeks: {}, marks: [], road: [],
  food: { home: {}, freezer: [], cook: [], price: {}, target: null, kcal: null },
  run: null, focus: null, ack: null, backup: null, cloud: null
});

/* Doplní chybějící a zahodí nesmysly, ať poškozená záloha appku nikdy nerozbije. */
export function normal(raw) {
  const f = fresh(), s = obj(raw) ? raw : {}, o = { ...f, ...s };
  o.cfg = { ...f.cfg, ...(obj(s.cfg) ? s.cfg : {}) };
  for (const k of ["goal", "partner", "ok"]) o.cfg[k] = { ...f.cfg[k], ...(obj(o.cfg[k]) ? o.cfg[k] : {}) };
  if (!isDate(o.cfg.start)) o.cfg.start = f.cfg.start;
  if (!isDate(o.cfg.goal.date)) o.cfg.goal.date = "";
  o.cfg.goal.len = clamp(Math.round(+o.cfg.goal.len) || 100, 10, 999);
  o.cfg.tone = clamp(Math.round(+o.cfg.tone) || 0, 0, 1);
  if (o.cfg.push != null) o.cfg.push = clamp(Math.round(+o.cfg.push) || 0, 0, 2);
  const pz = o.cfg.pause; if (pz != null && !(obj(pz) && isDate(pz.from))) o.cfg.pause = null;
  o.cfg.videos = (Array.isArray(o.cfg.videos) ? o.cfg.videos : []).filter(v => /^https:\/\//.test(v));
  const w = o.cfg.walk; if (!obj(w) || !(w.km > 0) || !isDate(w.from) || !isDate(w.to)) o.cfg.walk = null;
  o.reg = { ...f.reg, ...(obj(s.reg) ? s.reg : {}) };
  if (!isTime(o.reg.wake)) o.reg.wake = f.reg.wake;
  const rp = o.reg.ramp; if (!obj(rp) || !isTime(rp.to) || !isDate(rp.from) || !(rp.step > 0) || !(rp.every > 0)) o.reg.ramp = null;
  o.reg.morning = (Array.isArray(o.reg.morning) ? o.reg.morning : f.reg.morning).filter(x => obj(x) && x.name).map(x => ({ mini: "full", min: 5, hint: "", ...x })); o.reg.morning = ided(o.reg.morning);
  o.reg.blocks = (Array.isArray(o.reg.blocks) ? o.reg.blocks : f.reg.blocks).filter(x => obj(x) && x.name && isTime(x.time)).map(x => ({ min: 0, hint: "", kind: "habit", ...x })); o.reg.blocks = ided(o.reg.blocks);
  if (!o.reg.blocks.some(b => b.kind === "close")) o.reg.blocks.push(copy(BLOCKS.find(b => b.kind === "close")));
  o.workouts = (Array.isArray(o.workouts) ? o.workouts : f.workouts).filter(x => obj(x) && x.id && Array.isArray(x.items) && x.items.length);
  for (const x of f.workouts) if (!o.workouts.some(y => y.id === x.id)) o.workouts.unshift(x);
  const days = {};
  for (const d in obj(s.days) ? s.days : {}) if (isDate(d) && obj(s.days[d])) {
    const x = { ...s.days[d] };
    if (x.missions) x.missions = ided((Array.isArray(x.missions) ? x.missions : []).filter(m => m && m.t).map(m => ({ done: false, ...m })));
    for (const k of ["km", "sleep", "energy", "mood"]) if (x[k] != null && !isFinite(x[k])) delete x[k];
    days[d] = x;
  }
  o.days = days;
  for (const k of ["bag", "marks", "road"]) o[k] = ided((Array.isArray(o[k]) ? o[k] : []).filter(obj));
  o.weeks = obj(o.weeks) ? o.weeks : {};
  o.food = { ...f.food, ...(obj(s.food) ? s.food : {}) };
  for (const k of ["home", "price"]) if (!obj(o.food[k])) o.food[k] = {};
  for (const k of ["freezer", "cook"]) if (!Array.isArray(o.food[k])) o.food[k] = [];
  if (!obj(o.cloud) || !/^https:\/\/|^http:\/\/127\.0\.0\.1/.test(o.cloud.url || "")) o.cloud = null;
  return o;
}

export let state = fresh();
export let broken = null;
try { const t = localStorage.getItem(KEY); if (t) state = normal(JSON.parse(t)); } catch (e) { try { broken = localStorage.getItem(KEY); } catch (_) {} }

const subs = new Set();
let onFail = () => {};
export const failHandler = f => { onFail = f; };
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { onFail(); } }
let saved = () => {};
export const onSave = f => { saved = f; };
/* quiet = změna, kterou není potřeba posílat na server */
export function update(fn, quiet) { fn(state); state = { ...state }; save(); if (!quiet) saved(); subs.forEach(f => f()); }
export function replace(s) { state = s; state.cfg.setup = true; save(); refresh(); }
export const refresh = () => subs.forEach(f => f());
export function useStore() { const [, set] = useState(0); useEffect(() => { const f = () => set(n => n + 1); subs.add(f); return () => subs.delete(f); }, []); return state; }
if (typeof addEventListener === "function") addEventListener("storage", e => { if (e.key === KEY && e.newValue) { try { state = normal(JSON.parse(e.newValue)); refresh(); } catch (_) {} } });

/* ---------- zápisy do dne ---------- */
export const D = (s, d) => (s.days[d] = s.days[d] || {});
/* Když něco doplníš až po uzávěrce, den se přepočítá. */
const change = (d, f) => update(s => { const x = D(s, d); f(x, s); if (x.closedAt && d === today()) x.res = grade(s, d); });
export const toggleStep = (d, id, on) => change(d, x => { x.steps = { ...x.steps }; const v = on == null ? !x.steps[id] : on; if (v) { x.steps[id] = hm(); if (!x.startedAt) x.startedAt = hm(); } else delete x.steps[id]; });
export const toggleBlock = (d, id) => change(d, x => { x.done = { ...x.done }; if (x.done[id]) delete x.done[id]; else x.done[id] = hm(); });
export const toggleMission = (d, id, on) => change(d, x => { x.missions = (x.missions || []).map(m => m.id === id ? { ...m, done: (on == null ? !m.done : on) ? hm() : false } : m); });
export const addMission = (d, t) => { t = String(t).trim(); if (!t) return false; let ok = false; change(d, (x, s) => { x.missions = x.missions || []; if (x.missions.length < 3) { x.missions = [...x.missions, { id: uid(), t, done: false }]; s.bag = s.bag.filter(b => b.t !== t); ok = true; } }); return ok; };
export const addKm = (d, v) => change(d, x => { x.km = Math.max(0, Math.round(((x.km || 0) + v) * 10) / 10); });

/* Nový budíček posune i všechno, co je do poledne. */
export function setWake(s, t) { const d = mins(t) - mins(s.reg.wake); if (!d) return; s.reg.blocks = s.reg.blocks.map(b => mins(b.time) < 720 ? { ...b, time: plus(b.time, d) } : b); s.reg.wake = t; }

/* ---------- kód od Clauda a záloha ---------- */
export function readCode(text) {
  let t = String(text || "").trim().replace(/^```\w*\s*|\s*```$/g, "").replace(/[“”„]/g, '"').replace(/ /g, " ");
  const a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b < a) return null;
  try { const o = JSON.parse(t.slice(a, b + 1)); return obj(o) && (obj(o.cfg) || obj(o.days) || obj(o.reg) || obj(o.cloud)) ? o : null; } catch (e) { return null; }
}
/* full = záloha přepíše všechno, jinak se kód jen přidá k tomu, co v appce je */
/* Drobné úpravy od Clauda. Dají se pustit dvakrát a nic se nezdvojí. */
function ops(s, o) {
  const each = (q, f) => { for (const d in obj(q) ? q : {}) if (isDate(d) && Array.isArray(q[d])) f(s.days[d] = { ...s.days[d] }, q[d]); }, up = (a, n, at) => { const i = a.findIndex(x => x.id === n.id); if (i >= 0) return a.map(x => x.id === n.id ? { ...x, ...n } : x); const j = at ? a.findIndex(x => x.id === at) + 1 : 0; return j ? [...a.slice(0, j), n, ...a.slice(j)] : [...a, n]; };
  each(o.drop, (x, l) => { x.missions = (x.missions || []).filter(m => m.done || !l.some(t => m.t.toLowerCase().includes(String(t).toLowerCase()))); }); /* zrušit misi podle kousku textu */
  each(o.add, (x, l) => { for (const t of l) { if ((x.missions || []).some(m => m.t === t)) continue; if ((x.missions || []).length < 3) x.missions = [...(x.missions || []), { id: hash(t), t, done: false }]; else if (!s.bag.some(b => b.t === t)) s.bag = [...s.bag, { id: hash(t), t }]; } });
  each(o.eat, (x, l) => { for (const e of l) if (e && e.n) { const id = e.id || hash(e.n + (e.at || "")); x.food = up(x.food || [], { p: 0, at: "12:00", ...e, id }); } });
  for (const { after, ...b } of Array.isArray(o.blocks) ? o.blocks : []) if (b.id) s.reg.blocks = b.off ? s.reg.blocks.filter(x => x.id !== b.id) : up(s.reg.blocks, b);
  for (const { after, ...b } of Array.isArray(o.steps) ? o.steps : []) if (b.id) s.reg.morning = b.off ? s.reg.morning.filter(x => x.id !== b.id) : up(s.reg.morning, b, after);
  /* health: { "2026-12-14": { sleep: { from, to, min }, steps } } ze Zkratek v iPhonu. Spánek jde do hodin jako ruční zápis, kroky na kilometry, ruční zápis nepřebijí. */
  for (const d in obj(o.health) ? o.health : {}) if (isDate(d) && obj(o.health[d])) {
    const h = o.health[d], z = obj(h.sleep) ? h.sleep : null, n = Math.round(+h.steps || 0);
    const okz = z && /^\d\d:\d\d$/.test(z.from) && /^\d\d:\d\d$/.test(z.to) && z.min >= 60 && z.min <= 960, okn = n > 0 && n < 100000;
    if (!okz && !okn) continue; const x = s.days[d] = { ...s.days[d] };
    if (okz) { x.sleep = Math.round(z.min / 6) / 10; x.bed = { from: z.from, to: z.to }; }
    if (okn) { x.kroky = n; x.km = Math.max(+x.km || 0, Math.round(n * .75 / 100) / 10); }
  }
  for (const r of Array.isArray(o.road) ? o.road : []) if (r && (r.id || r.t)) { const id = r.id || hash(r.t); s.road = r.off ? s.road.filter(x => x.id !== id) : up(s.road, { ...r, id }); }
}
export function applyCode(o, quiet) {
  if (o.full) { const c = state.cloud; state = normal(o); if (c && c.key) state.cloud = c; }
  else {
    const s = copy(state);
    if (obj(o.cfg)) for (const k in o.cfg) s.cfg[k] = obj(o.cfg[k]) && obj(s.cfg[k]) ? { ...s.cfg[k], ...o.cfg[k] } : o.cfg[k];
    if (obj(o.reg)) Object.assign(s.reg, o.reg);
    /* patch: { ven: { name: "Ven se psem" } } přepíše jen jeden krok nebo blok */
    for (const id in obj(o.patch) ? o.patch : {}) for (const q of [s.reg.morning, s.reg.blocks]) { const x = q.find(k => k.id === id); if (x) Object.assign(x, o.patch[id]); }
    for (const d in obj(o.days) ? o.days : {}) {
      const x = s.days[d] = { ...s.days[d] }, y = o.days[d];
      for (const k in y) x[k] = obj(y[k]) && obj(x[k]) ? { ...x[k], ...y[k] } : k === "missions" && (x.missions || []).some(m => m.done) ? x.missions : y[k];
    }
    for (const k of ["bag", "marks"]) if (Array.isArray(o[k])) s[k] = [...s[k], ...o[k].filter(n => !s[k].some(p => p.t === n.t))];
    if (Array.isArray(o.workouts)) s.workouts = [...s.workouts.filter(w => !o.workouts.some(n => n.id === w.id)), ...o.workouts];
    if (obj(o.cloud)) s.cloud = { ...o.cloud };
    if (obj(o.food)) for (const k in o.food) s.food[k] = obj(o.food[k]) ? { ...s.food[k], ...o.food[k] } : o.food[k];
    ops(s, o); state = normal(s);
  }
  state.cfg.setup = true; if (!quiet) { state.run = null; state.focus = null; }
  save(); saved(); refresh();
}
/* Klíč k serveru do zálohy nepatří, dá se vždycky spárovat znovu. */
export const backupText = () => JSON.stringify({ ...state, run: null, focus: null, cloud: state.cloud ? { url: state.cloud.url } : null, full: true });
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) {} state = fresh(); refresh(); }

/* Po probuzení appky zahodí rozdělaný běh z jiného dne. */
export function tidy() {
  const td = today(); let ch = false;
  if (state.run && state.run.day !== td) { state.run = null; ch = true; }
  if (state.focus && state.focus.day !== td) { state.focus = null; ch = true; }
  if (ch) { state = { ...state }; save(); }
}
