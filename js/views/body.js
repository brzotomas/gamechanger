/* Tělo: sestavy krok za krokem, kilometry a brána k tréninku naplno. */
import { html, useState } from "../../vendor/preact-htm.js";
import { useStore, update } from "../store.js";
import { day, walk } from "../logic.js";
import { today, add, monday, DD, dm } from "../time.js";
import { N, km, uid, pl, cz } from "../text.js";
import { Icon, Btn, Sheet, Field, Switch, sheet, cls, toast } from "../ui.js";
import { start } from "./run.js";

const len = w => Math.max(1, Math.round(w.items.reduce((a, i) => a + (i.s || (i.r ? i.r * 4 : 30)), 0) / 60));
const moves = w => new Set(w.items.filter(i => !i.rest).map(i => i.n.replace(/ podruhé$| \d+\. série$/, ""))).size;

export function Body() {
  const s = useStore(), td = today(), a = monday(td), ds = Array.from({ length: 7 }, (_, i) => add(a, i)), w = walk(s, td), ok = s.cfg.ok, go = ok.fyzio && ok.lekar;
  const did = d => (day(s, d).train || []).length > 0, n = ds.filter(did).length, kms = ds.reduce((q, d) => q + (day(s, d).km || 0), 0), hurt = [...new Set(Object.keys(s.days).sort().slice(-14).flatMap(d => s.days[d].hurt || []))];
  return html`<div class="page"><header class="case"><div class="top"><h1>Tělo</h1></div></header>
    <section><div class="weekrow">${ds.map((d, i) => html`<div class=${cls(did(d) && "y", d === td && "t")}><span>${DD[i]}</span><i>${did(d) && html`<${Icon} n="check" s="18" />`}</i><small>${day(s, d).km ? cz(day(s, d).km) : ""}</small></div>`)}</div>
      <p class="mut">Tento týden: cvičení ${n}×, chůze ${km(kms)}.</p></section>
    <section><h2>Sestavy</h2><ul class="rows">${s.workouts.map(q => html`<li key=${q.id}><div class="row"><button type="button" class="rt" onClick=${() => sheet("workout", { id: q.id })}><b>${q.name}</b><small>${moves(q)} ${pl(moves(q), "cvik", "cviky", "cviků")}, ${len(q)}${N}min</small></button><button type="button" class="btn small" onClick=${() => start("trenink", q.id)}>Začít</button></div></li>`)}</ul>
      <button type="button" class="add" onClick=${() => sheet("workout", {})}><${Icon} n="plus" s="20" />Přidat sestavu od fyzia</button></section>
    <section class="rule"><h2>Pravidlo bolesti</h2><p>Do 3 z 10 pokračuj. Nad 3 cvik přeskoč. Když se ti motá hlava, zhorší se bolest hlavy nebo brní ruka či noha, skonči. I tak je splněno.</p>
      ${hurt.length > 0 && html`<p><b>Posledních 14 dní bolelo:</b> ${hurt.join(", ")}. Ukaž to fyziovi.</p>`}</section>
    <section><h2>Kilometry</h2>${w ? html`<p>${s.cfg.walk.name ? s.cfg.walk.name + ": " : ""}${km(w.total)} z ${km(s.cfg.walk.km)}, do ${dm(s.cfg.walk.to)}${w.done ? " Hotovo." : w.over ? " Termín vypršel." : " Zbývá " + km(w.left) + "."}</p>` : html`<p>Nastav si první vzdálenost, třeba maraton za měsíc.</p>`}
      <div class="pair"><${Btn} kind="soft" onClick=${() => sheet("km")}>Zapsat<//><${Btn} kind="soft" onClick=${() => sheet("walk")}>${w ? "Změnit cíl" : "Nastavit cíl"}<//></div></section>
    <section><h2>Trénink naplno</h2><p>${go ? "Brána je otevřená. Pošli Claudovi svoje návody, předělá je na 25 minut a přidá je sem." : "25 minut denně, těžce a krátce. Otevře se, až ti to dva lidi dovolí."}</p>
      <${Switch} label="OK od fyzia" sub=${ok.fyzio ? "Od " + dm(ok.fyzio) : "Můžeš zatížit celé tělo"} on=${!!ok.fyzio} onChange=${v => update(q => { q.cfg.ok = { ...q.cfg.ok, fyzio: v ? td : "" }; })} />
      <${Switch} label="OK od lékaře" sub=${ok.lekar ? "Od " + dm(ok.lekar) : "Tep může nahoru"} on=${!!ok.lekar} onChange=${v => update(q => { q.cfg.ok = { ...q.cfg.ok, lekar: v ? td : "" }; })} /></section>
  </div>`;
}

/* Sestava jako text: každý cvik na řádek, „Most 40s“ nebo „Klik o zeď 3x10“. */
export const toText = w => w.items.map(i => i.rest ? "Pauza " + i.s + "s" : i.n + (i.s ? " " + i.s + "s" : i.r ? " " + i.r + "x" : "") + (i.h ? " | " + i.h : "")).join("\n");
export function fromText(t) {
  return String(t).split("\n").map(l => l.trim()).filter(Boolean).slice(0, 80).flatMap(l => {
    const [a, ...b] = l.split("|"), h = b.join("|").trim(); let n = a.trim(), m;
    if ((m = n.match(/^pauza\s*(\d+)?/i))) return [{ n: "Pauza", s: Math.min(600, +m[1] || 30), rest: true }];
    if ((m = n.match(/^(.*?)\s*(\d+)\s*[x×]\s*(\d+)\s*s$/i)) && m[1]) { const k = Math.min(10, +m[2]); return Array.from({ length: k }, (_, i) => [{ n: m[1] + (k > 1 ? " " + (i + 1) + ". série" : ""), s: Math.min(3600, +m[3]), h }, ...(i < k - 1 ? [{ n: "Pauza", s: 45, rest: true }] : [])]).flat(); }
    if ((m = n.match(/^(.*?)\s*(\d+)\s*[x×]\s*(\d+)$/i)) && m[1]) { const k = Math.min(10, +m[2]); return Array.from({ length: k }, (_, i) => [{ n: m[1] + (k > 1 ? " " + (i + 1) + ". série" : ""), r: Math.min(200, +m[3]), h }, ...(i < k - 1 ? [{ n: "Pauza", s: 60, rest: true }] : [])]).flat(); }
    if ((m = n.match(/^(.*?)\s*(\d+)\s*[x×]$/i)) && m[1]) return [{ n: m[1], r: Math.min(200, +m[2]), h }];
    if ((m = n.match(/^(.*?)\s*(\d+)\s*min$/i)) && m[1]) return [{ n: m[1], s: Math.min(3600, +m[2] * 60), h }];
    if ((m = n.match(/^(.*?)\s*(\d+)\s*s$/i)) && m[1]) return [{ n: m[1], s: Math.min(3600, +m[2]), h }];
    return [{ n, r: 10, h }];
  });
}
export function WorkoutSheet({ id, close }) {
  const s = useStore(), w = s.workouts.find(q => q.id === id), [n, setN] = useState(w ? w.name : ""), [t, setT] = useState(w ? toText(w) : ""), [ed, setEd] = useState(!w), it = fromText(t), base = id === "rozhybat";
  const save = () => { update(q => { const y = { ...(w || {}), id: id || uid(), name: n.trim(), items: it }; q.workouts = w ? q.workouts.map(k => k.id === id ? y : k) : [...q.workouts, y]; }); toast("Uloženo"); w ? setEd(false) : close(); };
  return html`<${Sheet} title=${w ? w.name : "Nová sestava"} onClose=${close}>
    ${!ed ? html`${w.note && html`<p>${w.note}</p>`}<ol class="moves">${w.items.filter(i => !i.rest).map(i => html`<li><b>${i.n}</b><em>${i.s ? i.s + N + "s" : i.r + "×"}</em>${i.h && html`<small>${i.h}</small>`}</li>`)}</ol>
      <${Btn} onClick=${() => { close(); start("trenink", id); }}>Začít, ${len(w)}${N}min<//><div class="duo"><button type="button" class="link" onClick=${() => setEd(true)}>Přepsat</button>${!base && html`<button type="button" class="link" onClick=${() => { update(q => { q.workouts = q.workouts.filter(k => k.id !== id); q.reg.morning = q.reg.morning.map(k => k.workout === id ? { ...k, workout: "rozhybat" } : k); }); toast("Sestava smazaná"); close(); }}>Smazat</button>`}</div>`
      : html`<${Field} label="Název"><input type="text" maxlength="40" value=${n} placeholder="Cviky od fyzia" onInput=${e => setN(e.target.value)} /><//>
      <${Field} label="Cviky, každý na nový řádek" sub="Píše se to takhle: Most 40s, Klik o zeď 3x10, Pauza 30s. Za svislítko | můžeš dát poznámku."><textarea rows="10" value=${t} onInput=${e => setT(e.target.value)}></textarea><//>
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
