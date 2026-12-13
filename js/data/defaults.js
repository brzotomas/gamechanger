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
  { at: 3, t: "Claude staví: budík se posouvá podle usínání" },
  { at: 7, t: "Claude staví: CO2 a vlhkost v ložnici jedním ťuknutím" },
  { at: 12, t: "Claude staví: večerní papír do porady" },
  { at: 18, t: "Claude staví: měsíční test" },
  { at: 25, t: "Odemkne se: atributy a měsíční boss" },
  { at: 35, t: "Claude staví: zápis vah a progres v tréninku" },
  { at: 45, t: "Claude staví: peníze, co přijde a co hoří" },
  { at: 50, t: "Půl metru" },
  { at: 100, t: "Celý metr" },
  { at: 150, t: "Metr a půl" },
  { at: 200, t: "Dva metry" }
];

/* Biohacking podle toho, co dá nejvíc za korunu (výzkum 3, prosinec 2026). add = blok do režimu */
export const CHEAP = [
  {
    h: "Zadarmo, a dělá to nejvíc", items: [
      { t: "Stejný čas vstávání i spánku", p: "I o víkendu, nejvýš o půl hodiny jinak. Pravidelnost předpovídá zdraví líp než délka spánku." },
      { t: "Světlo do půl hodiny po probuzení", p: "Venku 10 až 15 minut, i když je zataženo." },
      { t: "Chůze po jídle", p: "Deset minut. Menší propad po obědě.", add: { name: "Deset minut po večeři", hint: "Hned od stolu ven.", time: "19:00", min: 10, kind: "walk" } },
      { t: "Každých 30 až 45 minut sezení vstaň", p: "Dvě až tři minuty chůze. Krátké studie ukazují nižší cukr po jídle." },
      { t: "Poslední káva 9 hodin před spaním", p: "Při spánku ve 22:00 do 13:00. Kofein zkrátí spánek, i když to necítíš. Nejvýš dvě kávy a každý den stejně.", add: { name: "Poslední káva", hint: "Pak už jen voda nebo bylinkový čaj.", time: "13:00", min: 0, kind: "info" } },
      { t: "Šlofík nejvýš 20 minut a do 15:00", p: "Deset minut pomůže hned. Delší nebo pozdější brzdí večerní usínání." },
      { t: "Trénink nejlíp mezi 17:30 a 19:00", p: "Pohyb mezi 19. a 22. hodinou posouvá vnitřní hodiny později. Lepší pozdní trénink než žádný." },
      { t: "Od 19:00 tlumeně", p: "Stropní světla zhasnout, jedna teplá lampa nízko. Noční režim na telefonu sám nestačí.", add: { name: "Ztlumit", hint: "Stropní světla zhasnout, jedna teplá lampa nízko.", time: "19:00", min: 0, kind: "info" } },
      { t: "Pět minut papír před spaním", p: "Konkrétní úkoly na zítřek a nápady na parkoviště. Ve studii lidé usnuli o 9 minut dřív." },
      { t: "Vyvětrat před spaním", p: "5 až 10 minut dokořán. V ložnici chceš pod 1 000 ppm CO2 a 40 až 60 % vlhkosti.", add: { name: "Vyvětrat", hint: "5 až 10 minut dokořán, pak ponožky.", time: "21:30", min: 0, kind: "info" } },
      { t: "Poslední velké jídlo tři hodiny před spaním", p: "Usneš s klidnějším břichem. Malý koktejl po večerním tréninku nevadí.", add: { name: "Kuchyň zavřená", hint: "Když máš hlad, tvaroh.", time: "20:00", min: 0, kind: "info" } },
      { t: "Nit nebo mezizubní kartáčky", p: "Večer se zuby. Prohlídku u zubaře dvakrát ročně platí pojišťovna." },
      { t: "Nula alkoholu", p: "Rozbije druhou půlku noci. Po úrazu hlavy ho vynech úplně." }
    ]
  },
  {
    h: "Za pár korun denně", items: [
      { t: "Luštěniny obden", p: "Nejlevnější bílkovina s vlákninou. Recepty máš v záložce Uvařit." },
      { t: "Kreatin 5 g", p: "Asi 3 Kč denně. Nejlíp podložený doplněk na sílu. Každý den, i bez tréninku.", add: { name: "Kreatin", hint: "5 g k jídlu nebo do koktejlu.", time: "08:50", min: 0, kind: "habit" } },
      { t: "Vitamin D v zimě, 1000 až 2000 IU", p: "Asi 1 Kč denně, od října do března, k jídlu s tukem. Víc než 4 000 IU ne.", add: { name: "Vitamin D", hint: "K jídlu s tukem.", time: "12:35", min: 0, kind: "habit" } },
      { t: "Hořčík večer, 200 až 250 mg", p: "Bisglycinát nebo citrát. Víc z doplňků ne, to už je horní hranice EFSA." },
      { t: "Kefír nebo kysané zelí", p: "Porce denně na střeva, 5 až 10 Kč." }
    ]
  },
  {
    h: "Až budou peníze", items: [
      { t: "Krevní testy", p: "U praktika na preventivní prohlídce zdarma krevní obraz, tuky a cukr. Za vlastní ApoB, Lp(a) jednou za život, feritin a vitamin D na konci zimy. Řekni, že bereš kreatin." },
      { t: "Omega-3, když nejíš ryby", p: "Kolem 500 mg EPA a DHA denně. Víc než 1 g bez lékaře ne." },
      { t: "CO2 metr s vlhkoměrem do ložnice", p: "Kolem 1 100 Kč. Týden měř, pak rozhodni o odvlhčovači. Cíl pod 1 000 ppm, 40 až 60 % vlhkosti a 18 až 20 °C." },
      { t: "Lampa 10 000 lx na zimní rána", p: "Kolem 1 150 Kč. Jen když vstáváš před východem slunce, 20 až 30 minut šikmo do zorného pole." },
      { t: "Spiroergometrie", p: "Kolem 2 000 Kč. Přesné tréninkové zóny pro vytrvalost." }
    ]
  },
  {
    h: "Nekupuj", items: [
      { t: "B-komplex s vysokým B6", p: "Víc než 12 mg B6 denně poškozuje nervy. B12 a folát máš z masa a zeleniny." },
      { t: "Zinek navíc", p: "Z masa ho máš dost. Vysoké dávky berou tělu měď." },
      { t: "BCAA, spalovače, detoxy, kolagen na svaly", p: "Když jíš dost bílkovin, nepřidají nic." },
      { t: "NMN, směsi na dlouhověkost, ashwagandha", p: "U zdravých mladých lidí bez důkazů. Ashwagandha vzácně poškozuje játra." },
      { t: "Léky na dlouhověkost", p: "Metformin a spol. jen od lékaře, když je nemoc." },
      { t: "Jantarové brýle, simulátor svítání, chytrý budík", p: "Bez spolehlivých důkazů. Ztlumit světla je levnější a funguje." },
      { t: "Melatonin na vlastní pěst", p: "Na posun o hodinu stačí světlo. Melatonin jen po poradě s lékařem nebo lékárníkem." },
      { t: "Testy a protokoly na CIRS", p: "Lékařské autority tuhle diagnózu neuznávají. Řeš vlhko a plíseň, ne testy." }
    ]
  }
];
