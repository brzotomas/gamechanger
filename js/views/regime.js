/* Režim: tady si ho nastavíš ty. Appka ho pak jen drží. */
import { html, useState, useEffect, useRef } from "../../vendor/preact-htm.js";
import { state, useStore, update, setWake } from "../store.js";
import { DD, tm, isTime, mins, today } from "../time.js";
import { wakePlan } from "../logic.js";
import { N, uid } from "../text.js";
import { TONES } from "../data/lines.js";
import { pings } from "../schedule.js";
import { pushOn } from "../cloud.js";
import { free } from "../moves.js";
import { Icon, Btn, Sheet, Field, Switch, Seg, Ruler, sheet, toast } from "../ui.js";

/* Posun bloků se počítá až po zavření kolečka, ne při každém otočení. */
function Wake() {
  const s = useStore(), [t, set] = useState(wakePlan(s, today())), r = useRef(t), put = () => isTime(r.current) && r.current !== wakePlan(state, today()) && update(q => { setWake(q, r.current); q.reg.ramp = null; });
  useEffect(() => put, []);
  return html`<label class="wake"><span class="vh">Budíček</span><input type="time" value=${t} onInput=${e => { r.current = e.target.value; set(e.target.value); }} onBlur=${put} /></label>`;
}
const minText = n => n ? n + N + "min" : "";
export function Regime() {
  const s = useStore(), full = s.reg.morning.filter(x => x.mini !== "only"), total = full.reduce((a, x) => a + x.min, 0), mini = s.reg.morning.filter(x => x.mini !== "full"), mt = mini.reduce((a, x) => a + x.min, 0);
  const blocks = [...s.reg.blocks].sort((a, b) => mins(a.time) - mins(b.time)), p = s.cfg.partner;
  return html`<div class="page"><header class="case"><div class="top"><h1>Režim</h1></div></header>
    <section><div class="hd"><h2>Ráno</h2><${Wake} /></div>
      ${s.reg.ramp && mins(wakePlan(s, today())) > mins(s.reg.ramp.to) && html`<p class="mut">Budíček se posouvá o ${s.reg.ramp.step}${N}minut každé ${s.reg.ramp.every}${N}dny až na ${tm(s.reg.ramp.to)}. <button type="button" class="link in" onClick=${() => { update(q => { setWake(q, wakePlan(q, today())); q.reg.ramp = null; }); toast("Posun je zastavený"); }}>Zastavit</button></p>`}
      <p class="mut">${total}${N}minut krok za krokem. Minimum na blbý den má ${mt}${N}minut.</p>
      <ol class="rows">${s.reg.morning.map(x => html`<li key=${x.id}><button type="button" class="row edit" onClick=${() => sheet("step", { id: x.id })}><span class="rt"><b>${x.name}</b><small>${x.mini === "only" ? "Jen v minimu" : x.mini === "both" ? "I v minimu" : "Jen v celém ránu"}</small></span><em>${minText(x.min)}</em><${Icon} n="go" s="18" /></button></li>`)}</ol>
      <button type="button" class="add" onClick=${() => sheet("step", {})}><${Icon} n="plus" s="20" />Přidat krok</button></section>
    <section><h2>Přes den</h2><p class="mut">Klíčové věci rozhodují o tom, jestli je den plný.</p>
      <ol class="rows">${blocks.map(b => html`<li key=${b.id}><button type="button" class="row edit" onClick=${() => sheet("blockedit", { id: b.id })}><time>${tm(b.time)}</time><span class="rt"><b>${b.name}</b><small>${[b.key ? "Klíčové" : "", b.days && b.days.length < 7 ? b.days.map(d => DD[d]).join(", ") : ""].filter(Boolean).join(", ")}</small></span><em>${minText(b.min)}</em><${Icon} n="go" s="18" /></button></li>`)}</ol>
      <button type="button" class="add" onClick=${() => sheet("blockedit", {})}><${Icon} n="plus" s="20" />Přidat blok</button></section>
    <section><h2>Pravidla</h2>
      <${Field} label="Odměna, která je zamčená, dokud nemáš ráno a první misi"><input type="text" maxlength="40" value=${s.cfg.reward} onInput=${e => update(q => { q.cfg.reward = e.target.value; })} /><//>
      <div class="field"><span>Jak na tebe mluvit</span><${Seg} label="Tón" value=${s.cfg.tone} options=${TONES.map((t, i) => [i, t])} onChange=${v => update(q => { q.cfg.tone = v; })} /></div></section>
    <section><h2>Když zmizíš</h2><ol class="ladder">
      <li><b>1 den ticha</b><span>Metr se zasune o centimetr. Appka se dál nestaví, dokud ho nevytáhneš zpátky.</span></li>
      <li><b>2 dny ticha</b><span>${p.phone ? "Při návratu pošleš zprávu: " + (p.name || "parťák") + "." : "Při návratu pošleš zprávu člověku, kterého si vybereš."}</span><button type="button" class="link" onClick=${() => sheet("partner")}>${p.phone ? "Změnit" : "Vybrat člověka"}</button></li>
      <li><b>3 dny ticha</b><span>${pushOn() ? "Oznámení chodí častěji a nedají ti pokoj. Zámek na sítě přibude na třetím centimetru." : "Tvrdší oznámení, jakmile je zapneš v nastavení. Zámek na sítě přibude na třetím centimetru."}</span></li></ol></section>
  </div>`;
}

export function StepSheet({ id, close }) {
  const s = useStore(), i = s.reg.morning.findIndex(x => x.id === id), old = s.reg.morning[i], [x, set] = useState(old ? { ...old } : { id: uid(), name: "", hint: "", min: 5, mini: "full" }), ch = p => set(q => ({ ...q, ...p })), can = s.workouts.filter(w => free(s, w));
  const save = () => { update(q => { const a = [...q.reg.morning], y = { ...x, name: x.name.trim(), hint: x.hint.trim() }; if (old) a[i] = y; else a.push(y); q.reg.morning = a; }); toast("Uloženo"); close(); };
  const move = d => update(q => { const a = [...q.reg.morning], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; q.reg.morning = a; });
  return html`<${Sheet} title=${old ? "Krok rána" : "Nový krok"} onClose=${close}>
    <${Field} label="Název"><input type="text" maxlength="40" value=${x.name} placeholder="Studená sprcha" onInput=${e => ch({ name: e.target.value })} /><//>
    <${Field} label="Co přesně udělat"><input type="text" maxlength="120" value=${x.hint} onInput=${e => ch({ hint: e.target.value })} /><//>
    <div class="field"><span>Jak dlouho</span><${Ruler} min=${0} max=${90} step=${1} major=${5} px=${15} value=${x.min} unit="min" label="Minuty" onChange=${v => ch({ min: v })} /></div>
    <div class="field"><span>Kdy se dělá</span><${Seg} label="Kdy se dělá" value=${x.mini} options=${[["full", "Celé ráno"], ["both", "Vždycky"], ["only", "Jen minimum"]]} onChange=${v => ch({ mini: v })} /></div>
    <div class="field"><span>Co to je</span><${Seg} label="Druh" value=${x.kind || ""} options=${[["", "Návyk"], ["walk", "Chůze"], ["workout", "Cviky"]]} onChange=${v => ch({ kind: v || undefined, workout: v === "workout" ? x.workout || s.workouts[0].id : undefined })} /></div>
    ${x.kind === "workout" && can.length > 1 && html`<${Field} label="Která sestava"><select value=${x.workout} onChange=${e => ch({ workout: e.target.value })}>${can.map(w => html`<option value=${w.id}>${w.name}</option>`)}</select><//>`}
    <${Btn} disabled=${!x.name.trim()} onClick=${save}>Uložit<//>
    ${old && html`<div class="trio"><button type="button" class="ib" aria-label="Posunout dřív" disabled=${i === 0} onClick=${() => move(-1)}><${Icon} n="up" /></button><button type="button" class="ib" aria-label="Posunout později" disabled=${i === s.reg.morning.length - 1} onClick=${() => move(1)}><${Icon} n="down" /></button><span class="mut">${i + 1}. v pořadí</span><button type="button" class="link" onClick=${() => { update(q => { q.reg.morning = q.reg.morning.filter(k => k.id !== id); }); toast("Krok smazaný"); close(); }}>Smazat</button></div>`}
  <//>`;
}

export function BlockEdit({ id, close }) {
  const s = useStore(), old = s.reg.blocks.find(x => x.id === id), [x, set] = useState(old ? { ...old } : { id: uid(), name: "", hint: "", time: "18:00", min: 10, kind: "habit", key: false }), ch = p => set(q => ({ ...q, ...p })), shut = x.kind === "close", ds = x.days || [0, 1, 2, 3, 4, 5, 6];
  const save = () => { update(q => { const y = { ...x, name: x.name.trim(), hint: (x.hint || "").trim(), days: ds.length === 7 ? undefined : ds }; q.reg.blocks = old ? q.reg.blocks.map(b => b.id === id ? y : b) : [...q.reg.blocks, y]; }); toast("Uloženo"); close(); };
  return html`<${Sheet} title=${old ? "Blok dne" : "Nový blok"} onClose=${close}>
    <${Field} label="Název"><input type="text" maxlength="40" value=${x.name} placeholder="Strečink" onInput=${e => ch({ name: e.target.value })} /><//>
    ${!shut && html`<${Field} label="Poznámka"><input type="text" maxlength="120" value=${x.hint} onInput=${e => ch({ hint: e.target.value })} /><//>`}
    <label class="field side"><span>Čas</span><input type="time" value=${x.time} onInput=${e => isTime(e.target.value) && ch({ time: e.target.value })} /></label>
    ${!shut && html`<div class="field"><span>Co to je</span><${Seg} label="Druh" value=${x.kind} options=${[["habit", "Návyk"], ["walk", "Chůze"], ["food", "Jídlo"], ["mission", "Mise"], ["info", "Zarážka"]]} onChange=${v => ch({ kind: v })} /></div>
    <div class="field"><span>Dny</span><div class="days">${DD.map((d, k) => html`<button type="button" aria-pressed=${ds.includes(k)} onClick=${() => { const a = ds.includes(k) ? ds.filter(q => q !== k) : [...ds, k].sort(); if (a.length) ch({ days: a }); }}>${d}</button>`)}</div></div>
    ${x.kind === "info" ? html`<p class="mut">Zarážka jen ukazuje čas, neodškrtává se.</p>` : html`<${Switch} label="Klíčové" sub="Bez toho není den plný" on=${x.key} onChange=${v => ch({ key: v })} />`}
    <${Switch} label="Upozornit" sub=${"V " + tm(x.time) + " přijde oznámení"} on=${pings(x)} onChange=${v => ch({ ping: v })} />`}
    <${Btn} disabled=${!x.name.trim()} onClick=${save}>Uložit<//>
    ${old && !shut && html`<button type="button" class="link mid" onClick=${() => { update(q => { q.reg.blocks = q.reg.blocks.filter(b => b.id !== id); }); toast("Blok smazaný"); close(); }}>Smazat blok</button>`}
  <//>`;
}

export function PartnerSheet({ close }) {
  const s = useStore(), [p, set] = useState({ ...s.cfg.partner });
  return html`<${Sheet} title="Člověk, kterému napíšeš" onClose=${close}>
    <p>Když dva dny zmizíš, appka ti při návratu nachystá SMS. Odešleš ji ty. Číslo zůstane jen v telefonu.</p>
    <${Field} label="Jméno"><input type="text" maxlength="30" value=${p.name} onInput=${e => set({ ...p, name: e.target.value })} /><//>
    <${Field} label="Telefon"><input type="tel" maxlength="20" value=${p.phone} placeholder="+420" onInput=${e => set({ ...p, phone: e.target.value })} /><//>
    <${Field} label="Tvůj podpis pod zprávou"><input type="text" maxlength="30" value=${p.me} onInput=${e => set({ ...p, me: e.target.value })} /><//>
    <${Btn} disabled=${!!p.phone && p.phone.replace(/\D/g, "").length < 9} onClick=${() => { update(q => { q.cfg.partner = { ...p, phone: p.phone.trim() }; }); toast("Uloženo"); close(); }}>Uložit<//>
  <//>`;
}
