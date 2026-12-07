/* Večer si nahraješ vzkaz, ráno ti ho appka pustí při startu. */
import { html, useState, useEffect, useRef } from "../../vendor/preact-htm.js";
import { putBlob, delBlob, useBlob } from "../blobs.js";
import { Icon, cls } from "../ui.js";
import { pad } from "../time.js";

const MAX = 60;
export function Voice({ day }) {
  const url = useBlob("voice:" + day), rec = useRef(null), au = useRef(null), [st, set] = useState("idle"), [sec, setSec] = useState(0), [err, setErr] = useState("");
  useEffect(() => () => { const r = rec.current; if (r && r.state === "recording") { r.drop = true; r.stop(); } }, []);
  useEffect(() => { if (st !== "rec") return; const t0 = Date.now(), t = setInterval(() => { const n = Math.floor((Date.now() - t0) / 1000); setSec(n); if (n >= MAX) stop(); }, 200); return () => clearInterval(t); }, [st]);
  const go = async () => {
    setErr("");
    if (!navigator.mediaDevices || !window.MediaRecorder) return setErr("Tenhle telefon tady nahrávat neumí. Napiš to.");
    let m; try { m = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return setErr("Nemám povolený mikrofon. Povol ho v Nastavení iPhonu, nebo to napiš."); }
    const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(m, type ? { mimeType: type, audioBitsPerSecond: 64000 } : {}), parts = [];
    r.ondataavailable = e => e.data.size && parts.push(e.data);
    r.onstop = async () => { m.getTracks().forEach(t => t.stop()); if (!r.drop && parts.length) try { await putBlob("voice:" + day, new Blob(parts, { type: (r.mimeType || type || "audio/mp4").split(";")[0] })); } catch (e) { setErr("Nahrávka se neuložila. V telefonu asi není místo."); } set("idle"); };
    rec.current = r; setSec(0); r.start(); set("rec");
  };
  const stop = () => { const r = rec.current; if (r && r.state === "recording") r.stop(); };
  const play = () => { const a = au.current; if (!a.paused) { a.pause(); a.currentTime = 0; } else a.play().catch(() => setErr("Nejde to přehrát.")); };
  return html`<div class="voice">
    ${st === "rec" ? html`<button type="button" class="rec on" onClick=${stop}><${Icon} n="stop" /><span>Nahrávám <b>${"0:" + pad(sec)}</b></span><small>Klepni pro konec</small></button>`
      : url ? html`<div class="vo"><button type="button" class="rec" onClick=${play}><${Icon} n=${st === "play" ? "stop" : "play"} /><span>Přehrát vzkaz</span></button><button type="button" class="ib" aria-label="Smazat vzkaz" onClick=${() => delBlob("voice:" + day)}><${Icon} n="bin" /></button></div>`
      : html`<button type="button" class="rec" onClick=${go}><${Icon} n="mic" /><span>Nahrát hlasem</span><small>Nejvíc minutu</small></button>`}
    ${url && html`<audio ref=${au} src=${url} preload="auto" onPlay=${() => set("play")} onPause=${() => set("idle")} onEnded=${() => set("idle")}></audio>`}
    ${err && html`<p class="err" role="alert">${err}</p>`}
  </div>`;
}
