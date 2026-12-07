-- Databáze Gamechangeru. Schéma gc není vystavené do API, dostane se k němu jen serverová funkce.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists gc;
revoke all on schema gc from public, anon, authenticated;

create table gc.person (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_hash text unique,
  core jsonb,
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create table gc.day (
  person uuid not null references gc.person on delete cascade,
  d date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (person, d)
);
create table gc.pair (
  code_hash text primary key,
  person uuid not null references gc.person on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);
create index pair_person on gc.pair (person);
create table gc.push (
  endpoint text primary key,
  person uuid not null references gc.person on delete cascade,
  p256dh text not null,
  auth text not null,
  fails int not null default 0,
  last_ok timestamptz,
  created_at timestamptz not null default now()
);
create index push_person on gc.push (person);
-- Rozvrh oznámení. mine = zpráva, kterou někdo přidal ručně, appka ji při přepočtu nesmaže.
create table gc.queue (
  person uuid not null references gc.person on delete cascade,
  id text not null,
  at timestamptz not null,
  title text not null,
  body text,
  go text,
  tag text,
  mine boolean not null default false,
  sent_at timestamptz,
  ok boolean,
  log text,
  primary key (person, id)
);
create index queue_due on gc.queue (at) where sent_at is null;

-- Víc zařízení nad stejnými daty. Každé má vlastní klíč, v databázi je jen jeho otisk.
create table gc.device (
  key_hash text primary key,
  person uuid not null references gc.person on delete cascade,
  kind text not null default 'telefon',
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index device_person on gc.device (person);
-- Data po dílech: cfg, reg, bag… a každý den zvlášť (d:2026-12-07). rev = kolikátá změna to byla.
alter table gc.person add column rev bigint not null default 0;
create table gc.part (
  person uuid not null references gc.person on delete cascade,
  name text not null,
  rev bigint not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (person, name)
);
create index part_rev on gc.part (person, rev);
-- Úpravy od Clauda: kód ve stejném tvaru, jaký se dá vložit v appce. Použije ho první zařízení, které se ozve.
create table gc.inbox (
  id text primary key default gen_random_uuid()::text,
  person uuid not null references gc.person on delete cascade,
  code jsonb not null,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index inbox_open on gc.inbox (person, created_at) where done_at is null;
alter table gc.inbox enable row level security;
alter table gc.device enable row level security;
alter table gc.part enable row level security;
-- Zápis z chatu: select gc.put(person, 'd:2026-12-08', '{...}'). Appka si ho stáhne a sloučí se svým.
create function gc.put(p uuid, n text, j jsonb) returns bigint language plpgsql set search_path = '' as $$
declare r bigint; begin
  update gc.person set rev = rev + 1 where id = p returning rev into r;
  insert into gc.part (person, name, rev, data) values (p, n, r, j) on conflict (person, name) do update set rev = excluded.rev, data = excluded.data, updated_at = now();
  return r;
end $$;
revoke all on function gc.put(uuid, text, jsonb) from public, anon, authenticated;

alter table gc.person enable row level security;
alter table gc.day enable row level security;
alter table gc.pair enable row level security;
alter table gc.push enable row level security;
alter table gc.queue enable row level security;

-- Heslo, kterým se časovač hlásí funkci. Vznikne přímo v databázi a nikdo ho nemusí znát.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'gc_tick', 'Heslo časovače Gamechangeru')
where not exists (select 1 from vault.secrets where name = 'gc_tick');

-- Každou minutu se podívá, jestli má něco odejít, a jen tehdy zavolá funkci. <ref> je adresa projektu.
select cron.schedule('gamechanger', '* * * * *', $$
  select net.http_post(
    url := 'https://<ref>.supabase.co/functions/v1/gc/tick',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-gc-tick', (select decrypted_secret from vault.decrypted_secrets where name = 'gc_tick')),
    body := '{}'::jsonb, timeout_milliseconds := 20000)
  where exists (select 1 from gc.queue where sent_at is null and at <= now() and at > now() - interval '15 minutes')
$$);
