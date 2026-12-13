/* Rozvrh oznámení. Telefon ho spočítá dopředu pro případ, že už nic neuděláš, a pošle ho serveru.
   Jakmile něco splníš, pošle nový a zbytečné připomínky zmizí. Všechna pravidla jsou tady.
   Nejvýš tři denně: budíček, poslední jídlo a večer hodinu před spaním. Nikdy nepřitvrdí ani nevyčítá,
   protože nátlak podle rešerše vyvolává odpor. Po dvou tichých dnech appka ztichne
   a obden pošle jen jednu zprávu na návrat, po týdnu jednou týdně. Večerní zpráva ke spánku chodí každý den,
   i po uzávěrce a v tichu, protože hlídá spánek, ne appku. */
import { day, morning, steps, plan, silentRun, rough, wakeAt, typeOf } from "./logic.js";
import { today, add, parse, nowMins, mins, dow, monday, tm } from "./time.js";
import { N } from "./text.js";
import { line } from "./data/lines.js";
import { quote } from "./data/quotes.js";

export const LEVELS = [[0, "Nic"], [1, "Jen večer"], [2, "Tři denně"]];

/* Poslední jídlo dne: nejpozdější jídelní blok v režimu. */
const meal = (s, d) => s.reg.blocks.filter(b => b.kind === "food" && (!b.days || b.days.includes(dow(d)))).sort((a, b) => mins(a.time) - mins(b.time)).pop();

/* Co má přijít v den d, když se stav už nezmění. at = minuta dne. */
export function pushes(s, d) {
  const lvl = s.cfg.push == null ? 2 : Math.min(2, s.cfg.push), out = []; if (!lvl || d < s.cfg.start) return out;
  const x = day(s, d), m = morning(s, d), soft = rough(s, d), tone = soft ? 0 : Math.min(1, s.cfg.tone || 0), n = silentRun(s, d);
  const bed = s.reg.blocks.find(b => b.id === "spat"), stop = bed ? Math.min(1435, mins(bed.time)) : 1435; /* po zhasnutí ticho */
  const begun = m.n > 0 || !!x.startedAt, c = plan(s, d).find(r => r.type === "close"), ct = c ? mins(c.time) : 1230;
  const put = (l, key, at, title, body, go) => { if (l <= lvl && at < stop && !x.closedAt && !x.skip) out.push({ key, at, title, body: body || "", go: go || "" }); };
  /* večer: připomene hodiny dne a budík na zítra */
  const wind = (body, go) => { if (lvl >= 1 && ct < stop) out.push({ key: "u0", at: ct, title: stop - ct > 45 && stop - ct < 75 ? "Za hodinu spát" : "Pomalu ke spánku", body: body + " Budík zítra v " + tm(wakeAt(s, add(d, 1))) + ".", go: go || "" }); };

  /* ticho: žádný tlak, jen zpráva na návrat */
  if (n >= 2 && !begun) {
    wind("Ztlum světla, hořčík, zuby a telefon mimo ložnici.");
    if (n < 8 ? n % 2 : n % 7) return out.sort((p, q) => p.at - q.at);
    put(1, "n0", Math.min(ct, 1080), n >= 7 ? "Dlouho jsi tu nebyl" : "Kdykoli se vrátíš", "Stačí minimum a první držený den po pauze je za 2" + N + "cm." + (n >= 7 ? " A jestli je ti zle, napiš někomu, komu věříš, nebo zavolej 116 123, zdarma a nonstop." : ""), "run");
    return out.sort((p, q) => p.at - q.at);
  }
  /* budíček: jedna zpráva, nic dalšího. V nemoci tě nebudí. */
  if (!begun && !m.done && typeOf(s, d) !== "nemoc") {
    const first = steps(s, d)[0], q = quote(s, d, soft);
    put(2, "w0", mins(wakeAt(s, d)), first ? first.name : "Dobré ráno", n === 1 ? "Včerejšek jde dohnat do poledne. Dnes stačí minimum." : q.t + (q.a ? " " + q.a : ""), "run");
  }
  /* poslední jídlo, ať víš, kdy se zavírá kuchyň. Neodškrtnuté doplňky z dopoledne připomene tady, ať nepřibude další oznámení. */
  const f = meal(s, d);
  if (f && !(x.done || {})[f.id]) {
    const left = s.reg.blocks.filter(b => b.kind === "habit" && mins(b.time) < mins(f.time) && !(x.done || {})[b.id] && (!b.days || b.days.includes(dow(d))));
    put(2, "j0", mins(f.time), f.name, [f.hint, left.length && "Ještě neodškrtnuté: " + left.map(b => b.name).join(", ") + "."].filter(Boolean).join(" "));
  }
  /* uzávěrka */
  const porada = dow(d) === 6 && !(s.weeks[monday(d)] || {}).porada;
  if (x.closedAt || x.skip) wind((x.closedAt ? "Den máš uzavřený. " : "") + "Ztlum světla, hořčík, zuby a telefon mimo ložnici.");
  else wind(porada ? "Uzavři den a dnes i týdenní porada s Claudem, deset minut." : (c && c.block && c.block.hint) || line("vecer", tone, d, soft), "close");
  return out.sort((p, q) => p.at - q.at);
}

/* Celý rozvrh na měsíc dopředu v přesných časech. */
export function queue(s, now = new Date(), days = 30) {
  const td = today(now), t = nowMins(now), out = [];
  for (let i = 0; i < days; i++) {
    const d = add(td, i), b = parse(d);
    for (const p of pushes(s, d)) if (i || p.at > t) out.push({ id: d + ":" + p.key, at: new Date(b.getFullYear(), b.getMonth(), b.getDate(), 0, p.at).toISOString(), title: p.title, body: p.body, go: p.go, tag: p.key[0] });
  }
  return out;
}
