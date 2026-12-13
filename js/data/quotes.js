/* Ranní hlášky. Staří autoři jsou volná díla v našem vlastním překladu, místo v díle je uvedené.
   Řádky bez autora jsou napsané pro tuhle appku. h = ostré, nátlakové. Neukazují se,
   protože podle rešerše nátlak vyvolává odpor. Nechávám je tu, kdyby se k nim chtěl vrátit. */
import { diff } from "../time.js";
const A = "Marcus Aurelius", S = "Seneca", E = "Epiktétos";
export const QUOTES = [
  { t: "Když se ti ráno nechce vstávat, měj po ruce tuhle myšlenku: vstávám k práci člověka.", a: A, w: "Hovory k sobě V, 1" },
  { t: "Narodil ses proto, aby ses hřál pod dekou?", a: A, w: "Hovory k sobě V, 1" },
  { t: "Co činu překáží, to mu nakonec pomáhá. A co stojí v cestě, to tě po ní posouvá.", a: A, w: "Hovory k sobě V, 20" },
  { t: "Nejednej, jako bys měl žít deset tisíc let.", a: A, w: "Hovory k sobě IV, 17" },
  { t: "Už neřeš, jaký má být dobrý člověk. Buď jím.", a: A, w: "Hovory k sobě X, 16" },
  { t: "Dělej každou věc, jako by byla v tvém životě poslední.", a: A, w: "Hovory k sobě II, 5" },
  { t: "Buď jako skála, o kterou se bez přestání tříští vlny. Ona stojí a voda kolem ní utichá.", a: A, w: "Hovory k sobě IV, 49" },
  { t: "Umění žít je podobnější zápasu než tanci.", a: A, w: "Hovory k sobě VII, 61" },
  { t: "Je to pro tebe těžké? Nemysli si, že to člověk nedokáže. Co je možné člověku, dokážeš i ty.", a: A, w: "Hovory k sobě VI, 19" },
  { t: "Kopej v sobě. Je tam pramen dobra, a když budeš kopat, vytryskne.", a: A, w: "Hovory k sobě VII, 59" },
  { t: "Duše se barví myšlenkami.", a: A, w: "Hovory k sobě V, 16" },
  { t: "Ať tě neděsí budoucnost. Dojdeš k ní se stejným rozumem, jaký máš dneska.", a: A, w: "Hovory k sobě VII, 8" },
  { t: "Netrápí tě ta věc, ale tvůj soud o ní. A ten můžeš hned teď zrušit.", a: A, w: "Hovory k sobě VIII, 47" },
  { t: "Není to správné? Nedělej to. Není to pravda? Neříkej to.", a: A, w: "Hovory k sobě XII, 17" },
  { t: "Nejlepší pomsta je nebýt jako ten, kdo ti ublížil.", a: A, w: "Hovory k sobě VI, 6" },
  { t: "Nenech se zmást představou celého života najednou.", a: A, w: "Hovory k sobě VIII, 36" },
  { t: "Netroufáme si ne proto, že jsou věci těžké. Jsou těžké proto, že si netroufáme.", a: S, w: "Listy Luciliovi 104" },
  { t: "Nemáme málo času. Jen ho spoustu promarníme.", a: S, w: "O krátkosti života 1" },
  { t: "Všechno je cizí. Jen čas je náš.", a: S, w: "Listy Luciliovi 1" },
  { t: "Častěji trpíme v představách než ve skutečnosti.", a: S, w: "Listy Luciliovi 13" },
  { t: "Kdo neví, do kterého přístavu pluje, tomu není příznivý žádný vítr.", a: S, w: "Listy Luciliovi 71" },
  { t: "Síla bez soupeře chřadne.", a: S, w: "O prozřetelnosti 2" },
  { t: "Oheň zkouší zlato, neštěstí silné lidi.", a: S, w: "O prozřetelnosti 5" },
  { t: "Potíže ukazují, co v člověku je.", a: E, w: "Rozpravy I, 24" },
  { t: "Nejdřív si řekni, čím chceš být. Pak dělej, co máš.", a: E, w: "Rozpravy III, 23" },
  { t: "Jak dlouho ještě budeš odkládat to nejlepší v sobě?", a: E, w: "Rukojeť 51" },
  { t: "Každý návyk roste tím, co děláš. Chůze chůzí, běh během.", a: E, w: "Rozpravy II, 18" },
  { t: "Lidi neděsí věci, ale to, co si o nich myslí.", a: E, w: "Rukojeť 5" },
  { t: "Něco je v tvojí moci a něco ne. Začni tím prvním.", a: E, w: "podle Rukojeti 1" },
  { t: "Co mě nezabije, to mě posílí.", a: "Friedrich Nietzsche", w: "Soumrak model", h: 1 },
  { t: "Kdo má své proč, snese skoro každé jak.", a: "Friedrich Nietzsche", w: "Soumrak model" },
  { t: "Uznání patří tomu, kdo opravdu stojí v aréně, s tváří od prachu, potu a krve.", a: "Theodore Roosevelt", w: "Paříž, 1910", h: 1 },
  { t: "Tisíc dní cviku tě vykove, deset tisíc dní tě vybrousí.", a: "Mijamoto Musaši", w: "Kniha pěti kruhů" },
  { t: "Kdo porazí druhé, má sílu. Kdo porazí sám sebe, je mocný.", a: "Lao-c’", w: "Tao te ťing 33" },
  { t: "Cesta dlouhá tisíc mil začíná pod nohama.", a: "Lao-c’", w: "Tao te ťing 64" },
  { t: "Nikdo nepřijde. Vstávej.", h: 1 }, { t: "Nemusí se ti chtít. Musíš vstát.", h: 1 },
  { t: "Motivace odešla už včera. Ty jsi pořád tady. Jdi.", h: 1 }, { t: "Deka je teplá. Nic jiného ti nedá.", h: 1 },
  { t: "Včera jsi říkal zítra. Tak je zítra.", h: 1 }, { t: "Hlava chce skončit první. Nech ji kecat a jdi dál.", h: 1 },
  { t: "Dneska se nikdo nedívá. O to víc se to počítá.", h: 1 }, { t: "Slabší verze tebe právě hledá výmluvu. Nenech ji domluvit.", h: 1 },
  { t: "Tvrdý se nikdo nenarodil. Tvrdý se vstává.", h: 1 }, { t: "Udělej to pomalu, blbě a naštvaně. Ale udělej to.", h: 1 },
  { t: "Ještě nejsi na konci sil. Teprve ses začal hýbat.", h: 1 }, { t: "Otázka dne: jdeš, nebo ležíš?", h: 1 },
  { t: "Žádný zázrak. Jen další ráno, kdy jsi vstal." }, { t: "Závodíš s jediným člověkem. S tím, co včera zaspal.", h: 1 },
  { t: "Zvládl jsi horší rána než tohle." }, { t: "Final boss nevznikl v neděli odpoledne. Vznikl v takovýchhle ránech.", h: 1 },
  { t: "Za rok budeš buď rád, že jsi dneska vstal, nebo budeš pořád začínat.", h: 1 }, { t: "Výmluvu máš vždycky. Výsledek jen někdy. Vyber si.", h: 1 },
  { t: "Nálada není rozkaz.", h: 1 }, { t: "První centimetr je nejtvrdší. Vytáhni ho.", h: 1 },
  { t: "Nikdo ti to nevezme, protože nikdo jiný tohle ráno neodmaká.", h: 1 }, { t: "Stay hard. Zbytek je jen počasí.", h: 1 }
];
/* Každý den jiná, dokud se všechny nevystřídají. x.q = ručně vylosovaná. */
export function quote(s, d, soft) {
  const own = (s.days[d] || {}).q, a = QUOTES.filter(x => !x.h);
  if (own != null && QUOTES[own] && !QUOTES[own].h) return QUOTES[own];
  const k = [23, 19, 17].find(n => a.length % n), n = diff("2026-01-01", d); return a[((n * k) % a.length + a.length) % a.length];
}
