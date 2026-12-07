/* Spojení se serverem: oznámení a záloha. Bez spárování appka běží dál jen v telefonu.
   Párovací kód je na jedno použití. Trvalý klíč si telefon vymyslí sám a nikam ho neukazuje. */
import { state, update, refresh, normal, replace, onSave } from "./store.js";
import { queue } from "./schedule.js";
import { today, add } from "./time.js";

const api = async (path, body, o = {}) => {
  /* text/plain schválně: prohlížeč pak neposílá dotaz navíc a data odejdou i při zavírání appky */
  const c = state.cloud, r = await fetch(c.url + "/" + path, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k: c.key, ...body }), ...o });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || "server neodpovídá"), { status: r.status }); return j;
};
const set = p => { update(s => { s.cloud = { ...s.cloud, ...p }; }, true); };
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const pushOn = () => !!(state.cloud && state.cloud.key && state.cloud.on && canPush() && Notification.permission === "granted");

/* ---------- párování ---------- */
let pairing;
export function pair() {
  const c = state.cloud; if (!c || !c.url || !c.pair || c.key) return Promise.resolve(!!(c && c.key));
  return pairing = pairing || (async () => {
    const k = rnd();
    try { const r = await api("pair", { pair: c.pair, k }); set({ key: k, pair: undefined, pull: undefined, vapid: r.vapid, err: undefined, all: true }); if (c.pull && r.has) await restore(); sync(true); return true; }
    catch (e) { set({ err: e.status === 403 ? "Párovací kód už neplatí. Řekni Claudovi o nový." : "Server teď neodpovídá. Zkusím to znovu." }); return false; }
    finally { pairing = null; }
  })();
}
/* ---------- oznámení: volat rovnou z klepnutí ---------- */
export async function turnOn() {
  if (!canPush()) throw new Error("Oznámení jdou jen z ikony na ploše.");
  const p = await Notification.requestPermission(); if (p !== "granted") throw new Error("Oznámení jsou zakázaná. Povol je v Nastavení iPhonu, Oznámení, Gamechanger.");
  if (!(await pair())) throw new Error(state.cloud && state.cloud.err || "Chybí spojení se serverem.");
  const reg = await navigator.serviceWorker.ready, key = un64(state.cloud.vapid); let sub = await reg.pushManager.getSubscription();
  if (sub) { const old = sub.options && sub.options.applicationServerKey; if (old && String(new Uint8Array(old)) !== String(key)) { await sub.unsubscribe(); sub = null; } }
  sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const r = await api("push", { sub: sub.toJSON() }); set({ on: true }); sync();
  if (!r.ok) throw new Error("Přihlášené to je, ale zkušební oznámení neprošlo: " + (r.log || "bez důvodu"));
}
export async function turnOff() { set({ on: false }); try { await api("off"); const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} }
/* iPhone občas přihlášení zahodí. Při otevření se tiše obnoví. */
async function heal() { if (!pushOn()) return; try { const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription(); if (s && state.cloud.ep === s.endpoint) return; s = s || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(state.cloud.vapid) }); await api("push", { sub: s.toJSON(), quiet: true }); set({ ep: s.endpoint }); } catch (e) {} }

/* ---------- záloha a rozvrh ---------- */
let timer, busy = false, again = false, dirty = false;
const payload = all => { const { days, run, focus, cloud, full, ...core } = state, lo = add(today(), -2), ds = {}; core.cfg = { ...core.cfg, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }; for (const d in days) if (all || d >= lo) ds[d] = days[d]; return { core, days: ds, queue: pushOn() ? queue(state) : [] }; };
export async function sync(now) {
  const c = state.cloud; if (!c || !c.key || !state.cfg.setup) return; clearTimeout(timer); dirty = false;
  if (busy) { again = true; return; } busy = true;
  try { await api("sync", payload(c.all)); if (state.cloud) { state.cloud = { ...state.cloud, at: Date.now(), all: undefined, err: undefined }; set({}); } }
  catch (e) { if (e.status === 401) set({ err: "Telefon už není spárovaný. Řekni Claudovi o nový kód." }); else if (state.cloud) set({ err: "Naposled se záloha neuložila. Zkusím to znovu." }); }
  finally { busy = false; if (again) { again = false; later(); } }
  if (now) refresh();
}
const later = () => { dirty = true; clearTimeout(timer); timer = setTimeout(sync, 2000); };
/* Při zavření appky pošle poslední změny, než iPhone stránku uspí. */
const flush = () => { const c = state.cloud; if (!c || !c.key || !dirty) return; clearTimeout(timer); dirty = false; const p = payload(false), b = JSON.stringify({ k: c.key, ...p }); try { fetch(c.url + "/sync", { method: "POST", headers: { "Content-Type": "text/plain" }, body: b, keepalive: b.length < 60000 }).catch(() => {}); } catch (e) {} };
export async function restore() { const r = await api("pull"); if (!r.core) throw new Error("V záloze nic není."); replace(normal({ ...r.core, days: r.days, cloud: state.cloud })); }
export const wipeCloud = async () => { if (state.cloud && state.cloud.key) try { await api("wipe"); } catch (e) {} };

export function startCloud() {
  onSave(later);
  const open = () => { if (!state.cloud) return; pair().then(ok => { if (ok) { sync(); heal(); } }); };
  open(); document.addEventListener("visibilitychange", () => document.hidden ? flush() : open()); addEventListener("online", open);
}
