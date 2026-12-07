/* Celý život v appce: node tests/e2e.mjs (server: python3 -m http.server 8227 --bind 127.0.0.1) */
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { open, setup, CODE } from "./shot.mjs";

const ok = t => console.log("ok  " + t), root = new URL("..", import.meta.url).pathname;
const st = p => p.evaluate(() => JSON.parse(localStorage.getItem("gc1")));
/* Klepnutí člověka: mezi dvěma uběhne aspoň půl vteřiny. */
const B = (p, n) => { const l = p.getByRole("button", { name: n, exact: true }), c = l.click.bind(l); l.click = async o => { await p.clock.runFor(600).catch(() => {}); return c(o); }; return l; };
const foot = p => { const l = p.locator(".over .btn").first(), c = l.click.bind(l); l.click = async o => { await p.clock.runFor(600).catch(() => {}); return c(o); }; return l; };
const to = async (p, t) => { await p.clock.setSystemTime(new Date(t)); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.clock.runFor(700); };
const boot = async p => { await p.reload(); await p.waitForSelector("#app > *"); await p.clock.runFor(300); };

{ /* ---------- den 1 až 5 ---------- */
  const { b, p, errs } = await open({ time: "2026-12-07T08:34:00+01:00" });
  await p.getByRole("button", { name: "Mám kód od Clauda" }).click(); await p.locator(".code textarea").fill('{"cfg": nesmysl a hodně dlouhý text'); assert.match(await p.locator(".err").innerText(), /Kód není celý/); await p.locator(".code textarea").fill("");
  await p.evaluate(c => navigator.clipboard.writeText("```json\n" + JSON.stringify(c) + "\n```"), CODE); await B(p, "Vložit kód ze schránky").click(); await p.waitForSelector(".over", { state: "detached" });
  assert.equal((await st(p)).cfg.goal.len, 100); ok("kód ze schránky nastaví celou appku");

  await B(p, "Jdu na to").click(); await p.clock.runFor(20000); await B(p, "Hotovo").click(); await p.clock.runFor(400);
  await boot(p); assert.equal(await p.locator(".run h1").innerText(), "Voda"); ok("po zabití appky ráno pokračuje tam, kde skončilo");
  await p.locator(".rtop .ib").click(); assert.match(await p.locator(".now p").innerText(), /^1 z 5/); await B(p, "Pokračovat").click(); await B(p, "Hotovo").click();
  await p.clock.runFor(21 * 60000); assert.equal(await p.locator(".rtime").innerText(), "Čas"); await B(p, "Hotovo").click(); await B(p, "Zapsat").click(); assert.equal((await st(p)).days["2026-12-07"].km, 1.5); ok("procházka zapíše kilometry");
  await B(p, "Hotovo").click(); await p.clock.runFor(1000); await p.clock.runFor(90000); assert.equal(await p.locator(".run h1").innerText(), "Pánev"); ok("cviky se posouvají samy");
  await B(p, "Pauza").click(); const t1 = await p.locator(".rtime").innerText(); await p.clock.runFor(30000); assert.equal(await p.locator(".rtime").innerText(), t1); await B(p, "Pokračovat").last().click(); ok("pauza drží čas");
  await B(p, "Bolí to").click(); await p.clock.runFor(800); await B(p, "Stačí").click(); await p.clock.runFor(400); let s = await st(p); assert.deepEqual(s.days["2026-12-07"].hurt, ["Pánev"]); assert.equal(Object.keys(s.days["2026-12-07"].steps).length, 5); assert.equal(s.days["2026-12-07"].train.length, 1); ok("bolavý cvik se zapíše a ráno se i tak počítá");
  await B(p, "Jdu na první misi").click(); await p.clock.runFor(400); assert.ok((await st(p)).days["2026-12-07"].sleep > 0); await p.locator(".o-focus .btn").click(); await p.clock.runFor(400);
  assert.match(await p.locator(".lockrow").innerText(), /odemčeno/); ok("ráno a první mise odemknou odměnu");

  await p.locator(".energy .st").click({ position: { x: 90, y: 20 } }); await p.clock.runFor(300); assert.ok(await B(p, "Nakopnout, 10 minut").isVisible()); await B(p, "Nakopnout, 10 minut").click(); await B(p, "Hotovo").click(); await B(p, "Hotovo").click(); await B(p, "Zapsat").click(); await B(p, "Hotovo").click(); await p.locator(".run .st").click({ position: { x: 240, y: 20 } }); await B(p, "Zapsat").click(); s = await st(p); assert.equal(s.days["2026-12-07"].checks.length, 2); assert.equal(s.days["2026-12-07"].km, 3); ok("nakopnutí při propadu");

  await to(p, "2026-12-07T20:40:00+01:00"); await B(p, "Uzavřít, 3 minuty").click(); await foot(p).click(); await p.locator(".o-close .st").nth(0).click({ position: { x: 250, y: 20 } }); await foot(p).click(); await B(p, "Dneska nebolí nic").click(); await foot(p).click(); await foot(p).click();
  const v = await p.locator(".o-close .in").evaluateAll(a => a.map(i => i.value)); assert.deepEqual(v, ["Zavolat do banky", "Objednat zubaře", "Odeslat přihlášku"]); await foot(p).click();
  await p.locator(".o-close textarea").fill("Vstaň, máš to rozjeté."); const h1 = await p.locator(".o-close .quote blockquote").innerText(); await B(p, "Vylosovat jinou").click(); assert.notEqual(await p.locator(".o-close .quote blockquote").innerText(), h1); const h2 = await p.locator(".o-close .quote blockquote").innerText(); await p.locator(".o-close .more summary").click(); await p.locator(".rec").click(); await p.waitForTimeout(600); await p.clock.runFor(800); await p.locator(".rec").click(); await p.waitForTimeout(500); await p.clock.runFor(300);
  await foot(p).click(); await p.clock.runFor(1500); s = await st(p); assert.equal(s.days["2026-12-07"].res, "full"); assert.deepEqual(s.bag.map(x => x.t), ["Objednat auto do servisu", "Napsat babičce", "Vyklidit sklep", "Uvařit jídlo na dva dny"]); ok("uzávěrka: plný den a nic se neztratí, zbytek je v zásobníku");
  await p.evaluate(() => { window.__c = null; navigator.clipboard.writeText = async t => { window.__c = t; }; }); await B(p, "Zkopírovat zprávu pro Clauda").click(); assert.match(await p.evaluate(() => window.__c), /plný den, metr 1 cm, rezerva 32/); await B(p, "Dobrou").click(); assert.equal(await p.locator(".mouth b").innerText(), "1"); ok("metr je na 1 cm a zpráva pro Clauda sedí");

  await to(p, "2026-12-08T08:31:00+01:00"); await p.waitForTimeout(300); await p.clock.runFor(300); assert.equal(await p.locator(".now .quote blockquote").innerText(), h2); assert.match(await p.locator(".noted").innerText(), /Vstaň, máš to rozjeté/); await p.evaluate(() => { const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__play = (window.__play || 0) + 1; return o.call(this); }; }); await B(p, "Jdu na to").click(); assert.equal(await p.evaluate(() => window.__play), 1); ok("ráno zahraje večerní vzkaz"); await p.locator(".rtop .ib").click();

  await to(p, "2026-12-10T09:00:00+01:00"); await p.waitForTimeout(900); assert.match(await p.locator(".o-back h1").innerText(), /2 dny ticha/); assert.match(await p.locator(".o-back p").first().innerText(), /zasunul z 1 na 0/); assert.equal(await p.locator(".o-back .bigtape b").innerText(), "0"); ok("po tichu se metr zasune");
  await B(p, "Dohnat včerejšek").click(); await foot(p).click(); await foot(p).click(); await foot(p).click(); if (await p.locator(".o-close .fate").count()) await foot(p).click(); await foot(p).click(); await p.clock.runFor(1500); s = await st(p); assert.equal(s.days["2026-12-09"].res, "zero"); assert.equal(s.ack, "2026-12-09"); await B(p, "Jdu na dnešek").click(); ok("včerejšek jde do poledne dohnat");
  await B(p, "Dneska to nejde").click(); await p.getByRole("button", { name: "Jsem nemocný" }).click(); await B(p, "Dám minimum, 10 minut").click(); for (let i = 0; i < 3; i++) await B(p, "Hotovo").click(); await B(p, "Zapsat").click(); s = await st(p); assert.equal(s.days["2026-12-10"].mode, "mini"); assert.equal(Object.keys(s.days["2026-12-10"].steps).length, 3); ok("minimum na blbý den");

  await p.getByRole("navigation").getByRole("button", { name: "Dnes" }).click(); await B(p, "Nastavení").click(); await B(p, "Zálohovat").click(); await p.waitForTimeout(100); let bk = await p.evaluate(() => window.__c); if (!bk) bk = JSON.stringify({ ...(await st(p)), full: true }); await p.getByRole("button", { name: "Smazat všechna data" }).click(); await p.getByRole("button", { name: /Opravdu smazat/ }).click(); await p.waitForSelector(".hello"); assert.equal(await p.evaluate(() => localStorage.getItem("gc1")), null);
  await p.getByRole("button", { name: "Mám kód od Clauda" }).click(); await p.locator(".code textarea").fill(bk); await p.waitForSelector(".over", { state: "detached" }); s = await st(p); assert.equal(s.days["2026-12-07"].res, "full"); assert.equal(s.cfg.walk.km, 42.2); ok("záloha vrátí všechno");
  assert.deepEqual(errs, []); await b.close();
}
{ /* ---------- ruční nastavení, režim, sestava, neděle ---------- */
  const { b, p, errs } = await open({ time: "2026-12-12T10:00:00+01:00" });
  await B(p, "Nastavit ručně").click(); await p.locator(".hello textarea").fill("Chci být fit"); await B(p, "Dál").click(); await p.getByLabel("Kolik držených dní").fill("60"); await B(p, "Dál").click(); await p.getByRole("radio", { name: "Natvrdo" }).click(); await B(p, "Začít dnes").click(); let s = await st(p); assert.equal(s.cfg.why, "Chci být fit"); assert.equal(s.cfg.goal.len, 60); assert.equal(s.cfg.start, "2026-12-12"); ok("ruční nastavení");
  await p.getByRole("navigation").getByRole("button", { name: "Režim" }).click(); await B(p, "Přidat krok").click(); await p.getByLabel("Název").fill("Studená sprcha"); await B(p, "Uložit").click(); await p.clock.runFor(300); await p.getByRole("button", { name: /^Studená sprcha/ }).click(); await B(p, "Posunout dřív").click(); await p.locator(".sheet").getByRole("button", { name: "Zavřít" }).click(); s = await st(p); assert.equal(s.reg.morning.at(-2).name, "Studená sprcha"); ok("přidání a přesun ranního kroku");
  await B(p, "Přidat blok").click(); await p.getByLabel("Název").fill("Čtení"); await p.locator(".days button").nth(0).click(); await B(p, "Uložit").click(); s = await st(p); assert.deepEqual(s.reg.blocks.at(-1).days, [1, 2, 3, 4, 5, 6]); ok("nový blok jen na některé dny");
  await p.getByRole("button", { name: /^22:30 Obrazovky/ }).click(); await B(p, "Smazat blok").click(); assert.ok(!(await st(p)).reg.blocks.some(x => x.id === "obraz")); ok("smazání bloku");
  await p.getByRole("navigation").getByRole("button", { name: "Dnes" }).click(); await B(p, "Vybrat misi").click(); await p.getByLabel("Co to je?").fill("Zavolat doktorovi"); await B(p, "Dát do dneška").click(); assert.equal((await st(p)).days["2026-12-12"].missions[0].t, "Zavolat doktorovi"); ok("mise z ničeho");
  await to(p, "2026-12-12T21:00:00+01:00"); await B(p, "Uzavřít, 3 minuty").click(); for (let i = 0; i < 5; i++) await foot(p).click(); await p.clock.runFor(900); assert.equal((await st(p)).days["2026-12-12"].res, "zero"); assert.match(await p.locator(".o-close h1").innerText(), /Metr dnes stojí/); await B(p, "Dobrou").click(); ok("prázdný den se netrestá, ale ani nepočítá");
  await to(p, "2026-12-13T20:45:00+01:00"); await B(p, "Uzavřít, 3 minuty").click(); const seen = []; for (let i = 0; i < 7 && !(await p.locator(".o-close .end").count()); i++) { seen.push(await p.locator(".o-close h1").innerText()); await foot(p).click(); await p.clock.runFor(900); } assert.ok(seen.includes("Týden za tebou")); ok("neděle má týdenní účet");
  await p.evaluate(() => scrollTo(0, 0)); assert.deepEqual(errs, []); await b.close();
}
{ /* ---------- žádné přetékání do stran ---------- */
  for (const [w, h] of [[320, 568], [375, 667], [430, 932]]) {
    const { b, p, errs } = await open({ time: "2026-12-07T12:40:00+01:00", viewport: { width: w, height: h } }); await setup(p);
    for (const t of ["Dnes", "Režim", "Tělo", "Jídlo", "Pokrok"]) { await p.getByRole("navigation").getByRole("button", { name: t }).click(); await p.clock.runFor(300); const o = await p.evaluate(() => [...document.querySelectorAll("main *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest("svg,.rs"); }).map(e => e.className || e.tagName).slice(0, 4)); assert.deepEqual(o, [], t + " " + w); }
    assert.deepEqual(errs, []); await b.close();
  } ok("nic nepřetéká na 320, 375 ani 430 bodech");
}
{ /* ---------- bez signálu a nová verze ---------- */
  const dir = mkdtempSync(join(tmpdir(), "gc-")); cpSync(root, dir, { recursive: true, filter: f => !/\.git(\/|$)/.test(f) }); execFileSync("node", ["tools/stamp.mjs"], { cwd: dir, env: { ...process.env, NODE_OPTIONS: "" } });
  const srv = spawn("python3", ["-m", "http.server", "8231", "--bind", "127.0.0.1", "--directory", dir], { stdio: "ignore" }); await new Promise(r => setTimeout(r, 900));
  try {
    const { b, c, p, errs } = await open({ sw: true, url: "http://127.0.0.1:8231/" }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800); await c.setOffline(true); await p.reload(); await p.waitForSelector(".hello"); ok("otevře se i bez signálu");
    await c.setOffline(false); await setup(p); const v1 = await p.evaluate(() => import("/js/version.js").then(m => m.VERSION)); writeFileSync(join(dir, "css/app.css"), readFileSync(join(dir, "css/app.css"), "utf8") + "\n/* změna */"); execFileSync("node", ["tools/stamp.mjs"], { cwd: dir, env: { ...process.env, NODE_OPTIONS: "" } });
    await p.reload(); let v2 = v1; for (let i = 0; i < 20 && v2 === v1; i++) { await p.waitForTimeout(600); v2 = await p.evaluate(() => import("/js/version.js").then(m => m.VERSION)).catch(() => v1); } assert.notEqual(v1, v2); await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => performance.getEntriesByType("navigation")[0].type), "reload"); assert.equal((await st(p)).cfg.goal.len, 100); ok("nová verze naskočí sama a data zůstanou");
    assert.deepEqual(errs.filter(e => !/ERR_INTERNET|Failed to load/.test(e)), []); await b.close();
  } finally { srv.kill(); }
}
console.log("Hotovo");
