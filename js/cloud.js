/* Spojení se serverem: oznámení a společná data pro telefon i počítač. Bez spárování appka běží dál jen v telefonu.
   Párovací kód je na jedno použití. Trvalý klíč si zařízení vymyslí samo a nikam ho neukazuje. */
import { state, update, save, normal, replace, wipe, onSave, applyCode } from "./store.js";
import { split, put, canon, mergePart } from "./parts.js";
import { grade } from "./logic.js";
import { queue } from "./schedule.js";
import { today } from "./time.js";

/* Adresa serveru není tajná, bez klíče zařízení nic nevydá. */
export const SERVER = "https://yxofjhyztqwtbdttdauj.supabase.co/functions/v1/gc";
const api = async (path, body, o = {}) => {
  /* text/plain schválně: prohlížeč pak neposílá dotaz navíc a data odejdou i při zavírání appky */
  const c = state.cloud, r = await fetch(c.url + "/" + path, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k: c.key, ...body }), ...o });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || "server neodpovídá"), { status: r.status }); return j;
};
/* Změna ve spojení. Překreslí jen tehdy, když je na ní něco vidět. */
const set = (p, quiet) => { if (quiet) { state.cloud = { ...state.cloud, ...p }; save(); } else update(s => { s.cloud = { ...s.cloud, ...p }; }, true); };
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export const isPhone = () => /iPhone|iPod|Android.+Mobile/.test(navigator.userAgent);
export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const pushOn = () => !!(state.cloud && state.cloud.key && state.cloud.on && canPush() && Notification.permission === "granted");
const linked = () => !!(state.cloud && state.cloud.key);

/* ---------- párování ---------- */
let pairing;
export function pair() {
  const c = state.cloud; if (!c || !c.url || !c.pair || c.key) return Promise.resolve(!!(c && c.key));
  return pairing = pairing || (async () => {
    const k = rnd();
    try { const r = await api("pair", { pair: c.pair, k, kind: isPhone() ? "telefon" : "počítač" }); forget(); set({ key: k, pair: undefined, pull: undefined, vapid: r.vapid, err: undefined, rev: 0, join: c.pull && r.has ? true : undefined }); await sync(); return true; }
    catch (e) { set({ err: e.status === 403 ? "Párovací kód už neplatí. Řekni si o nový." : "Server teď neodpovídá. Zkusím to znovu." }); return false; }
    finally { pairing = null; }
  })();
}
/* Druhé zařízení: kód ukáže telefon, data přijdou ze serveru. */
export const invite = async () => (await api("invite")).code;
export async function join(code) {
  state.cloud = { url: SERVER, pair: code.trim(), pull: true, second: true };
  if (!(await pair()) || state.cloud.join || !state.cfg.setup) { const e = (state.cloud || {}).err; state.cloud = null; throw new Error(/neplatí/.test(e || "") ? "Kód neplatí. V telefonu si nech ukázat nový." : e || "Data se nestáhla. Zkus to znovu."); }
}
export async function leave() { try { await api("leave", { ep: state.cloud.ep }); } catch (e) {} forget(); wipe(); }
export const devices = async () => (await api("devices")).list;

/* ---------- oznámení: volat rovnou z klepnutí ---------- */
export async function turnOn() {
  if (!canPush()) throw new Error("Oznámení jdou jen z ikony na ploše.");
  const p = await Notification.requestPermission(); if (p !== "granted") throw new Error("Oznámení jsou zakázaná. Povol je v Nastavení iPhonu, Oznámení, Gamechanger.");
  if (!(await pair())) throw new Error(state.cloud && state.cloud.err || "Chybí spojení se serverem.");
  const reg = await navigator.serviceWorker.ready, key = un64(state.cloud.vapid); let sub = await reg.pushManager.getSubscription();
  if (sub) { const old = sub.options && sub.options.applicationServerKey; if (old && String(new Uint8Array(old)) !== String(key)) { await sub.unsubscribe(); sub = null; } }
  sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const r = await api("push", { sub: sub.toJSON() }); set({ on: true, ep: sub.endpoint }); sentQ = ""; sync();
  if (!r.ok) throw new Error("Přihlášené to je, ale zkušební oznámení neprošlo: " + (r.log || "bez důvodu"));
}
export async function turnOff() { const ep = state.cloud && state.cloud.ep; set({ on: false }); try { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); await api("off", { ep: (s && s.endpoint) || ep }); if (s) await s.unsubscribe(); } catch (e) {} }
/* iPhone občas přihlášení zahodí. Při otevření se tiše obnoví. */
async function heal() { if (!pushOn()) return; try { const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription(); if (s && state.cloud.ep === s.endpoint) return; s = s || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(state.cloud.vapid) }); await api("push", { sub: s.toJSON(), quiet: true }); set({ ep: s.endpoint }, true); } catch (e) {} }

/* ---------- společná data ---------- */
/* Co server naposled měl: { díl: [číslo změny, obsah] }. Podle toho se pozná, co se tady od té doby změnilo. */
const SK = "gc1s"; let known = {}, sentQ = ""; try { known = JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) {}
const keep = () => { try { localStorage.setItem(SK, JSON.stringify(known)); } catch (e) {} };
function forget() { known = {}; sentQ = ""; try { localStorage.removeItem(SK); } catch (e) {} }
const changed = () => { const p = split(state), out = []; for (const n in p) { const j = canon(p[n]), k = known[n]; if (!k || k[1] !== j) out.push({ n, base: k ? k[0] : 0, data: p[n], j }); } return out; };
const request = () => {
  const c = state.cloud; if (c.join) return { send: [], body: { since: 0, parts: [], join: true } };
  const got = c.got && c.got.length ? c.got : undefined, send = changed(), q = pushOn() || c.rem ? queue(state) : null, qs = q ? canon(q) : "";
  return { send, qs, body: { since: c.rev || 0, parts: send.map(({ j, ...p }) => p), got, queue: q && qs !== sentQ ? q : undefined } };
};
/* Přijme cizí změny a sloučí je s tím, co se mezitím změnilo tady. */
function take(parts) {
  const s = { ...state, days: { ...state.days } }, mine = split(state);
  for (const { n, rev, data } of parts) { const k = known[n]; put(s, n, state.cloud.join || mine[n] === undefined || (k && canon(mine[n]) === k[1]) ? data : mergePart(n, k ? JSON.parse(k[1]) : undefined, mine[n], data)); known[n] = [rev, canon(data)]; }
  const t = normal(s), d = t.days[today()]; t.run = state.run; t.focus = state.focus; t.cloud = state.cloud; if (d && d.closedAt) d.res = grade(t, today()); replace(t);
}
let timer, busy = false, again = false, dirty = false;
export async function sync() {
  if (!linked() || (!state.cfg.setup && !state.cloud.join)) return; clearTimeout(timer);
  if (busy) { again = true; return; } busy = true; dirty = false;
  try {
    for (let i = 0; i < 6; i++) {
      const { send, qs, body } = request(), r = await api("merge", body); if (!linked()) return;
      if (state.cloud.join && !r.parts.length) throw new Error("prázdno");
      for (const p of send) if (r.took.includes(p.n)) known[p.n] = [r.rev, p.j];
      if (r.q) sentQ = qs; if (r.parts.length) take(r.parts); if (r.parts.length || r.took.length) keep();
      set({ rev: r.rev, rem: r.push, at: Date.now(), join: undefined, all: undefined, err: undefined }, !state.cloud.err && state.cloud.at);
      /* Úpravy od Clauda: použije je první zařízení, které se ozve, a potvrdí je. */
      if (r.inbox && r.inbox.length) { for (const m of r.inbox) try { applyCode(m.code, true); } catch (e) {} set({ got: r.inbox.map(m => m.id) }); continue; }
      if (body.got) set({ got: undefined }, true);
      if (!r.parts.length && r.took.length === send.length && (!body.queue || r.q) && !(r.push && !body.queue && !sentQ)) break;
    }
  } catch (e) {
    if (e.status === 401) { if (state.cloud && state.cloud.second) { forget(); wipe(); location.reload(); return; } set({ err: "Telefon už není spárovaný. Řekni Claudovi o nový kód." }); }
    else if (state.cloud) set({ err: e.message === "prázdno" ? "V telefonu ještě nic není. Otevři tam appku a zkus to znovu." : "Naposled se data neuložila. Zkusím to znovu." });
  } finally { busy = false; if (again) { again = false; later(); } }
}
const later = () => { dirty = true; clearTimeout(timer); timer = setTimeout(sync, 1500); };
/* Při zavření appky pošle poslední změny, než iPhone stránku uspí. Odpověď si vyzvedne příště. */
const flush = () => { if (!linked() || !dirty || state.cloud.join) return; clearTimeout(timer); dirty = false; const b = JSON.stringify({ k: state.cloud.key, ...request().body }); try { fetch(state.cloud.url + "/merge", { method: "POST", headers: { "Content-Type": "text/plain" }, body: b, keepalive: b.length < 60000 }).catch(() => {}); } catch (e) {} };
export const wipeCloud = async () => { if (linked()) try { await api("wipe"); } catch (e) {} forget(); };

export function startCloud() {
  onSave(later);
  const open = () => { if (!state.cloud) return; pair().then(ok => { if (ok) { sync(); heal(); } }); };
  open(); document.addEventListener("visibilitychange", () => document.hidden ? flush() : open()); addEventListener("online", open); addEventListener("pagehide", flush);
  setInterval(() => { if (!document.hidden && linked() && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) sync(); }, 30000);
}
