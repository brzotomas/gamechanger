/* Levné jídlo: bezlepkově, bez ryb, hodně bílkovin, jde to dopředu.
   Suroviny na 100 g: kcal, p = bílkoviny, f = vláknina. kc = odhad Kč za kilo, pk = běžné balení v gramech. Ceny si v appce přepíšeš. */
export const GROUPS = ["Maso a vejce", "Mléčné", "Suché", "Konzervy", "Mrazák", "Zelenina a ovoce", "Základ"];
const I = (n, g, kcal, p, f, kc, pk, ks) => ({ n, g, kcal, p, f, kc, pk, ks });
export const ING = {
  vejce: I("Vejce", 0, 143, 12.6, 0, 100, 550, 55),
  veprove: I("Mleté vepřové", 0, 170, 19, 0, 110, 500),
  hovezi: I("Mleté hovězí", 0, 176, 20, 0, 189, 500),
  stehna: I("Kuřecí stehenní řízky", 0, 135, 19.5, 0, 110, 600),
  prsa: I("Kuřecí prsa", 0, 110, 23, 0, 130, 600),
  jatra: I("Kuřecí játra", 0, 119, 17, 0, 75, 500),
  tvaroh: I("Tvaroh nízkotučný", 1, 70, 12.5, 0, 110, 250),
  skyr: I("Skyr", 1, 63, 11, 0, 140, 140),
  mleko: I("Mléko", 1, 47, 3.4, 0, 25, 1000),
  syr: I("Sýr eidam 30 %", 1, 265, 28, 0, 200, 200),
  kefir: I("Kefír", 1, 55, 3.3, 0, 40, 500),
  ryze: I("Rýže", 2, 355, 7.5, 1.3, 60, 1000),
  pohanka: I("Pohanka", 2, 345, 13, 10, 70, 500),
  jahly: I("Jáhly", 2, 378, 11, 3.8, 95, 500),
  polenta: I("Polenta", 2, 360, 8.5, 4, 60, 500),
  cockac: I("Červená čočka", 2, 340, 24, 11, 70, 500),
  cockah: I("Hnědá čočka", 2, 340, 24, 15, 60, 500),
  hrach: I("Půlený hrách", 2, 340, 24, 15, 55, 500),
  vlocky: I("Bezlepkové vločky", 2, 370, 13, 10, 110, 500),
  lnene: I("Mleté lněné semínko", 2, 534, 18, 27, 90, 200),
  protein: I("Syrovátkový protein bez lepku", 2, 380, 75, 0, 800, 1000),
  fazole: I("Fazole v plechovce", 3, 105, 7.5, 7, 75, 240),
  kukurice: I("Kukuřice v plechovce", 3, 85, 3, 3, 60, 285),
  passata: I("Drcená rajčata", 3, 35, 1.6, 1.5, 45, 500),
  protlak: I("Rajčatový protlak", 3, 82, 4, 3, 90, 140),
  zeli: I("Kysané zelí", 3, 20, 1, 3, 45, 500),
  brokolice: I("Mražená brokolice", 4, 32, 2.8, 3, 50, 450),
  hrasek: I("Mražený hrášek s mrkví", 4, 55, 3.5, 4, 45, 450),
  spenat: I("Mražený špenát", 4, 28, 2.9, 2.2, 40, 450),
  leco: I("Mražená lečo směs", 4, 35, 1.2, 2, 50, 400),
  zelenina: I("Mražená zeleninová směs", 4, 40, 2.5, 3, 40, 2500),
  brambory: I("Brambory", 5, 77, 2, 2.2, 25, 2000),
  cibule: I("Cibule", 5, 40, 1.1, 1.7, 25, 100, 100),
  mrkev: I("Mrkev", 5, 41, 0.9, 2.8, 25, 500),
  banan: I("Banán", 5, 89, 1.1, 2.6, 35, 120, 120),
  jablko: I("Jablko", 5, 52, 0.3, 2.4, 40, 150, 150),
  olej: I("Olej", 6, 900, 0, 0, 50, 1000),
  skrob: I("Škrob (Solamyl, tapioka)", 6, 350, 0, 0, 90, 200),
  koreni: I("Sůl, pepř, paprika, kmín, majoránka, česnek", 6, 0, 0, 0, 0, 100)
};

/* ing = gramy na jednu porci. mraz: 0 nemrazit, 1 jde to, 2 výborně */
export const MEALS = [
  {
    id: "cocka", n: "Čočka na kyselo s vejci", min: 35, por: 4, mraz: 2,
    ing: { cockah: 90, vejce: 110, cibule: 50, skrob: 8, olej: 8 },
    s: ["Čočku propláchni a vař 25 minut v trojnásobku vody. Sůl až na konec.", "Na oleji osmahni cibuli dozlatova.", "Škrob rozmíchej v trošce studené vody, vlij do čočky a minutu povař.", "Dochuť octem, špetkou cukru, solí a pepřem. Přidej cibuli.", "Vejce uvař natvrdo, 9 minut."],
    tip: "Čočku zamraz bez vajec. Ta uvař čerstvá."
  },
  {
    id: "polevka", n: "Hustá polévka z červené čočky", min: 25, por: 4, mraz: 2,
    ing: { cockac: 80, mrkev: 100, cibule: 50, passata: 100, skyr: 35, olej: 8 },
    s: ["Osmahni cibuli a nastrouhanou mrkev, přidej lžičku kmínu a papriky.", "Přisyp propláchnutou čočku, zalij litrem vody a rajčaty.", "Vař 15 minut doměkka, pak rozmixuj nebo rozmačkej.", "Osol, opepři. Skyr přidej až do talíře."],
    tip: "Z jednoho hrnce a za cenu rohlíku."
  },
  {
    id: "hrach", n: "Hrachová kaše s mletým masem", min: 40, por: 4, mraz: 2,
    ing: { hrach: 90, veprove: 100, zeli: 100, cibule: 60, olej: 6 },
    s: ["Hrách propláchni a vař 30 minut v trojnásobku vody, pak ho rozšlehej.", "Mleté maso opeč dohněda s česnekem a majoránkou.", "Cibuli osmahni zvlášť dozlatova.", "Na kaši maso, cibuli a studené zelí."],
    tip: "Hrách namočený přes noc se vaří o polovinu kratší dobu."
  },
  {
    id: "pohanka", n: "Pohanka s mletým masem a zelím", min: 25, por: 4, mraz: 1,
    ing: { pohanka: 75, veprove: 110, zeli: 120, cibule: 40, olej: 6 },
    s: ["Pohanku spař, zalij dvojnásobkem vody, 3 minuty povař a nech 15 minut dojít pod pokličkou.", "Maso opeč s cibulí, česnekem a majoránkou.", "Smíchej a přidej zelí."],
    tip: "Dvacet pět minut a skoro žádné nádobí."
  },
  {
    id: "jatra", n: "Kuřecí játra s rýží", min: 25, por: 3, mraz: 1,
    ing: { jatra: 150, ryze: 75, cibule: 80, hrasek: 120, olej: 8 },
    s: ["Dej vařit rýži.", "Cibuli osmahni dozlatova, přidej očištěná játra a opékej 6 až 8 minut. Uvnitř nesmí být růžová.", "Sůl až na konec, jinak ztvrdnou.", "Přihoď hrášek z mrazáku a prohřej."],
    tip: "Nejlevnější maso v obchodě a nejvíc železa. Stačí jednou týdně."
  },
  {
    id: "ryzevejce", n: "Smažená rýže s vejci", min: 15, por: 2, mraz: 0,
    ing: { ryze: 80, vejce: 165, hrasek: 150, cibule: 40, olej: 10 },
    s: ["Nejlepší je studená rýže od včerejška. Jinak ji uvař a rozprostři na talíř.", "Na oleji osmahni cibuli, přisyp hrášek z mrazáku.", "Přidej rýži a pořádně ji opeč.", "Odhrň ji stranou, rozklepni vejce, zamíchej a spoj. Dochuť česnekem."],
    tip: "Na den, kdy doma nic není."
  },
  {
    id: "vejcebrambor", n: "Brambory, tři vejce a zelí", min: 25, por: 1, mraz: 0,
    ing: { brambory: 350, vejce: 165, zeli: 100, cibule: 30, olej: 8 },
    s: ["Brambory nakrájej na kostky, lehce promíchej s olejem a solí. Fritéza 200 °C na 18 minut, v půlce protřep.", "Vejce usmaž s cibulí.", "Přidej studené zelí."],
    tip: "Bez fritézy to jde na pánvi pod pokličkou."
  },
  {
    id: "spenat", n: "Zapečené brambory se špenátem", min: 45, por: 4, mraz: 1,
    ing: { brambory: 350, vejce: 110, spenat: 150, syr: 30, cibule: 30, olej: 6 },
    s: ["Brambory uvař ve slupce nebo použij včerejší a nakrájej je.", "Na pánvi odpař vodu ze špenátu s cibulí a česnekem.", "Vrstvi do pekáče, zalij rozšlehanými vejci, navrch sýr.", "Peč 25 minut na 190 °C."],
    tip: "Druhý den je to lepší než první."
  },
  {
    id: "polenta", n: "Boloňská na polentě", min: 35, por: 4, mraz: 2,
    ing: { veprove: 120, passata: 200, polenta: 70, mrkev: 60, cibule: 40, syr: 15, olej: 5 },
    s: ["Maso opeč dohněda, přidej cibuli a nastrouhanou mrkev.", "Zalij rajčaty, přidej oregano a česnek, 15 minut povař.", "Polentu vsyp do čtyřnásobku vroucí osolené vody a 5 minut míchej.", "Navrch omáčku a sýr."],
    tip: "Omáčky udělej dvojnásobek a půlku zamraz."
  },
  {
    id: "karbo", n: "Karbanátky z fritézy a brambory", min: 40, por: 4, mraz: 2,
    ing: { veprove: 130, vejce: 20, polenta: 15, brambory: 350, zeli: 100, cibule: 30, olej: 6 },
    s: ["Maso smíchej s vejcem, polentou, nastrouhanou cibulí, česnekem, majoránkou a solí.", "Udělej placičky a peč je ve fritéze na 180 °C 12 až 14 minut, v půlce otoč.", "Brambory uvař nebo dej do fritézy před masem.", "Podávej se zelím."],
    tip: "Karbanátky zamraz syrové i hotové, vydrží tři měsíce."
  },
  {
    id: "chilli", n: "Chilli s čočkou a rýží", min: 45, por: 8, mraz: 2,
    ing: { veprove: 125, cockac: 50, passata: 125, zelenina: 75, ryze: 63, cibule: 38, olej: 1, koreni: 3 },
    s: ["Cibuli a maso orestuj, 8 minut.", "Přidej koření bez lepku, čočku, rajčata a 600 ml vody.", "Duš 25 minut, posledních 10 minut se zeleninou z mrazáku.", "Rýži uvař zvlášť a všechno rozděl do 8 krabiček. Do dvou hodin vychladit."],
    tip: "Mrazák tři měsíce. Ohřev 4 až 5 minut v mikrovlnce."
  },
  {
    id: "paprikas", n: "Kuřecí paprikáš s bramborem", min: 40, por: 4, mraz: 2,
    ing: { stehna: 180, brambory: 300, protlak: 35, cibule: 60, skrob: 8, olej: 6 },
    s: ["Cibuli osmahni doměkka, stáhni z plotny a zamíchej dvě lžičky sladké papriky.", "Přidej kuře na kostky a protlak, opeč, zalij 300 ml vody a 20 minut dus.", "Brambory na kostky přidej na posledních 12 minut.", "Zahusti škrobem rozmíchaným ve studené vodě."],
    tip: "Chutná jako od babičky a přežije mrazák."
  },
  {
    id: "kurepohanka", n: "Kuře, pohanka a hrášek", min: 30, por: 4, mraz: 2,
    ing: { stehna: 170, pohanka: 75, hrasek: 200, olej: 6 },
    s: ["Kuře na kostky nalož do oleje, papriky, česneku a soli.", "Fritéza 190 °C, 14 minut, v půlce protřep.", "Pohanku 3 minuty povař a nech 15 minut dojít.", "Hrášek jen prohřej."],
    tip: "Padesát gramů bílkovin za cenu kafe."
  },
  {
    id: "fazole", n: "Fazole s rýží a kukuřicí", min: 25, por: 2, mraz: 2,
    ing: { fazole: 240, ryze: 70, kukurice: 70, passata: 100, syr: 20, cibule: 40, olej: 8 },
    s: ["Dej vařit rýži.", "Osmahni cibuli s kmínem a paprikou.", "Přidej propláchnuté fazole, kukuřici a rajčata, 10 minut povař.", "Navrch sýr."],
    tip: "Všechno ze spíže, nic se nezkazí."
  },
  {
    id: "leco", n: "Lečo s mletým masem a jáhlami", min: 30, por: 4, mraz: 2,
    ing: { veprove: 120, leco: 250, jahly: 60, protlak: 35, cibule: 40, olej: 5 },
    s: ["Jáhly spař horkou vodou, vař 12 minut a sceď.", "Maso opeč dohněda, přidej cibuli a protlak.", "Vsyp lečo směs z mrazáku a 8 minut dus.", "Smíchej s jáhlami."],
    tip: "Celé z mrazáku a ze spíže."
  },
  {
    id: "kureryze", n: "Kuřecí miska s rýží", min: 40, por: 6, mraz: 2,
    ing: { prsa: 200, ryze: 100, zelenina: 200, olej: 5, koreni: 3 },
    s: ["Dej vařit rýži, 20 minut. Hned ji rozprostři, ať rychle vychladne.", "Kuře nakrájej, promíchej s olejem a kořením bez lepku. Fritéza 200 °C, dvakrát 16 minut.", "Zeleninu z mrazáku 8 minut podus.", "Smíchej a rozděl do 6 krabiček."],
    tip: "Mrazák tři měsíce. Ohřev 4 minuty v mikrovlnce."
  },
  {
    id: "stehna", n: "Kuřecí stehna s bramborami", min: 50, por: 8, mraz: 2,
    ing: { stehna: 200, brambory: 340, zelenina: 150, olej: 5, koreni: 3 },
    s: ["Brambory se slupkou nakrájej na kostky.", "Brambory i maso promíchej s olejem a kořením bez lepku.", "Fritéza 200 °C, tři várky po 22 minutách.", "Zeleninu z mrazáku 8 minut podus a všechno rozděl do 8 krabiček."],
    tip: "Po mikrovlnce dej porci na 8 minut do fritézy na 180 °C a brambory zase křupou."
  }
];

export const BREAKS = [
  {
    id: "b-vafle", n: "Pohankovo-tvarohové vafle", min: 35, por: 6, mraz: 2,
    ing: { tvaroh: 125, vejce: 55, pohanka: 50, mleko: 35, lnene: 7, koreni: 2 },
    s: ["Pohanku rozmixuj na mouku.", "Přimixuj tvaroh, vejce, mléko, mletý len a prášek do pečiva bez lepku.", "Peč ve vaflovači 4 až 5 minut, porce jsou dvě vafle.", "Vychladlé zamraz proložené papírem."],
    tip: "Ohřev 5 minut ve fritéze na 180 °C nebo 2 minuty ve vaflovači."
  },
  {
    id: "b-pohanka", n: "Zapečená pohanka s tvarohem a jablky", min: 40, por: 6, mraz: 2,
    ing: { pohanka: 60, tvaroh: 165, vejce: 37, jablko: 100, mleko: 100, lnene: 7, koreni: 2 },
    s: ["Pohanku spař vroucí vodou, nech 10 minut stát a sceď.", "Smíchej s tvarohem, vejci, mlékem, mletým lnem, skořicí a nakrájenými jablky.", "Rozděl do dvou forem a peč ve fritéze na 170 °C 30 minut.", "Nakrájej na 6 porcí."],
    tip: "Mrazák dva měsíce. Ohřev 2 až 3 minuty v mikrovlnce."
  },
  {
    id: "b-vejce", n: "Míchaná vejce s bramborem", min: 8, por: 1, mraz: 0,
    ing: { vejce: 165, brambory: 150, cibule: 20, olej: 5 },
    s: ["Včerejší brambory opeč s cibulí.", "Přidej tři vejce, stáhni plamen a pomalu míchej."], tip: "Brambory si uvař večer předtím."
  },
  {
    id: "b-kase", n: "Vločková kaše s tvarohem", min: 7, por: 1, mraz: 0,
    ing: { vlocky: 60, mleko: 250, tvaroh: 125, jablko: 100 },
    s: ["Vločky s mlékem 5 minut povař.", "Stáhni z plotny a vmíchej tvaroh.", "Navrch nastrouhané jablko a skořice."], tip: "Zasytí do oběda."
  },
  {
    id: "b-tvaroh", n: "Tvaroh s banánem a vločkami", min: 3, por: 1, mraz: 0,
    ing: { tvaroh: 250, banan: 120, vlocky: 30 },
    s: ["Rozmačkej banán, zamíchej tvaroh a vločky. Hotovo."], tip: "Tři minuty, nula nádobí."
  },
  {
    id: "b-muffiny", n: "Vaječné muffiny do mrazáku", min: 30, por: 4, mraz: 2,
    ing: { vejce: 165, spenat: 100, syr: 20, cibule: 20 },
    s: ["Ze špenátu vymačkej vodu, smíchej s rozšlehanými vejci, cibulí a sýrem.", "Do formy na muffiny, 180 °C na 20 minut. Porce jsou tři kusy.", "Vychladlé zamraz. Ráno 90 vteřin v mikrovlnce."], tip: "Čtyři rána hotová za půl hodiny."
  },
  {
    id: "b-ryze", n: "Rýžová kaše na čtyři dny", min: 25, por: 4, mraz: 0,
    ing: { ryze: 45, mleko: 250, tvaroh: 125, jablko: 120 },
    s: ["Rýži vař v mléce 20 minut na mírném ohni.", "Nech ji trochu zchladnout a vmíchej tvaroh.", "Hned rozděl do dóz a dej do lednice. Jablko až ráno."], tip: "Nejlevnější snídaně, kterou máš předem."
  }
];

/* Rychlé zapsání bílkovin. */
export const QUICK = [
  { n: "2 vejce", p: 14, k: 155 }, { n: "Tvaroh 250 g", p: 31, k: 175 }, { n: "Skyr", p: 15, k: 90 }, { n: "Sýr 50 g", p: 14, k: 135 },
  { n: "Půl litru mléka", p: 17, k: 235 }, { n: "Porce masa", p: 30, k: 170 }, { n: "Miska luštěnin", p: 18, k: 255, v: 9 }, { n: "Proteinový shake", p: 24, k: 120 },
  { n: "Koktejl po tréninku", p: 34, k: 365, v: 3 }, { n: "Ořechy a banán", p: 6, k: 300, v: 5 }
];

/* ---------- počty ---------- */
export const price = (s, id) => s.food.price[id] != null ? s.food.price[id] : ING[id].kc;
export function nutri(s, m) {
  const o = { kcal: 0, p: 0, f: 0, kc: 0 };
  for (const k in m.ing) { const i = ING[k], g = m.ing[k]; o.kcal += i.kcal * g / 100; o.p += i.p * g / 100; o.f += i.f * g / 100; o.kc += price(s, k) * g / 1000; }
  return o;
}
export const has = (s, id) => s.food.home[id] != null ? !!s.food.home[id] : id === "olej" || id === "koreni";
export const missing = (s, m) => Object.keys(m.ing).filter(k => !has(s, k));
export const packs = (g, id) => Math.max(1, Math.ceil(g / ING[id].pk - 1e-6));
/* Kolik doplatíš v obchodě, když chybějící koupíš v celých baleních. */
export const gap = (s, m, por) => missing(s, m).reduce((a, k) => a + packs(m.ing[k] * por, k) * ING[k].pk / 1000 * price(s, k), 0);
export const recipe = id => MEALS.find(m => m.id === id) || BREAKS.find(m => m.id === id);
export function shopping(s) {
  const need = {};
  for (const c of s.food.cook) { const m = recipe(c.id); if (m) for (const k in m.ing) need[k] = (need[k] || 0) + m.ing[k] * c.por; }
  return Object.entries(need).filter(([k]) => ING[k].kc > 0 || price(s, k) > 0).map(([id, g]) => ({ id, g, home: has(s, id), n: packs(g, id), kc: packs(g, id) * ING[id].pk / 1000 * price(s, id) })).sort((a, b) => ING[a.id].g - ING[b.id].g);
}
/* Kolik stojí 30 g bílkovin. */
export const cheapest = s => Object.keys(ING).filter(k => ING[k].p >= 7 && ING[k].g < 4).map(id => ({ id, kc: price(s, id) / 10 / ING[id].p * 30, g: 3000 / ING[id].p })).sort((a, b) => a.kc - b.kc);
/* Průměr za posledních sedm dní, kdy jsou zapsaná aspoň dvě jídla s makry. */
export function intake(s, td, add) {
  const ds = []; for (let i = 1; i <= 7; i++) { const f = ((s.days[add(td, -i)] || {}).food || []); if (f.filter(x => x.k > 0).length > 1) ds.push(sum(f)); }
  if (ds.length < 2) return null; const a = k => ds.reduce((p, x) => p + x[k], 0) / ds.length; return { n: ds.length, p: a("p"), k: a("k"), v: a("v") };
}
export const sum = f => f.reduce((o, x) => { for (const k of ["p", "k", "c", "f", "v"]) o[k] += +x[k] || 0; return o; }, { p: 0, k: 0, c: 0, f: 0, v: 0 });
/* Energie na den: z nastavení, jinak zhruba udržovací příjem na kilo. */
export const energyGoal = s => s.food.kcal || (s.cfg.weight ? Math.round(s.cfg.weight * 33 / 50) * 50 : null);
export const proteinGoal = s => s.food.target || (s.cfg.weight ? Math.round(s.cfg.weight * 1.6 / 5) * 5 : 110);
