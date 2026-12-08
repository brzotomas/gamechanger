/* Postava na obrazovce: atributy jako vytažené metry, vlastní cíle a měsíční boss. */
import { html, useState } from "../../vendor/preact-htm.js";
import { useStore, update } from "../store.js";
import { ATTRS, TESTS, GOALS, hero, parts, tip, goal, last, allowed, fmt } from "../hero.js";
import { today, add, diff, dm, parse } from "../time.js";
import { full } from "../moves.js";
import { N, dni, num, uid, pl } from "../text.js";
import { Icon, Btn, Sheet, Field, Ruler, Tick, More, sheet, toast, cls, click } from "../ui.js";

const NAME = Object.fromEntries(ATTRS), set = f => update(q => { q.cfg.hero = { ...(q.cfg.hero || {}) }; f(q.cfg.hero); });
const Bar = ({ v }) => html`<i class="bar10" style=${{ "--v": Math.max(v > 0 ? 1.5 : 0, v) }}></i>`;

export function Hero() {
  const s = useStore(), td = today(), h = hero(s, td), [k, t] = tip(s, td);
  return html`<section class="hero"><p class="lvl"><b>${h.level}</b><span>tvoje úroveň<small>Final boss má 100.</small></span></p>
    <div class="attrs">${ATTRS.map(([id, n]) => html`<button type="button" class="attr" onClick=${() => sheet("attr", { id })}><span>${n}</span><${Bar} v=${h.a[id]} /><b>${Math.round(h.a[id])}</b></button>`)}</div>
    <button type="button" class="tipgo" onClick=${() => sheet("attr", { id: k })}><span><b>Teď tě nejvíc posune ${NAME[k]}</b><small>${t}</small></span><${Icon} n="go" s="20" /></button></section>
    <${Goals} /><${Boss} />`;
}
/* Řádek na obrazovce Dnes. */
export const HeroRow = ({ open }) => { const s = useStore(), td = today(), h = hero(s, td), [, t] = tip(s, td); return html`<button type="button" class="tipgo hrow" onClick=${open}><em>${h.level}</em><span><b>Úroveň postavy</b><small>${t}</small></span><${Icon} n="go" s="20" /></button>`; };

const WHY = { sila: "Roste jen z testů. Změř se jednou za měsíc.", vydrz: "Kilometry se počítají samy, zbytek jsou dva testy.", telo: "Spánek, ráno a jídlo za poslední týden. K tomu pas, ten na rozdíl od váhy pozná tuk od svalů.", hlava: "Jestli děláš to, čemu se vyhýbáš, a jestli se nevypaříš.", penize: "Kolik měsíců bys vydržel bez příjmu. Dva roky jsou sto.", lide: "Večer při uzávěrce řekneš, jestli ses s někým viděl nebo mluvil. Stačí čtyři dny v týdnu." };
export function AttrSheet({ id, close }) {
  const s = useStore(), p = parts(s, today())[id], v = hero(s, today()).a[id], [ed, setEd] = useState(null);
  return html`<${Sheet} title=${NAME[id] + " " + Math.round(v)} onClose=${close}><p>${WHY[id]}</p><ul class="rows comps">${p.map(x => html`<li key=${x.n}><div class="row"><span class="rt"><b>${x.n}</b><small>${x.now}</small></span>${x.test && allowed(s, x.test) && ed !== x.test && html`<button type="button" class="btn soft mini" onClick=${() => setEd(x.test)}>${last(s, x.test) == null ? "Změřit" : "Znovu"}</button>`}</div>${x.v != null && html`<${Bar} v=${x.v} />`}${ed === x.test && x.test && html`<${Measure} id=${x.test} done=${() => setEd(null)} />`}</li>`)}</ul><//>`;
}
function Measure({ id, done }) {
  const s = useStore(), t = TESTS[id], old = last(s, id), [v, setV] = useState(old == null ? t.start : old), [c, setC] = useState(old == null ? "" : String(old)), x = t.cash ? num(c) : v;
  const put = () => { set(h => { const a = ((h.tests || {})[id] || []).filter(q => q.d !== today()); h.tests = { ...h.tests, [id]: [...a, { d: today(), v: x }].slice(-24) }; }); click(); toast(old != null && !t.cash && x !== old && x < old === !!t.low ? "Nový rekord" : "Zapsáno"); done(); };
  return html`<div class="measure"><p>${t.how}</p>${t.cash ? html`<${Field} label=${"Částka v " + t.u}><input type="text" inputmode="numeric" value=${c} onInput=${e => setC(e.target.value)} /><//>` : html`<${Ruler} min=${t.min || 0} max=${t.max} step=${t.step} value=${v} unit=${t.u} label=${t.n} onChange=${setV} />`}<${Btn} disabled=${t.cash && !(x >= 0)} onClick=${put}>Zapsat<//></div>`;
}

/* ---------- cíle ---------- */
const say = (g, p) => (GOALS[g.m] || {}).f ? p.v + " z " + g.to + " dní" : (p.v == null ? "nezměřeno" : fmt(p.v)) + (TESTS[g.m] ? ", cíl " : " z ") + fmt(g.to) + N + (GOALS[g.m] || GOALS.own).u;
function Goals() {
  const s = useStore(), td = today(), gs = (s.cfg.hero || {}).goals || [], on = gs.filter(g => !g.end), won = gs.filter(g => g.end === "ano").length;
  return html`<section><h2>Moje cíle</h2>${on.length ? html`<ul class="rows goals">${on.map(g => { const p = goal(s, g, td); return html`<li key=${g.id}><div class="row"><span class="rt"><b>${g.t}</b><small class=${p.over ? "hot" : ""}>${p.done ? "Máš to. Dotáhl jsi to." : say(g, p) + (p.over ? ", čas vypršel" : ", zbývá " + dni(p.left))}</small></span>${g.m === "own" && !p.done && !p.over ? html`<button type="button" class="btn soft mini" onClick=${() => { set(h => { h.goals = h.goals.map(q => q.id === g.id ? { ...q, n: (q.n || 0) + 1 } : q); }); click(); }}>+1</button>` : (p.done || p.over) ? html`<button type="button" class="btn soft mini" onClick=${() => { set(h => { h.goals = h.goals.map(q => q.id === g.id ? { ...q, end: p.done ? "ano" : "ne" } : q); }); toast(p.done ? "Splněný cíl je zapsaný" : "Uklizeno. Dej si nový, klidně menší."); }}>${p.done ? "Zapsat výhru" : "Uklidit"}</button>` : html`<button type="button" class="ib" aria-label=${"Zrušit cíl " + g.t} onClick=${() => set(h => { h.goals = h.goals.filter(q => q.id !== g.id); })}><${Icon} n="x" s="18" /></button>`}</div><${Bar} v=${p.pct * 100} /></li>`; })}</ul>` : html`<p class="mut">Vyber si až tři. Ty, které chceš ty, ne které bys měl.</p>`}
    ${on.length < 3 && html`<button type="button" class="add" onClick=${() => sheet("goal")}><${Icon} n="plus" s="20" />Přidat cíl</button>`}${won > 0 && html`<p class="mut">Splněno celkem ${won}${N}${pl(won, "cíl", "cíle", "cílů")}.</p>`}</section>`;
}
const RANGE = { km: [5, 300, 1, 40], own: [1, 100, 1, 10], most: [10, 240, 5, 90], pas: [60, 130, .5, 80], pet: [18, 80, 1, 45], kliky: [1, 100, 1, 20] };
export function GoalSheet({ close }) {
  const s = useStore(), td = today(), e = parse(td), eom = new Date(e.getFullYear(), e.getMonth() + (e.getDate() > 22 ? 2 : 1), 0, 12), iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const [m, setM] = useState(null), [by, setBy] = useState(iso(eom)), n = Math.max(1, diff(td, by) + 1), [to, setTo] = useState(10), [c, setC] = useState(""), [t, setT] = useState(""), g = GOALS[m];
  const pick = k => { setM(k); setTo(GOALS[k].f ? Math.max(1, Math.round(n * .8)) : (RANGE[k] || [0, 0, 0, 10])[3]); }, v = m === "mam" ? num(c) : to, ok = m && by >= td && v > 0 && (m !== "own" || t.trim());
  const name = () => m === "own" ? t.trim() : g.n + ": " + fmt(v) + N + g.u;
  return html`<${Sheet} title=${m ? g.n : "Co si chceš dokázat?"} onClose=${close}>${!m ? html`<ul class="rows pickgoal">${Object.entries(GOALS).filter(([k]) => !TESTS[k] || allowed(s, k)).map(([k, x]) => html`<li><button type="button" class="row" onClick=${() => pick(k)}><span class="rt"><b>${k === "own" ? "Něco vlastního" : x.n}</b></span><${Icon} n="go" s="20" /></button></li>`)}</ul>` : html`
    ${m === "own" && html`<${Field} label="Co to je"><input type="text" maxlength="60" value=${t} placeholder="Třeba: studená sprcha" onInput=${q => setT(q.target.value)} /><//>`}
    ${m === "mam" ? html`<${Field} label="Kolik korun"><input type="text" inputmode="numeric" value=${c} onInput=${q => setC(q.target.value)} /><//>` : g.f ? html`<${Ruler} key=${m + n} min=${1} max=${Math.max(2, n)} step=${1} px=${18} major=${5} value=${Math.min(to, n)} unit=${"dní z " + n} label=${g.n} onChange=${setTo} />` : html`<${Ruler} key=${m} min=${RANGE[m][0]} max=${RANGE[m][1]} step=${RANGE[m][2]} value=${to} unit=${g.u} label=${g.n} onChange=${setTo} />`}
    <${Field} label="Do kdy"><input type="date" min=${td} value=${by} onInput=${q => q.target.value && setBy(q.target.value)} /><//>
    <${Btn} disabled=${!ok} onClick=${() => { set(h => { h.goals = [...(h.goals || []), { id: uid(), m, t: name(), from: last(s, m), to: g.f ? Math.min(v, n) : v, start: td, by }]; }); toast("Cíl platí"); close(); }}>Beru to<//>`}<//>`;
}

/* ---------- boss ---------- */
function Boss() {
  const s = useStore(), td = today(), all = (s.cfg.hero || {}).boss || [], i = all.findIndex(b => !b.done), b = all[i], [sure, setSure] = useState(false), n = b ? diff(td, b.by) : 0, ready = b && (!b.ok || full(s));
  if (!all.length) return null;
  return html`<section><h2>${b ? "Boss na řadě" : "Všichni bossové leží"}</h2>${b && html`<div class="boss"><h3>${b.t}</h3><p>${b.how}</p><p class="mut">${!ready ? "Zamčený, dokud nemáš OK od doktora." : n >= 0 ? "Do " + dm(b.by) + ", zbývá " + dni(n + 1) + "." : "Termín byl " + dm(b.by) + ". Nevadí, pořád tu na tebe čeká."}</p>${ready && html`<${Btn} kind=${sure ? "main" : "soft"} onClick=${() => { if (!sure) { setSure(true); return setTimeout(() => setSure(false), 4000); } set(h => { h.boss = h.boss.map(q => q.id === b.id ? { ...q, done: td } : q); }); click(); toast("Boss leží. Další už čeká."); setSure(false); }}>${sure ? "Fakt? Klepni ještě jednou." : "Porazil jsem ho"}<//>`}</div>`}
    <${More} title="Celá cesta"><ol class="bosses">${all.map((q, k) => html`<li class=${cls(q.done && "d", k === i && "n")}><b>${q.t}</b><small>${q.done ? "poražený " + dm(q.done) : "do " + dm(q.by)}</small></li>`)}</ol><//></section>`;
}
/* Po uzávěrce: co se od minula zvedlo. */
export function Ups({ d }) {
  const s = useStore(), x = (s.days[d] || {}).lvl, p = Object.keys(s.days).filter(k => k < d && s.days[k].lvl).sort().pop(); if (!x || !p) return null;
  const o = s.days[p].lvl, up = ATTRS.filter(([k]) => Math.round(x[k]) > Math.round(o[k])).sort((a, b) => (x[b[0]] - o[b[0]]) - (x[a[0]] - o[a[0]])).slice(0, 3);
  return up.length > 0 && html`<div class="ups"><b>Dnes se zvedlo</b>${up.map(([k, n]) => html`<div class="attr"><span>${n}</span><${Bar} v=${x[k]} /><b>${Math.round(x[k])}</b><small>+${Math.round(x[k]) - Math.round(o[k])}</small></div>`)}</div>`;
}
