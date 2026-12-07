/* Rozvrh oznámení. Telefon ho spočítá dopředu pro případ, že už nic neuděláš, a pošle ho serveru.
   Jakmile něco splníš, pošle nový a zbytečné připomínky zmizí. Všechna pravidla jsou tedy tady.
   Přitvrzuje, když mlčíš. Po čtyřech dnech ticha přestane tlačit a zeptá se, jestli jsi v pořádku. */
import { day, plan, morning, steps, tape, silentRun, rough, wakeAt } from "./logic.js";
import { today, add, parse, nowMins, mins, pad, tm } from "./time.js";
import { N, dni, low } from "./text.js";
import { line } from "./data/lines.js";
import { quote } from "./data/quotes.js";

export const LEVELS = [[0, "Nic"], [1, "Málo"], [2, "Normálně"], [3, "Hodně"]];
export const pings = b => b.ping != null ? !!b.ping : b.kind === "walk" || b.kind === "habit" || b.kind === "mission" || b.id === "obraz";
const hhmm = m => Math.floor(m / 60) + ":" + pad(m % 60);

/* Co má přijít v den d, když se stav už nezmění. at = minuta dne. */
export function pushes(s, d) {
  const lvl = s.cfg.push == null ? 2 : s.cfg.push, out = []; if (!lvl || d < s.cfg.start) return out;
  const x = day(s, d), m = morning(s, d), rows = plan(s, d), soft = rough(s, d), tone = soft ? 0 : s.cfg.tone || 0, say = a => a[tone], len = tape(s, d).len, n = silentRun(s, d);
  const bed = s.reg.blocks.find(b => b.id === "spat"), stop = bed ? Math.min(1435, mins(bed.time)) : 1435; /* po zhasnutí ticho */
  const wt = wakeAt(s, d), wake = mins(wt), begun = m.n > 0 || !!x.startedAt, mini = x.mode === "mini";
  const put = (l, key, at, title, body, go) => { if (l <= lvl && at < stop) out.push({ key, at, title, body: body || "", go: go || "" }); };

  /* dlouhé ticho: starost místo tlaku */
  if (n >= 4 && !begun) {
    if (n > 10 && n % 7) return out;
    put(1, "kde", wake + 60, "Neozýváš se " + dni(n), "Nic nedoháněj. Otevři okno a ťukni do appky, že žiješ.");
    put(1, "kde2", 1140, "Jsi v pořádku?", "Napiš dneska někomu, komu věříš. Když je fakt zle, zavolej 116 123, je to zdarma a nonstop.");
    return out;
  }
  /* ráno */
  if (!x.closedAt && !m.done) {
    const left = steps(s, d).find(k => !(x.steps || {})[k.id]), f = left ? low(left.name) : "vstaň";
    if (!begun) {
      put(1, "r0", wake, left ? left.name : "Vstávej", n ? (n === 1 ? "Včera ticho. " : dni(n) + " ticha. ") + (len ? "Metr je na " + len + N + "cm. Vytáhni ho zpátky." : "Dneska vytáhneš první centimetr.") : (q => q.t + (q.a ? " " + q.a : ""))(quote(s, d, soft)), "run");
      put(2, "r1", wake + 10, say(["Ještě chvilku a vstaň", "Pořád ležíš?", "Pořád ležíš?"]), say(["Stačí jediná věc: " + f + ".", "Jen první krok: " + f + ".", "Nohy na zem, okno, voda. Teď."]), "run");
      put(2, "r2", wake + 25, "Je " + hhmm(wake + 25), say(["Zkus jen otevřít okno.", "Budík byl v " + tm(wt) + ". Dvě minuty a jsi vzhůru.", "Budík byl v " + tm(wt) + ". Vstávej hned, ne za chvíli."]), "run");
      put(3, "r3", wake + 45, "Ráno utíká", "Nechce se ti? Otevři appku a udělej jen první krok.", "run");
      put(2, "r4", wake + 100, "Dej aspoň minimum", "Deset minut a den se počítá.", "run");
      put(2, "r5", Math.max(wake + 220, 750), "Den ještě není pryč", "Deset minut teď a pořád držíš.", "run");
    } else {
      const last = Math.max(x.startedAt ? mins(x.startedAt) : 0, ...Object.values(x.steps || {}).filter(v => typeof v === "string").map(mins));
      if (last + 45 < 780) put(2, "rx", last + 45, "Rozjel jsi ráno a zmizel", "Zbývá " + f + ".", "run");
    }
  }
  /* tvrdší připomínky po tichu */
  if (n && !begun && !x.closedAt) {
    const hard = { 11: "Otevři appku a dej deset minut.", 15: len ? "Dnes v noci se metr zasune znovu. Deset minut a nezasune." : "Deset minut a máš první centimetr.", 17: "Pořád je čas. Tři malé věci a den držíš." };
    for (const h of n === 1 ? [17] : [11, 15, 17]) put(2, "t" + h, h * 60, n === 1 ? "Druhý den v tahu?" : n + 1 + ". den ticha", tone ? hard[h] : "Nic nedoháněj. Stačí tři malé věci.", "run");
  }
  /* mise: dokud není ráno, nepospíchají */
  if (!x.closedAt && !mini) {
    const gate = m.done ? 0 : wake + 170, ms = rows.filter(r => r.type === "mission"), a = ms[0], go = (l, k, at, t, b) => { if (at > gate) put(l, k, at, t, b, "focus"); };
    if (a && !a.done && a.time) { const at = Math.max(mins(a.time), wake + 30); go(1, "m0", at, "První mise", a.name); go(2, "m1", at + 60, "Pořád čeká", a.name + (tone ? ". Dej tomu pět minut." : "")); go(3, "m2", at + 180, tone ? "Od " + tm(a.time) + " se tomu vyhýbáš" : "Zkusíš to ještě?", a.name); }
    for (const r of ms.slice(1)) if (!r.done && r.time && pings(r.block)) go(2, "m:" + r.block.id, mins(r.time), r.block.name, r.name);
    if (rows.some(r => r.type === "pick")) put(2, "pick", wake + 60, "Vyber první misi", "Jedna věc, které se vyhýbáš.");
  }
  /* bloky a zarážky */
  for (const r of rows) {
    if ((r.type !== "block" && r.type !== "info") || r.done || !pings(r.block) || (!begun && mins(r.time) <= 720)) continue;
    if (r.type === "block" ? !x.closedAt : x.closedAt || mins(r.time) < 1230) put(2, "b:" + r.id, mins(r.time), r.name, r.block.hint);
  }
  /* večer */
  if (!x.closedAt) {
    const c = rows.find(r => r.type === "close"), at = c ? mins(c.time) : 1230;
    put(1, "v0", at, "Uzavři den", line("vecer", tone, d, soft), "close");
    put(2, "v1", at + 30, "Metr je na " + len, "Tři minuty a bude na " + (len + 1) + ".", "close");
    put(1, "v2", Math.min(at + 90, Math.max(at + 45, stop - 20)), len ? "Za chvíli se zasune" : "Ještě to stihneš", len ? "Bez uzávěrky bude zítra na " + (len - 1) + ". Otevři appku." : "Uzavři den a vytáhneš první centimetr.", "close");
    put(2, "v3", at + 150, "Poslední šance dneska", "Klidně to jen proklikej. Třicet vteřin.", "close");
  }
  return out.sort((p, q) => p.at - q.at);
}

/* Celý rozvrh na měsíc dopředu v přesných časech. */
export function queue(s, now = new Date(), days = 30) {
  const td = today(now), t = nowMins(now), out = [];
  for (let i = 0; i < days; i++) {
    const d = add(td, i), b = parse(d);
    for (const p of pushes(s, d)) if (i || p.at > t) out.push({ id: d + ":" + p.key, at: new Date(b.getFullYear(), b.getMonth(), b.getDate(), 0, p.at).toISOString(), title: p.title, body: p.body, go: p.go, tag: p.key[0] === "b" ? p.key : p.key[0] });
  }
  return out;
}
