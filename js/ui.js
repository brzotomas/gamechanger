/* Stavební díly obrazovky: metr, pravítko, stupnice, spodní list, řádky. */
import { html, useState, useEffect, useLayoutEffect, useRef } from "../vendor/preact-htm.js";
import { refresh } from "./store.js";
import { clamp, cz0, uid } from "./text.js";

/* ---------- co je otevřené ---------- */
export const ui = { tab: "dnes", over: null, sheet: null, toast: null, food: "dnes" };
let tt;
export const toast = (t, ms = 2600) => { ui.toast = { t, k: Date.now() }; refresh(); clearTimeout(tt); tt = setTimeout(() => { ui.toast = null; refresh(); }, ms); };
export const go = tab => { ui.tab = tab; ui.sheet = null; refresh(); scrollTo(0, 0); };
export const over = (name, props) => { ui.over = name ? { name, ...props } : null; ui.sheet = null; refresh(); };
export const sheet = (name, props) => { ui.sheet = name ? { name, ...props } : null; refresh(); };
export const cls = (...a) => a.filter(Boolean).join(" ");
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); return true; } catch (e) {}
  const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(t); t.select();
  let done = false; try { done = document.execCommand("copy"); } catch (e) {} t.remove(); toast(done ? ok : "Nešlo to zkopírovat"); return done;
}

/* ---------- ikony ---------- */
const P = {
  dnes: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3.2 2.2",
  rezim: "M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10",
  telo: "M5 8v8M8 5.5v13M16 5.5v13M19 8v8M8 12h8M2.5 10.5v3M21.5 10.5v3",
  jidlo: "M3.5 11.5h17a8.5 8.5 0 0 1-5 7.5h-7a8.5 8.5 0 0 1-5-7.5ZM9 8c0-1.6 1.4-1.6 1.4-3.2M13.6 8c0-1.6 1.4-1.6 1.4-3.2",
  pokrok: "M3 7.5h18v9H3zM7 7.5v3.5M11 7.5v5.5M15 7.5v3.5M19 7.5v3.5",
  help: "M9.2 9a2.9 2.9 0 1 1 4.6 2.4c-1.1.8-1.8 1.4-1.8 2.8M12 17.8v.2M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19Z",
  ja: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0",
  x: "M5 5l14 14M19 5L5 19", plus: "M12 5v14M5 12h14", minus: "M5 12h14", check: "M5 12.5l4.5 4.5L19 7.5",
  go: "M9 5l7 7-7 7", play: "M8 5.5v13l10.5-6.5z", stop: "M7 7h10v10H7z", mic: "M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3ZM6 11.5a6 6 0 0 0 12 0M12 17.5v3.5",
  share: "M12 15V3.5M8 7l4-3.5L16 7M7 11H5.5v9.5h13V11H17", up: "M12 19V5M6 11l6-6 6 6", down: "M12 5v14M6 13l6 6 6-6", bin: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13",
  lock: "M6.5 11h11v9.5h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3", open: "M6.5 11h11v9.5h-11zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2"
};
export const Icon = ({ n, s = 24 }) => html`<svg class="ic" width=${s} height=${s} viewBox="0 0 24 24" aria-hidden="true"><path d=${P[n]} /></svg>`;

/* ---------- metr: nula je na háčku vlevo, nové centimetry lezou z pouzdra vpravo ---------- */
const CM = 44;
export function Tape({ len, from, h = 84, label }) {
  const box = useRef(), [w, setW] = useState(0), [at, setAt] = useState(from == null ? len : from);
  useLayoutEffect(() => { const m = () => setW(box.current ? box.current.clientWidth : 0); m(); const r = new ResizeObserver(m); r.observe(box.current); return () => r.disconnect(); }, []);
  useEffect(() => { if (at === len) return; const t = setTimeout(() => setAt(len), from == null ? 20 : 500); return () => clearTimeout(t); }, [len]);
  const lo = Math.max(0, Math.floor(Math.min(at, len) - w / CM - 1)), hi = Math.max(at, len, from || 0) + 1, t = [];
  for (let c = lo; c <= hi; c++) {
    const x = c * CM;
    if (c > 0) t.push(html`<line x1=${x} x2=${x} y1="0" y2=${h * .46} class="cm" /><line x1=${x} x2=${x} y1=${h} y2=${h * .84} class="cm" /><text x=${x - 6} y=${h * .72} class=${c % 10 ? "n" : "n ten"}>${c}</text>`);
    if (c < hi) for (let m = 1; m < 10; m++) t.push(html`<line x1=${x + m * CM / 10} x2=${x + m * CM / 10} y1="0" y2=${m === 5 ? h * .25 : h * .15} class="mm" />`);
  }
  const back = len < at || (from != null && len < from), floor = [];
  for (let k = 1; w && k * CM < w + 20 && k <= 9; k++) floor.push(html`<line x1=${w - k * CM} x2=${w - k * CM} y1=${h} y2=${h * .78} /><text x=${w - k * CM} y=${h * .7}>${k}</text>`);
  return html`<div class="tape" ref=${box} role="img" aria-label=${label || "Vytaženo " + len + " cm"} style=${{ height: h + "px" }}>
    ${w > 0 && html`<svg width=${w} height=${h} aria-hidden="true"><g class="floor">${len < 9 && floor}</g><g class=${back ? "slide rev" : "slide"} style=${{ transform: `translateX(${w - at * CM}px)` }}>
      <rect x="0" y="0" width=${(hi + 2) * CM} height=${h} class="band" /><rect x="0" y="0" width=${(hi + 2) * CM} height=${h * .09} class="hi" /><rect x="0" y=${h * .9} width=${(hi + 2) * CM} height=${h * .1} class="lo" />
      ${t}<path d=${`M-7 ${-3}h13v${h * .58}h-5v${h * .55}h-8z`} class="hook" /><circle cx="1" cy=${h * .16} r="1.8" class="riv" /><circle cx="1" cy=${h * .4} r="1.8" class="riv" />
    </g></svg>`}
  </div>`;
}

/* ---------- svislý metr u odpočtu: zasouvá se do černého tlačítka, háček je nula ---------- */
export function Countdown({ left, total }) {
  const small = total <= 150, U = small ? 10 : 60, PX = small ? 56 : 80, sub = small ? 10 : 6, v = Math.max(0, left) / U, m = Math.ceil(v), lo = Math.max(0, m - 10), hi = m + 3, t = [];
  for (let i = lo; i <= hi; i++) {
    const y = i * PX;
    if (i) t.push(html`<line x1="0" x2="26" y1=${y} y2=${y} class="cm" /><text x="33" y=${y + 11} class=${i % 5 ? "n" : "n ten"}>${small ? i * 10 : i}</text>`);
    if (i < hi) for (let k = 1; k < sub; k++) t.push(html`<line x1="0" x2=${k * 2 === sub ? 17 : 10} y1=${y + k * PX / sub} y2=${y + k * PX / sub} class="mm" />`);
  }
  return html`<div class="vt" aria-hidden="true"><div class="vn"><svg width="78" height=${(hi + 1) * PX} style=${{ transform: `translateY(${-v * PX}px)` }}>
    <rect x="0" y=${lo * PX} width="78" height=${(hi + 1 - lo) * PX} class="strip" /><path d=${`M0.75 ${lo * PX}V${(hi + 1) * PX}M77.25 ${lo * PX}V${(hi + 1) * PX}`} class="edge" />${t}
    ${lo === 0 && html`<path d="M-4 -7h86v13h-30v5h-26v-5h-30z" class="hook" /><circle cx="33" cy="4" r="1.8" class="riv" /><circle cx="45" cy="4" r="1.8" class="riv" />`}
  </svg></div><i></i></div>`;
}

/* ---------- pravítko na zadání čísla ---------- */
export function Ruler({ min = 0, max, step, value, onChange, unit = "", major = 10, px = 12, label, show = cz0 }) {
  const ref = useRef(), tm = useRef(), n = Math.round((max - min) / step), [v, setV] = useState(clamp(value == null ? min : value, min, max));
  const r = x => Math.round(x * 1000) / 1000, pos = x => Math.round((x - min) / step) * px;
  useLayoutEffect(() => { ref.current.scrollLeft = pos(v); }, []);
  const put = x => { x = r(clamp(x, min, max)); setV(x); onChange && onChange(x); ref.current.scrollTo({ left: pos(x), behavior: calm() ? "auto" : "smooth" }); };
  const scroll = () => {
    const i = clamp(Math.round(ref.current.scrollLeft / px), 0, n), x = r(min + i * step);
    if (x !== v) { setV(x); onChange && onChange(x); }
    clearTimeout(tm.current); tm.current = setTimeout(() => { if (ref.current && Math.abs(ref.current.scrollLeft - i * px) > 1) ref.current.scrollTo({ left: i * px, behavior: calm() ? "auto" : "smooth" }); }, 110);
  };
  const key = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: major, PageDown: -major }[e.key]; if (d) { e.preventDefault(); put(v + d * step); } };
  const nums = []; for (let i = 0; i <= n; i += major) nums.push(html`<text x=${i * px} y="58" class="n">${show(r(min + i * step))}</text>`);
  const id = useRef("r" + uid()).current;
  return html`<div class="ruler">
    <output aria-hidden="true"><b>${show(v)}</b> ${unit}</output>
    <div class="rr"><button type="button" class="rb" aria-label="Míň" onClick=${() => put(v - step)}><${Icon} n="minus" /></button>
      <div class="rw"><div class="rs" ref=${ref} onScroll=${scroll} tabindex="0" role="slider" aria-label=${label} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${v} aria-valuetext=${show(v) + " " + unit} onKeyDown=${key}>
        <div class="ri" style=${{ width: `calc(100% + ${n * px}px)` }}><svg width=${n * px + 1} height="68" aria-hidden="true"><defs><pattern id=${id} width=${px * major} height="68" patternUnits="userSpaceOnUse">${Array.from({ length: major }, (_, k) => html`<rect class="tk" x=${k * px} y="0" width=${k ? 1.5 : 2.5} height=${k === 0 ? 34 : k * 2 === major ? 24 : 14} />`)}</pattern></defs><rect width=${n * px + 2} height="68" fill=${`url(#${id})`} />${nums}</svg></div>
      </div><i class="needle"></i></div>
      <button type="button" class="rb" aria-label="Víc" onClick=${() => put(v + step)}><${Icon} n="plus" /></button></div>
  </div>`;
}

/* ---------- stupnice 0 až 10: klepnout nebo táhnout ---------- */
export function Scale({ value, onChange, label, lo, hi }) {
  const ref = useRef(), g = useRef(null);
  const at = e => { const b = ref.current.getBoundingClientRect(), v = clamp(Math.round((e.clientX - b.left - 14) / (b.width - 28) * 10), 0, 10); if (v !== value) onChange(v); };
  const key = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); onChange(clamp((value == null ? 5 : value) + d, 0, 10)); } };
  return html`<div class=${cls("scale", value != null && "on")}>
    <div class="sh"><span>${label}</span><b>${value == null ? "" : value}</b></div>
    <div class="st" ref=${ref} tabindex="0" role="slider" aria-label=${label} aria-valuemin="0" aria-valuemax="10" aria-valuenow=${value == null ? undefined : value} aria-valuetext=${value == null ? "nezadáno" : value + " z 10"} onKeyDown=${key}
      onPointerDown=${e => { g.current = { x: e.clientX, on: false }; }}
      onPointerMove=${e => { if (!g.current) return; if (!g.current.on && Math.abs(e.clientX - g.current.x) > 6) { g.current.on = true; try { ref.current.setPointerCapture(e.pointerId); } catch (_) {} } if (g.current.on) at(e); }}
      onPointerUp=${e => { if (g.current) at(e); g.current = null; }} onPointerCancel=${() => { g.current = null; }} onPointerLeave=${() => { if (g.current && !g.current.on) g.current = null; }}>
      <i class="fill" style=${{ transform: `scaleX(${value == null ? 0 : (value * 10) / 100})` }}></i>
      ${Array.from({ length: 11 }, (_, i) => html`<span class=${cls(i === value && "me", value != null && i <= value && "fl")} style=${{ left: `calc(14px + (100% - 28px) * ${i / 10})` }}>${i}</span>`)}
      ${value != null && html`<i class="needle" style=${{ left: `calc(14px + (100% - 28px) * ${value / 10})` }}></i>`}
    </div>
    ${(lo || hi) && html`<div class="sl"><small>${lo}</small><small>${hi}</small></div>`}
  </div>`;
}

/* ---------- drobnosti ---------- */
export const Tick = ({ on, onClick, label }) => html`<button type="button" class="tick" aria-pressed=${!!on} aria-label=${label} onClick=${e => { e.stopPropagation(); onClick(); }}><i><${Icon} n="check" s="20" /></i></button>`;
export const Switch = ({ on, onChange, label, sub }) => html`<label class="sw"><span><b>${label}</b>${sub && html`<small>${sub}</small>`}</span><input type="checkbox" role="switch" checked=${!!on} onChange=${e => onChange(e.target.checked)} /><i></i></label>`;
export const Field = ({ label, sub, children }) => html`<label class="field"><span>${label}</span>${sub && html`<small>${sub}</small>`}${children}</label>`;
export const Seg = ({ value, options, onChange, label }) => html`<div class="seg" role="radiogroup" aria-label=${label}>${options.map(([v, t]) => html`<button type="button" role="radio" aria-checked=${v === value} onClick=${() => onChange(v)}>${t}</button>`)}</div>`;
export const Btn = ({ kind = "main", children, ...p }) => html`<button type="button" class=${"btn " + kind} ...${p}>${children}</button>`;
export const Quote = ({ q }) => html`<figure class="quote"><blockquote>${q.t}</blockquote>${q.a && html`<figcaption>${q.a}<small>${q.w}</small></figcaption>`}</figure>`;
export const More = ({ title, children }) => html`<details class="more"><summary>${title}<${Icon} n="go" s="20" /></summary><div>${children}</div></details>`;

/* ---------- spodní list ---------- */
export function Sheet({ title, onClose, children }) {
  const ref = useRef(), g = useRef(null), prev = useRef(document.activeElement);
  useEffect(() => { const el = ref.current; el.focus({ preventScroll: true }); const k = e => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => { removeEventListener("keydown", k); try { prev.current && prev.current.focus({ preventScroll: true }); } catch (e) {} }; }, []);
  const move = e => { if (!g.current) return; const y = Math.max(0, e.clientY - g.current.y); g.current.d = y; ref.current.style.transition = "none"; ref.current.style.transform = `translateY(${y}px)`; };
  const end = () => { if (!g.current) return; const { d = 0, t } = g.current, v = d / Math.max(1, Date.now() - t); g.current = null; ref.current.style.transition = ""; ref.current.style.transform = ""; if (d > 110 || (d > 24 && v > .5)) onClose(); };
  return html`<div class="back" onClick=${onClose}></div>
    <div class="sheet" ref=${ref} role="dialog" aria-modal="true" aria-label=${title} tabindex="-1">
      <header onPointerDown=${e => { if (e.target.closest("button")) return; g.current = { y: e.clientY, t: Date.now() }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} }} onPointerMove=${move} onPointerUp=${end} onPointerCancel=${end}>
        <h2>${title}</h2><button type="button" class="ib" aria-label="Zavřít" onClick=${onClose}><${Icon} n="x" /></button></header>
      <div class="sb">${children}</div>
    </div>`;
}

/* ---------- zvuk a displej ---------- */
let ac, wl;
export const audioOn = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} };
export function beep(f = 880, n = 3) { try { for (let i = 0; i < n; i++) { const o = i * .26, g = ac.createGain(), s = ac.createOscillator(); s.frequency.value = f; s.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.0001, ac.currentTime + o); g.gain.exponentialRampToValueAtTime(.35, ac.currentTime + o + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + o + .2); s.start(ac.currentTime + o); s.stop(ac.currentTime + o + .22); } } catch (e) {} }
/* cvaknutí metru */
export function click(n = 1) { try { for (let i = 0; i < n; i++) { const t = ac.currentTime + i * .05, b = ac.createBuffer(1, 900, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < 900; k++) d[k] = (Math.random() * 2 - 1) * Math.exp(-k / 90); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .5; s.connect(g); g.connect(ac.destination); s.start(t); } } catch (e) {} }
export const awake = async () => { try { wl = await navigator.wakeLock.request("screen"); } catch (e) {} };
export const asleep = () => { try { wl && wl.release(); } catch (e) {} wl = null; };
export function useTick(ms = 250) { const [, s] = useState(0); useEffect(() => { const t = setInterval(() => s(n => n + 1), ms); return () => clearInterval(t); }, []); }
