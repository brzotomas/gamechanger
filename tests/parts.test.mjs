/* Slučování telefonu a počítače: node --test tests/parts.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { merge, mergePart, canon, split, put } from "../js/parts.js";
import { normal, fresh } from "../js/store.js";

test("pořadí klíčů nehraje roli", () => { assert.equal(canon({ b: 1, a: { d: 2, c: [1, { f: 1, e: 2 }] } }), canon({ a: { c: [1, { e: 2, f: 1 }], d: 2 }, b: 1 })); assert.notEqual(canon([1, 2]), canon([2, 1])); });
test("každý změnil něco jiného, platí obojí", () => {
  const b = { steps: { okno: "08:30" }, km: 1 }, m = { steps: { okno: "08:30", voda: "08:33" }, km: 1 }, t = { steps: { okno: "08:30" }, km: 2.5, note: "Ahoj" };
  assert.deepEqual(merge(b, m, t), { steps: { okno: "08:30", voda: "08:33" }, km: 2.5, note: "Ahoj" });
});
test("odškrtnuté zmizí, i když druhý přidal", () => { assert.deepEqual(merge({ done: { a: 1, b: 1 } }, { done: { b: 1 } }, { done: { a: 1, b: 1, c: 1 } }), { done: { b: 1, c: 1 } }); });
test("seznamy se párují podle id", () => {
  const b = [{ id: "1", t: "A", done: false }, { id: "2", t: "B", done: false }, { id: "3", t: "C", done: false }];
  const m = [{ id: "1", t: "A", done: "10:00" }, { id: "2", t: "B", done: false }, { id: "4", t: "Nová", done: false }], t = [{ id: "1", t: "A lépe", done: false }, { id: "3", t: "C", done: false }];
  assert.deepEqual(merge(b, m, t), [{ id: "1", t: "A lépe", done: "10:00" }, { id: "4", t: "Nová", done: false }]);
  assert.deepEqual(merge(b, [], [...b, { id: "5", t: "E" }]), [{ id: "5", t: "E" }]);
});
test("seznamy bez id a opakované položky", () => { assert.deepEqual(merge(["a", "b"], ["a", "b", "c"], ["b", "d"]), ["b", "c", "d"]); const r = [{ n: "Pauza" }, { n: "Pauza" }]; assert.deepEqual(merge([], r, [{ n: "X" }]), r); });
test("oba změnili totéž, platí moje, a kdo slučuje podruhé, dojde ke stejnému", () => { const x = merge({ km: 1 }, { km: 2 }, { km: 3 }); assert.deepEqual(x, { km: 2 }); assert.deepEqual(merge({ km: 3 }, { km: 3 }, x), x); });
test("potvrzené ticho se nevrací zpátky", () => { assert.equal(mergePart("ack", "2026-12-07", "2026-12-07", "2026-12-09"), "2026-12-09"); assert.equal(mergePart("ack", "2026-12-07", "2026-12-10", "2026-12-09"), "2026-12-10"); });
test("rozdělit a složit vrátí totéž, běh a spojení se neposílají", () => {
  const s = normal({ ...fresh(), cfg: { why: "x" }, days: { "2026-12-07": { km: 1 } }, run: { day: "x" }, cloud: { url: "https://a", key: "k" }, ack: "2026-12-06" }), p = split(s); assert.ok(!p.run && !p.cloud && p["d:2026-12-07"].km === 1);
  const n = fresh(); for (const k in p) put(n, k, JSON.parse(JSON.stringify(p[k]))); assert.equal(canon(split(normal(n))), canon(p)); put(n, "cloud", { url: "zlo" }); assert.equal(n.cloud, null);
});
test("chybějící id vyjde na obou zařízeních stejně", () => { const d = { days: { "2026-12-07": { missions: [{ t: "A" }, { t: "B" }, { t: "A" }] } }, bag: [{ t: "Z" }] }, a = normal(JSON.parse(JSON.stringify(d))), b = normal(JSON.parse(JSON.stringify(d))); assert.equal(canon(split(a)), canon(split(b))); const i = a.days["2026-12-07"].missions.map(m => m.id); assert.equal(new Set(i).size, 3); });
