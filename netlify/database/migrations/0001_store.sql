-- The whole schema. Safe to run again: everything is "if not exists".

create table if not exists product (
  id text primary key,
  type text not null check (type in ('poster', 'split', 'pack', 'framed')),
  theme text not null,
  name text not null,
  art jsonb,                 -- { style, pal, words, num, no, seed }: artwork drawn in code
  image text,                -- an uploaded image, shown instead of the drawn artwork
  pieces int check (pieces between 3 and 5),   -- split posters
  layout text,               -- wall packs
  fills text[],              -- wall packs: a poster id for each spot
  frame text,                -- framed posters: the frame it comes in
  sold int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists upload (
  id uuid primary key,
  file text not null,        -- the path it is served at, /uploads/<id>.<ext>
  mime text not null,
  bytes int not null,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id bigserial primary key,
  number text not null unique,
  status text not null check (status in ('pending_payment', 'placed', 'printing', 'shipped', 'delivered', 'cancelled')),
  pay_method text not null check (pay_method in ('online', 'cod')),
  paid boolean not null default false,
  name text not null,
  phone text not null,
  email text,
  address text not null,
  city text not null,
  state text not null,
  pin text not null,
  lines jsonb not null,      -- each line as chosen, with its price at the time of the order
  subtotal int not null,
  discount int not null,
  shipping int not null,
  cod_fee int not null,
  total int not null,
  expected_by date not null,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  courier text,
  awb text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status on orders (status, created_at desc);

create table if not exists order_event (
  id bigserial primary key,
  order_id bigint not null references orders (id) on delete cascade,
  status text not null,
  note text,
  at timestamptz not null default now()
);
create index if not exists order_event_order on order_event (order_id, at);

create table if not exists support_request (
  id bigserial primary key,          -- shown to the customer as REQ-<1000 + id>
  order_number text not null,
  phone text not null,
  reason text not null,
  message text not null,
  photos text[] not null default '{}',
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists admin_user (
  id serial primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists admin_session (
  token_hash text primary key,
  admin_id int not null references admin_user (id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists setting (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
