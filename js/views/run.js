/* Vedené běhy přes celou obrazovku: ráno, trénink, nakopnutí, soustředění a dohoda na dvě minuty. */
import { html, useState, useEffect, useRef } from "../../vendor/preact-htm.js";
import { state, useStore, update, D, toggleMission } from "../store.js";
import { steps, day, morning, rough } from "../logic.js";
import { today, hm, pad, mins, add } from "../time.js";
import { pl, N, cz, cz0, low, nb } from "../text.js";
import { KICK } from "../data/defaults.js";
import { line } from "../data/lines.js";
import { quote } from "../data/quotes.js";
import { Icon, Btn, Countdown, Ruler, Scale, Seg, over, audioOn, beep, awake, asleep, useTick, cls, toast } from "../ui.js";
import { useBlob } from "../blobs.js";
import { free, reps, len, safe } from "../moves.js";

/* Jeden přehrávač pro celou appku. Zdroj se chystá předem, aby ho iPhone při klepnutí pustil. */
export const voice = new Audio(); voice.preload = "auto";

const expand = (w, step) => w.items.map((e, i) => ({ id: (step || w.id) + ":" + i, name: e.n, hint: e.h || "", sec: e.s || 0, reps: e.r ? reps(e) : 0, u: e.u || "", rest: !!e.rest, auto: !!e.s, step, group: w.id, gname: w.name, last: i === w.items.length - 1 }));
function build(kind, ref) {
  const s = state, td = today();
  if (kind === "rano") return steps(s, td).flatMap(x => { const w = x.kind === "workout" && (s.workouts.find(y => y.id === x.workout && free(s, y)) || s.workouts.find(y => y.id === "rozhybat")); return w ? expand(safe(s, w), x.id) : [{ id: x.id, name: x.name, hint: x.hint, sec: x.min * 60, kind: x.kind, step: x.id, last: true }]; });
  if (kind === "kick") return KICK.map(x => ({ id: x.id, name: x.name, hint: x.hint, sec: x.min * 60, kind: x.kind }));
  const w = s.workouts.find(y => y.id === ref); return w ? expand(safe(s, w)) : [];
}
export function start(kind, ref, opt = {}) {
  if (kind === "trenink" && state.workouts.some(w => w.id === ref && !free(state, w))) return toast("Čeká na OK od doktora");
  audioOn();
  const td = today();
  update(s => {
    const x = D(s, td), r = s.run;
    if (kind === "rano" && opt.mode) x.mode = opt.mode;
    if (!(r && r.day === td && r.kind === kind && r.ref === ref && r.i < r.items.length) || opt.mode) {
      const items = build(kind, ref), got = x.steps || {}; let i = 0;
      if (kind === "rano") while (i < items.length && got[items[i].step]) i++;
      s.run = { kind, ref, day: td, items, i, at: Date.now(), began: Date.now(), got: 0, paused: null, ask: null, deal: !!opt.deal };
    }
    if (kind === "rano" && !x.startedAt) x.startedAt = hm();
  });
  if (kind === "rano" && opt.play !== false && voice.dataset.day === td && voice.dataset.heard !== td) { voice.dataset.heard = td; voice.currentTime = 0; voice.play().catch(() => {}); }
  over("run");
}
/* Posun na další krok. km = zapsaná procházka. */
export function next(ok, o = {}) {
  update(s => {
    const r = s.run; if (!r || r.i >= r.items.length) return;
    const it = r.items[r.i], x = D(s, r.day);
    if (ok && it.kind === "walk" && o.km == null && r.ask !== "km") { r.ask = "km"; r.paused = null; return; }
    if (o.km) x.km = Math.round(((x.km || 0) + o.km) * 10) / 10;
    if (ok && !it.rest && it.group) r.got++;
    let to = r.i + 1, leave = it.last;
    if (o.enough) { while (to < r.items.length && r.items[to].group === it.group) to++; leave = true; }
    if (it.step && leave && (it.group ? r.got > 0 : ok)) { x.steps = { ...x.steps, [it.step]: hm() }; }
    if (it.group && leave) { if (r.got) x.train = [...(x.train || []), { id: it.group, n: it.gname, at: hm(), min: Math.max(1, Math.min(2 * len({ items: r.items.filter(q => q.group === it.group).map(q => ({ s: q.sec || 60 })) }), Math.round((Date.now() - (r.gat || r.at)) / 6e4))) }]; r.got = 0; r.gat = null; }
    else if (it.group && !r.gat) r.gat = r.at;
    r.ask = null; r.paused = null; r.i = to; r.at = Date.now(); s.run = { ...r };
  });
}
const left = r => { const it = r.items[r.i]; return !it ? 0 : r.paused != null ? r.paused : it.sec - (Date.now() - r.at) / 1000; };
const clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + pad(s % 60); };
const shut = () => { asleep(); voice.pause(); over(null); };

export function Run() {
  useTick(250); const s = useStore(), r = s.run, rung = useRef(null), [km, setKm] = useState(s.cfg.lastWalk || 1.5);
  useEffect(() => { awake(); const f = () => !document.hidden && awake(); document.addEventListener("visibilitychange", f); return () => { document.removeEventListener("visibilitychange", f); asleep(); }; }, []);
  const it = r && r.items[r.i], t = r ? left(r) : 0;
  useEffect(() => {
    if (!r || !it || !it.sec || r.ask || t > 0 || rung.current === it.id) return;
    rung.current = it.id; if (t > -6 && s.cfg.sound) beep(it.rest ? 1175 : 880, it.auto ? 2 : 3);
    if (it.auto) next(true);
  });
  if (!r) return null;
  if (!it) return html`<${Done} r=${r} />`;
  const td = r.day, x = day(s, td), segs = [...new Set(r.items.map(i => i.group && r.kind !== "rano" ? i.id : i.step || i.id))], cur = segs.indexOf(it.group && r.kind !== "rano" ? it.id : it.step || it.id);
  const inG = it.group ? r.items.filter(i => i.group === it.group && !i.rest) : null, deal = r.deal && r.i >= 1;
  if (deal) return html`<section class="run" aria-live="polite"><div class="rbody"><h1>Dohodu máš splněnou</h1><p>Teď si vyber. Jdeš dál, nebo dneska stačí minimum?</p></div>
    <div class="rfoot"><${Btn} kind="dark" onClick=${() => update(q => { q.run = { ...q.run, deal: false, at: Date.now() }; })}>Jdu dál<//>${x.mode !== "mini" && html`<${Btn} kind="line" onClick=${() => start("rano", undefined, { mode: "mini", play: false })}>Dneska jen minimum<//>`}</div></section>`;
  if (r.ask === "km") return html`<section class="run"><div class="rbody"><h1>Kolik to bylo?</h1><p>Odhad stačí. Dvacet minut chůze je asi 1,5${N}km.</p><${Ruler} min=${0} max=${20} step=${0.1} value=${km} unit="km" label="Kilometry" show=${v => cz(v)} onChange=${setKm} /></div>
    <div class="rfoot"><${Btn} kind="dark" onClick=${() => { update(q => { q.cfg.lastWalk = km || 1.5; }); next(true, { km }); }}>Zapsat<//></div></section>`;
  /* Dvojité klepnutí nesmí odškrtnout i další krok. */
  const note = r.kind === "rano" && r.i === 0, soft = rough(s, td), tap = f => () => { if (Date.now() - r.at > 400) f(); };
  return html`<section class="run" aria-live="off">
    <div class="rtop"><ol>${segs.map((q, i) => html`<li class=${i < cur ? "d" : i === cur ? "n" : ""}></li>`)}</ol><button type="button" class="ib" aria-label="Zavřít" onClick=${shut}><${Icon} n="x" /></button></div>
    <div class=${cls("rmain", it.sec > 0 && "timed")}><div class="rbody">
      <p class="rlead">${note ? quote(s, td, soft).t : it.rest ? "Další: " + (r.items[r.i + 1] || {}).name : inG ? it.gname + ", " + (inG.indexOf(it) + 1) + ". z " + inG.length : cur + 1 + ". z " + segs.length}</p>
      <h1>${it.name}</h1>
      ${it.hint && html`<p>${nb(it.hint)}</p>`}
      ${it.reps ? html`<p class="reps"><b>${it.reps}</b> opakování${it.u ? " " + it.u : ""}</p>` : null}
      ${note && s.cfg.videos.length > 0 && html`<a class="rv" href=${s.cfg.videos[Math.abs(new Date(td).getDate()) % s.cfg.videos.length]} target="_blank" rel="noopener"><${Icon} n="play" s="20" />Pustit video</a>`}
      ${note && html`<${Playing} />`}
    </div>
      ${it.sec > 0 && html`<div class="rtime" role="timer">${t > 0 ? clock(t) : "Čas"}</div><${Countdown} key=${it.id} left=${t} total=${it.sec} />`}
    </div>
    <div class="rfoot">
      <${Btn} kind="dark" onClick=${tap(() => next(true))}>${it.rest ? "Jdu dál" : "Hotovo"}<//>
      <div class="rrow">
        <button type="button" onClick=${tap(() => next(false))}>Přeskočit</button>
        ${it.sec > 0 && html`<button type="button" onClick=${() => update(q => { const k = q.run; if (k.paused != null) { k.at = Date.now() - (it.sec - k.paused) * 1000; k.paused = null; } else k.paused = Math.max(0, left(k)); q.run = { ...k }; })}>${r.paused != null ? "Pokračovat" : "Pauza"}</button>`}
        ${it.group && html`<button type="button" onClick=${() => next(true, { enough: true })}>Stačí</button>`}
      </div>
    </div>
  </section>`;
}
function Playing() { const [on, set] = useState(!voice.paused); useEffect(() => { const f = () => set(!voice.paused); for (const e of ["play", "pause", "ended"]) voice.addEventListener(e, f); return () => { for (const e of ["play", "pause", "ended"]) voice.removeEventListener(e, f); }; }, []); return on ? html`<button type="button" class="rv" onClick=${() => voice.pause()}><${Icon} n="stop" s="20" />Hraje tvůj včerejší vzkaz</button>` : null; }

function Done({ r }) {
  const s = useStore(), td = r.day, x = day(s, td), m = morning(s, td), mi = (x.missions || []).find(q => !q.done), min = Math.max(1, Math.round((r.at - r.began) / 6e4)), soft = rough(s, td);
  const guess = (() => { if (x.sleep != null) return x.sleep; const y = day(s, add(td, -1)), a = y.closedAt && !y.late ? Math.max(mins(y.closedAt) + 20, 1410) : 1410, b = (x.startedAt ? mins(x.startedAt) : 510) + 1440; const h = Math.round((b - a) / 60 * 4) / 4; return h >= 4 && h <= 11 ? h : 8; })();
  const [sl, setSl] = useState(guess), [e, setE] = useState(null), [fun, setFun] = useState(null), trained = r.items.some(q => q.group) && (x.train || []).length > 0;
  /* Příjemnost po tréninku: podle rešerše předpovídá, jestli u pohybu zůstaneš. Porada podle ní upraví trénink. */
  const rate = trained && html`<div class="ask"><b>Jak příjemné to bylo?</b><${Seg} label="Příjemnost" value=${fun} options=${[1, 2, 3, 4, 5].map(v => [v, String(v)])} onChange=${setFun} /><p class="mut">1 je utrpení, 5 bavilo mě to.</p></div>`;
  const bye = f => { update(q => { q.run = null; if (r.kind === "rano" && D(q, td).sleep == null) D(q, td).sleep = sl; if (r.kind === "kick" && e != null) D(q, td).checks = [...(D(q, td).checks || []), { at: hm(), v: e }]; if (fun != null) { const y = D(q, td), t = y.train || []; if (t.length) y.train = [...t.slice(0, -1), { ...t[t.length - 1], fun }]; } }); shut(); f && f(); };
  if (r.kind === "kick") return html`<section class="run"><div class="rbody"><h1>A teď?</h1><p>Jak jsi na tom s energií po deseti minutách?</p><${Scale} label="Energie teď" value=${e} onChange=${setE} lo="nula" hi="plná" /></div><div class="rfoot"><${Btn} kind="dark" onClick=${() => bye()}>${e == null ? "Zavřít" : "Zapsat"}<//></div></section>`;
  if (r.kind !== "rano") return html`<section class="run"><div class="rbody"><h1>Hotovo</h1><p>Odcvičeno. Zítra znovu.</p>${rate}</div><div class="rfoot"><${Btn} kind="dark" onClick=${() => bye()}>Zavřít<//></div></section>`;
  return html`<section class="run"><div class="rbody">
      <p class="rlead">${"Trvalo to " + min + N + pl(min, "minutu", "minuty", "minut")}</p>
      <h1>${m.done ? "Ráno máš" : "Jsi vzhůru"}</h1><p>${m.done ? line("hotovo", s.cfg.tone, td, soft) : m.n + " z " + m.of + ". Zbytek můžeš dodělat."}</p>
      <div class="ask"><b>Kolik jsi spal?</b><${Ruler} min=${0} max=${14} step=${0.25} major=${4} px=${18} value=${guess} unit="h" label="Hodiny spánku" onChange=${setSl} /></div>${rate}
    </div><div class="rfoot">
      ${mi && x.mode !== "mini" && html`<p class="rnext">${mi.t}</p>`}
      <${Btn} kind="dark" onClick=${() => bye(mi && x.mode !== "mini" ? () => focus(mi.id) : null)}>${mi && x.mode !== "mini" ? "Jdu na první misi" : "Zapsat"}<//>
      ${mi && x.mode !== "mini" && html`<div class="rrow"><button type="button" onClick=${() => bye()}>Až za chvíli</button></div>`}
    </div></section>`;
}

/* ---------- soustředění na jednu misi ---------- */
export function focus(id, min) { audioOn(); update(s => { const f = s.focus; if (!(f && f.id === id && f.day === today())) s.focus = { id, day: today(), at: Date.now(), sec: (min || s.cfg.focus || 25) * 60 }; }); over("focus"); }
export function Focus() {
  useTick(250); const s = useStore(), f = s.focus, rung = useRef(false), [stuck, setStuck] = useState(false), [txt, setTxt] = useState("");
  useEffect(() => { awake(); return asleep; }, []);
  const m = f && (day(s, f.day).missions || []).find(q => q.id === f.id), t = f ? f.sec - (Date.now() - f.at) / 1000 : 0;
  useEffect(() => { if (f && t <= 0 && !rung.current) { rung.current = true; if (t > -6 && s.cfg.sound) beep(); } if (t > 0) rung.current = false; });
  useEffect(() => { if (!m) shut(); }, [!m]);
  if (!m) return null;
  const end = ok => { if (ok) { toggleMission(f.day, m.id, true); toast("Mise splněná. Vstaň a dvě minuty se projdi."); } update(q => { q.focus = null; }); shut(); };
  if (stuck) return html`<section class="run plain"><div class="rtop"><span></span><button type="button" class="ib" aria-label="Zpět" onClick=${() => setStuck(false)}><${Icon} n="x" /></button></div>
    <div class="rbody"><h1>Zmenši to</h1><p>Jaký je první krok, který zabere dvě minuty? Třeba „najít číslo“ nebo „napsat první větu“.</p><input class="in" type="text" value=${txt} maxlength="120" aria-label="První krok" placeholder="První krok" onInput=${e => setTxt(e.target.value)} /></div>
    <div class="rfoot"><${Btn} disabled=${!txt.trim()} onClick=${() => { update(q => { const x = D(q, f.day); x.missions = x.missions.map(k => k.id === m.id ? { ...k, step: txt.trim() } : k); q.focus = { ...q.focus, at: Date.now(), sec: 300 }; }); setStuck(false); setTxt(""); }}>Dám tomu pět minut<//></div></section>`;
  return html`<section class="run plain">
    <div class="rtop"><span></span><button type="button" class="ib" aria-label="Zavřít, čas běží dál" onClick=${shut}><${Icon} n="x" /></button></div>
    <div class="rmain timed"><div class="rbody"><p class="rlead">${t > 0 ? line("mise", s.cfg.tone, f.day, rough(s, f.day)) : "Čas je pryč. Máš to?"}</p><h1 class=${m.t.length > 80 ? "xlong" : m.t.length > 36 ? "long" : ""}>${m.t}</h1>${m.step && html`<p>Teď jen: ${m.step}</p>`}</div><div class="rtime" role="timer">${t > 0 ? clock(t) : "Čas"}</div><${Countdown} key=${f.at} left=${t} total=${f.sec} /></div>
    <div class="rfoot"><${Btn} kind="dark" onClick=${() => end(true)}>Hotovo<//>
      <div class="rrow"><button type="button" onClick=${() => setStuck(true)}>Zasekl jsem se</button><button type="button" onClick=${() => update(q => { q.focus = { ...q.focus, at: Date.now(), sec: Math.max(0, t) + 600 }; })}>Ještě 10 minut</button><button type="button" onClick=${() => end(false)}>Nechat být</button></div></div>
  </section>`;
}

/* ---------- nechce se mi ---------- */
export function Deal() {
  const s = useStore(), td = today(), x = day(s, td), photo = useBlob("photo:why"), v = voice.dataset.day === td, m = morning(s, td), mi = (x.missions || []).find(q => !q.done);
  const body = !m.done, st = steps(s, td).find(q => !(x.steps || {})[q.id]);
  return html`<section class=${cls("run deal", photo && "pic")} style=${photo ? { backgroundImage: `linear-gradient(#0000 30%, #000c 70%, #000), url(${photo})` } : {}}>
    <div class="rtop"><span></span><button type="button" class="ib" aria-label="Zavřít" onClick=${shut}><${Icon} n="x" /></button></div>
    <div class="rbody">
      ${s.cfg.why ? html`<h1 class=${s.cfg.why.length > 48 ? "long" : ""}>${s.cfg.why}</h1>` : html`<h1>Nechce se ti. To je v pohodě.</h1>`}
      <p>${body ? "Dohoda: udělej jen jednu věc, " + low(st.name) + ". Když pak budeš chtít skončit, skonči." : "Dohoda: pět minut. Když pak budeš chtít skončit, skonči."}</p>
      ${v && html`<button type="button" class="rv" onClick=${() => { voice.currentTime = 0; voice.play().catch(() => {}); }}><${Icon} n="play" s="20" />Přehrát včerejší vzkaz</button>`}
    </div>
    <div class="rfoot">${body ? html`<${Btn} onClick=${() => start("rano", undefined, { deal: true, play: false })}>To dám<//>` : mi ? html`<${Btn} onClick=${() => focus(mi.id, 5)}>Pět minut dám<//>` : html`<${Btn} onClick=${() => start("kick")}>Deset minut ven<//>`}
      <div class="rrow">${s.cfg.videos.length > 0 && html`<a href=${s.cfg.videos[new Date(td).getDate() % s.cfg.videos.length]} target="_blank" rel="noopener">Pustit video</a>`}<button type="button" onClick=${() => over("cant")}>Dneska to fakt nejde</button></div></div>
  </section>`;
}
