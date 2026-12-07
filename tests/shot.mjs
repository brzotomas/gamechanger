/* Pomocník na snímky: node tests/shot.mjs <složka> . Spustí appku v rozměru iPhonu s umělým časem. */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export const pw = require(process.env.PW || "playwright-core");
export const EXE = process.env.CHROME;
export const URL0 = process.env.URL0 || "http://127.0.0.1:8227/";

/* Vymyšlený uživatel. Skutečné údaje do repa nepatří. */
export const CODE = {
  cfg: { why: "Chci to jednou dotáhnout.", start: "2026-12-07", goal: { name: "Závod", len: 100, date: "2027-04-18" }, walk: { name: "Maraton po kouskách", km: 42.2, from: "2026-12-07", to: "2026-12-24" }, pains: ["Záda", "Kolena"], weight: 72, tone: 2 },
  days: {
    "2026-12-07": { missions: [{ t: "Najít papíry k daním a odeslat je" }, { t: "Zavolat do banky" }, { t: "Objednat zubaře" }], note: "Vstaň, slíbil jsi to." },
    "2026-12-08": { missions: [{ t: "Odeslat přihlášku" }, { t: "Vyklidit sklep" }, { t: "Uvařit jídlo na dva dny" }] }
  },
  bag: [{ t: "Objednat auto do servisu", due: "2026-12-14" }, { t: "Napsat babičce" }]
};
export async function open(o = {}) {
  const b = o.browser || await pw.chromium.launch({ executablePath: EXE, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const c = await b.newContext({ viewport: { width: 393, height: 852, ...(o.viewport || {}) }, deviceScaleFactor: o.dpr || 2, isMobile: true, hasTouch: true, locale: "cs-CZ", timezoneId: "Europe/Prague", colorScheme: o.scheme || "light", serviceWorkers: o.sw ? "allow" : "block", permissions: ["microphone", "clipboard-read", "clipboard-write"], reducedMotion: o.reduced ? "reduce" : "no-preference" });
  const p = await c.newPage(), errs = [];
  p.on("pageerror", e => errs.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error") errs.push("console " + m.text()); });
  if (o.time) await p.clock.install({ time: new Date(o.time) });
  await p.goto(o.url || URL0); await p.waitForSelector("#app > *");
  return { b, c, p, errs };
}
export async function setup(p, code = CODE) {
  await p.getByRole("button", { name: "Mám kód od Clauda" }).click();
  await p.locator(".code textarea").fill(JSON.stringify(code));
  await p.waitForSelector(".over", { state: "detached" });
}
