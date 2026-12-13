/* Jídlo: bílkoviny dneška, co uvařit z toho, co je doma, nákup v celých baleních a biohacking za pár korun. */
import { html, useState } from "../../vendor/preact-htm.js";
import { useStore, update, D } from "../store.js";
import { day } from "../logic.js";
import { today, hm, tm, dm, diff, add, mins, nowMins } from "../time.js";
import { N, kc, pl, cz0, num, low, uid, clamp, list } from "../text.js";
import { ING, GROUPS, MEALS, BREAKS, QUICK, nutri, has, missing, gap, recipe, shopping, cheapest, proteinGoal, energyGoal, price, intake, sum } from "../data/food.js";
import { CHEAP } from "../data/defaults.js";
import { Icon, Btn, Sheet, Field, Seg, Tick, More, sheet, ui, cls, toast, go } from "../ui.js";
import { refresh } from "../store.js";

const eat = (n, p, id, m) => update(q => { const x = D(q, today()); x.food = [...(x.food || []), { id: uid(), n, p: Math.round(p), at: hm(), ...(m ? { k: Math.round(m.kcal), v: Math.round(m.f) } : {}) }]; if (id) { const f = q.food.freezer.find(k => k.id === id); if (f) { f.n--; q.food.freezer = q.food.freezer.filter(k => k.n > 0); } } });

export function Food() {
  return html`<div class="page"><header class="case"><div class="top"><h1>Jídlo</h1></div></header>
    <${Seg} label="Část jídla" value=${ui.food} options=${[["dnes", "Dnes"], ["uvarit", "Uvařit"], ["nakup", "Nákup"], ["levne", "Levně"]]} onChange=${v => { ui.food = v; refresh(); scrollTo(0, 0); }} />
    ${ui.food === "dnes" ? html`<${Eat} />` : ui.food === "uvarit" ? html`<${Cook} />` : ui.food === "nakup" ? html`<${Shop} />` : html`<${Cheap} />`}</div>`;
}

function Eat() {
  const s = useStore(), td = today(), a = day(s, td).food || [], p = a.reduce((q, f) => q + f.p, 0), g = proteinGoal(s), fr = s.food.freezer, all = sum(a), w = intake(s, td, add), e = energyGoal(s), shut = s.reg.blocks.find(b => b.id === "kuchyn"), left = shut ? mins(shut.time) - nowMins() : 0;
  const lack = w ? [w.p < g * .9 && "bílkoviny (" + Math.round(w.p) + " z " + g + N + "g)", w.v < 25 && "vláknina (" + Math.round(w.v) + " ze 30" + N + "g)", e && w.k < e * .9 && "energie (" + Math.round(w.k) + " z " + e + N + "kcal), na hojení a svaly jíš málo"].filter(Boolean) : [];
  return html`${shut && html`<section><p class=${cls("lockrow", left > 0 && "ok")}><${Icon} n=${left > 0 ? "open" : "lock"} /><span>${left > 0 ? html`<b>Kuchyň otevřená do ${tm(shut.time)}.</b> Zbývá ${left >= 60 ? Math.floor(left / 60) + N + "h " : ""}${left % 60}${N}min.` : html`<b>Kuchyň je zavřená.</b> Voda a čaj jsou v pohodě. Máš velký hlad? Najez se, nic se neděje.`}</span></p></section>`}
    <section><div class="prot"><b>${p}</b><span>z ${g}${N}g bílkovin</span></div><div class="bar" role="img" aria-label=${p + " z " + g + " gramů bílkovin"}><i style=${{ transform: `scaleX(${clamp(p / g, 0, 1)})` }}></i></div>
      <p class="mut">${p >= g ? "Dneska máš dost." : p === 0 ? "Zapiš jídlo tady, nebo pošli Claudovi fotku." : "Chybí " + (g - p) + N + "g. To je třeba " + (g - p > 40 ? "porce masa a tvaroh." : g - p > 20 ? "tvaroh nebo shake." : "dvě vejce.")}</p>${all.k > 0 && html`<dl class="macro">${[["Energie", all.k, "kcal"], ["Sacharidy", all.c, "g"], ["Tuky", all.f, "g"], ["Vláknina", all.v, "g"]].filter(q => q[1] > 0).map(([t, v, u]) => html`<div><dt>${t}</dt><dd>${Math.round(v)}${N}${u}</dd></div>`)}</dl>`}</section>
    ${w && html`<section><h2>Co ti chybí</h2><p>${lack.length ? "Průměr za " + w.n + N + "dny: " + list(lack) + "." : "Za poslední dny nic podstatného. Drž to."}</p></section>`}
    ${fr.length > 0 && html`<section><h2>Navařeno</h2><ul class="rows">${fr.map(f => { const m = recipe(f.r); return m && html`<li key=${f.id}><div class="row"><span class="rt"><b>${m.n}</b><small>${f.n} ${pl(f.n, "porce", "porce", "porcí")}, uvařeno ${dm(f.at)}</small>${diff(f.at, td) > 3 && html`<small class="hot">Přes tři dny staré. Jez jen z mrazáku.</small>`}</span><button type="button" class="btn small" onClick=${() => { eat(m.n, nutri(s, m).p, f.id, nutri(s, m)); toast("Dobrou chuť"); }}>Sníst</button></div></li>`; })}</ul></section>`}
    <section><h2>Co jsi měl?</h2><div class="chips">${QUICK.map(q => html`<button type="button" onClick=${() => eat(q.n, q.p, null, q.k ? { kcal: q.k, f: q.v || 0 } : null)}>${q.n} <small>${q.p}${N}g</small></button>`)}<button type="button" onClick=${() => sheet("eat")}>Něco jiného</button></div>
      ${a.length > 0 && html`<ul class="rows">${[...a].reverse().map(f => html`<li key=${f.id}><div class="row"><time>${tm(f.at)}</time><span class="rt"><b>${f.n}</b></span><em>${f.p}${N}g</em><button type="button" class="ib" aria-label=${"Smazat " + f.n} onClick=${() => update(q => { const x = D(q, td); x.food = x.food.filter(k => k.id !== f.id); })}><${Icon} n="x" s="18" /></button></div></li>`)}</ul>`}</section>`;
}
export function EatSheet({ close }) {
  const [n, setN] = useState(""), [p, setP] = useState(""), v = num(p), s = useStore();
  return html`<${Sheet} title="Co jsi měl?" onClose=${close}>
    <${Field} label="Jídlo"><input type="text" maxlength="60" value=${n} onInput=${e => setN(e.target.value)} /><//>
    <${Field} label="Bílkoviny v gramech" sub="Odhad stačí. Dlaň masa je asi 30 g."><input type="text" inputmode="numeric" value=${p} onInput=${e => setP(e.target.value)} /><//>
    <${Btn} disabled=${!n.trim() || v == null || v < 0 || v > 200} onClick=${() => { eat(n.trim(), v); close(); }}>Zapsat<//>
    <h3>Nebo vyber recept</h3><ul class="rows">${[...BREAKS, ...MEALS].map(m => html`<li key=${m.id}><button type="button" class="row edit" onClick=${() => { eat(m.n, nutri(s, m).p, null, nutri(s, m)); close(); }}><span class="rt"><b>${m.n}</b></span><em>${Math.round(nutri(s, m).p)}${N}g</em></button></li>`)}</ul>
  <//>`;
}

function Cook() {
  const s = useStore(), n = Object.values(s.food.home).filter(Boolean).length, sort = (a, b) => gap(s, a, a.por) - gap(s, b, b.por) || nutri(s, a).kc - nutri(s, b).kc, any = n > 0;
  const Item = ({ m }) => { const x = nutri(s, m), miss = missing(s, m), on = s.food.cook.some(c => c.id === m.id); return html`<li><button type="button" class="row edit meal" onClick=${() => sheet("meal", { id: m.id })}><span class="rt"><b>${m.n}</b><small>${Math.round(x.p)}${N}g bílkovin, ${kc(x.kc)} porce, ${m.min}${N}min</small>${any && html`<small class=${miss.length ? "" : "yes"}>${miss.length ? "Chybí " + list(miss.map(k => low(ING[k].n))) : "Máš na to všechno"}</small>`}</span>${on ? html`<em>vařím</em>` : html`<${Icon} n="go" s="18" />`}</button></li>`; };
  return html`<section><div class="hd"><h2>Co máš doma?</h2></div><p class="mut">${any ? "Seřazeno podle toho, kolik musíš dokoupit." : "Naklikej, co máš ve spíži a v mrazáku. Recepty se seřadí tak, abys dokoupil co nejmíň."}</p><${Btn} kind=${any ? "soft" : "main"} onClick=${() => sheet("home")}>${any ? "Upravit zásoby (" + n + ")" : "Naklikat zásoby"}<//></section>
    <section><h2>Obědy a večeře</h2><ul class="rows">${[...MEALS].sort(sort).map(m => html`<${Item} key=${m.id} m=${m} />`)}</ul></section>
    <section><h2>Snídaně</h2><ul class="rows">${[...BREAKS].sort(sort).map(m => html`<${Item} key=${m.id} m=${m} />`)}</ul></section>`;
}
export function HomeSheet({ close }) {
  const s = useStore();
  return html`<${Sheet} title="Co máš doma?" onClose=${close}>${GROUPS.map((g, i) => html`<div class="field"><span>${g}</span><div class="chips tog">${Object.keys(ING).filter(k => ING[k].g === i).map(k => html`<button type="button" aria-pressed=${has(s, k)} onClick=${() => update(q => { q.food.home = { ...q.food.home, [k]: !has(q, k) }; })}>${ING[k].n}</button>`)}</div></div>`)}<${Btn} onClick=${close}>Hotovo<//><//>`;
}
export function MealSheet({ id, close }) {
  const s = useStore(), m = recipe(id), on = s.food.cook.find(c => c.id === id), [por, setPor] = useState(on ? on.por : m.por), x = nutri(s, m), miss = missing(s, m), buy = gap(s, m, por);
  const g = k => { const v = Math.round(m.ing[k] * por), i = ING[k]; return k === "koreni" ? "" : i.ks ? cz0(Math.round(v / i.ks * 2) / 2) + N + "ks" : v >= 1000 ? cz0(v / 1000) + N + (k === "mleko" ? "l" : "kg") : v + N + (k === "mleko" || k === "olej" ? "ml" : "g"); };
  return html`<${Sheet} title=${m.n} onClose=${close}>
    <p>${Math.round(x.p)}${N}g bílkovin, ${Math.round(x.kcal)}${N}kcal a ${Math.round(x.f)}${N}g vlákniny na porci. Vaření ${m.min}${N}minut.</p>
    <div class="step"><button type="button" class="ib" aria-label="Míň porcí" disabled=${por <= 1} onClick=${() => setPor(por - 1)}><${Icon} n="minus" /></button><b>${por} ${pl(por, "porce", "porce", "porcí")}</b><button type="button" class="ib" aria-label="Víc porcí" disabled=${por >= 12} onClick=${() => setPor(por + 1)}><${Icon} n="plus" /></button></div>
    <ul class="ings">${Object.keys(m.ing).map(k => html`<li class=${has(s, k) ? "" : "no"}><span>${ING[k].n}</span><em>${g(k)}</em></li>`)}</ul>
    <p class="mut">${miss.length ? "Dokoupíš asi za " + kc(buy) + " (celá balení)." : "Všechno máš doma."}</p>
    <ol class="how">${m.s.map(t => html`<li>${t}</li>`)}</ol><p>${m.tip}${m.mraz === 2 ? " Mrazí se výborně." : m.mraz === 0 ? " Do mrazáku se nehodí." : ""}</p>
    ${por > 1 && html`<p class="mut">Zbytek do dvou hodin do lednice, rýži rozprostři, ať rychle vychladne. V lednici nejdéle tři dny.</p>`}
    <${Btn} onClick=${() => { update(q => { q.food.cook = q.food.cook.filter(c => c.id !== id); const left = por - 1; eatNow(q, m, x.p); if (left > 0) q.food.freezer = [{ id: uid(), r: id, n: left, at: today() }, ...q.food.freezer]; }); toast(por > 1 ? "Uvařeno. " + (por - 1) + " " + pl(por - 1, "porce čeká", "porce čekají", "porcí čeká") : "Dobrou chuť"); close(); ui.food = "dnes"; refresh(); }}>Uvařil jsem to<//>
    <div class="duo"><button type="button" class="link" onClick=${() => { update(q => { q.food.cook = on ? q.food.cook.filter(c => c.id !== id) : [...q.food.cook, { id, por }]; }); toast(on ? "Pryč z nákupu" : "Je v nákupu"); close(); }}>${on ? "Vyhodit z nákupu" : "Přidat do nákupu"}</button></div>
  <//>`;
}
const eatNow = (q, m, p) => { const x = D(q, today()); x.food = [...(x.food || []), { id: uid(), n: m.n, p: Math.round(p), at: hm() }]; };

function Shop() {
  const s = useStore(), a = shopping(s), need = a.filter(i => !i.home), sum = Math.round(need.reduce((q, i) => q + i.kc, 0)), home = a.filter(i => i.home), cap = s.food.week;
  if (!a.length) return html`<section><h2>Nákup je prázdný</h2><p>Vyber v záložce Uvařit, co budeš vařit. Seznam i cena se spočítají samy.</p><${Btn} kind="soft" onClick=${() => { ui.food = "uvarit"; refresh(); }}>Vybrat jídlo<//></section>`;
  return html`<section><h2>${need.length ? "Za " + kc(sum) : "Všechno máš"}</h2>${cap > 0 && sum > 0 && html`<p class=${sum > cap ? "hot" : ""}>${sum > cap ? "O " + kc(sum - cap) + " přes tvůj týden (" + kc(cap) + ")." : "Vejdeš se do " + kc(cap) + " na týden, zbývá " + kc(cap - sum) + "."}</p>`}<p class="mut">${s.food.cook.map(c => recipe(c.id).n + " (" + c.por + ")").join(", ")}. Počítá se s celými baleními, ceny jsou odhad a klepnutím je přepíšeš.</p>
      <ul class="rows">${need.map(i => html`<li key=${i.id}><div class="row"><button type="button" class="rt" onClick=${() => sheet("price", { id: i.id })}><b>${ING[i.id].n}</b><small>${ING[i.id].ks && ING[i.id].pk === ING[i.id].ks ? i.n + N + "ks" : i.n + "× " + (ING[i.id].ks ? Math.round(ING[i.id].pk / ING[i.id].ks) + N + "ks" : ING[i.id].pk >= 1000 ? cz0(ING[i.id].pk / 1000) + N + "kg" : ING[i.id].pk + N + "g")}, ${kc(i.kc)}</small></button><${Tick} on=${false} label=${"Koupeno: " + ING[i.id].n} onClick=${() => update(q => { q.food.home = { ...q.food.home, [i.id]: true }; })} /></div></li>`)}</ul></section>
    ${home.length > 0 && html`<section><h2>Doma máš</h2><div class="chips tog">${home.map(i => html`<button type="button" aria-pressed="true" onClick=${() => update(q => { q.food.home = { ...q.food.home, [i.id]: false }; })}>${ING[i.id].n}</button>`)}</div><p class="mut">Klepnutím vrátíš do nákupu.</p></section>`}
    <button type="button" class="link" onClick=${() => { update(q => { q.food.cook = []; }); toast("Nákup je prázdný"); }}>Vyprázdnit nákup</button>`;
}
export function PriceSheet({ id, close }) {
  const s = useStore(), i = ING[id], [v, set] = useState(cz0(price(s, id) * i.pk / 1000)), n = num(v);
  return html`<${Sheet} title=${i.n} onClose=${close}><${Field} label=${"Cena za balení " + (i.ks ? Math.round(i.pk / i.ks) + " ks" : i.pk >= 1000 ? cz0(i.pk / 1000) + " kg" : i.pk + " g")}><input type="text" inputmode="decimal" value=${v} onInput=${e => set(e.target.value)} /><//>
    <${Btn} disabled=${n == null || n < 0} onClick=${() => { update(q => { q.food.price = { ...q.food.price, [id]: n / i.pk * 1000 }; }); toast("Cena uložená"); close(); }}>Uložit cenu<//><//>`;
}

function Cheap() {
  const s = useStore(), a = cheapest(s), max = a[a.length - 1].kc;
  return html`<section><h2>Kolik stojí 30 g bílkovin</h2><p class="mut">Odhad podle běžných cen. Klepni a přepiš cenu z letáku.</p><ul class="cost">${a.map(i => html`<li key=${i.id}><button type="button" onClick=${() => sheet("price", { id: i.id })}><span>${ING[i.id].n}</span><em>${kc(i.kc)}</em><i style=${{ transform: `scaleX(${i.kc / max})` }}></i></button></li>`)}</ul></section>
    ${CHEAP.map(g => html`<section><h2>${g.h}</h2><ul class="tips">${g.items.map(i => { const on = i.add && s.reg.blocks.some(b => b.name === i.add.name); return html`<li><b>${i.t}</b><p>${i.p}</p>${i.add && html`<button type="button" class="link" disabled=${on} onClick=${() => { update(q => { q.reg.blocks = [...q.reg.blocks, { id: uid(), ...i.add }]; }); toast("Přidáno do režimu"); }}>${on ? "V režimu" : "Přidat do režimu"}</button>`}</li>`; })}</ul></section>`)}
    <p class="mut">Bereš léky, máš nemocné ledviny nebo se léčíš? Doplňky nejdřív s lékařem.</p>`;
}
