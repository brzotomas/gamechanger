/* Postava: node --test tests/hero.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { fresh, normal } from "../js/store.js";
import { hero, parts, pts, tip, goal, fmt, TESTS } from "../js/hero.js";
import { add } from "../js/time.js";
const S = (days = {}, cfg = {}) => normal({ ...fresh(), cfg: { ...fresh().cfg, start: "2026-12-07", weight: 70, ...cfg }, days }), T = o => ({ hero: { tests: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [{ d: "2026-12-07", v }]])) } });

test("čára bodů a krajní hodnoty", () => { assert.equal(pts(null, [[0, 0], [1, 1]]), 0); assert.equal(pts(5, [[0, 0], [10, 100]]), 50); assert.equal(pts(99, [[0, 0], [10, 100]]), 100); assert.equal(pts(20, TESTS.pet.p), 100); assert.equal(pts(90, TESTS.pet.p), 0); assert.ok(pts(50, TESTS.tep.p) > pts(70, TESTS.tep.p)); });
test("prázdná postava je na nule a nic nespadne", () => { const h = hero(S(), "2026-12-07"); assert.equal(h.level, 0); assert.ok(Object.values(h.a).every(v => v === 0)); });
test("náplň na maximum dá sto", () => {
  const days = {}; for (let i = 0; i < 40; i++) days[add("2026-12-07", i)] = { startedAt: "08:30", sleep: 8, km: i === 30 ? 42 : 9, ppl: 1, closedAt: "20:30", res: "full", missions: [{ id: "a", t: "A", done: "9:30" }], food: [{ n: "x", p: 200 }] };
  const s = S(days, T({ most: 180, zidle: 30, kliky: 70, shyby: 20, plank: 240, pet: 20, tep: 45, pas: 74, mam: 480000, treba: 20000 })); assert.equal(hero(s, add("2026-12-07", 39)).level, 100);
});
test("nálada a bolest s body nehnou", () => { const a = S({ "2026-12-07": { km: 3, mood: 1, pain: { Hlava: 9 }, energy: 1 } }), b = S({ "2026-12-07": { km: 3, mood: 10, pain: { Hlava: 0 }, energy: 10 } }); assert.deepEqual(hero(a, "2026-12-07"), hero(b, "2026-12-07")); });
test("silové testy čekají na souhlas", () => { assert.match(parts(S(), "2026-12-07").sila.find(x => x.test === "kliky").now, /čeká na OK/); assert.equal(parts(S({}, { ok: { lekar: "2026-12-20", fyzio: "2026-12-20" } }), "2026-12-07").sila.find(x => x.test === "kliky").now, "nezměřeno"); });
test("rada jde od měření k nejslabšímu místu", () => { assert.equal(tip(S(), "2026-12-07")[0], "penize"); assert.equal(tip(S({}, T({ mam: 1, treba: 1 })), "2026-12-07")[0], "vydrz"); assert.equal(tip(S({}, T({ mam: 1, treba: 1, tep: 60 })), "2026-12-07")[0], "sila"); assert.ok(tip(S({}, T({ mam: 1, treba: 1, tep: 60, most: 60 })), "2026-12-07")[1]); });
test("cíle: počet dní, kilometry, test i vlastní", () => {
  const s = S({ "2026-12-07": { km: 2, closedAt: "20:30", res: "min" }, "2026-12-08": { km: 3.5 } }, T({ pet: 60, mam: 2000 })), g = (m, o) => goal(s, { m, start: "2026-12-07", by: "2026-12-31", ...o }, "2026-12-08");
  assert.deepEqual([g("held", { to: 20 }).v, g("held", { to: 20 }).left], [1, 24]); assert.equal(g("km", { to: 40 }).v, 5.5); assert.equal(g("pet", { to: 45, from: 75 }).pct, .5); assert.equal(g("pet", { to: 60, from: 75 }).done, true); assert.equal(g("mam", { to: 10000, from: 0 }).pct, .2); assert.equal(g("own", { to: 4, n: 1 }).pct, .25); assert.equal(goal(s, { m: "held", to: 5, start: "2026-12-07", by: "2026-12-10" }, "2026-12-11").over, true);
});
test("částky se čtou", () => { assert.equal(fmt(15581).replace(/\s/g, " "), "15 581"); assert.equal(fmt(1.5), "1,5"); assert.equal(fmt(200), "200"); });
test("pas se počítá k výšce a přehnaná hubenost nic nepřidá", () => { const v = (cm, h) => parts(S({}, { ...T({ pas: cm }), height: h }), "2026-12-07").telo.find(x => x.test === "pas").v; assert.equal(Math.round(v(87.5, 175)), 50); assert.equal(v(73.5, 175), 100); assert.equal(v(60, 175), 100); assert.equal(v(105, 175), 0); assert.ok(v(87.5, 190) > 50); });
