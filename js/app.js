/* Gamechanger: kořen appky. */
import { html, render, useEffect, useErrorBoundary } from "../vendor/preact-htm.js";
import { state, useStore, refresh, save, tidy, broken, failHandler, backupText } from "./store.js";
import { unseen, silentRun } from "./logic.js";
import { today, add } from "./time.js";
import { ui, go, over, sheet, toast, Icon, copy } from "./ui.js";
import { sweep } from "./blobs.js";
import { startCloud } from "./cloud.js";
import { Today, TapeSheet, KmSheet, MoveSheet, WeightSheet, MissionSheet, MissionEdit, BlockSheet } from "./views/today.js";
import { Regime, StepSheet, BlockEdit, PartnerSheet } from "./views/regime.js";
import { Body, WorkoutSheet, WalkSheet } from "./views/body.js";
import { Food, EatSheet, HomeSheet, MealSheet, PriceSheet } from "./views/food.js";
import { Progress, DaySheet, MarkSheet } from "./views/progress.js";
import { Run, Focus, Deal, voice } from "./views/run.js";
import { Close, Return, Cant } from "./views/close.js";
import { Me, Hello, Install, installed, isIOS } from "./views/me.js";
import { Guide } from "./views/guide.js";
import { AttrSheet, GoalSheet } from "./views/hero.js";

const TABS = [["dnes", "Dnes", Today], ["rezim", "Režim", Regime], ["telo", "Tělo", Body], ["jidlo", "Jídlo", Food], ["pokrok", "Pokrok", Progress]];
const OVER = { run: Run, focus: Focus, deal: Deal, close: Close, back: Return, cant: Cant, me: Me, hello: Hello, install: Install, guide: Guide };
const SHEET = { tape: TapeSheet, km: KmSheet, pohyb: MoveSheet, vaha: WeightSheet,mission: MissionSheet, medit: MissionEdit, block: BlockSheet, step: StepSheet, blockedit: BlockEdit, partner: PartnerSheet, workout: WorkoutSheet, walk: WalkSheet, eat: EatSheet, home: HomeSheet, meal: MealSheet, price: PriceSheet, day: DaySheet, mark: MarkSheet, attr: AttrSheet, goal: GoalSheet };

function App() {
  useStore();
  const [err] = useErrorBoundary(e => console.error(e)), o = ui.over, sh = ui.sheet, View = TABS.find(t => t[0] === ui.tab)[2], O = o && OVER[o.name], S = sh && SHEET[sh.name], busy = !!(O || S);
  useEffect(() => { document.documentElement.classList.toggle("lock", busy); }, [busy]);
  if (err) return html`<section class="wiz"><div class="wbody"><h1>Něco se rozbilo</h1><p>Data jsou v pořádku. Zkopíruj zálohu a pošli Claudovi tenhle text:</p><p class="err">${String(err.message || err)}</p></div><div class="wfoot"><button type="button" class="btn main" onClick=${() => location.reload()}>Otevřít znovu</button><button type="button" class="btn soft" onClick=${() => copy(backupText(), "Záloha je ve schránce")}>Zkopírovat zálohu</button></div></section>`;
  return html`<div id="base" inert=${busy}><main key=${ui.tab}><${View} /></main>
      <nav aria-label="Hlavní">${TABS.map(([k, t]) => html`<button type="button" aria-current=${ui.tab === k ? "page" : undefined} onClick=${() => go(k)}><${Icon} n=${k} /><span>${t}</span></button>`)}</nav></div>
    ${O && html`<div class=${"over o-" + o.name} key=${o.name + (o.date || "")}><${O} ...${o} /></div>`}
    ${S && html`<${S} key=${sh.name + (sh.id || sh.d || "")} ...${sh} close=${() => sheet(null)} />`}
    ${ui.toast && html`<div class="toast" role="status" key=${ui.toast.k}>${ui.toast.t}</div>`}`;
}

/* Den podle světla (výzkum 5): přes den světlo, od 19:00 teplé tlumené barvy, po 22:00 tmavě červená. Bez ohledu na režim telefonu. */
const shade = () => { const h = new Date().getHours(), noc = h >= 22 || h < 5, vecer = !noc && h >= 19, r = document.documentElement.classList; r.toggle("dark", noc || vecer); r.toggle("vecer", vecer); r.toggle("noc", noc); };
setInterval(shade, 60000);

/* Co se má ukázat po otevření: návod, první nastavení, návrat po tichu, nebo rozjetý běh. */
function wake() {
  shade(); tidy(); const td = today(), s = state;
  if (!s.cfg.setup) { if (!ui.over) over(isIOS() && !installed() && !sessionStorage.getItem("gc-web") ? "install" : "hello", { skip: () => { sessionStorage.setItem("gc-web", "1"); over("hello"); } }); return; }
  if (ui.over) { refresh(); return; }
  if (unseen(s, td).length) { if (silentRun(s, td)) return over("back"); s.ack = add(td, -1); save(); }
  if (s.run && s.run.day === td && s.run.i < s.run.items.length && Date.now() - s.run.at < 54e5) return over("run");
  if (s.focus && s.focus.day === td && Date.now() - s.focus.at < s.focus.sec * 1000 + 6e5) return over("focus");
  refresh();
}
failHandler(() => toast("Telefon data neuložil. Uvolni místo.", 6000));
wake();
render(html`<${App} />`, document.getElementById("app"));
sweep(); startCloud();
/* Klepnutí na oznámení otevře rovnou to, o čem bylo. */
const jump = g => { if (!state.cfg.setup) return; if (g === "close" && !(state.days[today()] || {}).closedAt && (!ui.over || ui.over.name !== "close")) over("close"); else if (g && !ui.over) go("dnes"); };
if (location.hash.length > 1) { const g = location.hash.slice(1); history.replaceState(null, "", location.pathname); setTimeout(() => jump(g), 60); }
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", e => e.data && e.data.go != null && jump(e.data.go));
if (broken) setTimeout(() => toast("Stará data nešla načíst. Vlož zálohu v nastavení.", 8000), 400);
let seen = today();
document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (today() !== seen) { seen = today(); if (ui.over && ui.over.name !== "hello") ui.over = null; ui.tab = "dnes"; } wake(); });
setInterval(() => { shade(); if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) { if (today() !== seen) { seen = today(); wake(); } else refresh(); } }, 30000);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* Nová verze se stáhne na pozadí a naskočí sama, když zrovna nic neděláš. */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  const had = !!navigator.serviceWorker.controller, t0 = Date.now(); let done = false;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => r && document.addEventListener("visibilitychange", () => !document.hidden && r.update().catch(() => {}))).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!had || done) return; done = true; if (Date.now() - t0 < 8000 && (!ui.over || ui.over.name === "back") && !ui.sheet) location.reload(); else { const f = () => { if (document.hidden && voice.paused && !ui.sheet && (!ui.over || ["run", "back"].includes(ui.over.name))) location.reload(); }; document.addEventListener("visibilitychange", f); } });
}
