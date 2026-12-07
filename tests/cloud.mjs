/* Oznámení a záloha proti falešnému serveru: node tests/cloud.mjs (server appky musí běžet na 8227) */
import assert from "node:assert/strict";
import http from "node:http";
import { CODE } from "./shot.mjs";

const ok = t => console.log("ok  " + t), db = { key: null, core: null, days: {}, queue: [], subs: 0, calls: [], down: false };
const srv = http.createServer((q, r) => { let t = ""; q.on("data", c => t += c); q.on("end", () => {
  const h = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" }, out = (o, s = 200) => { r.writeHead(s, h); r.end(JSON.stringify(o)); }, p = q.url.slice(1);
  db.calls.push(q.method + " " + p); if (db.down) return out({ error: "x" }, 500); const b = JSON.parse(t || "{}");
  if (p === "pair") { if (b.pair !== "DOBRY" || db.used) return out({ error: "kód už neplatí" }, 403); db.used = true; db.key = b.k; return out({ ok: true, vapid: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U", has: !!db.core }); }
  if (b.k !== db.key) return out({ error: "neznámý telefon" }, 401);
  if (p === "sync") { if (b.core) db.core = b.core; Object.assign(db.days, b.days); db.queue = b.queue; return out({ ok: true }); }
  if (p === "push") { db.subs++; return out({ ok: 1 }); } if (p === "pull") return out({ core: db.core, days: db.days }); if (p === "off") { db.subs = 0; return out({ ok: true }); } if (p === "wipe") { Object.assign(db, { core: null, days: {}, key: null }); return out({ ok: true }); } out({}, 404);
}); }).listen(8232, "127.0.0.1");
const fake = p => p.addInitScript(() => {
  let sub = null; const reg = { pushManager: { getSubscription: async () => sub, subscribe: async o => sub = { endpoint: "https://web.push.apple.com/abc", options: o, toJSON: () => ({ endpoint: "https://web.push.apple.com/abc", keys: { p256dh: "x", auth: "y" } }), unsubscribe: async () => { sub = null; } } } };
  Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve(reg), register: async () => null, addEventListener() {}, controller: null } });
  window.PushManager = window.PushManager || function () {}; window.Notification = { permission: localStorage.getItem("perm") || "default", requestPermission: async () => { Notification.permission = "granted"; localStorage.setItem("perm", "granted"); return "granted"; } };
});
const B = (p, n) => p.getByRole("button", { name: n, exact: true }), st = p => p.evaluate(() => JSON.parse(localStorage.getItem("gc1"))), wait = async (p, f) => { for (let i = 0; i < 40; i++) { await p.clock.runFor(500); await p.waitForTimeout(40); if (f()) return; } throw new Error("nedočkal jsem se"); };
try {
  const { b, c, p, errs } = await (async () => { const { pw, EXE } = await import("./shot.mjs"); const b = await pw.chromium.launch({ executablePath: EXE }), c = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: "cs-CZ", timezoneId: "Europe/Prague", serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] }), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await fake(p); await p.clock.install({ time: new Date("2026-12-07T10:50:00+01:00") }); await p.goto("http://127.0.0.1:8227/"); await p.waitForSelector("#app > *"); return { b, c, p, errs }; })();
  const put = async o => { await p.locator(".code textarea").fill(JSON.stringify(o)); };
  await B(p, "Mám kód od Clauda").click(); await put({ ...CODE, cfg: { ...CODE.cfg, push: 3 }, cloud: { url: "http://127.0.0.1:8232", pair: "DOBRY" } }); await wait(p, () => db.core); let s = await st(p);
  assert.equal(s.cloud.key.length, 64); assert.equal(s.cloud.pair, undefined); assert.equal(db.core.cfg.tz, "Europe/Prague"); assert.equal(db.core.cloud, undefined); assert.deepEqual(db.queue, []); ok("kód spáruje telefon, klíč zůstane v něm a data se zálohují");
  assert.ok(!db.calls.some(x => x.startsWith("OPTIONS"))); ok("žádné dotazy navíc");
  await B(p, "Zapnout").click(); await wait(p, () => db.queue.length); assert.equal(db.subs, 1); assert.equal(db.queue[0].at, "2026-12-07T11:20:00.000Z"); assert.equal(await p.getByRole("heading", { name: "Zapni oznámení" }).count(), 0); ok("jedno klepnutí zapne oznámení a pošle rozvrh");
  const n = db.queue.length; await p.locator(".rows .tick").nth(1).click(); await wait(p, () => db.queue.length < n); assert.ok(!db.queue.some(x => x.id === "2026-12-07:m2")); ok("splněná mise svoje připomínky zruší");
  db.down = true; await p.locator(".rows .tick").nth(2).click(); await p.clock.runFor(3000); await p.waitForTimeout(200); s = await st(p); assert.match(s.cloud.err, /neuložila/); db.down = false; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await wait(p, () => db.days["2026-12-07"].done && db.days["2026-12-07"].done.obed); ok("výpadek nic neztratí, dožene se to");
  await B(p, "Nastavení").click(); assert.match(await p.locator(".me").innerText(), /v tvé databázi, naposled v 10:/); await p.getByRole("radio", { name: "Málo" }).click(); await wait(p, () => db.core.cfg.push === 1); assert.ok(db.queue.length < n - 15, String(db.queue.length)); ok("míň oznámení na jedno klepnutí");
  const bk = await p.evaluate(() => { let t = ""; navigator.clipboard.writeText = async x => { t = x; }; navigator.canShare = undefined; return new Promise(r => { [...document.querySelectorAll("button")].find(b => b.textContent === "Zálohovat").click(); setTimeout(() => r(t), 50); document.dispatchEvent(new Event("x")); }); }).catch(() => ""); await p.clock.runFor(200); s = await st(p); assert.ok(!bk.includes(s.cloud.key)); ok("klíč není v záloze");

  /* smazaná ikona: nový telefon dostane nový kód a data si stáhne */
  db.used = false; await p.evaluate(() => localStorage.removeItem("gc1")); await p.reload(); await p.waitForSelector(".hello"); await p.clock.runFor(300); await B(p, "Mám kód od Clauda").click(); await put({ cloud: { url: "http://127.0.0.1:8232", pair: "DOBRY", pull: true } }); for (let i = 0; i < 30; i++) { await p.clock.runFor(300); await p.waitForTimeout(40); s = await st(p); if (s && s.cfg.why === CODE.cfg.why) break; } assert.equal(s.cfg.why, CODE.cfg.why); assert.ok(s.days["2026-12-07"].missions[0].done); ok("po smazání ikony se data vrátí z databáze");
  db.used = true; await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("gc1")); s.cloud = { url: s.cloud.url, pair: "STARY" }; localStorage.setItem("gc1", JSON.stringify(s)); }); await p.reload(); for (let i = 0; i < 20; i++) { await p.clock.runFor(300); await p.waitForTimeout(30); } assert.match(await p.locator(".ask2").innerText(), /kód už neplatí/); ok("prošlý kód řekne, co dělat");
  assert.deepEqual(errs, []); await b.close();
} finally { srv.close(); }
console.log("Hotovo");
