/* Jak to funguje a kam appka míří. Plán je v datech, takže ho mění Claude z chatu i ty tady. */
import { html, useState } from "../../vendor/preact-htm.js";
import { useStore, update } from "../store.js";
import { today, dm } from "../time.js";
import { uid } from "../text.js";
import { GUIDE, DONE } from "../data/guide.js";
import { Icon, Btn, Seg, More, Tick, over, toast, copy } from "../ui.js";

const GROUPS = [["you", "Na tobě"], ["res", "Výzkum na spuštění"], ["now", "Staví se teď"], ["next", "Potom"], ["idea", "Nápady"], ["done", "Hotovo"]];
export function Guide({ tab }) {
  const s = useStore(), [v, set] = useState(tab || "jak"), [t, setT] = useState("");
  const add = e => { e.preventDefault(); const x = t.trim(); if (!x) return; update(q => { q.road = [...q.road, { id: uid(), t: x, s: "idea", at: today(), me: true }]; }); setT(""); toast("Nápad je zapsaný"); };
  const list = k => s.road.filter(x => x.s === k), Item = ({ x }) => html`<li><div class="row"><span class="rt"><b>${x.t}</b>${(x.why || x.me) && html`<small>${x.why || "Tvůj nápad" + (x.at ? ", " + dm(x.at) : "")}</small>`}</span>${(x.s === "you" || x.s === "res") && html`<${Tick} on=${false} label=${x.t} onClick=${() => { update(q => { q.road = q.road.map(k => k.id === x.id ? { ...k, s: "done", prompt: undefined } : k); }); toast("Hotovo"); }} />`}${x.me && x.s === "idea" && html`<button type="button" class="ib" aria-label=${"Smazat " + x.t} onClick=${() => update(q => { q.road = q.road.filter(k => k.id !== x.id); })}><${Icon} n="x" s="18" /></button>`}</div>${x.prompt && html`<button type="button" class="btn soft mini cp" onClick=${() => copy(x.prompt, "Vlož ho do nového chatu a zapni Výzkum")}>Zkopírovat zadání</button>`}</li>`;
  return html`<section class="wiz me guide"><div class="wtop"><span class="ib"></span><b>Gamechanger</b><button type="button" class="ib" aria-label="Zavřít" onClick=${() => over(null)}><${Icon} n="x" /></button></div>
    <div class="wbody"><${Seg} label="Část" value=${v} options=${[["jak", "Jak to funguje"], ["plan", "Plán appky"]]} onChange=${set} />
    ${v === "jak" ? html`<div>${GUIDE.map(([h, p], i) => i ? html`<${More} title=${h}>${p.map(q => html`<p>${q}</p>`)}<//>` : html`<div class="first"><h2>${h}</h2><ol class="how">${p.map(q => html`<li>${q}</li>`)}</ol></div>`)}</div>` : html`
      <form class="idea" onSubmit=${add}><label class="field"><span>Napadlo tě něco?</span><input type="text" maxlength="160" placeholder="Chtěl bych, aby appka…" value=${t} onInput=${e => setT(e.target.value)} /></label><${Btn} type="submit" kind="soft" disabled=${!t.trim()}>Přidat nápad<//></form>
      ${GROUPS.map(([k, h]) => { const a = list(k); return (a.length > 0 || k === "done") && html`<div><h2>${h}</h2><ul class="rows">${a.map(x => html`<${Item} key=${x.id} x=${x} />`)}${k === "done" && DONE.map(d => html`<li><div class="row"><span class="rt">${d}</span></div></li>`)}</ul></div>`; })}`}
    </div></section>`;
}
