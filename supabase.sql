
create table whitelist(
telegram_id bigint primary key,
role text default 'user'
);

create table paket(
id uuid primary key default gen_random_uuid(),
user_id bigint not null,
resi text not null,
kurir text not null,
barang text not null,
is_cod boolean default false,
nominal_cod bigint default 0,
last_status text default '',
created_at timestamptz default now()
);
