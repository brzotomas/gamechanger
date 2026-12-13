/* Pravidla hry: node --test tests/logic.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { fresh, normal, readCode } from "../js/store.js";
import { tape, outcome, grade, plan, walk, nowCard, reward, silentRun, canCatch, unseen, things, works, week, lowMood, jokerFree } from "../js/logic.js";
import { today, add, diff, mins, plus, monday, dow } from "../js/time.js";
import { MEALS, BREAKS, ING, nutri, shopping, packs, gap } from "../js/data/food.js";
import { pl, kc, cz, nb } from "../js/text.js";
import { full as open, free, len, moves, reps, toText, fromText } from "../js/moves.js";

process.env.TZ = "Europe/Prague";
const S = (days = {}, cfg = {}) => { const s = fresh(); s.cfg = { ...s.cfg, setup: true, start: "2026-12-07", goal: { name: "", len: 100, date: "2027-04-18" }, ...cfg }; s.days = days; return normal(s); };
const full = { steps: { okno: 1, voda: 1, ven: 1, snidane: 1, cviky: 1 }, missions: [{ id: "a", t: "A", done: "10:00" }], done: { ven2: "13:00" }, closedAt: "20:40" };
const at = t => new Date("2026-12-07T" + t + ":00+01:00");

test("den končí ve čtyři ráno", () => {
  assert.equal(today(new Date("2026-12-08T03:59:00+01:00")), "2026-12-07");
  assert.equal(today(new Date("2026-12-08T04:00:00+01:00")), "2026-12-08");
  assert.equal(mins("00:30"), 1470); assert.equal(plus("23:50", 20), "00:10");
  assert.equal(monday("2026-12-13"), "2026-12-07"); assert.equal(dow("2026-12-07"), 0);
  assert.equal(diff("2027-03-27", "2027-03-29"), 2, "přechod na letní čas");
});
test("metr roste za držené dny a zasouvá se za ticho", () => {
  const t0 = tape(S(), "2026-12-07"); assert.equal(t0.len, 0); assert.equal(t0.reserve, 32); assert.equal(t0.silent.length, 0, "dnešek ještě běží");
  const s = S({ "2026-12-07": full, "2026-12-08": full });
  assert.equal(tape(s, "2026-12-08").len, 2); assert.equal(tape(s, "2026-12-08").reserve, 32, "držený den rezervu nemění");
  assert.equal(tape(s, "2026-12-09").len, 2); const q = tape(s, "2026-12-10"); assert.equal(q.len, 1); assert.equal(q.reserve, 32, "ticho rezervu nebere"); assert.equal(q.streak, 0); assert.equal(q.best, 2);
  assert.equal(tape(s, "2026-12-20").len, 0, "pod nulu nejde");
});
test("plný, držený a prázdný den", () => {
  const s = S({ "2026-12-07": full }); assert.equal(outcome(s, "2026-12-07"), "full");
  const m = S({ "2026-12-07": { mode: "mini", steps: { okno: 1, voda: 1, pohyb: 1 }, closedAt: "21:00" } }); assert.equal(grade(m, "2026-12-07"), "min"); assert.equal(tape(m, "2026-12-07").len, 1);
  const z = S({ "2026-12-07": { steps: { okno: 1 }, closedAt: "21:00" } }); assert.equal(grade(z, "2026-12-07"), "zero"); assert.equal(tape(z, "2026-12-07").len, 0); assert.equal(unseen(z, "2026-12-08").length, 0, "nahlášený den není ticho");
  const r = S({ "2026-12-07": { ...full, res: "full" } }); r.reg.blocks.push({ id: "x", name: "Nové", time: "10:00", kind: "habit", key: true }); assert.equal(outcome(r, "2026-12-07"), "full", "změna režimu nepřepíše minulost");
});
test("kilometry: denní cíl a automatické splnění chůze", () => {
  const w = { name: "M", km: 42.2, from: "2026-12-07", to: "2026-12-24" }, s = S({ "2026-12-07": { km: 2.4 } }, { walk: w });
  assert.equal(walk(S({}, { walk: w }), "2026-12-07").target, 2.4); assert.ok(plan(s, "2026-12-07").find(r => r.id === "ven2").done);
  assert.equal(walk(s, "2026-12-08").target, 2.4); assert.equal(walk(s, "2026-12-24").target, 39.8); assert.equal(walk(s, "2026-12-25").over, true);
});
test("mise zaplní místa v plánu a zbytek je kdykoli", () => {
  const s = S({ "2026-12-07": { missions: [{ t: "A" }, { t: "B" }, { t: "C" }] } }), r = plan(s, "2026-12-07").filter(x => x.type === "mission");
  assert.deepEqual(r.map(x => [x.name, x.time]), [["A", "09:20"], ["B", "15:30"], ["C", ""]]);
  assert.equal(plan(S(), "2026-12-07").filter(x => x.type === "pick").length, 1);
});
test("co je teď na řadě", () => {
  const M = { missions: [{ id: "a", t: "A" }, { id: "b", t: "B" }] }, done = { ...M, steps: full.steps, startedAt: "08:31" };
  assert.equal(nowCard(S({ "2026-12-07": M }), at("08:31")).kind, "morning");
  assert.equal(nowCard(S({ "2026-12-07": M }), at("13:00")).late, true);
  assert.equal(nowCard(S({ "2026-12-07": done }), at("09:20")).row.name, "A");
  const d2 = { ...done, missions: [{ id: "a", t: "A", done: "10:00" }, { id: "b", t: "B" }] };
  assert.equal(nowCard(S({ "2026-12-07": d2 }), at("10:00")).early, true);
  assert.equal(nowCard(S({ "2026-12-07": { ...d2, later: ["b"] } }), at("10:00")).kind, "next");
  assert.equal(nowCard(S({ "2026-12-07": d2 }), at("12:35")).row.name, "Oběd");
  assert.equal(nowCard(S({ "2026-12-07": d2 }), at("20:05")).kind, "close");
  assert.equal(nowCard(S({ "2026-12-07": full }), at("21:00")).kind, "closed");
  assert.equal(nowCard(S({ "2026-12-07": { steps: full.steps } }), at("09:20")).kind, "pick");
  assert.equal(nowCard(S({}, { start: "2026-12-09" }), at("10:00")).kind, "pre");
});
test("dopolední bloky se posunou s budíčkem a zarážky se neodškrtávají", () => {
  const s = S({ "2026-12-07": { wake: "07:00", missions: [{ t: "A" }] } }), r = plan(s, "2026-12-07"); assert.equal(r.find(x => x.name === "A").time, "07:50"); assert.equal(r.find(x => x.id === "obed").time, "12:30"); assert.equal(r.find(x => x.id === "obraz").type, "info");
  assert.equal(things(S({ "2026-12-07": { mode: "mini", steps: { okno: 1, voda: 1, ven: 1 } } }), "2026-12-07"), 3, "krok z celého rána se počítá i po přepnutí na minimum");
});
test("odměna", () => {
  assert.deepEqual(reward(S({ "2026-12-07": { missions: [{ t: "A" }] } }), "2026-12-07").miss, ["pohyb", "hlavní mise"]);
  assert.deepEqual(reward(S({ "2026-12-07": { type: "rehab", missions: [{ t: "A" }] } }), "2026-12-07").miss, [], "rehabilitace stačí");
  assert.deepEqual(reward(S({ "2026-12-07": { type: "ukol", train: [{ n: "X" }], missions: [{ t: "A" }] } }), "2026-12-07").miss, ["velký úkol"]);
  assert.equal(grade(S({ "2026-12-07": { type: "nemoc", closedAt: "21:00" } }), "2026-12-07"), "min", "v nemoci stačí uzavřít den");
  assert.equal(grade(S({ "2026-12-07": { steps: { okno: 1, voda: 1, ven: 1, snidane: 1 }, missions: [{ t: "A", done: "10:00" }], closedAt: "21:00" } }), "2026-12-07"), "zero", "bez pohybu není běžný den držený");
  assert.equal(reward(S({ "2026-12-07": full }), "2026-12-07").open, true);
  assert.equal(reward(S({ "2026-12-07": { mode: "mini", steps: { okno: 1, voda: 1, pohyb: 1 }, missions: [{ t: "A" }] } }), "2026-12-07").open, true, "v minimu mise nebrání");
});
test("návrat po tichu", () => {
  const s = S({ "2026-12-07": full }); assert.equal(silentRun(s, "2026-12-11"), 3); assert.equal(unseen(s, "2026-12-11").length, 3);
  s.ack = "2026-12-10"; assert.equal(unseen(s, "2026-12-11").length, 0);
  assert.equal(canCatch(s, "2026-12-09", new Date("2026-12-09T11:59:00+01:00")), true); assert.equal(canCatch(s, "2026-12-09", new Date("2026-12-09T12:00:00+01:00")), false);
  assert.equal(canCatch(s, "2026-12-07", at("09:00")), false, "před startem není co dohánět");
});
test("co funguje potřebuje aspoň tři dny na obou stranách", () => {
  const days = {}; for (let i = 0; i < 6; i++) days[add("2026-12-07", i)] = { ...full, startedAt: i < 3 ? "08:30" : "10:30", energy: i < 3 ? 8 : 4, km: 1 };
  const w = works(S(days)); assert.equal(w[0].a, 8); assert.equal(w[0].b, 4); delete days["2026-12-12"]; assert.equal(works(S(days)).length, 0);
  assert.equal(lowMood(S({ "2026-12-07": { mood: 2 }, "2026-12-08": { mood: 1 }, "2026-12-09": { mood: 3 } }), "2026-12-09"), true);
  const m14 = {}; for (let i = 0; i < 14; i++) m14[add("2026-12-07", i)] = { mood: i % 2 ? 4 : 7 }; assert.equal(lowMood(S(m14), "2026-12-20"), true, "7 ze 14 dní na čtyřce"); m14["2026-12-08"].mood = 6; assert.equal(lowMood(S(m14), "2026-12-20"), false);
  assert.equal(week(S(days), "2026-12-13", "2026-12-13").held, 5);
});
test("poškozená data appku nerozbijí", () => {
  for (const bad of [null, 5, [], {}, { cfg: 1, reg: [], days: { x: 1, "2026-99-99": {}, "2026-12-07": { missions: "?", km: "NaN" } }, workouts: [{}], bag: "x", food: null }]) { const s = normal(bad); assert.ok(s.reg.morning.length >= 0); assert.ok(s.reg.blocks.some(b => b.kind === "close")); tape(s, today()); plan(s, today()); nowCard(s); }
  assert.equal(readCode("bla"), null); assert.equal(readCode('{"a":1}'), null);
  assert.ok(readCode('Tady je kód:\n```json\n{"cfg":{"why":"x"}}\n```'));
  assert.ok(readCode("{\u201ecfg\u201c:{\u201cwhy\u201d:\u201cx\u201d}}"), "chytré uvozovky z iPhonu");
});
test("jídlo: recepty mají známé suroviny, dost bílkovin a nákup jde v celých baleních", () => {
  const s = S(); for (const m of [...MEALS, ...BREAKS]) { for (const k in m.ing) assert.ok(ING[k], m.n + ": " + k); const n = nutri(s, m); assert.ok(n.p >= 22, m.n + " má jen " + Math.round(n.p) + " g"); assert.ok(n.kc < 45, m.n + " stojí " + Math.round(n.kc)); }
  assert.equal(packs(501, "veprove"), 2); s.food.cook = [{ id: "cocka", por: 4 }]; const a = shopping(s); assert.equal(a.find(i => i.id === "vejce").n, 1); assert.ok(gap(s, MEALS[0], 4) > 0);
  assert.equal(new Set([...MEALS, ...BREAKS].map(m => m.id)).size, MEALS.length + BREAKS.length);
});
test("čeština", () => { assert.deepEqual([1, 2, 5, 0, 1.5].map(n => pl(n, "den", "dny", "dní")), ["den", "dny", "dní", "dní", "dní"]); assert.equal(kc(1234), "1\u00a0234\u00a0Kč"); assert.equal(cz(2), "2,0"); });

test("budíček se posouvá sám a po zhasnutí je ticho", async () => {
  const { wakeAt } = await import("../js/logic.js"), { pushes } = await import("../js/schedule.js"), s = S({}, { push: 3 }); s.reg.ramp = { from: "2026-12-08", to: "07:00", step: 15, every: 3 }; s.reg.blocks.find(b => b.id === "spat").time = "22:00";
  assert.deepEqual(["2026-12-07", "2026-12-08", "2026-12-10", "2026-12-11", "2026-12-22", "2026-12-23", "2027-03-01"].map(d => wakeAt(s, d)), ["08:30", "08:15", "08:15", "08:00", "07:15", "07:00", "07:00"]);
  s.days["2026-12-12"] = { wake: "09:00" }; assert.equal(wakeAt(s, "2026-12-12"), "09:00"); assert.equal(plan(s, "2026-12-08").find(r => r.type === "pick").time, "09:05"); assert.equal(normal(s).reg.ramp.to, "07:00"); s.reg.ramp.step = -5; assert.equal(normal(s).reg.ramp, null);
  const p = pushes(S({}, { push: 3 }), "2026-12-07"); s.reg.ramp = null; assert.ok(Math.max(...pushes(s, "2026-12-08").map(x => x.at)) < 1320); assert.deepEqual(p.map(x => x.key), ["w0", "j0", "u0"], "nejvýš tři denně");
});
test("dočasná vrstva: bezpečnější varianty do souhlasu od doktora", async () => {
  const { safe, altered } = await import("../js/moves.js"), s = S(), j = s.workouts.find(w => w.id === "jedenact"), v = safe(s, j);
  assert.ok(!v.items.some(i => /Sprint|Výpady|Dřepy/.test(i.n) || /Přidej výskok|s výskokem|Poklus na místě/.test(i.h || "")), "bez sprintu, výpadů, skoků a poklusu"); assert.ok(v.items.some(i => i.n === "Dřep na židli")); assert.equal(v.items.length, j.items.length); assert.ok(altered(s, j));
  assert.deepEqual(safe(s, { id: "x", items: [{ n: "A", r: 10, d: 1 }, { n: "B", r: 10, alt: { n: "B levou" } }] }).items.map(i => i.n), ["B levou"]);
  s.cfg.ok = { lekar: "2026-12-20" }; assert.equal(safe(s, j), j); assert.ok(!altered(s, j));
});
test("žolík a rezerva", async () => {
  const s = S({ "2026-12-07": full, "2026-12-08": { skip: "zolik", why: "Nestíhám" }, "2026-12-09": full });
  assert.equal(outcome(s, "2026-12-08"), "skip"); const t = tape(s, "2026-12-09"); assert.equal(t.len, 2); assert.equal(t.streak, 2, "série běží"); assert.equal(t.reserve, 32);
  assert.equal(jokerFree(s, "2026-12-10"), false, "jeden žolík na týden"); assert.equal(jokerFree(s, "2026-12-08"), true, "svůj vlastní den nezablokuje"); assert.equal(jokerFree(s, "2026-12-14"), true, "nový týden, nový žolík");
  s.days["2026-12-10"] = { skip: "rezerva" }; assert.equal(tape(s, "2026-12-10").reserve, 31); assert.equal(silentRun(s, "2026-12-11"), 0);
  s.days["2026-12-10"] = { ...full, skip: "rezerva" }; assert.equal(tape(s, "2026-12-10").reserve, 32, "uzavřený den rezervu vrátí"); assert.equal(tape(s, "2026-12-10").len, 3);
  const { pushes } = await import("../js/schedule.js"); s.days["2026-12-11"] = { skip: "zolik" }; assert.deepEqual(pushes(s, "2026-12-11").map(x => x.key), ["u0"], "volný den jen večer ke spánku"); assert.match(pushes(s, "2026-12-11")[0].body, /^Ztlum světla.*Budík zítra v \d/);
});
test("pauza, bonus za návrat a ticho bez výčitek", async () => {
  const { pushes } = await import("../js/schedule.js");
  const s = S({ "2026-12-07": full }, { pause: { from: "2026-12-09" } });
  assert.equal(outcome(s, "2026-12-10"), "pause"); assert.equal(tape(s, "2026-12-12").len, 0, "8. je ticho, od 9. pauza"); assert.equal(silentRun(s, "2026-12-12"), 0);
  s.days["2026-12-13"] = full; assert.equal(outcome(s, "2026-12-14"), "silent", "uzavřený den pauzu ukončí"); assert.equal(tape(s, "2026-12-13").len, 1);
  const b = tape(S({ "2026-12-07": full, "2026-12-10": full }), "2026-12-10"); assert.equal(b.len, 2, "návrat po dvou tichých dnech je za 2 cm"); assert.deepEqual(b.back, ["2026-12-10"]); assert.equal(b.reserve, 32);
  const q = S({ "2026-12-07": full });
  assert.deepEqual(pushes(q, "2026-12-09").map(x => x.key), ["w0", "j0", "u0"]); assert.match(pushes(q, "2026-12-09")[0].body, /dohnat do poledne/);
  assert.deepEqual(pushes(q, "2026-12-10").map(x => x.key), ["n0", "u0"]); assert.deepEqual(pushes(q, "2026-12-11").map(x => x.key), ["u0"], "v tichu jen večer ke spánku"); assert.doesNotMatch(pushes(q, "2026-12-11")[0].body, /Uzavři/);
  for (let i = 8; i < 40; i++) for (const x of pushes(q, add("2026-12-07", i))) assert.ok(!/Pořád|vyhýbáš|ticha|zasune/.test(x.title + x.body), x.title);
  assert.match(pushes(S({ "2026-12-12": full }), "2026-12-13").find(x => x.key === "u0").body, /porada/, "v neděli připomene poradu"); const sp = S({ "2026-12-12": full }); sp.weeks = { "2026-12-07": { porada: "2026-12-13" } }; assert.doesNotMatch(pushes(sp, "2026-12-13").find(x => x.key === "u0").body, /porada/);
  assert.equal(normal({ ...q, cfg: { ...q.cfg, tone: 2, push: 3 } }).cfg.tone, 1); assert.equal(normal({ ...q, cfg: { ...q.cfg, push: 3 } }).cfg.push, 2);
});
test("ranní hláška je každý den jiná a v těžkém dni mírná", async () => {
  const { quote, QUOTES } = await import("../js/data/quotes.js"), s = S({}, { tone: 2 }), M = QUOTES.filter(q => !q.h), a = Array.from({ length: M.length }, (_, i) => quote(s, add("2026-12-08", i)).t); assert.equal(new Set(a).size, M.length, "ostré hlášky se neukazují"); assert.equal(new Set(QUOTES.map(q => q.t)).size, QUOTES.length);
  for (let i = 0; i < 60; i++) assert.ok(!quote(s, add("2026-12-08", i), true).h); s.days["2026-12-09"] = { q: 3 }; assert.equal(quote(s, "2026-12-09").t, QUOTES[3].t);
});

test("sestavy: text tam a zpátky, série, rozsah a zámek", () => {
  const t = "Pochod 60s\nDřep s činkou 3x8-12 | Paty na zemi.\nPřítah 2x8-12 na každou ruku\nKlik 10x\nPrkno 2x25s\nPauza 30s\nVýdrž 2 min\nNěco", a = fromText(t), w = { items: a };
  assert.deepEqual(a[1], { n: "Dřep s činkou 1. série", r: 8, to: 12, h: "Paty na zemi." }); assert.equal(a.filter(i => /^Dřep/.test(i.n)).length, 3); assert.equal(a.find(i => /^Přítah/.test(i.n)).u, "na každou ruku");
  assert.deepEqual(fromText(toText(w)), a, "uložená sestava se po úpravě nezmění");
  assert.deepEqual(moves(w).map(i => [i.n, i.sets]), [["Pochod", 1], ["Dřep s činkou", 3], ["Přítah", 2], ["Klik", 1], ["Prkno", 2], ["Výdrž", 1], ["Něco", 1]]);
  assert.equal(reps(a[1]), "8–12"); assert.equal(reps({ r: 10 }), "10"); assert.equal(len({ items: [{ r: 8, to: 12 }, { r: 8, to: 12, u: "na každou nohu" }, { s: 64, rest: true }] }), 3, "40 + 8, 80 + 8 a 64 vteřin");
  assert.deepEqual(fromText(toText(fresh().workouts[0])).map(i => i.n), fresh().workouts[0].items.map(i => i.n));
  const s = S(), hard = { id: "x", ok: 1, items: a }; assert.ok(free(s, s.workouts[0])); assert.ok(!free(s, hard)); s.cfg.ok = { lekar: "2026-12-20" }; assert.ok(open(s)); assert.ok(free(s, hard)); assert.equal(len(s.workouts.find(w => w.id === "jedenact")), 11);
});
test("předložka nezůstane na konci řádku", () => { assert.equal(nb("střídej A a B v 1. sérii"), "střídej A\u00a0a\u00a0B v\u00a01.\u00a0sérii"); assert.equal(nb(undefined), ""); assert.equal(nb("konec a"), "konec a"); });
test("oznámení na poslední jídlo připomene neodškrtnuté doplňky", async () => {
  const { pushes } = await import("../js/schedule.js"), s = S({ "2026-12-06": full }, { push: 2 });
  s.reg.blocks = [...s.reg.blocks.filter(b => b.kind !== "habit"), { id: "dopl", name: "Doplňky k prvnímu jídlu", time: "11:00", min: 1, kind: "habit", hint: "" }];
  const j = d => pushes(s, d).find(x => x.key === "j0");
  assert.match(j("2026-12-07").body, /Ještě neodškrtnuté: Doplňky k prvnímu jídlu\./);
  s.days["2026-12-07"] = { done: { dopl: "11:05" } };
  assert.doesNotMatch(j("2026-12-07").body, /neodškrtnuté/);
});
test("sedmidenní průměr váhy a cíl energie", async () => {
  const { kgAvg } = await import("../js/logic.js"), { energyGoal, QUICK } = await import("../js/data/food.js");
  const s = S({ "2026-11-30": { kg: 71.4 }, "2026-12-05": { kg: 70.6 }, "2026-12-06": { kg: 70.2 }, "2026-12-07": { kg: 70.4 } });
  assert.deepEqual(kgAvg(s, "2026-12-07"), { avg: 70.4, n: 3 }, "jen posledních sedm dní");
  assert.equal(kgAvg(s, "2026-12-05"), null, "dvě vážení na průměr nestačí");
  s.cfg.weight = 70; assert.equal(energyGoal(s), 2300); s.food.kcal = 2500; assert.equal(energyGoal(s), 2500);
  assert.ok(QUICK.every(q => q.k > 0), "rychlé zápisy nesou i energii");
});
test("atributy a boss až od 25 cm, týdenní pohyb a ulehání", async () => {
  const { heroOn, tape, weekBody } = await import("../js/logic.js"), s = S({ "2026-12-07": { train: [{ n: "Plavání", min: 30 }, { n: "Chůze", min: 25 }], bed: { from: "22:10", to: "06:50" } }, "2026-12-08": { bed: { from: "00:20", to: "07:30" } } });
  assert.equal(heroOn(s, tape(s, "2026-12-08")), false); s.cfg.heroOpen = true; assert.equal(heroOn(s, tape(s, "2026-12-08")), true);
  assert.deepEqual(weekBody(s, "2026-12-07"), { min: 55, nights: 2, early: 1, bed: 1395 % 1440 });
});
test("večer hodinu před spaním chodí každý den i s budíkem na zítra", async () => {
  const { pushes } = await import("../js/schedule.js"), s = S({ "2026-12-06": full }, { push: 2 }); s.reg.blocks.find(b => b.id === "spat").time = "22:00";
  const c = s.reg.blocks.find(b => b.kind === "close"); if (c) c.time = "21:00";
  const u = pushes(s, "2026-12-07").find(x => x.key === "u0"); assert.equal(u.title, "Za hodinu spát"); assert.match(u.body, /Budík zítra v \d{1,2}:\d\d\.$/);
  s.days["2026-12-07"] = { ...full, closedAt: "20:40" }; const v = pushes(s, "2026-12-07"); assert.deepEqual(v.map(x => x.key), ["u0"]); assert.match(v[0].body, /^Den máš uzavřený/);
});
