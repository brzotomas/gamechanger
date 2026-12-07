/* Server Gamechangeru: spáruje telefon, zálohuje data a v daný čas pošle oznámení z rozvrhu, který spočítala appka.
   Požadavek nese v těle tajný klíč telefonu (k). V databázi je jen jeho otisk. */
import postgres from "npm:postgres@3.4.7";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2, idle_timeout: 20 });
const APPS = ["https://brzotomas.github.io", "https://brzotomas-create.github.io"], APP = APPS[0];
const HOSTS = /(^|\.)(push\.apple\.com|googleapis\.com|mozilla\.com|windows\.com)$/;
const te = new TextEncoder(), S = crypto.subtle, bytes = (...n: number[]) => new Uint8Array(n);
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hmac = async (k: Uint8Array, d: Uint8Array) => new Uint8Array(await S.sign("HMAC", await S.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), d));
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

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "", cors = { "Access-Control-Allow-Origin": APPS.includes(o) ? o : APP, Vary: "Origin", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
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
      const p = (await sql`update gc.pair set used_at = now() where code_hash = ${await hash(b.pair)} and used_at is null and expires_at > now() returning person`)[0]?.person;
      if (!p) return out({ error: "kód už neplatí" }, 403);
      await sql`update gc.person set key_hash = ${await hash(b.k)}, seen_at = now() where id = ${p}`; await sql`delete from gc.push where person = ${p}`;
      return out({ ok: true, vapid: (await vapid()).pub, has: (await sql`select core is not null as has from gc.person where id = ${p}`)[0].has });
    }
    const me = typeof b.k === "string" && b.k.length >= 40 ? (await sql`update gc.person set seen_at = now() where key_hash = ${await hash(b.k)} returning id`)[0]?.id : null;
    if (!me) return out({ error: "neznámý telefon" }, 401);

    if (path === "sync") {
      const days = Object.entries(b.days || {}).filter(([d]) => /^\d{4}-\d\d-\d\d$/.test(d)).map(([d, data]) => ({ d, data }));
      await sql.begin(async (q) => {
        if (b.core) await q`update gc.person set core = ${q.json(b.core)} where id = ${me}`;
        await q`insert into gc.day (person, d, data) select ${me}::uuid, (x->>'d')::date, x->'data' from jsonb_array_elements(${q.json(days as never)}::jsonb) x on conflict (person, d) do update set data = excluded.data, updated_at = now()`;
        if (Array.isArray(b.queue)) {
          await q`delete from gc.queue where person = ${me} and sent_at is null and not mine`;
          await q`insert into gc.queue (person, id, at, title, body, go, tag) select ${me}::uuid, x->>'id', (x->>'at')::timestamptz, x->>'title', x->>'body', x->>'go', x->>'tag' from jsonb_array_elements(${q.json(b.queue.slice(0, 600))}::jsonb) x on conflict do nothing`;
        }
      });
      return out({ ok: true });
    }
    if (path === "push") {
      const s = b.sub || {}; let h = ""; try { const u = new URL(s.endpoint); if (u.protocol === "https:") h = u.hostname; } catch (_) { /* neplatná adresa */ }
      if (!HOSTS.test(h) || !s.keys?.p256dh || !s.keys?.auth) return out({ error: "špatné přihlášení" }, 400);
      await sql`insert into gc.push (endpoint, person, p256dh, auth) values (${s.endpoint}, ${me}, ${s.keys.p256dh}, ${s.keys.auth}) on conflict (endpoint) do update set person = excluded.person, p256dh = excluded.p256dh, auth = excluded.auth`;
      return out(b.quiet ? { ok: 1 } : await deliver(me, { title: "Oznámení jedou", body: "Takhle tě budu hlídat.", tag: "test" }));
    }
    if (path === "off") { await sql`delete from gc.push where person = ${me}`; return out({ ok: true }); }
    if (path === "pull") return out((await sql`select core, (select coalesce(jsonb_object_agg(d::text, data), '{}') from gc.day where person = ${me}) as days from gc.person where id = ${me}`)[0]);
    if (path === "wipe") { await sql`delete from gc.day where person = ${me}`; await sql`delete from gc.queue where person = ${me}`; await sql`delete from gc.push where person = ${me}`; await sql`update gc.person set core = null, key_hash = null where id = ${me}`; return out({ ok: true }); }
    return out({ error: "neznám" }, 404);
  } catch (e) { console.error(e); return out({ error: "chyba serveru" }, 500); }
});
