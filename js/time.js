/* Čas. Den končí ve 4 ráno, takže uzávěrka po půlnoci patří ještě k včerejšku. */
export const DAY_START = 4;
export const pad = n => String(n).padStart(2, "0");
export const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const today = (now = new Date()) => { const d = new Date(now); if (d.getHours() < DAY_START) d.setDate(d.getDate() - 1); return ymd(d); };
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || "") && ymd(parse(s)) === s;
export const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
export const hm = (d = new Date()) => pad(d.getHours()) + ":" + pad(d.getMinutes());
export const tm = s => s.replace(/^0/, "");                      /* 08:30 -> 8:30 */
export const mins = s => { const [h, m] = s.split(":").map(Number); const t = h * 60 + m; return t < DAY_START * 60 ? t + 1440 : t; };
export const nowMins = (d = new Date()) => mins(hm(d));
export const plus = (s, n) => { const t = ((mins(s) + n) % 1440 + 1440) % 1440; return pad(Math.floor(t / 60)) + ":" + pad(t % 60); };
export const dow = s => (parse(s).getDay() + 6) % 7;              /* 0 = pondělí */
export const DAYS = ["pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota", "neděle"];
export const DD = ["po", "út", "st", "čt", "pá", "so", "ne"];
const MONTHS = ["ledna", "února", "března", "dubna", "května", "června", "července", "srpna", "září", "října", "listopadu", "prosince"];
export const dm = s => { const d = parse(s); return d.getDate() + ". " + (d.getMonth() + 1) + "."; };
export const dmy = s => dm(s) + " " + s.slice(0, 4);
export const short = s => DD[dow(s)] + " " + dm(s);
export const long = s => { const d = parse(s); return DAYS[dow(s)] + " " + d.getDate() + ". " + MONTHS[d.getMonth()]; };
export const monday = s => add(s, -dow(s));
