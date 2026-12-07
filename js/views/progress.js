/* Pokrok: metr se značkami, kalendář, kilometry proti plánu, trendy, co funguje a týdenní účty. */
import { html, useState, useRef, useLayoutEffect } from "../../vendor/preact-htm.js";
import { useStore, update } from "../store.js";
import { day, tape, outcome, walk, works, week, morning } from "../logic.js";
import { today, add, diff, dow, monday, dm, short, long, DD, tm, parse } from "../time.js";
import { N, dni, km, cz, cz0, pl, uid, num, cap, clamp } from "../text.js";
import { MARKS } from "../data/defaults.js";
import { Icon, Btn, Sheet, Field, Seg, sheet, over, copy, cls, toast } from "../ui.js";
import { WeekSum, report } from "./close.js";
import { Hero } from "./hero.js";

const NAMES = { full: "plný den", min: "držený den", zero: "nahlášený, ale prázdný", silent: "ticho" };
export function Progress() {
  const s = useStore(), td = today(), t = tape(s, td), closed = Object.keys(s.days).filter(d => s.days[d].closedAt && d <= td).sort(), w = works(s), marks = [...MARKS, ...s.marks].sort((a, b) => a.at - b.at), top = Math.max(t.len, ...t.path.map(p => p[1]), 0);
  const next = marks.filter(m => m.at > t.len).slice(0, 4), got = marks.filter(m => m.at <= t.len);
  return html`<div class="page"><header class="case"><div class="top"><h1>Pokrok</h1></div></header>
    <${Hero} />
    <section><h2>Metr</h2><dl class="stats"><div><dt>Vytaženo</dt><dd>${t.len}<small>${N}z ${t.goal}${N}cm</small></dd></div>${t.reserve != null && html`<div><dt>Rezerva</dt><dd class=${t.reserve < 10 ? "hot" : ""}>${t.reserve}<small>${N}${pl(t.reserve, "den", "dny", "dní")}</small></dd></div>`}<div><dt>Teď v kuse</dt><dd>${t.streak}</dd></div><div><dt>Nejdelší série</dt><dd>${t.best}</dd></div></dl></section>
    <section><h2>Značky na metru</h2><ol class="marks">${got.length > 0 && html`<li class="got"><b>${got[got.length - 1].at}</b><span>${got[got.length - 1].t}</span><${Icon} n="check" s="20" /></li>`}${next.map((m, i) => html`<li class=${i === 0 ? "nx" : ""}><b>${m.at}</b><span>${m.t}${i === 0 ? html`<small>Ještě ${dni(m.at - t.len)}</small>` : ""}</span>${m.id && html`<button type="button" class="ib" aria-label=${"Smazat značku " + m.t} onClick=${() => update(q => { q.marks = q.marks.filter(k => k.id !== m.id); })}><${Icon} n="x" s="18" /></button>`}</li>`)}</ol>
      <button type="button" class="add" onClick=${() => sheet("mark")}><${Icon} n="plus" s="20" />Přidat vlastní odměnu</button></section>
    <section><h2>Kalendář</h2><${Cal} /></section>
    ${s.cfg.walk && html`<section><h2>${s.cfg.walk.name || "Kilometry"}</h2><${KmChart} /></section>`}
    <section><h2>Jak se cítíš</h2>${closed.length ? html`<${Trends} />` : html`<p class="mut">Grafy začnou první uzavřený den.</p>`}</section>
    <section><h2>Co ti funguje</h2>${w.length ? html`<ul class="works">${w.map(r => html`<li><b>${(r.a > r.b ? "+" : "−") + cz(Math.abs(r.a - r.b))}</b><span>energie, ${r.name}</span><small>${cz(r.a)} proti ${cz(r.b)}, ${r.n} a ${r.m} ${pl(r.m, "den", "dny", "dní")}</small></li>`)}</ul><p class="mut">Je to souvislost z tvých dnů, ne důkaz.</p>` : html`<p class="mut">Až bude aspoň týden uzavřených dní, uvidíš tu, co ti energii zvedá a co ne.</p>`}</section>
    ${Object.keys(s.weeks).length > 0 && html`<section><h2>Týdenní účty</h2>${Object.keys(s.weeks).sort().reverse().map(k => html`<details class="more"><summary>${dm(k)} až ${dm(add(k, 6))}<${Icon} n="go" s="20" /></summary><div><${WeekSum} w=${week(s, k, td)} />${s.weeks[k].change && html`<p>Změna: ${s.weeks[k].change}</p>`}${s.weeks[k].kg && html`<p>Váha ${cz(s.weeks[k].kg)}${N}kg</p>`}</div></details>`)}</section>`}
    ${closed.length > 0 && html`<section><h2>Pro Clauda nebo doktora</h2><p class="mut">Zkopíruje deník za zvolenou dobu. Vložíš ho do chatu nebo do zprávy.</p><div class="pair"><${Btn} kind="soft" onClick=${() => copy(closed.slice(-7).map(d => report(s, d)).join("\n\n"), "Týden je ve schránce")}>Poslední týden<//><${Btn} kind="soft" onClick=${() => copy(pains(s, closed), "Bolesti jsou ve schránce")}>Bolesti a spánek<//></div></section>`}
  </div>`;
}
const pains = (s, ds) => "Deník potíží, " + ds.length + " " + pl(ds.length, "den", "dny", "dní") + " (0 nic, 10 nejhorší)\n" + ds.map(d => { const x = s.days[d]; return short(d).replace(/ /g, " ") + ": " + [...Object.entries(x.pain || {}).map(([k, v]) => k.toLowerCase() + " " + v), x.sleep != null ? "spánek " + cz0(x.sleep) + " h" : "", x.mood != null ? "nálada " + x.mood : "", (x.hurt || []).length ? "při cvičení bolelo: " + x.hurt.join(", ") : "", x.text || ""].filter(Boolean).join(", "); }).join("\n");

function Cal() {
  const s = useStore(), td = today(), a = monday(s.cfg.start), weeks = Math.max(1, Math.ceil((diff(a, td) + 1) / 7)), n = Math.min(weeks, 8), from = add(a, (weeks - n) * 7);
  return html`<div class="cal"><div class="ch">${DD.map(d => html`<span>${d}</span>`)}</div>${Array.from({ length: n }, (_, w) => html`<div class="cw">${Array.from({ length: 7 }, (_, i) => { const d = add(from, w * 7 + i), o = d < s.cfg.start ? "pre" : d > td ? "fut" : outcome(s, d), k = d === td && o === "silent" ? "cur" : o; return html`<button type="button" class=${"c " + k} disabled=${k === "pre" || k === "fut"} aria-label=${long(d) + (NAMES[k] ? ", " + NAMES[k] : "")} onClick=${() => sheet("day", { d })}>${parse(d).getDate()}</button>`; })}</div>`)}
    <ul class="key"><li><i class="c full"></i>plný</li><li><i class="c min"></i>držený</li><li><i class="c zero"></i>prázdný</li><li><i class="c silent"></i>ticho</li></ul></div>`;
}
export function DaySheet({ d, close }) {
  const s = useStore(), x = day(s, d), m = morning(s, d), o = outcome(s, d), p = Object.entries(x.pain || {});
  return html`<${Sheet} title=${cap(long(d))} onClose=${close}><p><b>${cap(d === today() && o === "silent" ? "den běží" : NAMES[o])}</b></p>
    <dl class="sum"><div><dt>Ráno</dt><dd>${m.n} z ${m.of}${x.startedAt ? ", start " + tm(x.startedAt) : ""}</dd></div>${x.km != null && html`<div><dt>Ušel jsi</dt><dd>${km(x.km)}</dd></div>`}${x.sleep != null && html`<div><dt>Spánek</dt><dd>${cz0(x.sleep)}${N}h</dd></div>`}${x.energy != null && html`<div><dt>Energie</dt><dd>${x.energy} z 10</dd></div>`}${x.mood != null && html`<div><dt>Nálada</dt><dd>${x.mood} z 10</dd></div>`}${p.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v} z 10</dd></div>`)}</dl>
    ${(x.checks || []).length > 0 && html`<p>Energie přes den: ${x.checks.map(c => tm(c.at) + " " + c.v).join(", ")}</p>`}
    ${(x.missions || []).length > 0 && html`<ul class="ings">${x.missions.map(q => html`<li class=${q.done ? "" : "no"}><span>${q.t}</span><em>${q.done ? "hotovo" : "ne"}</em></li>`)}</ul>`}
    ${x.text && html`<p>${x.text}</p>`}${x.closedAt && html`<${Btn} kind="soft" onClick=${() => copy(report(s, d), "Vlož to Claudovi do chatu")}>Zkopírovat pro Clauda<//>`}<//>`;
}
export function MarkSheet({ close }) {
  const s = useStore(), t = tape(s, today()), [n, setN] = useState(""), [at, setAt] = useState(String(t.len + 7)), v = num(at);
  return html`<${Sheet} title="Odměna na metru" onClose=${close}><p>Vyber si něco, na co se budeš těšit. Nemusí to nic stát.</p>
    <${Field} label="Co dostaneš"><input type="text" maxlength="60" value=${n} placeholder="Celý večer Xbox bez výčitek" onInput=${e => setN(e.target.value)} /><//><${Field} label="Při kolika centimetrech"><input type="text" inputmode="numeric" value=${at} onInput=${e => setAt(e.target.value)} /><//>
    <${Btn} disabled=${!n.trim() || !(v > t.len) || v > 999} onClick=${() => { update(q => { q.marks = [...q.marks, { id: uid(), at: Math.round(v), t: n.trim() }]; }); toast("Značka je na metru"); close(); }}>Přidat<//><//>`;
}

/* ---------- grafy ---------- */
function useWidth() { const r = useRef(), [w, set] = useState(0); useLayoutEffect(() => { const f = () => r.current && set(r.current.clientWidth); f(); const o = new ResizeObserver(f); o.observe(r.current); return () => o.disconnect(); }, []); return [r, w]; }
function KmChart() {
  const s = useStore(), td = today(), c = s.cfg.walk, w = walk(s, td), [ref, W] = useWidth(), [tip, setTip] = useState(null), H = 230, L = 2, R = 40, T = 14, B = 26, n = diff(c.from, c.to) + 1, last = clamp(diff(c.from, td) + 1, 0, n), top = Math.max(c.km, w.total);
  const x = i => L + (W - L - R) * i / n, y = v => H - B - (H - B - T) * v / top; let a = 0; const pts = [[x(0), y(0), "start", 0]];
  for (let i = 0; i < last; i++) { const d = add(c.from, i); a += day(s, d).km || 0; pts.push([x(i + 1), y(a), short(d), a]); }
  const plan = c.km * (day(s, td).closedAt || td > c.to ? last : Math.max(0, last - 1)) / n, g = a - plan, e = pts[pts.length - 1];
  const at = ev => { const b = ref.current.getBoundingClientRect(), m = ev.clientX - b.left; setTip(pts.reduce((p, q) => Math.abs(q[0] - m) < Math.abs(p[0] - m) ? q : p)); };
  return html`<p>${w.done ? "Hotovo, " + km(w.total) + "." : !a ? "Začíná to prvním kilometrem." : g >= -.05 ? "Jsi na plánu, " + km(a) + "." : "Na plán chybí " + km(-g) + ". Stačí " + km(w.target) + " denně."}</p>
    <div class="fig" ref=${ref} style=${{ height: H + "px" }} onPointerDown=${at} onPointerMove=${at} onPointerLeave=${() => setTip(null)}>${W > 0 && html`<svg width=${W} height=${H} role="img" aria-label=${"Ušlé kilometry proti plánu, celkem " + km(a)}>
      ${[0, .5, 1].map(k => html`<line x1=${L} x2=${W - R} y1=${y(c.km * k)} y2=${y(c.km * k)} class="grid" /><text x=${W - R + 8} y=${y(c.km * k) + 5}>${cz0(c.km * k)}</text>`)}
      <line x1=${x(0)} y1=${y(0)} x2=${x(n)} y2=${y(c.km)} class="pln" /><text x=${x(n * .6)} y=${y(c.km * .6) - 12} text-anchor="end">plán</text>
      ${pts.length > 1 && html`<polyline points=${pts.map(p => p[0] + "," + p[1]).join(" ")} class="ln" /><circle cx=${e[0]} cy=${e[1]} r="5" class="dot" />`}
      <text x=${L} y=${H - 5}>${dm(c.from)}</text><text x=${x(n)} y=${H - 5} text-anchor="end">${dm(c.to)}</text></svg>`}
      ${tip && html`<div class="tip" style=${{ left: clamp(tip[0], 56, Math.max(56, W - 56)) + "px", top: Math.max(0, tip[1] - 46) + "px" }}>${tip[2]}: ${km(tip[3])}</div>`}</div>`;
}
function Trends() {
  const s = useStore(), td = today(), n = 21, from = diff(s.cfg.start, td) >= n ? add(td, 1 - n) : s.cfg.start, ds = Array.from({ length: n }, (_, i) => add(from, i)), [sel, setSel] = useState(null);
  const row = (name, f, max, unit = "") => { const v = ds.map(d => f(day(s, d))), k = v.map((q, i) => [q, i]).filter(q => q[0] != null), lst = k[k.length - 1], on = sel && sel[0] === name && v[sel[1]] != null ? sel[1] : lst && lst[1]; return k.length > 0 && html`<div class="mm"><div class="mh"><b>${name}</b><span>${on != null ? short(ds[on]) + ": " + cz0(v[on]) + unit : ""}</span></div><div class="bars" role="img" aria-label=${name + ", posledních " + k.length + " záznamů"}>${v.map((q, i) => html`<i class=${cls(q == null && "no", i === on && "on")} onPointerDown=${() => setSel([name, i])}><u style=${{ height: q == null ? 0 : Math.max(4, q / max * 100) + "%" }}></u></i>`)}</div></div>`; };
  return html`<div class="trends">${row("Energie", x => x.energy, 10)}${row("Nálada", x => x.mood, 10)}${row("Spánek", x => x.sleep, 12, N + "h")}${s.cfg.pains.map(p => row(p, x => (x.pain || {})[p], 10))}</div>`;
}
