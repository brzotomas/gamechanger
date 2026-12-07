/* Jak na tebe appka mluví. Tři tóny, a když je ti fakt zle, mluví vždycky měkce.
   Tvrdost míří na to, co děláš, nikdy na to, kdo jsi. */
import { diff } from "../time.js";

export const TONES = ["V klidu", "Na rovinu", "Natvrdo"];

const L = {
  rano: [
    ["Nemusíš mít chuť. Stačí vstát.", "Začni oknem, zbytek přijde.", "Dneska stačí první krok a po něm druhý.", "Pomalu je taky vpřed."],
    ["Chuť přijde až po startu.", "Večer jsi to chtěl. Ráno to jen uděláš.", "Za hodinu budeš rád, že jsi vstal.", "Nejtěžší je prvních deset vteřin.", "Hlava bude smlouvat. Nohy ne."],
    ["Vstávej. Smlouvat budeš, až budeš stát.", "Nechce se ti? A co.", "Včera večer jsi něco slíbil. Splň to.", "Postel nikam nevede. Ven.", "Nečekej na náladu. Ta nikdy nepřijde první."]
  ],
  hotovo: [
    ["Ráno máš za sebou. Hezky.", "Dobrý začátek. Teď jedna věc."],
    ["Ráno máš. Teď věc, které se vyhýbáš.", "Tělo běží. Teď ji využij, než vychladne.", "Hotovo dřív, než si to hlava rozmyslela."],
    ["Ráno je tvoje. Nezahoď ho telefonem.", "Zahřátý jsi. Teď to, čeho se bojíš.", "Dobře. A teď práce."]
  ],
  mise: [
    ["Začni na pět minut. Skončit můžeš kdykoli.", "Stačí otevřít první zprávu."],
    ["Neřeš celou věc. Udělej první tah.", "Pět minut nepříjemna za klid na celý den.", "Bude to kratší, než jak dlouho se tomu vyhýbáš."],
    ["Tohle tě žere nejvíc. Proto je to první.", "Zvedni telefon a vyřiď to.", "Odkládání bolí víc než ten hovor."]
  ],
  vecer: [
    ["Tři minuty a můžeš vypnout.", "Zapiš to, i když to nebylo ono."],
    ["Tři minuty a den se počítá.", "Zapiš, co bylo. I když to stálo za nic.", "Nachystej ráno, dokud máš energii."],
    ["Tři minuty. Bez nich se metr zasune.", "Bez zápisu se den nestal.", "Sečti to a nachystej zítřek."]
  ],
  propad: [
    ["Propad je normální. Zkus deset minut venku."],
    ["Energii nenajdeš v telefonu. Deset minut ven.", "Nesedej si do toho. Vstaň a jdi."],
    ["Zvedni se. Deset minut, pak se uvidí.", "Gauč ti energii nevrátí. Ven."]
  ]
};
const SOFT = {
  rano: ["Dneska stačí málo. Málo se taky počítá.", "Nic nedoháněj. Jen otevři okno.", "Tři malé věci a den držíš."],
  hotovo: ["To stačí. Vážně.", "Tohle se dneska počítá dvakrát."],
  mise: ["Jestli to půjde, jednu zprávu. Jestli ne, nevadí.", "Vyber tu nejmenší."],
  vecer: ["Zapiš, jak ti je. Nic víc.", "Dvě minuty a jdi spát."],
  propad: ["Napij se a jdi k oknu. To stačí."]
};
export function line(kind, tone, date, soft) {
  const a = soft ? SOFT[kind] : L[kind][Math.min(2, Math.max(0, tone))];
  return a[Math.abs(diff("2026-01-01", date)) % a.length];
}
