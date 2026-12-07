/* Nastavení, první spuštění a návod na plochu. */
import { html, useState, useRef } from "../../vendor/preact-htm.js";
import { useStore, update, readCode, applyCode, backupText, wipe, setWake } from "../store.js";
import { today, add, isTime, dmy, tm, hm } from "../time.js";
import { N, num, cz0, clamp, dni } from "../text.js";
import { TONES } from "../data/lines.js";
import { Icon, Btn, Field, Seg, Switch, Tape, over, sheet, copy, toast, cls, Sheet } from "../ui.js";
import { putBlob, delBlob, useBlob, shrink } from "../blobs.js";
import { proteinGoal } from "../data/food.js";
import { VERSION } from "../version.js";
import { pair, turnOn, turnOff, pushOn, wipeCloud, invite, join, leave, isPhone } from "../cloud.js";
import { LEVELS } from "../schedule.js";

export const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/* ---------- kód od Clauda ---------- */
export function Code({ onDone }) {
  const [err, setErr] = useState(""), [t, set] = useState("");
  const take = s => { const o = readCode(s); if (!o) return false; applyCode(o); pair(); set(""); setErr(""); toast("Nastaveno"); onDone && onDone(); return true; };
  const paste = async () => { let s = ""; try { s = await navigator.clipboard.readText(); } catch (e) {} if (!s) return setErr("Schránku nejde přečíst. Podrž prst v políčku a dej Vložit."); if (!take(s)) setErr("Ve schránce není kód. Zkopíruj ho v chatu celý a zkus to znovu."); };
  return html`<div class="code"><${Btn} onClick=${paste}>Vložit kód ze schránky<//><${Field} label="Nebo ho vlož sem"><textarea rows="3" value=${t} autocapitalize="off" autocomplete="off" spellcheck=${false} onInput=${e => { set(e.target.value); if (!take(e.target.value) && e.target.value.length > 20) setErr("Kód není celý. Zkopíruj ho v chatu znovu."); }}></textarea><//>${err && html`<p class="err" role="alert">${err}</p>`}</div>`;
}

/* ---------- telefon a počítač ---------- */
const web = () => location.host + location.pathname.replace(/\/(index\.html)?$/, "");
function Join({ back }) {
  const [t, set] = useState(""), [busy, setB] = useState(false), [err, setErr] = useState(""), raw = t.replace(/[^A-Za-z0-9]/g, "");
  const go = async e => { e.preventDefault(); if (raw.length !== 8 || busy) return; setB(true); setErr(""); try { await join(raw); over(null); toast("Počítač je připojený"); } catch (x) { setErr(x.message); setB(false); } };
  return html`<section class="wiz hello"><div class="wtop"><button type="button" class="ib flip" aria-label="Zpět" onClick=${back}><${Icon} n="go" /></button><span></span><span class="ib"></span></div><form class="wbody" onSubmit=${go}><h1>Připojit k telefonu</h1><p>V telefonu otevři Nastavení a u Počítače klepni na Ukázat kód. Opiš ho sem.</p><input class="in joincode" type="text" aria-label="Kód z telefonu" maxlength="10" autofocus autocapitalize="characters" autocomplete="off" spellcheck=${false} placeholder="ABCD 2345" value=${t} onInput=${e => { set(e.target.value.toUpperCase()); setErr(""); }} />${err && html`<p class="err" role="alert">${err}</p>`}<${Btn} type="submit" disabled=${raw.length !== 8 || busy}>${busy ? "Připojuju" : "Připojit"}<//></form></section>`;
}
function Computer() {
  const s = useStore(), c = s.cloud, [code, setCode] = useState(""), [err, setErr] = useState("");
  if (!c || !c.key) return null;
  if (c.second) return html`<h2>Počítač</h2><p class="mut">Je připojený k telefonu. Co uděláš tady, uvidíš i tam.</p><${Btn} kind="soft" onClick=${() => leave().then(() => over("hello"))}>Odpojit tohle zařízení<//>`;
  const show = async () => { setErr(""); try { const x = await invite(); setCode(x.slice(0, 4) + " " + x.slice(4)); } catch (e) { setErr("Server teď neodpovídá. Zkus to za chvíli."); } };
  return html`<h2>Počítač</h2><p class="mut">Otevři na něm <b>${web()}</b>, klikni na Připojit k telefonu a opiš kód. Data budou stejná na obou.</p>${code ? html`<p class="bigcode" aria-live="polite">${code}</p><p class="mut">Platí 15 minut a jen jednou.</p>` : html`<${Btn} kind="soft" onClick=${show}>Ukázat kód<//>`}${err && html`<p class="err" role="alert">${err}</p>`}`;
}

/* ---------- první spuštění ---------- */
export function Install({ skip }) {
  return html`<section class="wiz hello"><div class="wbody"><div class="bigtape"><${Tape} len=${3} from=${0} h=${96} /></div><h1>Nejdřív na plochu</h1><p>Data z prohlížeče se na plochu nepřenesou, proto appku nastavíš až tam.</p>
    <ol class="how big"><li>Klepni na Sdílet <${Icon} n="share" s="22" />. Když ho nevidíš, je pod třemi tečkami.</li><li>Sjeď dolů a vyber <b>Přidat na plochu</b>.</li><li>Přepínač Otevřít jako webovou… nech zapnutý a klepni na <b>Přidat</b>.</li><li>Otevři Gamechanger z plochy.</li></ol></div>
    <div class="wfoot"><button type="button" class="link mid" onClick=${skip}>Zkusit to jen v prohlížeči</button></div></section>`;
}
export function Hello() {
  const s = useStore(), [i, setI] = useState(0), [why, setWhy] = useState(s.cfg.why), [wake, setWake] = useState(s.reg.wake), [rew, setRew] = useState(s.cfg.reward), [tone, setTone] = useState(s.cfg.tone), [len, setLen] = useState("100"), [date, setDate] = useState(""), [gn, setGn] = useState("");
  const done = () => { update(q => { q.cfg = { ...q.cfg, setup: true, start: today(), why: why.trim(), reward: rew.trim() || "Odměna", tone, goal: { name: gn.trim(), len: clamp(Math.round(num(len) || 100), 10, 999), date } }; setWake(q, wake); }); over(null); };
  const P = [
    html`<div class="bigtape"><${Tape} len=${4} from=${0} h=${96} /></div><h1>Drž metr</h1><p>Každý den, který držíš, vytáhne metr o centimetr. Když zmizíš, zasune se zpátky.</p><p>Režim si nastavíš ty. Appka ho jen hlídá.</p>`,
    html`<h1>Proč to děláš?</h1><p>Uvidíš to ráno, když se ti nebude chtít. Piš to pro sebe, zůstane to jen v telefonu.</p><textarea class="in" rows="4" maxlength="300" value=${why} aria-label="Proč to děláš" onInput=${e => setWhy(e.target.value)}></textarea>`,
    html`<h1>Kam to táhneš?</h1><${Field} label="Cíl"><input type="text" maxlength="60" value=${gn} placeholder="Třeba závod, zdraví, klid" onInput=${e => setGn(e.target.value)} /><//><${Field} label="Kolik držených dní chceš nasbírat"><input type="text" inputmode="numeric" value=${len} onInput=${e => setLen(e.target.value)} /><//><${Field} label="Do kdy" sub="Nemusíš vyplnit. Z data se počítá rezerva na vynechané dny."><input type="date" value=${date} min=${add(today(), 10)} onInput=${e => setDate(e.target.value)} /><//>`,
    html`<h1>Jak to má jet?</h1><label class="field side"><span>Budíček</span><input type="time" value=${wake} onInput=${e => isTime(e.target.value) && setWake(e.target.value)} /></label><${Field} label="Odměna zamčená do splnění rána a první mise"><input type="text" maxlength="40" value=${rew} onInput=${e => setRew(e.target.value)} /><//><div class="field"><span>Jak na tebe mluvit</span><${Seg} label="Tón" value=${tone} options=${TONES.map((t, k) => [k, t])} onChange=${setTone} /></div>`
  ];
  if (i === "join") return html`<${Join} back=${() => setI(0)} />`;
  if (i === "code") return html`<section class="wiz hello"><div class="wtop"><button type="button" class="ib flip" aria-label="Zpět" onClick=${() => setI(0)}><${Icon} n="go" /></button><span></span><span class="ib"></span></div><div class="wbody"><h1>Vlož kód</h1><p>V chatu klepni u kódu na ikonu kopírování a vrať se sem.</p><${Code} onDone=${() => over(null)} /></div></section>`;
  return html`<section class="wiz hello"><div class="wtop">${i > 0 ? html`<button type="button" class="ib flip" aria-label="Zpět" onClick=${() => setI(i - 1)}><${Icon} n="go" /></button>` : html`<span class="ib"></span>`}<ol>${P.map((_, k) => html`<li class=${k < i ? "d" : k === i ? "n" : ""}></li>`)}</ol><span class="ib"></span></div>
    <div class="wbody" key=${i}>${P[i]}</div>
    <div class="wfoot">${i === 0 ? isPhone() || isIOS() ? html`<${Btn} onClick=${() => setI("code")}>Mám kód od Clauda<//><${Btn} kind="soft" onClick=${() => setI(1)}>Nastavit ručně<//>` : html`<${Btn} onClick=${() => setI("join")}>Připojit k telefonu<//><div class="pair"><${Btn} kind="soft" onClick=${() => setI("code")}>Mám kód od Clauda<//><${Btn} kind="soft" onClick=${() => setI(1)}>Nastavit ručně<//></div>` : html`<${Btn} disabled=${i === 2 && !(num(len) >= 10)} onClick=${() => i === P.length - 1 ? done() : setI(i + 1)}>${i === P.length - 1 ? "Začít dnes" : "Dál"}<//>`}</div></section>`;
}

export async function saveBackup() {
  const t = backupText(), name = "gamechanger-" + today() + ".json"; update(q => { q.backup = today(); });
  try { const file = new File([t], name, { type: "application/json" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  copy(t, "Záloha je ve schránce. Vlož ji do Poznámek.");
}

/* ---------- oznámení ---------- */
export function Push({ small }) {
  const s = useStore(), c = s.cloud, on = pushOn(), [busy, setB] = useState(false), [err, setErr] = useState("");
  const go = async () => { setB(true); setErr(""); try { await turnOn(); toast("Oznámení jedou"); } catch (e) { setErr(e.message || "Nepovedlo se to."); } setB(false); };
  if (small) return c && !on && !c.second && (isPhone() || !c.rem) ? html`<section class="ask2"><h2>Zapni oznámení</h2><p>Bez nich tě appka nevzbudí ani nepopožene. Data si přitom zálohuje do tvé databáze.</p><${Btn} kind="soft" disabled=${busy} onClick=${go}>${busy ? "Zapínám" : "Zapnout"}<//>${(err || c.err) && html`<p class="err" role="alert">${err || c.err}</p>`}</section>` : null;
  if (!c) return html`<p class="mut">Ještě nejsou napojená. Kód na ně ti pošle Claude, vložíš ho dole v Datech.</p>`;
  return html`${on ? html`<p class="mut">Jedou. Přitvrdí, když se neozýváš.</p><div class="field"><span>Jak moc tě honit</span><${Seg} label="Kolik oznámení" value=${s.cfg.push == null ? 2 : s.cfg.push} options=${LEVELS.slice(1)} onChange=${v => update(q => { q.cfg = { ...q.cfg, push: v }; })} /></div><div class="pair"><${Btn} kind="soft" disabled=${busy} onClick=${go}>Poslat zkušební<//><${Btn} kind="soft" onClick=${() => { turnOff(); toast("Oznámení jsou vypnutá"); }}>Vypnout<//></div>` : html`<p class="mut">Appka bude ukládat data i do tvé databáze, aby server věděl, kdy tě popohnat. Vidíš je ty a Claude, když se ho v chatu zeptáš.</p><${Btn} disabled=${busy} onClick=${go}>${busy ? "Zapínám" : "Zapnout oznámení"}<//>`}
    ${(err || c.err) && html`<p class="err" role="alert">${err || c.err}</p>`}`;
}

/* ---------- nastavení ---------- */
export function Me() {
  const s = useStore(), c = s.cfg, photo = useBlob("photo:why"), f = useRef(), [vid, setVid] = useState(""), [pain, setPain] = useState(""), [kg, setKg] = useState(c.weight ? cz0(c.weight) : ""), [cm, setCm] = useState(c.height ? cz0(c.height) : ""), [wk, setWk] = useState(s.food.week ? String(s.food.week) : ""), [gl, setGl] = useState(String(c.goal.len)), [code, setCode] = useState(false), [sure, setSure] = useState(false);
  const set = p => update(q => { q.cfg = { ...q.cfg, ...p }; });
  const pick = async e => { const x = e.target.files[0]; e.target.value = ""; if (!x) return; try { await putBlob("photo:why", await shrink(x)); toast("Fotka uložená"); } catch (_) { toast("Tuhle fotku nejde načíst"); } };
  return html`<section class="wiz me"><div class="wtop"><span class="ib"></span><b>Nastavení</b><button type="button" class="ib" aria-label="Zavřít" onClick=${() => over(null)}><${Icon} n="x" /></button></div><div class="wbody">
    <h2>Oznámení</h2><${Push} />
    <h2>Proč</h2><${Field} label="Ukáže se, když se ti nebude chtít"><textarea rows="3" maxlength="300" value=${c.why} onInput=${e => set({ why: e.target.value })}></textarea><//>
    ${photo && html`<img class="whyimg" src=${photo} alt="Fotka, kvůli které vstáváš" />`}
    <input ref=${f} type="file" accept="image/*" hidden onChange=${pick} /><div class="pair"><${Btn} kind="soft" onClick=${() => f.current.click()}>${photo ? "Změnit fotku" : "Přidat fotku"}<//>${photo && html`<${Btn} kind="soft" onClick=${() => delBlob("photo:why")}>Smazat<//>`}</div>
    <${Field} label="Motivační videa" sub="Odkaz z YouTube nebo Instagramu. Ráno se nabídne vždycky jedno."><div class="inl"><input type="url" value=${vid} placeholder="https://" autocapitalize="off" onInput=${e => setVid(e.target.value)} /><button type="button" class="btn small" disabled=${!/^https:\/\/\S+\.\S+/.test(vid.trim())} onClick=${e => { e.preventDefault(); set({ videos: [...c.videos, vid.trim()] }); setVid(""); }}>Přidat</button></div><//>
    ${c.videos.length > 0 && html`<ul class="rows">${c.videos.map((v, i) => html`<li><div class="row"><span class="rt"><b class="cut">${v.replace(/^https:\/\/(www\.)?/, "")}</b></span><button type="button" class="ib" aria-label="Smazat video" onClick=${() => set({ videos: c.videos.filter((_, k) => k !== i) })}><${Icon} n="x" s="18" /></button></div></li>`)}</ul>`}
    <h2>Cíl</h2><${Field} label="Název"><input type="text" maxlength="60" value=${c.goal.name} onInput=${e => set({ goal: { ...c.goal, name: e.target.value } })} /><//>
    <div class="pair"><${Field} label="Držených dní"><input type="text" inputmode="numeric" value=${gl} onInput=${e => { setGl(e.target.value); const v = num(e.target.value); if (v >= 10 && v <= 999) set({ goal: { ...c.goal, len: Math.round(v) } }); }} /><//><${Field} label="Do kdy"><input type="date" value=${c.goal.date} onInput=${e => set({ goal: { ...c.goal, date: e.target.value } })} /><//></div>
    <h2>Tělo</h2><${Field} label="Váha v kg" sub=${"Z ní se počítá cíl bílkovin, teď " + proteinGoal(s) + " g denně (1,6 g na kilo)."}><input type="text" inputmode="decimal" value=${kg} onInput=${e => { setKg(e.target.value); const v = num(e.target.value); if (v >= 35 && v <= 250) set({ weight: v }); else if (!e.target.value) set({ weight: null }); }} /><//>
    <${Field} label="Výška v cm" sub="Podle ní se počítá obvod pasu v Postavě."><input type="text" inputmode="numeric" value=${cm} onInput=${e => { setCm(e.target.value); const v = num(e.target.value); if (v >= 120 && v <= 230) set({ height: v }); }} /><//>
    <${Field} label="Kolik dáš týdně za jídlo" sub="Nákup ti pak řekne, jestli se vejdeš."><input type="text" inputmode="numeric" value=${wk} placeholder="Kč" onInput=${e => { setWk(e.target.value); const v = num(e.target.value); if (v > 0 || !e.target.value) update(q => { q.food = { ...q.food, week: v > 0 ? Math.round(v) : null }; }); }} /><//>
    <${Field} label="Co večer sledovat" sub="Místa, která bolí."><div class="inl"><input type="text" maxlength="24" value=${pain} placeholder="Záda" onInput=${e => setPain(e.target.value)} /><button type="button" class="btn small" disabled=${!pain.trim() || c.pains.includes(pain.trim()) || c.pains.length >= 8} onClick=${e => { e.preventDefault(); set({ pains: [...c.pains, pain.trim()] }); setPain(""); }}>Přidat</button></div><//>
    ${c.pains.length > 0 && html`<div class="chips tog">${c.pains.map(p => html`<button type="button" aria-label=${"Přestat sledovat " + p} aria-pressed="true" onClick=${() => set({ pains: c.pains.filter(q => q !== p) })}>${p} <${Icon} n="x" s="14" /></button>`)}</div>`}
    <h2>Soustředění</h2><${Seg} label="Délka jedné mise" value=${c.focus} options=${[[15, "15 min"], [25, "25 min"], [45, "45 min"]]} onChange=${v => set({ focus: v })} />
    <${Switch} label="Zvuk odpočtu" on=${c.sound} onChange=${v => set({ sound: v })} />
    <h2>Návod</h2><div class="pair"><${Btn} kind="soft" onClick=${() => over("guide")}>Jak to funguje<//><${Btn} kind="soft" onClick=${() => over("guide", { tab: "plan" })}>Plán appky<//></div>
    <${Computer} />
    <h2>Data</h2><p class="mut">${s.cloud && s.cloud.key ? "Data jsou tady a v tvé databázi" + (s.cloud.at ? ", naposled v " + tm(hm(new Date(s.cloud.at))) : "") + ". Hlasové vzkazy a fotka zůstávají jen v zařízení, kde vznikly." : "Všechno je jen v tomhle telefonu. Když smažeš ikonu, zmizí i data. " + (s.backup ? "Poslední záloha " + dmy(s.backup) + "." : "Zálohu jsi ještě nedělal.")}</p>
    <div class="pair"><${Btn} kind="soft" onClick=${saveBackup}>Zálohovat<//><${Btn} kind="soft" onClick=${() => setCode(!code)}>Vložit kód<//></div>${code && html`<${Code} onDone=${() => setCode(false)} />`}
    ${!(s.cloud && s.cloud.second) && html`<button type="button" class="link" onClick=${() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 5000); return; } wipeCloud().then(() => { wipe(); delBlob("photo:why"); over("hello"); }); }}>${sure ? "Opravdu smazat všechno? Klepni ještě jednou." : "Smazat všechna data"}</button>`}
    <p class="mut">Verze ${VERSION}</p>
  </div></section>`;
}
