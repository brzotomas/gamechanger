/* Tělo: sestavy krok za krokem, kilometry a brána k tréninku naplno. */
import { html, useState } from "../../vendor/preact-htm.js";
import { useStore, update } from "../store.js";
import { day, walk } from "../logic.js";
import { today, add, monday, DD, dm } from "../time.js";
import { N, km, uid, pl, cz, cap } from "../text.js";
import { Icon, Btn, Sheet, Field, Switch, More, sheet, cls, toast } from "../ui.js";
import { start } from "./run.js";
import { full, free, len, moves, reps, toText, fromText } from "../moves.js";

const about = w => { const n = moves(w).length; return n + " " + pl(n, "cvik", "cviky", "cviků") + ", " + len(w) + N + "min"; };
/* Na co se zeptat, než se brána otevře. */
const ASK = ["Kdy můžu začít zatěžovat to, co bolí, a\u00a0čím?", "Smím dřep, mrtvý tah, kliky a\u00a0shyby? S\u00a0jakou váhou začít?", "Smím plavat (a\u00a0kterým stylem), jezdit na kole a\u00a0běhat?", "Po čem poznám, že mám přestat?"];

export function Body() {
  const s = useStore(), td = today(), a = monday(td), ds = Array.from({ length: 7 }, (_, i) => add(a, i)), w = walk(s, td), ok = s.cfg.ok, go = full(s), heavy = s.workouts.filter(q => q.ok);
  const did = d => (day(s, d).train || []).length > 0, n = ds.filter(did).length, kms = ds.reduce((q, d) => q + (day(s, d).km || 0), 0), hurt = [...new Set(Object.keys(s.days).sort().slice(-14).flatMap(d => s.days[d].hurt || []))];
  return html`<div class="page"><header class="case"><div class="top"><h1>Tělo</h1></div></header>
    <section><div class="weekrow">${ds.map((d, i) => html`<div class=${cls(did(d) && "y", d === td && "t")}><span>${DD[i]}</span><i>${did(d) && html`<${Icon} n="check" s="18" />`}</i><small>${day(s, d).km ? cz(day(s, d).km) : ""}</small></div>`)}</div>
      <p class="mut">Tento týden: cvičení ${n}×, chůze ${km(kms)}.</p></section>
    <section><h2>Sestavy</h2><ul class="rows">${s.workouts.filter(q => free(s, q)).map(q => html`<li key=${q.id}><div class="row"><button type="button" class="rt" onClick=${() => sheet("workout", { id: q.id })}><b>${q.name}</b><small>${about(q)}</small></button><button type="button" class="btn small" onClick=${() => start("trenink", q.id)}>Začít</button></div></li>`)}</ul>
      <button type="button" class="add" onClick=${() => sheet("workout", {})}><${Icon} n="plus" s="20" />Přidat sestavu od fyzia</button></section>
    <section class="rule"><h2>Pravidlo bolesti</h2><p>Do 3 z 10 pokračuj. Nad 3 cvik přeskoč. Když se ti motá hlava, zhorší se bolest hlavy nebo brní ruka či noha, skonči. I tak je splněno.</p>
      ${hurt.length > 0 && html`<p><b>Posledních 14 dní bolelo:</b> ${hurt.join(", ")}. Ukaž to fyziovi.</p>`}</section>
    <section><h2>Kilometry</h2>${w ? html`<p>${s.cfg.walk.name ? s.cfg.walk.name + ": " : ""}${km(w.total)} z ${km(s.cfg.walk.km)}, do ${dm(s.cfg.walk.to)}${w.done ? " Hotovo." : w.over ? " Termín vypršel." : " Zbývá " + km(w.left) + "."}</p>` : html`<p>Nastav si první vzdálenost, třeba maraton za měsíc.</p>`}
      <div class="pair"><${Btn} kind="soft" onClick=${() => sheet("km")}>Zapsat<//><${Btn} kind="soft" onClick=${() => sheet("walk")}>${w ? "Změnit cíl" : "Nastavit cíl"}<//></div></section>
    <section><h2>Trénink naplno</h2><p>${!go ? "Těžce a krátce. Otevře se, až ti to dva lidi dovolí." : heavy.length ? "Brána je otevřená, sestavy máš nahoře. Třikrát týdně, mezi nimi den na chůzi nebo vodu." : "Brána je otevřená. Pošli Claudovi svoje návody, předělá je na 25 minut a přidá je sem."}</p>
      ${!go && heavy.length > 0 && html`<ul class="rows">${heavy.map(q => html`<li key=${q.id}><button type="button" class="row edit" onClick=${() => sheet("workout", { id: q.id })}><span class="rt"><b>${q.name}</b><small>${about(q)}</small></span><${Icon} n="lock" s="22" /></button></li>`)}</ul>`}
      <${Switch} label="OK od fyzia" sub=${ok.fyzio ? "Od " + dm(ok.fyzio) : "Můžeš zatížit celé tělo"} on=${!!ok.fyzio} onChange=${v => update(q => { q.cfg.ok = { ...q.cfg.ok, fyzio: v ? td : "" }; })} />
      <${Switch} label="OK od lékaře" sub=${ok.lekar ? "Od " + dm(ok.lekar) : "Tep může nahoru"} on=${!!ok.lekar} onChange=${v => update(q => { q.cfg.ok = { ...q.cfg.ok, lekar: v ? td : "" }; })} />
      ${!go && html`<${More} title="Na co se jich zeptat"><ol class="how">${ASK.map(q => html`<li>${q}</li>`)}</ol><//>`}</section>
  </div>`;
}

export function WorkoutSheet({ id, close }) {
  const s = useStore(), w = s.workouts.find(q => q.id === id), [n, setN] = useState(w ? w.name : ""), [t, setT] = useState(w ? toText(w) : ""), [ed, setEd] = useState(!w), it = fromText(t), base = id === "rozhybat", lock = w && !free(s, w);
  const save = () => { update(q => { const y = { ...(w || {}), id: id || uid(), name: n.trim(), items: it }; q.workouts = w ? q.workouts.map(k => k.id === id ? y : k) : [...q.workouts, y]; }); toast("Uloženo"); w ? setEd(false) : close(); };
  return html`<${Sheet} title=${w ? w.name : "Nová sestava"} onClose=${close}>
    ${!ed ? html`${w.note && html`<p>${w.note}</p>`}<ol class="moves">${moves(w).map(i => html`<li><b>${i.n}</b><em>${(i.sets > 1 ? i.sets + "×" + N : "") + (i.s ? i.s + N + "s" : reps(i) + (i.sets > 1 ? "" : "×"))}</em>${(i.u || i.h) && html`<small>${[i.u && cap(i.u) + ".", i.h].filter(Boolean).join(" ")}</small>`}</li>`)}</ol>
      ${/^https:\/\//.test(w.url || "") && html`<a class="link rv" href=${w.url} target="_blank" rel="noopener"><${Icon} n="play" s="20" />Video s technikou</a>`}
      <${Btn} disabled=${lock} onClick=${() => { close(); start("trenink", id); }}>${lock ? "Čeká na OK od doktora a fyzia" : "Začít, " + len(w) + N + "min"}<//><div class="duo"><button type="button" class="link" onClick=${() => setEd(true)}>Přepsat</button>${!base && html`<button type="button" class="link" onClick=${() => { update(q => { q.workouts = q.workouts.filter(k => k.id !== id); q.reg.morning = q.reg.morning.map(k => k.workout === id ? { ...k, workout: "rozhybat" } : k); }); toast("Sestava smazaná"); close(); }}>Smazat</button>`}</div>`
      : html`<${Field} label="Název"><input type="text" maxlength="40" value=${n} placeholder="Cviky od fyzia" onInput=${e => setN(e.target.value)} /><//>
      <${Field} label="Cviky, každý na nový řádek" sub="Píše se to takhle: Most 40s, Dřep 3x8-12, Pauza 30s. Za svislítko | můžeš dát poznámku."><textarea rows="10" value=${t} onInput=${e => setT(e.target.value)}></textarea><//>
      ${it.length > 0 && html`<p class="mut">${it.filter(i => !i.rest).length} ${pl(it.filter(i => !i.rest).length, "krok", "kroky", "kroků")}, asi ${len({ items: it })}${N}min.</p>`}
      <${Btn} disabled=${!n.trim() || !it.length} onClick=${save}>Uložit<//>`}
  <//>`;
}
export function WalkSheet({ close }) {
  const s = useStore(), td = today(), [w, set] = useState(s.cfg.walk ? { ...s.cfg.walk } : { name: "", km: 42.2, from: td, to: add(td, 30) }), [k, setK] = useState(String(w.km).replace(".", ",")), v = parseFloat(k.replace(",", "."));
  return html`<${Sheet} title="Cíl v kilometrech" onClose=${close}>
    <${Field} label="Název"><input type="text" maxlength="40" value=${w.name} placeholder="Maraton" onInput=${e => set({ ...w, name: e.target.value })} /><//>
    <${Field} label="Kilometrů celkem"><input type="text" inputmode="decimal" value=${k} onInput=${e => setK(e.target.value)} /><//>
    <div class="pair"><${Field} label="Od"><input type="date" value=${w.from} onInput=${e => e.target.value && set({ ...w, from: e.target.value })} /><//><${Field} label="Do"><input type="date" value=${w.to} onInput=${e => e.target.value && set({ ...w, to: e.target.value })} /><//></div>
    <${Btn} disabled=${!(v > 0) || w.to < w.from} onClick=${() => { update(q => { q.cfg.walk = { ...w, km: v }; }); toast("Uloženo"); close(); }}>Uložit<//>
    ${s.cfg.walk && html`<button type="button" class="link mid" onClick=${() => { update(q => { q.cfg.walk = null; }); close(); }}>Zrušit cíl</button>`}
  <//>`;
}
