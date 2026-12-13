/* Večerní uzávěrka, návrat po tichu a den, kdy to nejde. */
import { html, useState, useRef } from "../../vendor/preact-htm.js";
import { state, useStore, update, D } from "../store.js";
import { day, grade, tape, walk, week, morning, silentRun, canCatch, lowMood, wakeAt, wakePlan, jokerFree, TYPES } from "../logic.js";
import { today, add, diff, hm, tm, dow, short, long, isTime, monday } from "../time.js";
import { pl, N, cz, cz0, km as fkm, dni, uid } from "../text.js";
import { Icon, Btn, Tape, Ruler, Scale, Seg, Tick, over, go, copy, audioOn, click, calm, Quote, More, toast } from "../ui.js";
import { QUOTES, quote } from "../data/quotes.js";
import { hero } from "../hero.js";
import { Ups } from "./hero.js";
import { start } from "./run.js";
import { Voice } from "./voice.js";
import { saveBackup } from "./me.js";
import { MARKS } from "../data/defaults.js";

/* ---------- zpráva parťákovi ---------- */
export const sms = (p, text) => "sms:" + p.phone.replace(/[^\d+]/g, "") + "?&body=" + encodeURIComponent(text);
export const silentText = (s, n) => `Ahoj, slíbil jsem, že ti napíšu, když zmizím z režimu. ${n === 1 ? "Včera" : "Poslední " + n + " " + pl(n, "den", "dny", "dní")} jsem se neozval ani sám sobě. Zeptej se mě večer, jestli už zase jedu. ${s.cfg.partner.me || ""}`.trim();
export const lowText = s => `Ahoj, dneska mi není dobře. Nemusíš nic řešit, jen se mi prosím ozvi. ${s.cfg.partner.me || ""}`.trim();

/* ---------- zpráva pro Clauda ---------- */
export function report(s, d) {
  const x = day(s, d), t = tape(s, d), m = morning(s, d), w = walk(s, d), ms = x.missions || [], z = day(s, add(d, 1));
  return ["Gamechanger, " + long(d).replace(/ /g, " ") + ": " + (x.res === "full" ? "plný den" : x.res === "min" ? "držený den" : x.res === "zero" ? "nic moc, ale nahlášeno" : "neuzavřeno") + ", metr " + t.len + " cm" + (t.reserve != null ? ", rezerva " + t.reserve : ""),
    "Ráno " + m.n + " z " + m.of + (x.startedAt ? ", start " + tm(x.startedAt) : "") + (x.km != null ? ", ušel " + cz(x.km) + " km" : "") + (w ? " (celkem " + cz(w.total) + ")" : "") + (x.sleep != null ? ", spánek " + cz0(x.sleep) + " h" : ""),
    [x.energy != null ? "energie " + x.energy : "", x.mood != null ? "nálada " + x.mood : ""].filter(Boolean).join(", "),
    ms.length ? "Mise: " + ms.map(q => (q.done ? "hotovo " : "NE ") + q.t).join("; ") : "Bez misí",
    x.text ? "Poznámka: " + x.text : "",
    (z.missions || []).length ? "Zítra: " + z.missions.map(q => q.t).join("; ") : ""].filter(Boolean).join("\n");
}

/* ---------- uzávěrka krok za krokem ---------- */
export function Close({ date }) {
  const s = useStore(), td = today(), d = date || td, late = d !== td, nx = add(d, 1), x = day(s, d), w = walk(s, d);
  const [i, setI] = useState(0), box = useRef();
  const [km, setKm] = useState(x.km || 0), [en, setEn] = useState(x.energy), [mo, setMo] = useState(x.mood), [txt, setTxt] = useState(x.text || ""), [ppl, setPpl] = useState(x.ppl), [sl, setSl] = useState(null);
  const open = (x.missions || []).filter(m => !m.done), [fate, setFate] = useState(() => Object.fromEntries(open.map(m => [m.id, "zitra"])));
  const z = day(s, nx), keep = (z.missions || []).map(m => m.t);
  const [ty, setTy] = useState(z.type || "bezny"), [kp, setKp] = useState(z.plan || "");
  const [ms, setMs] = useState(null), [wake, setWake] = useState(wakeAt(s, nx)), [note, setNote] = useState(z.note || "");
  const [change, setChange] = useState((s.weeks[monday(d)] || {}).change || ""), [kg, setKg] = useState(s.cfg.weight || 70), [kgOn, setKgOn] = useState(false);
  const sunday = dow(d) === 6, wk = sunday ? week(s, d, d) : null;
  const done = !!x.closedAt, seen = useRef(null);
  const left = open.filter(m => fate[m.id] === "zitra").map(m => m.t), want = [...new Set(late ? [...keep, ...left] : [...left, ...keep])];
  const carry = () => { const a = want.slice(0, 3); while (a.length < 3) a.push(""); return a; };
  const list = ms || carry(), used = list.map(t => t.trim()).filter(Boolean);
  const pool = [...want.map(t => ({ t })), ...s.bag].filter((b, k, a) => !used.includes(b.t) && a.findIndex(q => q.t === b.t) === k).sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1);

  const pages = [
    ["km", html`<h1>${late ? "Kolik jsi včera ušel?" : "Kolik jsi dnes ušel?"}</h1><p>${w && !w.over ? "Plán byl " + fkm(w.target) + "." : "Všechno dohromady, i se psy a do obchodu."}</p><${Ruler} key=${"km" + d} min=${0} max=${40} step=${0.1} value=${km} unit="km" label="Kilometry" show=${v => cz(v)} onChange=${setKm} />`],
    ["tělo", html`<h1>Jak ti bylo?</h1><${Scale} label="Energie" value=${en} onChange=${setEn} lo="nula" hi="plná" /><${Scale} label="Nálada" value=${mo} onChange=${setMo} lo="na dně" hi="skvělá" />
      ${x.sleep == null && html`<div class="field"><span>${late ? "Kolik jsi ten den spal?" : "Kolik jsi spal dnes v noci?"}</span>${sl == null ? html`<button type="button" class="link" onClick=${() => setSl(8)}>Zapsat spánek</button>` : html`<${Ruler} min=${0} max=${14} step=${0.25} major=${4} px=${18} value=${sl} unit="h" label="Hodiny spánku" onChange=${setSl} />`}</div>`}
      <div class="field"><span>Viděl ses nebo mluvil s někým mimo domov?</span><${Seg} label="S někým mimo domov" value=${ppl} options=${[[0, "Ne"], [1, "Ano"]]} onChange=${setPpl} /></div>
      <label class="field"><span>Dnešek jednou větou</span><textarea rows="2" maxlength="400" value=${txt} placeholder="Nemusíš" onInput=${e => setTxt(e.target.value)}></textarea></label>`],
    (x.missions || []).length && ["mise", html`<h1>${open.length ? "Co s těmi zbylými?" : "Mise máš všechny"}</h1><ul class="rows">${x.missions.map(m => html`<li key=${m.id}><div class="row"><span class="rt"><b>${m.t}</b></span><${Tick} on=${m.done} label=${m.t} onClick=${() => update(q => { const y = D(q, d); y.missions = y.missions.map(k => k.id === m.id ? { ...k, done: k.done ? false : hm() } : k); })} /></div>
      ${!m.done && html`<div class="fate" role="radiogroup" aria-label=${"Co s misí " + m.t}>${[["zitra", "Zítra"], ["bag", "Do zásobníku"], ["pryc", "Zahodit"]].map(([k, t]) => html`<button type="button" role="radio" aria-checked=${(fate[m.id] || "zitra") === k} onClick=${() => { setMs(null); setFate(f => ({ ...f, [m.id]: k })); }}>${t}</button>`)}</div>`}</li>`)}</ul>`],
    sunday && ["tyden", html`<h1>Týden za tebou</h1><${WeekSum} w=${wk} /><label class="field"><span>Jedna změna na příští týden</span><input type="text" maxlength="120" value=${change} placeholder="Třeba: v posteli do jedenácti" onInput=${e => setChange(e.target.value)} /></label>
      ${(!s.backup || diff(s.backup, d) > 6) && html`<button type="button" class="link" onClick=${saveBackup}>Uložit zálohu dat</button>`}
      ${kgOn ? html`<${Ruler} min=${40} max=${150} step=${0.1} px=${9} value=${kg} unit="kg" label="Váha" show=${v => cz(v)} onChange=${setKg} />` : html`<button type="button" class="link" onClick=${() => setKgOn(true)}>Zapsat váhu</button>`}`],
    ["zitra", html`<h1>${late ? "Tři věci na dnešek" : "Tři věci na zítra"}</h1><p>První je ta, které se vyhýbáš.</p>${list.map((t, k) => html`<input key=${k} class="in" type="text" maxlength="140" value=${t} aria-label=${k + 1 + ". mise"} placeholder=${["První mise", "Druhá", "Třetí"][k]} onInput=${e => { const a = [...list]; a[k] = e.target.value; setMs(a); }} />`)}
      ${pool.length > 0 && used.length < 3 && html`<div class="chips" aria-label="Ze zásobníku">${pool.slice(0, 8).map(b => html`<button type="button" onClick=${() => { const a = [...list], k = a.findIndex(t => !t.trim()); if (k >= 0) { a[k] = b.t; setMs(a); } }}>${b.t}${b.due ? html` <small>${short(b.due)}</small>` : ""}</button>`)}</div>`}
      <div class="field"><span>Jaký bude ${late ? "dnešek" : "zítřek"}?</span><${Seg} label="Typ dne" value=${ty} options=${TYPES} onChange=${setTy} /></div>
      <label class="field"><span>Kdy a kde se pustíš do první mise?</span><input type="text" maxlength="120" value=${kp} placeholder="Když dojím oběd, sednu k tomu" onInput=${e => setKp(e.target.value)} /></label>
      ${!late && html`<label class="field side"><span>Budíček</span><input type="time" value=${wake} onInput=${e => isTime(e.target.value) && setWake(e.target.value)} /></label>`}`],
    !late && ["vzkaz", html`<h1>Tohle tě ráno vzbudí</h1><${Quote} q=${quote(s, nx)} /><button type="button" class="link" onClick=${() => update(q => { const n = D(q, nx), ok = QUOTES.map((x, k) => k).filter(k => !QUOTES[k].h && QUOTES[k] !== quote(q, nx)); n.q = ok[Math.floor(Math.random() * ok.length)]; })}>Vylosovat jinou</button><label class="field"><span>Poznámka pro sebe, když chceš</span><textarea rows="2" maxlength="300" value=${note} placeholder="Co ti dneska běželo hlavou" onInput=${e => setNote(e.target.value)}></textarea></label><${More} title="Nahrát si hlasový vzkaz"><${Voice} day=${nx} /><//>`]
  ].filter(Boolean);
  const last = i === pages.length - 1, at = useRef(0), hop = n => { if (Date.now() - at.current < 300) return; at.current = Date.now(); setI(n); box.current && box.current.scrollTo(0, 0); };

  const finish = () => {
    audioOn(); seen.current = tape(state, td).len;
    update(q => {
      const y = D(q, d);
      Object.assign(y, { km, energy: en, mood: mo, text: txt.trim() }); if (sl != null) y.sleep = sl; if (ppl != null) y.ppl = ppl;
      /* Co se na zítřek nevešlo, nezmizí, ale počká v zásobníku. */
      for (const t of [...open.filter(m => fate[m.id] === "bag").map(m => m.t), ...want]) if (!used.includes(t) && !q.bag.some(b => b.t === t)) q.bag = [...q.bag, { id: uid(), t }];
      const n = D(q, nx), old = n.missions || [];
      n.missions = used.map(t => old.find(m => m.t === t) || { id: uid(), t, done: false });
      if (ty === "bezny") delete n.type; else n.type = ty;
      if (kp.trim()) n.plan = kp.trim(); else delete n.plan;
      q.bag = q.bag.filter(b => !used.includes(b.t));
      if (!late) { n.wake = wake === wakePlan(q, nx) ? undefined : wake; n.note = note.trim(); }
      if (sunday) { q.weeks = { ...q.weeks, [monday(d)]: { change: change.trim(), kg: kgOn ? kg : undefined } }; if (kgOn) { y.kg = kg; q.cfg.weight = kg; } }
      y.res = grade(q, d); y.closedAt = hm(); if (late) { y.late = true; y.closedAt = "23:00"; }
      if (late) q.ack = d; y.lvl = hero(q, d).a;
    });
    setTimeout(() => click(2), calm() ? 0 : 620);
  };
  if (done && seen.current != null) return html`<${Closed} d=${d} from=${seen.current} late=${late} />`;
  const [id, page] = pages[Math.min(i, pages.length - 1)];
  return html`<section class="wiz" ref=${box}>
    <div class="wtop">${i > 0 ? html`<button type="button" class="ib flip" aria-label="Zpět" onClick=${() => hop(i - 1)}><${Icon} n="go" /></button>` : html`<span class="ib"></span>`}<ol>${pages.map((_, k) => html`<li class=${k < i ? "d" : k === i ? "n" : ""}></li>`)}</ol><button type="button" class="ib" aria-label="Zavřít" onClick=${() => over(null)}><${Icon} n="x" /></button></div>
    <div class="wbody" key=${id}>${page}</div>
    <div class="wfoot"><${Btn} onClick=${() => last ? finish() : hop(i + 1)}>${last ? (late ? "Uzavřít včerejšek" : "Uzavřít den") : "Dál"}<//></div>
  </section>`;
}

export const WeekSum = ({ w }) => html`<dl class="sum">
  <div><dt>Držené dny</dt><dd>${w.held} z ${w.days}</dd></div><div><dt>Ušel jsi</dt><dd>${fkm(w.km)}</dd></div>
  ${w.energy != null && html`<div><dt>Energie</dt><dd>${cz(w.energy)} z 10</dd></div>`}${w.sleep != null && html`<div><dt>Spánek</dt><dd>${cz(w.sleep)}${N}h</dd></div>`}
  <div><dt>Mise</dt><dd>${w.done} z ${w.of}</dd></div>${w.worst && w.worst[1] > 1 && html`<div><dt>Nejčastěji vypadlo</dt><dd>${w.worst[0]}, ${w.worst[1]}×</dd></div>`}</dl>`;

function Closed({ d, from, late }) {
  const s = useStore(), td = today(), x = day(s, d), t = tape(s, td), z = day(s, add(d, 1)), n = t.len, up = x.res !== "zero", marks = [...MARKS, ...s.marks].filter(m => m.at === n && n > from), p = s.cfg.partner, t0 = useRef(Date.now()).current;
  return html`<section class="wiz end"><div class="wbody">
      <div class="bigtape"><${Tape} len=${n} from=${from} h=${96} /><b>${n}</b></div>
      <h1>${up ? (x.res === "full" ? "Plný den" : "Držíš") : "Metr dnes stojí"}</h1>
      <p>${up ? "Metr je na " + n + N + "cm." + (t.streak > 1 ? " V kuse držíš " + dni(t.streak) + "." : "") : "Minimum dnes nebylo. Nahlásil jsi to, takže se nic nezasouvá."}${t.reserve != null ? " Rezerva " + dni(t.reserve) + "." : ""}</p>
      <${Ups} d=${d} />
      ${marks.map(m => html`<p class="mark">Značka ${n}${N}cm: ${m.t}</p>`)}
      ${!late && html`<div class="next"><b>${"Zítra v " + tm(wakeAt(s, add(d, 1)))}</b>${(z.missions || []).length > 0 && html`<span>${z.missions[0].t}</span>`}</div>`}
      ${lowMood(s, td) && html`<${Help} />`}
    </div><div class="wfoot"><${Btn} onClick=${() => { if (Date.now() - t0 < 500) return; over(null); go("dnes"); }}>${late ? "Jdu na dnešek" : "Dobrou"}<//>${up && !late && p.phone && html`<a class="btn soft" href=${sms(p, "Dneska držím. Metr je na " + n + " cm." + (p.me ? " " + p.me : ""))}>Pochlubit se: ${p.name || "parťák"}</a>`}${!late && html`<button type="button" class="link mid" onClick=${() => copy(report(s, d), "Zkopírováno. Vlož to Claudovi do chatu.")}>Zkopírovat zprávu pro Clauda</button>`}</div></section>`;
}

/* ---------- pomoc, když je fakt zle ---------- */
export const Help = () => { const s = useStore(), p = s.cfg.partner; return html`<div class="help"><b>Poslední dny jsou těžké.</b><p>Řekni o tom někomu dneska, ne až to přejde. Když nálada drží nízko přes dva týdny, zajdi k praktikovi nebo psychologovi. Když tě napadá si ublížit, zavolej hned.</p>
  <div class="calls">${p.phone && html`<a href=${sms(p, lowText(s))}>Napsat: ${p.name || "parťák"}</a>`}<a href="tel:116123">116 123, nonstop a zdarma</a><a href="tel:155">155, záchranka</a></div></div>`; };

/* ---------- návrat po tichu: metr se před očima zasune ---------- */
export function Return() {
  const s = useStore(), td = today(), run = silentRun(s, td), n = useRef(run).current, t = tape(s, td), p = s.cfg.partner, catchUp = canCatch(s, td);
  const had = useRef(tape(s, add(td, -n - 1)).len).current;
  const ok = f => { update(q => { q.ack = add(td, -1); }); over(null); f && f(); };
  return html`<section class="wiz end"><div class="wbody">
      <div class="bigtape"><${Tape} len=${t.len} from=${had} h=${96} /><b>${t.len}</b></div>
      <h1>${n === 1 ? "Včera ticho" : dni(n) + " ticha"}</h1>
      <p>${had > t.len ? "Metr se zasunul z " + had + " na " + t.len + N + "cm. Vytáhneš ho zpátky po jednom." : "Metr je na nule. Dneska večer vytáhneš první centimetr."}</p>
      ${s.cfg.why && html`<p class="why">„${s.cfg.why}“</p>`}
      ${catchUp && html`<p>Včerejšek jde do poledne dohnat. Když jsi něco splnil a jen to nezapsal, uzavři ho.${jokerFree(s, add(td, -1)) ? " Nebo na něj vezmi žolík a metr se nehne." : ""}</p>`}
      ${run >= 2 && html`<p>První držený den po pauze přidá rovnou 2${N}cm.</p>`}
      ${run >= 2 && p.phone && html`<a class="btn line" href=${sms(p, silentText(s, run))}>Splnit slib a napsat: ${p.name || "parťák"}</a>`}
    </div><div class="wfoot">
      <${Btn} onClick=${() => ok(() => morning(s, td).done ? go("dnes") : start("rano"))}>Vracím se, hned<//>
      ${catchUp && html`<${Btn} kind="line" onClick=${() => over("close", { date: add(td, -1) })}>Dohnat včerejšek<//>`}
      ${catchUp && jokerFree(s, add(td, -1)) && html`<${Btn} kind="line" onClick=${() => { update(q => { const y = D(q, add(td, -1)); y.skip = "zolik"; y.why = "Zapomenutá uzávěrka"; }); ok(); toast("Žolík na včerejšek použitý, série běží"); }}>Na včerejšek žolík<//>`}
      <button type="button" class="link mid" onClick=${() => ok(() => go("dnes"))}>Nejdřív se podívám, co mě čeká</button>
    </div></section>`;
}

/* ---------- dneska to nejde ---------- */
const WHY = {
  bolest: ["Bolí to", "Dneska jen minimum: okno, voda, pár kroků. Cviky vynech. Když se to nelepší, zavolej doktorovi."],
  nemoc: ["Jsem nemocný", "Lež a pij. Minimum zvládneš i doma a den se počítá."],
  migrena: ["Mám migrénu", "Dneska minimum nebo volno, nic se nedohání. Najez se hned, okno dnes neplatí. Tma, voda a klid."],
  hlava: ["Hlava nechce", "Dneska stačí tři malé věci. A jedna zpráva někomu, komu věříš."],
  cas: ["Nestíhám", "Minimum je deset minut. Radši těch deset než nic."]
};
export function Cant() {
  const s = useStore(), td = today(), [w, setW] = useState(null), p = s.cfg.partner;
  const set = () => { update(q => { const x = D(q, td); x.mode = "mini"; x.reason = w; q.run = null; }); start("rano", undefined, { play: false }); };
  const free = jokerFree(s, td), left = tape(s, td).reserve;
  const skip = k => { update(q => { const x = D(q, td); x.skip = k; x.why = WHY[w][0]; x.reason = w; q.run = null; }); over(null); toast(k === "zolik" ? "Žolík použitý, série běží" : "Den z rezervy, série běží"); };
  return html`<section class="wiz"><div class="wtop"><span class="ib"></span><span></span><button type="button" class="ib" aria-label="Zavřít" onClick=${() => over(null)}><${Icon} n="x" /></button></div>
    <div class="wbody"><h1>${w ? WHY[w][0] : "Co se děje?"}</h1>
      ${!w && html`<div class="pick">${Object.entries(WHY).map(([k, v]) => html`<button type="button" onClick=${() => setW(k)}>${v[0]}<${Icon} n="go" s="20" /></button>`)}</div>`}
      ${w && html`<p>${WHY[w][1]}</p>`}
      ${w === "bolest" && html`<div class="help"><b>Tohle nerozcvičuj a hned volej 155:</b><p>Po úrazu hlavy: bolest hlavy, která se pořád zhoršuje, opakované zvracení, zmatenost, porucha řeči, křeče, slabost nebo necitlivost, jedna zornička větší, nejde tě probudit.</p><p>U zad: necitlivost v rozkroku, náhlá slabost nohou, nejde se vymočit nebo to neudržíš.</p><div class="calls"><a href="tel:155">155, záchranka</a></div></div>`}
      ${w === "hlava" && html`<div class="help"><b>Když je to horší než jen únava</b><p>Když tě napadá si ublížit nebo se to nedá vydržet, zavolej hned.</p><div class="calls">${p.phone && html`<a href=${sms(p, lowText(s))}>Napsat: ${p.name || "parťák"}</a>`}<a href="tel:116123">116 123, nonstop a zdarma</a></div></div>`}
    </div>
    ${w && html`<div class="wfoot"><${Btn} onClick=${set}>Dám minimum, 10 minut<//>${free ? html`<${Btn} kind="line" onClick=${() => skip("zolik")}>Vzít si žolík, máš 1 na týden<//>` : left > 0 && html`<${Btn} kind="line" onClick=${() => skip("rezerva")}>Vzít den z rezervy, zbývá ${dni(left)}<//>`}<button type="button" class="link mid" onClick=${() => setW(null)}>Zpět</button></div>`}
  </section>`;
}
