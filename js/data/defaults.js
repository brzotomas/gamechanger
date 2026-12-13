/* Výchozí režim. Všechno jde v appce přepsat. Osobní údaje sem nepatří, ty jsou jen v telefonu. */

/* mini: "both" = v plném ránu i v minimu, "full" = jen v plném, "only" = jen v minimu */
export const MORNING = [
  { id: "okno", name: "Nohy na zem", hint: "Okno dokořán. Rozsviť všechno, co máš.", min: 2, mini: "both" },
  { id: "voda", name: "Voda", hint: "Velká sklenice. Pak studená na obličej.", min: 3, mini: "both" },
  { id: "pohyb", name: "Pár kroků", hint: "Přes byt tam a zpátky. I tohle se počítá.", min: 5, mini: "only" },
  { id: "ven", name: "Ven", hint: "Denní světlo a chůze. Telefon do kapsy.", min: 20, mini: "full", kind: "walk" },
  { id: "snidane", name: "Snídaně", hint: "Bílkovina první: vejce, tvaroh, jogurt nebo včerejší zbytek.", min: 25, mini: "full" },
  { id: "cviky", name: "Cviky", hint: "Krátká sestava krok za krokem.", min: 10, mini: "full", kind: "workout", workout: "rozhybat" }
];

export const BLOCKS = [
  { id: "m1", name: "První mise", hint: "Věc, které se vyhýbáš. Hned po ránu.", time: "09:20", min: 25, kind: "mission", key: true },
  { id: "obed", name: "Oběd", hint: "Maso nebo luštěnina, zelenina, příloha. Poslední káva do dvou.", time: "12:30", min: 30, kind: "food" },
  { id: "ven2", name: "Ven za světla", hint: "Hned po jídle. Dojdi dnešní kilometry.", time: "13:00", min: 15, kind: "walk", key: true },
  { id: "m2", name: "Druhá mise", hint: "", time: "15:30", min: 25, kind: "mission" },
  { id: "konec", name: "Uzavřít den", hint: "Tři minuty.", time: "20:30", min: 3, kind: "close", key: true },
  { id: "obraz", name: "Obrazovky pryč", hint: "Telefon do jiné místnosti, i s budíkem.", time: "22:30", min: 0, kind: "info" },
  { id: "spat", name: "Zhasnout", hint: "", time: "23:15", min: 0, kind: "info" }
];

/* Krátké vedené sestavy. s = vteřiny, r = opakování, rest = pauza */
export const WORKOUTS = [
  {
    id: "jedenact", name: "Jedenáctka", note: "Podle vojenské rozcvičky 5BX, dneska ověřené i studií. Minutu naplno, minutu pochod. Motá se ti hlava nebo to někde ostře píchne? Skonči.",
    items: [
      { n: "Rozehřátí", s: 60, h: "Poklus na místě a kruž rukama.", alt: { h: "Svižný pochod na místě a kruž rukama. Poklus až se souhlasem od doktora." } },
      { n: "Dřepy", s: 60, h: "Rychle, ale až dolů. Počítej je a zítra dej o jeden víc.", alt: { n: "Dřep na židli", h: "Sedni a hned vstaň, bez váhy a jen kam to nebolí. Počítej je a zítra dej o jeden víc." } },
      { n: "Pauza", s: 60, rest: true, h: "Pochoduj na místě. Nesedej si." },
      { n: "Sprint na místě", s: 60, h: "Kolena co nejvýš, ruce jedou s tebou.", alt: { n: "Rychlý pochod", h: "Kolena nahoru, jak to jde bez bolesti, ruce jedou s tebou. Bez skoků." } },
      { n: "Pauza", s: 60, rest: true, h: "Pochoduj a dýchej nosem." },
      { n: "Výpady", s: 60, h: "Střídej nohy, krok dozadu. Moc lehké? Přidej výskok.", alt: { n: "Výstup na schod", h: "Nízký schod, střídej nohy. Jen bez bolesti." } },
      { n: "Pauza", s: 60, rest: true, h: "Pochoduj. Půlka je za tebou." },
      { n: "Sprint na místě podruhé", s: 60, h: "Rychleji než poprvé.", alt: { n: "Rychlý pochod podruhé", h: "Rychleji než poprvé, pořád bez skoků." } },
      { n: "Pauza", s: 60, rest: true, h: "Pochoduj. Už jen jedna minuta." },
      { n: "Dřepy do konce", s: 60, h: "Dej do toho všechno. Drží kolena? Dej je s výskokem.", alt: { n: "Dřep na židli do konce", h: "Dej do toho všechno, ale bez výskoku." } },
      { n: "Vydýchat", s: 60, h: "Pomalá chůze. Nosem dovnitř, pusou ven." }
    ]
  },
  {
    id: "rozhybat", name: "Rozhýbat", note: "Na ztuhlé ráno. Pomalu a bez váhy.",
    items: [
      { n: "Dech vleže", s: 90, h: "Na zádech, kolena pokrčená. Nádech nosem na čtyři, výdech na šest." },
      { n: "Pánev", s: 60, h: "Pomalu přitiskni bedra k zemi a zase povol." },
      { n: "Kolena do stran", s: 60, h: "Chodidla na zemi, kolena u sebe. Jen kam to jde volně." },
      { n: "Most", s: 40, h: "Zvedni pánev, vteřinu drž, pomalu dolů. Ruce jen leží vedle těla." },
      { n: "Pauza", s: 20, rest: true },
      { n: "Most podruhé", s: 40, h: "Stejně pomalu. Bolí to? Přeskoč." },
      { n: "Lopatky", s: 60, h: "Sedni si nebo stůj. Lopatky k sobě a dolů, povol. Ruce visí." },
      { n: "Krk", s: 60, h: "Pomalu otoč hlavu vpravo a vlevo, jen kam to nebolí. Motá se ti? Přeskoč to." },
      { n: "Špičky", s: 40, h: "Opři se o linku. Pomalu nahoru, pomalu dolů." },
      { n: "Pauza", s: 20, rest: true },
      { n: "Špičky podruhé", s: 40, h: "Pata dolů až na zem." },
      { n: "Pochod na místě", s: 90, h: "Volně, klidně se něčeho drž." }
    ]
  }
];

/* Když dojde energie. */
export const KICK = [
  { id: "k1", name: "Voda", hint: "Vypij sklenici. Telefon nech tady.", min: 1 },
  { id: "k2", name: "Ven nebo k oknu", hint: "Světlo do očí a chůze. Bez obrazovky.", min: 7, kind: "walk" },
  { id: "k3", name: "Jedna malá věc", hint: "Udělej první věc, kterou máš před očima.", min: 2 }
];

/* Značky na metru. Co už je postavené, se tady přepíše. */
export const MARKS = [
  { at: 1, t: "První držený den" },
  { at: 3, t: "Claude staví: zámek na sítě" },
  { at: 7, t: "Claude staví: zápis vah a progres v tréninku" },
  { at: 12, t: "Claude staví: kilometry a spánek samy z iPhonu" },
  { at: 18, t: "Claude staví: peníze, co přijde a co hoří" },
  { at: 25, t: "Claude staví: první plán do bazénu" },
  { at: 35, t: "Claude staví: mapa k cíli týden po týdnu" },
  { at: 50, t: "Půl metru" },
  { at: 100, t: "Celý metr" },
  { at: 150, t: "Metr a půl" },
  { at: 200, t: "Dva metry" }
];

/* Biohacking podle toho, co dá nejvíc za korunu. add = blok do režimu */
export const CHEAP = [
  {
    h: "Zadarmo, a dělá to nejvíc", items: [
      { t: "Stejný čas vstávání", p: "I o víkendu. Srovná spánek rychleji než jakýkoli doplněk." },
      { t: "Světlo do hodiny po probuzení", p: "Venku 10 až 20 minut, i když je zataženo." },
      { t: "Chůze po jídle", p: "Deset minut. Menší propad po obědě.", add: { name: "Deset minut po večeři", hint: "Hned od stolu ven.", time: "19:00", min: 10, kind: "walk" } },
      { t: "Poslední káva do dvou", p: "Kofein zhorší spánek i šest hodin po šálku.", add: { name: "Poslední káva", hint: "Pak už jen voda nebo bylinkový čaj.", time: "14:00", min: 0, kind: "info" } },
      { t: "Poslední velké jídlo tři hodiny před spaním", p: "Usneš s klidnějším břichem.", add: { name: "Kuchyň zavřená", hint: "Když máš hlad, tvaroh.", time: "20:00", min: 0, kind: "info" } },
      { t: "Nula alkoholu", p: "Rozbije druhou půlku noci. Po úrazu hlavy ho vynech úplně." }
    ]
  },
  {
    h: "Za pár korun denně", items: [
      { t: "Luštěniny obden", p: "Nejlevnější bílkovina s vlákninou. Recepty máš v záložce Uvařit." },
      { t: "Kreatin 3 až 5 g", p: "Asi 3 Kč denně. Nejlíp podložený doplněk na sílu. Má smysl, až začneš trénovat.", add: { name: "Kreatin", hint: "5 g do vody.", time: "08:50", min: 0, kind: "habit" } },
      { t: "Vitamin D v zimě, 1000 až 2000 IU", p: "Asi 1 Kč denně. Od října do dubna ho ze slunce skoro nemáš.", add: { name: "Vitamin D", hint: "K jídlu.", time: "12:35", min: 0, kind: "habit" } },
      { t: "Kefír nebo kysané zelí", p: "Porce denně na střeva, 5 až 10 Kč." }
    ]
  },
  {
    h: "Až budou peníze", items: [
      { t: "Krevní testy", p: "Feritin, vitamin D, B12, štítná žláza a tuky. Pak doplňuješ to, co fakt chybí." },
      { t: "Omega-3 z řas", p: "Jen když nejíš ryby. 250 až 500 mg EPA a DHA." },
      { t: "Hořčík večer", p: "200 až 400 mg. Důkazy na spánek jsou slabší." }
    ]
  },
  {
    h: "Nekupuj", items: [
      { t: "BCAA, spalovače, detoxy, kolagen na svaly", p: "Když jíš dost bílkovin, nepřidají nic." }
    ]
  }
];
