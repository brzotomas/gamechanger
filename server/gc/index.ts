/* Server Gamechangeru: spáruje zařízení, drží společná data a v daný čas pošle oznámení z rozvrhu, který spočítala appka.
   Požadavek nese v těle tajný klíč zařízení (k). V databázi je jen jeho otisk. */
import postgres from "npm:postgres@3.4.7";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2, idle_timeout: 20 });
const APP = "https://brzotomas.github.io", ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const PART = /^(cfg|reg|workouts|bag|weeks|marks|food|road|ack|d:\d{4}-\d\d-\d\d)$/;
const HOSTS = /(^|\.)(push\.apple\.com|googleapis\.com|mozilla\.com|windows\.com)$/;
const te = new TextEncoder(), S = crypto.subtle, bytes = (...n: number[]) => new Uint8Array(n);
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hmac = async (k: Uint8Array, d: Uint8Array) => new Uint8Array(await S.sign("HMAC", await S.importKey("raw", k as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), d as BufferSource));
const hash = async (s: string) => b64(await S.digest("SHA-256", te.encode(s)));
const EC = { name: "ECDH", namedCurve: "P-256" }, DS = { name: "ECDSA", namedCurve: "P-256" };

/* Podpisový klíč oznámení vznikne tady a zůstane v trezoru databáze. */
type Vapid = { pub: string; jwk: JsonWebKey };
let vap: Vapid | null = null;
async function vapid(): Promise<Vapid> {
  if (!vap) await sql.begin(async (q) => {
    await q`select pg_advisory_xact_lock(1207)`;
    const old = (await q`select decrypted_secret as v from vault.decrypted_secrets where name = 'gc_vapid'`)[0]?.v;
    if (old) { vap = JSON.parse(old); return; }
    const k = await S.generateKey(DS, true, ["sign", "verify"]), v = { pub: b64(await S.exportKey("raw", k.publicKey)), jwk: await S.exportKey("jwk", k.privateKey) };
    await q`select vault.create_secret(${JSON.stringify(v)}, 'gc_vapid')`; vap = v;
  });
  return vap!;
}
/* Šifrování zprávy podle RFC 8291. */
async function encrypt(p256dh: string, auth: string, text: string) {
  const ua = un64(p256dh), pair = await S.generateKey(EC, true, ["deriveBits"]) as CryptoKeyPair, as = new Uint8Array(await S.exportKey("raw", pair.publicKey));
  const ecdh = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", ua, EC, false, []) }, pair.privateKey, 256));
  const ikm = await hmac(await hmac(un64(auth), ecdh), cat(te.encode("WebPush: info"), bytes(0), ua, as, bytes(1)));
  const salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode("Content-Encoding: aes128gcm"), bytes(0, 1)))).slice(0, 16), iv = (await hmac(prk, cat(te.encode("Content-Encoding: nonce"), bytes(0, 1)))).slice(0, 12);
  const body = new Uint8Array(await S.encrypt({ name: "AES-GCM", iv }, await S.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), cat(te.encode(text), bytes(2))));
  return cat(salt, bytes(0, 0, 16, 0, 65), as, body);
}
/* Podpis podle RFC 8292. */
async function sign(endpoint: string, v: Vapid) {
  const t = [{ typ: "JWT", alg: "ES256" }, { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: APP + "/gamechanger/" }].map((o) => b64(te.encode(JSON.stringify(o)))).join(".");
  return "vapid t=" + t + "." + b64(await S.sign({ name: "ECDSA", hash: "SHA-256" }, await S.importKey("jwk", v.jwk, DS, false, ["sign"]), te.encode(t))) + ", k=" + v.pub;
}
async function deliver(person: string, msg: unknown) {
  const v = await vapid(), log: string[] = []; let ok = 0;
  for (const s of await sql`select endpoint, p256dh, auth from gc.push where person = ${person}`) {
    try {
      const r = await fetch(s.endpoint, { method: "POST", headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "1800", Urgency: "high", Authorization: await sign(s.endpoint, v) }, body: await encrypt(s.p256dh, s.auth, JSON.stringify(msg)) });
      log.push(r.status + " " + (r.ok ? "" : (await r.text()).slice(0, 200)));
      if (r.status === 404 || r.status === 410) await sql`delete from gc.push where endpoint = ${s.endpoint}`;
      else if (r.ok) { ok++; await sql`update gc.push set last_ok = now() where endpoint = ${s.endpoint}`; }
    } catch (e) { log.push(String(e).slice(0, 200)); }
  }
  return { ok, log: log.join("; ") };
}
async function tick() {
  const due = await sql`update gc.queue set sent_at = now() where sent_at is null and at <= now() and at > now() - interval '15 minutes' returning person, id, title, body, go, tag`;
  for (const m of due) { const r = await deliver(m.person, { title: m.title, body: m.body, go: m.go, tag: m.tag }); await sql`update gc.queue set ok = ${r.ok > 0}, log = ${r.log} where person = ${m.person} and id = ${m.id}`; }
  await sql`delete from gc.queue where at < now() - interval '60 days'`;
  return { sent: due.map((m) => m.id) };
}

/* Nový rozvrh nahradí neodeslané zprávy. Ručně přidané (mine) nechá být. */
async function plan(q: typeof sql, me: string, list: unknown[]) {
  await q`delete from gc.queue where person = ${me} and sent_at is null and not mine`;
  await q`insert into gc.queue (person, id, at, title, body, go, tag) select ${me}::uuid, x->>'id', (x->>'at')::timestamptz, x->>'title', x->>'body', x->>'go', x->>'tag' from jsonb_array_elements(${q.json(list.slice(0, 600) as never)}::jsonb) x on conflict do nothing`;
}

Deno.serve(async (req) => {
  const cors = { "Access-Control-Allow-Origin": APP, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
  const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return out({ error: "jen POST" }, 405);
  try {
    const path = new URL(req.url).pathname.split("/").pop(), raw = await req.text(); if (raw.length > 2000000) return out({ error: "moc dat" }, 413);
    const b = raw ? JSON.parse(raw) : {};
    if (path === "tick") {
      const t = (await sql`select decrypted_secret as v from vault.decrypted_secrets where name = 'gc_tick'`)[0]?.v;
      return t && req.headers.get("x-gc-tick") === t ? out(await tick()) : out({ error: "ne" }, 401);
    }
    if (path === "pair") {
      if (typeof b.pair !== "string" || typeof b.k !== "string" || b.k.length < 40 || b.k.length > 200) return out({ error: "špatný kód" }, 400);
      const code = /^[A-Za-z0-9 -]{8,10}$/.test(b.pair) ? b.pair.toUpperCase().replace(/[^A-Z0-9]/g, "") : b.pair;
      const p = (await sql`update gc.pair set used_at = now() where code_hash = ${await hash(code)} and used_at is null and expires_at > now() returning person`)[0]?.person;
      if (!p) { await new Promise((r) => setTimeout(r, 500)); return out({ error: "kód už neplatí" }, 403); }
      await sql`insert into gc.device (key_hash, person, kind, seen_at) values (${await hash(b.k)}, ${p}, ${String(b.kind || "telefon").slice(0, 20)}, now()) on conflict (key_hash) do nothing`;
      return out({ ok: true, vapid: (await vapid()).pub, has: (await sql`select core is not null or exists (select 1 from gc.part where person = ${p}) as has from gc.person where id = ${p}`)[0].has });
    }
    const kh = typeof b.k === "string" && b.k.length >= 40 ? await hash(b.k) : "";
    let me = kh ? (await sql`update gc.device set seen_at = now() where key_hash = ${kh} returning person`)[0]?.person : null;
    if (kh && !me) me = (await sql`insert into gc.device (key_hash, person, seen_at) select key_hash, id, now() from gc.person where key_hash = ${kh} on conflict do nothing returning person`)[0]?.person; /* spárováno starší verzí */
    if (!me) return out({ error: "neznámé zařízení" }, 401);

    /* Společná data. Díl se zapíše, jen když zařízení vidělo jeho poslední podobu, jinak ji dostane zpátky a sloučí si ji samo. */
    if (path === "merge") {
      const parts = (Array.isArray(b.parts) ? b.parts : []).filter((p: { n?: string; data?: unknown }) => PART.test(p?.n || "") && p.data != null).slice(0, 1500) as { n: string; base?: number; data: unknown }[], since = Number(b.since) || 0;
      return out(await sql.begin(async (q) => {
        const w = (await q`select rev, core from gc.person where id = ${me} for update`)[0]; let rev = Number(w.rev);
        if (b.join && w.core && !(await q`select 1 from gc.part where person = ${me} limit 1`).length) {
          rev++; await q`insert into gc.part (person, name, rev, data) select ${me}::uuid, key, ${rev}::bigint, value from jsonb_each(${q.json(w.core)}::jsonb) where key in ('cfg','reg','workouts','bag','weeks','marks','food','road','ack') and value <> 'null' union all select person, 'd:' || d, ${rev}::bigint, data from gc.day where person = ${me}`; await q`update gc.person set rev = ${rev} where id = ${me}`;
        }
        const cur = new Map((await q`select name, rev from gc.part where person = ${me} and name = any(${parts.map((p) => p.n)})`).map((r) => [r.name, Number(r.rev)]));
        const take = parts.filter((p) => (cur.get(p.n) || 0) === (Number(p.base) || 0)), names = new Set(take.map((p) => p.n));
        const back = (await q`select name as n, rev, data from gc.part where person = ${me} and rev > ${since}`).filter((r) => !names.has(r.n)).map((r) => ({ n: r.n, rev: Number(r.rev), data: r.data }));
        if (take.length) {
          rev++; await q`insert into gc.part (person, name, rev, data) select ${me}::uuid, x->>'n', ${rev}::bigint, x->'data' from jsonb_array_elements(${q.json(take as never)}::jsonb) x on conflict (person, name) do update set rev = excluded.rev, data = excluded.data, updated_at = now()`;
          await q`update gc.person set rev = ${rev} where id = ${me}`;
        }
        if (Array.isArray(b.got)) await q`update gc.inbox set done_at = now() where person = ${me} and id = any(${b.got.map(String)}) and done_at is null`;
        const inbox = b.join ? [] : (await q`select id, code from gc.inbox where person = ${me} and done_at is null order by created_at limit 20`).map((r) => ({ id: r.id, code: r.code }));
        const fresh = !back.length && take.length === parts.length; if (fresh && Array.isArray(b.queue)) await plan(q, me, b.queue);
        return { rev, took: [...names], parts: back, inbox, q: fresh && Array.isArray(b.queue), push: (await q`select exists (select 1 from gc.push where person = ${me}) as y`)[0].y };
      }));
    }
    if (path === "invite") {
      const r = crypto.getRandomValues(new Uint32Array(8)), code = Array.from(r, (n) => ABC[n % ABC.length]).join("");
      await sql`delete from gc.pair where person = ${me} and expires_at < now()`; await sql`insert into gc.pair (code_hash, person, expires_at) values (${await hash(code)}, ${me}, now() + interval '15 minutes')`;
      return out({ code });
    }
    if (path === "devices") return out({ list: (await sql`select kind, seen_at, key_hash = ${kh} as me from gc.device where person = ${me} and seen_at > now() - interval '60 days' order by created_at`) });
    if (path === "leave") { if (typeof b.ep === "string") await sql`delete from gc.push where person = ${me} and endpoint = ${b.ep}`; await sql`delete from gc.device where key_hash = ${kh}`; return out({ ok: true }); }

    if (path === "sync") { /* starší verze appky */
      const days = Object.entries(b.days || {}).filter(([d]) => /^\d{4}-\d\d-\d\d$/.test(d)).map(([d, data]) => ({ d, data }));
      await sql.begin(async (q) => {
        if (b.core) await q`update gc.person set core = ${q.json(b.core)} where id = ${me}`;
        await q`insert into gc.day (person, d, data) select ${me}::uuid, (x->>'d')::date, x->'data' from jsonb_array_elements(${q.json(days as never)}::jsonb) x on conflict (person, d) do update set data = excluded.data, updated_at = now()`;
        if (Array.isArray(b.queue)) await plan(q, me, b.queue);
      });
      return out({ ok: true });
    }
    if (path === "push") {
      const s = b.sub || {}; let h = ""; try { const u = new URL(s.endpoint); if (u.protocol === "https:") h = u.hostname; } catch (_) { /* neplatná adresa */ }
      if (!HOSTS.test(h) || !s.keys?.p256dh || !s.keys?.auth) return out({ error: "špatné přihlášení" }, 400);
      await sql`insert into gc.push (endpoint, person, p256dh, auth) values (${s.endpoint}, ${me}, ${s.keys.p256dh}, ${s.keys.auth}) on conflict (endpoint) do update set person = excluded.person, p256dh = excluded.p256dh, auth = excluded.auth`;
      return out(b.quiet ? { ok: 1 } : await deliver(me, { title: "Oznámení jedou", body: "Takhle tě budu hlídat.", tag: "test" }));
    }
    if (path === "off") { await sql`delete from gc.push where person = ${me} and (${typeof b.ep === "string" ? b.ep : null}::text is null or endpoint = ${typeof b.ep === "string" ? b.ep : ""})`; return out({ ok: true }); }
    if (path === "pull") return out((await sql`select core, (select coalesce(jsonb_object_agg(d::text, data), '{}') from gc.day where person = ${me}) as days from gc.person where id = ${me}`)[0]);
    if (path === "wipe") { await sql`delete from gc.day where person = ${me}`; await sql`delete from gc.queue where person = ${me}`; await sql`delete from gc.push where person = ${me}`; await sql`delete from gc.part where person = ${me}`; await sql`delete from gc.device where person = ${me}`; await sql`update gc.person set core = null, key_hash = null, rev = rev + 1 where id = ${me}`; return out({ ok: true }); }
    return out({ error: "neznám" }, 404);
  } catch (e) { console.error(e); return out({ error: "chyba serveru" }, 500); }
});
