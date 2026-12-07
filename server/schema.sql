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
