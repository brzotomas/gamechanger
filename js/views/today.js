/* Dnes: nahoře metr, pod ním jediná věc, která je teď na řadě, pak celý den. */
import { html, useState, useEffect } from "../../vendor/preact-htm.js";
import { useStore, update, D, toggleStep, toggleBlock, toggleMission, addMission, addKm } from "../store.js";
import { day, plan, morning, steps, nowCard, tape, walk, reward, rough, outcome, keys, wakeAt, TYPES, typeOf, need, week, kgAvg, weekBody, heroOn } from "../logic.js";
import { today, add, hm, tm, long, short, mins, nowMins, dm, diff, dow, monday } from "../time.js";
import { N, dni, km, cz, pl, uid, low, cap, list } from "../text.js";
import { line } from "../data/lines.js";
import { quote } from "../data/quotes.js";
import { HeroRow } from "./hero.js";
import { Icon, Btn, Tape, Scale, Ruler, Tick, Sheet, Field, Quote, Seg, over, sheet, go, cls, toast, copy } from "../ui.js";
import { start, focus, voice } from "./run.js";
import { useBlob } from "../blobs.js";
import { Push } from "./me.js";

const bodyText = (s, k) => { const b = weekBody(s, k); return ", pohyb " + b.min + " min" + (b.nights ? ", v posteli do 22:30 " + b.early + " z " + b.nights + " nocí, průměrně v " + tm(String(Math.floor(b.bed / 60)).padStart(2, "0") + ":" + String(b.bed % 60).padStart(2, "0")) : ""); };
const kgText = (s, td) => { const a = kgAvg(s, td), b = kgAvg(s, add(td, -7)); return a ? ", váha průměr " + cz(a.avg) + " kg" + (b ? " (minulý týden " + cz(b.avg) + " kg)" : "") : ""; };
/* Nedělní porada: zkopíruje krátký text s čísly týdne a otevře Clauda. Data si Claude přečte sám. */
const porada = (s, td) => {
  const w = week(s, td, td), k = monday(td);
  const t = "Gamechanger, týdenní porada za týden od " + short(k) + ": držené dny " + w.held + " z " + w.days + ", mise " + w.done + " z " + w.of + (w.mood != null ? ", nálada " + cz(w.mood) + " z 10" : "") + (w.energy != null ? ", energie " + cz(w.energy) + " z 10" : "") + bodyText(s, k) + kgText(s, td) + ". Začni tím, kolik minut pohybu a kolik nocí do 22:30, ne tím, co přidat. Do 25 cm žádné nové funkce ani rešerše, jen opravy. Projdi moje data v databázi a navrhni plán na další týden podle skillu gamechanger-vize.";
  copy(t, "Zkopírováno, vlož to do chatu"); update(q => { q.weeks = { ...q.weeks, [k]: { ...(q.weeks[k] || {}), porada: td } }; }); window.open("https://claude.ai/new", "_blank");
};

export function Today() {
  const s = useStore(), td = today(), x = day(s, td), t = tape(s, td), c = nowCard(s), rows = plan(s, td), now = nowMins(), soft = rough(s, td), w = walk(s, td), r = reward(s, td), v = useBlob("voice:" + td);
  useEffect(() => { if (v) { if (voice.dataset.url !== v) { voice.src = v; voice.dataset.url = v; voice.dataset.day = td; } } else if (voice.dataset.url) { voice.removeAttribute("src"); delete voice.dataset.url; delete voice.dataset.day; } }, [v, td]);
  const pre = td < s.cfg.start, line1 = rows.findIndex(q => q.time && mins(q.time) > now), open = !pre && !x.closedAt;
  return html`<div class="today">
    <header class="case"><div class="top"><div><h1>${cap(long(td))}</h1>${s.cfg.why && html`<p>${s.cfg.why}</p>`}</div><span class="duoib"><button type="button" class="ib" aria-label="Jak to funguje" onClick=${() => over("guide")}><${Icon} n="help" /></button><button type="button" class="ib" aria-label="Nastavení" onClick=${() => over("me")}><${Icon} n="ja" /></button></span></div>
      <button type="button" class="reel" onClick=${() => sheet("tape")} aria-label=${"Vytaženo " + t.len + " cm. Co to znamená?"}><${Tape} len=${t.len} /><span class="mouth"><b>${t.len}</b><small>cm</small></span></button></header>
    <p class="stat"><span>${pre ? "Start " + short(s.cfg.start) : t.streak > 1 ? "V kuse " + dni(t.streak) : t.len ? "Držíš" : t.path.length ? "Dnes zpátky na 1" : "Začínáš dnes"}</span>${t.reserve != null && !pre && html`<span class=${t.reserve < 10 ? "hot" : ""}>${t.reserve >= 0 ? "Rezerva " + dni(t.reserve) : "Chybí " + dni(-t.reserve)}</span>`}</p>

    <section class="now"><span class="pill">Teď, ${tm(hm())}</span><${Now} c=${c} soft=${soft} /></section>
    ${!pre && dow(td) === 6 && html`<section class="porada"><h2>Týdenní porada s Claudem</h2><p>${(s.weeks[monday(td)] || {}).porada ? "Hotovo. Co spolu schválíme, appka převezme sama." : "Deset minut. Projdeme tři čísla, co fungovalo a co drhlo, a dáme nejvýš tři cíle na další týden."}</p>${!(s.weeks[monday(td)] || {}).porada && html`<${Btn} onClick=${() => porada(s, td)}>Zkopírovat text a otevřít Clauda<//>`}</section>`}
    ${open && !x.skip && x.mode !== "mini" && (m => m != null && m <= 4)(day(s, add(td, -1)).mood) && html`<section><p class="noted">Včera byla nálada nízko. Dnes klidně jen minimum: deset minut něčeho příjemného, ideálně venku.</p><button type="button" class="link" onClick=${() => over("cant")}>Přepnout na minimum</button></section>`}

    <${Push} small />
    ${!pre && html`<section><div class="hd"><h2>Dnešek</h2>${x.mode === "mini" && open && html`<button type="button" class="link" onClick=${() => update(q => { D(q, td).mode = "full"; q.run = null; })}>Dám celý den</button>`}</div>
      ${open && !x.skip && html`<div class="field daytype"><${Seg} label="Typ dne" value=${typeOf(s, td)} options=${TYPES} onChange=${v => update(q => { D(q, td).type = v === "bezny" ? undefined : v; })} /></div><p class="mut">${(n => n.length ? "Na držený den chybí " + list(n) + "." : "Minimum máš. Zbývá večer uzavřít den.")(need(s, td))}</p>`}
      ${x.skip && open && html`<p class="lockrow ok"><${Icon} n="open" /><span><b>Dnes volno ${x.skip === "zolik" ? "na žolík" : "z rezervy"}.</b> Metr stojí a série běží.${x.why ? " Důvod: " + low(x.why) + "." : ""}</span></p><button type="button" class="link" onClick=${() => update(q => { const y = D(q, td); delete y.skip; delete y.why; })}>Přece jen něco dám</button>`}
      <ol class="rows plan">${rows.map((q, i) => html`${open && i === line1 && i > 0 && html`<li class="nowline" aria-hidden="true"><span>${tm(hm())}</span></li>`}<${Row} key=${q.id} q=${q} td=${td} open=${open} />`)}</ol>
      ${open && (x.missions || []).length < 3 && !rows.some(q => q.type === "pick") && html`<button type="button" class="add" onClick=${() => sheet("mission")}><${Icon} n="plus" s="20" />Přidat misi</button>`}
      <div class="tiles">${w && !w.over && html`<button type="button" class="kmrow" onClick=${() => sheet("km")}><span><b>${km(x.km || 0)}</b> z ${km(w.target)} na dnešek</span><span>Zapsat</span></button>`}
      ${!w && html`<button type="button" class="kmrow" onClick=${() => sheet("km")}><span><b>${km(x.km || 0)}</b> dnes</span><span>Zapsat</span></button>`}
      ${(x.bed || x.kroky) && html`<p class="kmrow info"><span><b>Z iPhonu</b> ${[x.bed && "spánek " + tm(x.bed.from) + " až " + tm(x.bed.to) + ", " + cz(x.sleep) + N + "h", x.kroky && x.kroky.toLocaleString("cs-CZ") + " kroků"].filter(Boolean).join(", ")}</span></p>`}
      ${s.cfg.kgDaily && html`<button type="button" class="kmrow" onClick=${() => sheet("vaha")}><span><b>${x.kg ? cz(x.kg) + N + "kg" : "Váha"}</b> ${x.kg ? (kgAvg(s, td) ? "průměr 7 dní " + cz(kgAvg(s, td).avg) + N + "kg" : "dnes") : "ráno po záchodě, než se napiješ"}</span><span>${x.kg ? "Opravit" : "Zapsat"}</span></button>`}
      ${open && html`<button type="button" class="kmrow" onClick=${() => sheet("pohyb")}><span><b>Pohyb</b> ${(x.train || []).length ? x.train.map(q => q.n).join(", ") : "plavání, chůze, rehab"}</span><span>Zapsat</span></button>`}</div>
    </section>`}

    ${!pre && heroOn(s, t) && html`<section><${HeroRow} open=${() => go("pokrok")} /></section>`}
    ${x.note && html`<section><h2>Včera sis poznamenal</h2><p class="noted">${x.note}</p></section>`}
    ${x.plan && open && html`<section><h2>Tvůj plán na hlavní misi</h2><p class="noted">${x.plan}</p></section>`}
    ${open && html`<section><${Energy} td=${td} /></section>
    <section><p class=${cls("lockrow", r.open && "ok")}><${Icon} n=${r.open ? "open" : "lock"} /><span><b>${s.cfg.reward}:</b> ${r.open ? "odemčeno. Zasloužíš si to." : "zamčeno. Chybí " + list(r.miss) + "."}</span></p>
      ${x.mode !== "mini" && !x.skip && html`<button type="button" class="link" onClick=${() => over("cant")}>Dneska to nejde</button>`}</section>`}
  </div>`;
}

function Now({ c, soft }) {
  const s = useStore(), td = today(), x = day(s, td), m = morning(s, td), st = steps(s, td), tone = s.cfg.tone;
  if (c.kind === "pre") { const z = day(s, s.cfg.start), n = diff(td, s.cfg.start); return html`<h2 class="h">${n === 1 ? "Zítra v " + tm(wakeAt(s, s.cfg.start)) : "Za " + dni(n)}</h2><p>${(z.missions || []).length ? "První mise: " + z.missions[0].t + "." : "Projdi si režim a uprav ho, ať sedí."}</p><${Btn} kind="soft" onClick=${() => go("rezim")}>Podívat se na režim<//>`; }
  if (c.kind === "closed") { const z = day(s, add(td, 1)); return html`<h2 class="h">${outcome(s, td) === "zero" ? "Dnešek je zapsaný" : "Dnešek držíš"}</h2><p>Zítra v ${tm(wakeAt(s, add(td, 1)))}${(z.missions || []).length ? ". První mise: " + z.missions[0].t + "." : "."} Teď telefon pryč.</p>`; }
  if (c.kind === "close") return html`<h2 class="h">Uzavři den</h2><p>${line("vecer", tone, td, soft)}</p><${Btn} onClick=${() => over("close")}>Uzavřít, 3 minuty<//>`;
  if (c.kind === "morning") {
    const nx = st.find(q => !(x.steps || {})[q.id]), on = m.n > 0 || (s.run && s.run.kind === "rano");
    if (c.late) return html`<h2 class="h">Ráno je pryč, den ne</h2><p>Deset minut a jsi zpátky ve hře.</p><${Btn} onClick=${() => start("rano", undefined, { mode: "mini", play: false })}>Dát deset minut<//><div class="duo"><button type="button" class="link" onClick=${() => start("rano")}>Dám celé ráno</button><button type="button" class="link" onClick=${() => over("deal")}>Nechce se mi</button></div>`;
    return html`${!m.n && html`<${Quote} q=${quote(s, td, soft)} />`}<h2 class="h">${nx ? nx.name : "Ráno"}</h2>${(m.n > 0 || (c.over && !soft && tone > 0)) && html`<p>${m.n ? m.n + " z " + m.of + " máš. Teď tohle." : tone > 1 ? "Budíček byl v " + tm(c.over) + ". Je " + tm(hm()) + ". Vstávej." : "Je " + tm(hm()) + ". Začni teď, zbytek dne se srovná."}</p>`}
      <${Btn} onClick=${() => start("rano")}>${on ? "Pokračovat" : "Jdu na to"}<//><div class="duo"><button type="button" class="link" onClick=${() => over("deal")}>Nechce se mi</button></div>`;
  }
  if (c.kind === "pick") return html`<h2 class="h">Vyber první misi</h2><p>Jedna věc, které se vyhýbáš. Dneska ji dáš první.</p><${Btn} onClick=${() => sheet("mission")}>Vybrat<//>`;
  if (c.kind === "mission") { const q = c.row.m; return html`<h2 class=${cls("h", q.t.length > 40 && "long")}>${q.t}</h2><p>${q.step ? "Teď jen: " + q.step : c.over && !soft && tone ? (tone > 1 ? "Mělo to být v " + tm(c.over) + ". Je " + tm(hm()) + ". Teď." : "Čeká to od " + tm(c.over) + ". Dej tomu pět minut.") : c.early ? "Jsi rozjetý. Dej ji hned a máš odpoledne klid." : line("mise", tone, td, soft)}</p><${Btn} onClick=${() => focus(q.id)}>${s.focus && s.focus.id === q.id ? "Zpátky k časovači" : "Začít, " + (s.cfg.focus || 25) + " minut"}<//><div class="duo"><button type="button" class="link" onClick=${() => { toggleMission(td, q.id, true); toast("Mise splněná"); }}>Už je hotová</button>${c.early ? html`<button type="button" class="link" onClick=${() => update(k => { const y = D(k, td); y.later = [...(y.later || []), q.id]; })}>${c.row.time ? "Nechat na " + tm(c.row.time) : "Až potom"}</button>` : html`<button type="button" class="link" onClick=${() => over("deal")}>Nechce se mi</button>`}</div>`; }
  if (c.kind === "block") { const b = c.row.block; return html`<h2 class="h">${b.name}</h2><p>${b.hint || "Je " + tm(hm()) + "."}</p><${Btn} onClick=${() => { if (b.kind === "walk") sheet("km", { id: b.id }); else { toggleBlock(td, b.id); toast("Splněno"); } }}>${b.kind === "walk" ? "Byl jsem venku" : "Hotovo"}<//>`; }
  if (c.kind === "next") return html`<h2 class="h">${c.wait > 90 ? "Máš volno" : "Za " + c.wait + N + pl(c.wait, "minutu", "minuty", "minut")}</h2><p>${"V " + tm(c.row.time) + " " + low(c.row.name) + "."}</p>`;
  return html`<h2 class="h">Máš hotovo</h2><p>Do uzávěrky v ${tm(c.at)} je to tvoje.</p>`;
}

function Row({ q, td, open }) {
  const s = useStore(), x = day(s, td), [ex, setEx] = useState(false);
  if (q.type === "morning") {
    const m = morning(s, td);
    return html`<li><div class="row"><time>${tm(q.time)}</time><button type="button" class="rt" aria-expanded=${ex} onClick=${() => setEx(!ex)}><b>Ráno</b><small>${m.n} z ${m.of}${x.mode === "mini" ? ", minimum" : ""}</small></button><${Tick} on=${q.done} label="Ráno" onClick=${() => q.done || !open ? setEx(true) : start("rano")} /></div>
      ${ex && html`<ul class="sub">${steps(s, td).map(k => html`<li key=${k.id}><span>${k.name}</span><${Tick} on=${(x.steps || {})[k.id]} label=${k.name} onClick=${() => toggleStep(td, k.id)} /></li>`)}</ul>`}</li>`;
  }
  if (q.type === "pick") return html`<li><div class="row"><time>${tm(q.time)}</time><button type="button" class="rt" onClick=${() => sheet("mission")}><b>${q.name}</b><small>Ještě není vybraná</small></button><button type="button" class="ib" aria-label="Vybrat misi" onClick=${() => sheet("mission")}><${Icon} n="plus" /></button></div></li>`;
  if (q.type === "mission") return html`<li><div class=${cls("row", q.done && "off")}><time>${q.time ? tm(q.time) : "kdykoli"}</time><button type="button" class="rt" onClick=${() => sheet("medit", { id: q.m.id })}><b>${q.name}</b><small>${["První mise", "Druhá mise", "Třetí mise"][q.n] || "Mise"}</small></button><${Tick} on=${q.done} label=${q.name} onClick=${() => toggleMission(td, q.m.id)} /></div></li>`;
  if (q.type === "close") return html`<li><div class=${cls("row", q.done && "off")}><time>${tm(q.time)}</time><button type="button" class="rt" disabled=${q.done} onClick=${() => over("close")}><b>${q.name}</b></button><${Tick} on=${q.done} label=${q.name} onClick=${() => !q.done && over("close")} /></div></li>`;
  const b = q.block, walkish = b.kind === "walk";
  if (q.type === "info") return html`<li><div class="row info"><time>${tm(q.time)}</time><button type="button" class="rt" onClick=${() => sheet("block", { id: b.id })}><b>${q.name}</b>${b.hint && html`<small>${b.hint}</small>`}</button></div></li>`;
  return html`<li><div class=${cls("row", q.done && "off")}><time>${tm(q.time)}</time><button type="button" class="rt" onClick=${() => b.kind === "food" ? go("jidlo") : walkish ? sheet("km", { id: b.id }) : sheet("block", { id: b.id })}><b>${q.name}</b>${b.hint && !q.done && html`<small>${b.hint}</small>`}</button><${Tick} on=${q.done} label=${q.name} onClick=${() => q.auto ? toast("Kilometry na dnešek máš") : toggleBlock(td, b.id)} /></div></li>`;
}

function Energy({ td }) {
  const s = useStore(), ch = day(s, td).checks || [], last = ch[ch.length - 1], fresh = last && mins(hm()) - mins(last.at) < 45 ? last : null;
  const set = v => update(q => { const x = D(q, td), a = x.checks || []; x.checks = fresh ? [...a.slice(0, -1), { ...fresh, v }] : [...a, { at: hm(), v }]; });
  return html`<div class="energy"><${Scale} label="Energie teď" value=${fresh ? fresh.v : null} onChange=${set} lo="nula" hi="plná" />
    ${fresh && fresh.v <= 4 && html`<div class="kick"><p>${line("propad", s.cfg.tone, td, rough(s, td))}</p><${Btn} kind="soft" onClick=${() => start("kick")}>Nakopnout, 10 minut<//></div>`}</div>`;
}

/* ---------- spodní listy ---------- */
export function TapeSheet({ close }) {
  const s = useStore(), td = today(), t = tape(s, td), g = s.cfg.goal;
  return html`<${Sheet} title=${"Metr: " + t.len + " z " + t.goal + " cm"} onClose=${close}>
    <p>Každý držený den vytáhne metr o centimetr. Tichý den ho o centimetr zasune, nic víc. První držený den po dvou a více tichých dnech přidá rovnou 2${N}cm.</p>
    <p>Držený den znamená minimum podle typu dne a večer uzávěrku. Běžný den: pohyb a hlavní mise. Velký úkol: ten úkol. Rehabilitace a nemoc: stačí uzávěrka. Na plný den potřebuješ všechno klíčové: ${keys(s, td).map(k => k.type === "mission" ? "první misi" : low(k.name)).join(", ")}.</p>
    <p>Když den uzavřeš a nic v něm není, metr jen stojí. Pravda se netrestá, ticho ano.</p>
    ${t.reserve != null && html`<p>${g.name ? g.name + ": " : ""}${dm(g.date)} ${g.date.slice(0, 4)}. Zbývá ${dni(t.days)} a ${t.left}${N}cm. Rezerva je ${dni(t.reserve)}: tolik dní si můžeš vědomě vzít volno. Ticho ji nebere.</p>`}
    <${Btn} kind="soft" onClick=${() => { close(); go("pokrok"); }}>Ukázat pokrok<//>
  <//>`;
}
/* Zápis pohybu mimo vedené sestavy. Počítá se do minima jako pohyb. Kolo a běh až se souhlasem od doktora. */
const ACTS = [["Plavání", 30], ["Chůze", 30], ["Rehab", 45], ["Kolo", 40], ["Běh", 20], ["Jiné", 20]];
export function MoveSheet({ close }) {
  const s = useStore(), td = today(), only = !s.cfg.ok.lekar, acts = ACTS.filter(([n]) => !only || !["Kolo", "Běh"].includes(n)), [a, setA] = useState("Plavání"), [m, setM] = useState(30);
  return html`<${Sheet} title="Zapsat pohyb" onClose=${close}>
    <div class="chips" role="group" aria-label="Druh pohybu">${acts.map(([n, d]) => html`<button type="button" aria-pressed=${a === n} onClick=${() => { setA(n); setM(d); }}>${n}</button>`)}</div>
    <${Ruler} key=${a} min=${5} max=${180} step=${5} value=${m} unit="min" label="Minuty" onChange=${setM} />
    ${only && html`<p class="mut">Kolo a běh přibudou, až v Těle zapneš OK od doktora.</p>`}
    <${Btn} onClick=${() => { update(q => { const y = D(q, td); y.train = [...(y.train || []), { id: uid(), n: a, at: hm(), min: m }]; }); toast("Zapsáno: " + low(a) + ", " + m + " min"); close(); }}>Zapsat<//>
  <//>`;
}

/* Ranní váha. Ukládá se ke dni, poslední hodnota jde i do nastavení kvůli bílkovinám. */
export function WeightSheet({ close }) {
  const s = useStore(), td = today(), x = day(s, td), last = x.kg || s.cfg.weight || 70, [v, set] = useState(Math.round(last * 10) / 10);
  return html`<${Sheet} title="Ranní váha" onClose=${close}>
    <p class="mut">Pokaždé stejně: ráno po záchodě, než se napiješ a najíš. Rozhoduje sedmidenní průměr, ne jedno číslo.</p>
    <${Ruler} min=${Math.max(35, Math.round(last) - 12)} max=${Math.round(last) + 12} step=${0.1} value=${v} unit="kg" label="Váha" show=${q => cz(q)} onChange=${set} />
    <${Btn} onClick=${() => { update(q => { D(q, td).kg = v; q.cfg.weight = v; }); toast("Zapsáno " + cz(v) + " kg"); close(); }}>Zapsat<//>
  <//>`;
}

export function KmSheet({ id, close }) {
  const s = useStore(), td = today(), x = day(s, td), w = walk(s, td), [v, set] = useState(id ? s.cfg.lastWalk || 1 : 0);
  return html`<${Sheet} title=${id ? "Kolik to bylo?" : "Přidat kilometry"} onClose=${close}>
    <p>${"Dnes máš " + km(x.km || 0) + (w && !w.over ? " z " + km(w.target) : "") + ". Tohle se přičte."}</p>
    <${Ruler} min=${0} max=${30} step=${0.1} value=${v} unit="km" label="Kilometry navíc" show=${q => cz(q)} onChange=${set} />
    <${Btn} onClick=${() => { addKm(td, v); if (id || v) update(q => { if (v) q.cfg.lastWalk = v; if (id) D(q, td).done = { ...D(q, td).done, [id]: hm() }; }); toast(v ? "Přidáno " + km(v) : "Zapsáno"); close(); }}>${id ? "Zapsat" : "Přidat"}<//>
    ${(x.km || 0) > 0 && !id && html`<button type="button" class="link mid" onClick=${() => { update(q => { D(q, td).km = 0; }); toast("Dnešní kilometry jsou na nule"); close(); }}>Vynulovat dnešek</button>`}
  <//>`;
}
export function MissionSheet({ close }) {
  const s = useStore(), td = today(), [t, set] = useState(""), [due, setDue] = useState(""), n = (day(s, td).missions || []).length, bag = [...s.bag].sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1);
  const put = v => { if (addMission(td, v)) { toast("Je v dnešku"); close(); } else toast("Tři mise denně stačí"); };
  return html`<${Sheet} title=${n ? "Další mise" : "První mise"} onClose=${close}>
    <${Field} label="Co to je?"><input type="text" maxlength="140" value=${t} placeholder="Zavolat, odeslat, vyřídit" onInput=${e => set(e.target.value)} /><//>
    <${Btn} disabled=${!t.trim() || n >= 3} onClick=${() => put(t)}>Dát do dneška<//>
    ${t.trim() && html`<div class="duo"><label class="inline">Termín <input type="date" value=${due} onInput=${e => setDue(e.target.value)} /></label><button type="button" class="link" onClick=${() => { update(q => { q.bag = [...q.bag, { id: uid(), t: t.trim(), due: due || undefined }]; }); toast("Uloženo na později"); set(""); setDue(""); }}>Nechat na později</button></div>`}
    ${bag.length > 0 && html`<h3>Zásobník</h3><ul class="rows">${bag.map(b => html`<li key=${b.id}><div class="row"><button type="button" class="rt" onClick=${() => put(b.t)}><b>${b.t}</b>${b.due && html`<small class=${b.due <= td ? "hot" : ""}>${b.due < td ? "termín byl " + short(b.due) : b.due === td ? "termín dnes" : "do " + short(b.due)}</small>`}</button><button type="button" class="ib" aria-label=${"Smazat " + b.t} onClick=${() => update(q => { q.bag = q.bag.filter(k => k.id !== b.id); })}><${Icon} n="bin" /></button></div></li>`)}</ul>`}
  <//>`;
}
export function MissionEdit({ id, close }) {
  const s = useStore(), td = today(), m = (day(s, td).missions || []).find(q => q.id === id), [t, set] = useState(m ? m.t : "");
  if (!m) return null;
  const ch = f => update(q => { const x = D(q, td); x.missions = f(x.missions, q); });
  return html`<${Sheet} title="Mise" onClose=${close}>
    <${Field} label="Text"><input type="text" maxlength="140" value=${t} onInput=${e => set(e.target.value)} /><//>
    ${t.trim() && t.trim() !== m.t ? html`<${Btn} onClick=${() => { ch(a => a.map(q => q.id === id ? { ...q, t: t.trim() } : q)); close(); }}>Uložit<//>` : html`<${Btn} disabled=${m.done} onClick=${() => { close(); focus(id); }}>Začít, ${s.cfg.focus || 25} minut<//>`}
    <div class="stack"><button type="button" class="link" onClick=${() => { ch(a => [a.find(q => q.id === id), ...a.filter(q => q.id !== id)]); close(); }}>Dát jako první</button>
    <button type="button" class="link" onClick=${() => { ch((a, q) => { q.bag = [...q.bag, { id: uid(), t: m.t }]; return a.filter(k => k.id !== id); }); toast("Je v zásobníku"); close(); }}>Vrátit do zásobníku</button>
    <button type="button" class="link" onClick=${() => { ch(a => a.filter(q => q.id !== id)); close(); }}>Smazat</button></div>
  <//>`;
}
export function BlockSheet({ id, close }) {
  const s = useStore(), td = today(), b = s.reg.blocks.find(q => q.id === id), on = (day(s, td).done || {})[id]; if (!b) return null;
  return html`<${Sheet} title=${b.name} onClose=${close}><p>${"V " + tm(b.time) + (b.min ? ", " + b.min + N + "minut" : "") + (b.hint ? ". " + b.hint : "")}</p>${b.kind !== "info" && html`<${Btn} onClick=${() => { toggleBlock(td, id); close(); }}>${on ? "Vrátit jako nesplněné" : "Hotovo"}<//>`}<button type="button" class="link mid" onClick=${() => { close(); go("rezim"); }}>Upravit v režimu</button><//>`;
}
