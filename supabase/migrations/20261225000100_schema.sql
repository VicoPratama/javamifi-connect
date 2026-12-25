-- JavaMifi Connect: relational schema.
-- Runs unchanged on Supabase PostgreSQL and on the embedded development database.

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ───────────────────────────── identity
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Every sign-up becomes a customer. Admins are promoted only by the seed script.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────────── catalogue
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text not null default '',
  is_physical boolean not null default false,
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.destinations (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code ~ '^[A-Z]{2}$'),
  iso_numeric      text check (iso_numeric ~ '^[0-9]{3}$'),
  name             text not null,
  region           text not null check (region in ('Asia', 'Europe', 'Americas', 'Oceania', 'Middle East')),
  capital          text,
  currency_code    text,
  headline         text not null default '',
  description      text not null default '',
  cities           jsonb not null default '[]',
  image_url        text not null,
  network_provider text,
  network_type     text,
  latitude         numeric(8, 4) not null check (latitude between -90 and 90),
  longitude        numeric(8, 4) not null check (longitude between -180 and 180),
  is_featured      boolean not null default false,
  is_popular       boolean not null default false,
  status           text not null default 'active' check (status in ('active', 'draft')),
  sort_order       int not null default 0,
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references public.categories (id) on delete restrict,
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name              text not null,
  tagline           text not null default '',
  description       text not null default '',
  image_url         text not null,
  badge             text,
  network_provider  text,
  network_type      text,
  hotspot           boolean not null default true,
  currency          text not null default 'USD' check (currency = 'USD'),
  features          jsonb not null default '[]',
  activation_steps  jsonb not null default '[]',
  supported_devices jsonb not null default '[]',
  -- null = not stock-tracked (digital goods)
  stock             int check (stock is null or stock >= 0),
  status            text not null default 'draft' check (status in ('active', 'draft', 'archived')),
  is_featured       boolean not null default false,
  sort_order        int not null default 0,
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status, sort_order);

create table public.product_destinations (
  product_id     uuid not null references public.products (id) on delete cascade,
  destination_id uuid not null references public.destinations (id) on delete cascade,
  is_primary     boolean not null default false,
  primary key (product_id, destination_id)
);
create index product_destinations_destination_idx on public.product_destinations (destination_id);

-- One row per purchasable data × validity combination. This is the only price source.
create table public.product_variants (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  data_gb       numeric(7, 2) check (data_gb is null or data_gb > 0), -- null = unlimited
  validity_days int not null check (validity_days between 1 and 365),
  price         numeric(12, 2) not null check (price > 0),
  is_default    boolean not null default false,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique nulls not distinct (product_id, data_gb, validity_days)
);
create index product_variants_product_idx on public.product_variants (product_id);

create table public.coupons (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique check (code = upper(code)),
  description     text not null default '',
  percent_off     numeric(5, 2) not null check (percent_off > 0 and percent_off <= 100),
  min_subtotal    numeric(12, 2) not null default 0,
  starts_at       timestamptz,
  ends_at         timestamptz,
  max_redemptions int,
  redeemed_count  int not null default 0,
  is_active       boolean not null default true,
  is_demo         boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ───────────────────────────── commerce
create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique,
  access_token       uuid not null default gen_random_uuid(),
  idempotency_key    text unique,
  user_id            uuid references auth.users (id) on delete set null,
  customer_name      text not null,
  customer_email     text not null,
  customer_phone     text not null,
  destination        text not null default '',
  travel_date        date,
  currency           text not null default 'USD',
  subtotal           numeric(12, 2) not null check (subtotal >= 0),
  discount           numeric(12, 2) not null default 0 check (discount >= 0),
  total              numeric(12, 2) not null check (total >= 0),
  coupon_code        text,
  payment_method     text not null default 'any',
  payment_status     text not null default 'pending'
    check (payment_status in ('pending', 'challenge', 'paid', 'failed', 'expired', 'cancelled', 'refunded')),
  fulfillment_status text not null default 'unfulfilled'
    check (fulfillment_status in ('unfulfilled', 'processing', 'ready', 'shipped', 'completed', 'cancelled')),
  is_demo            boolean not null default false,
  paid_at            timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint totals_consistent check (total = subtotal - discount),
  -- Fulfilment can never imply that an unpaid order was settled.
  constraint fulfillment_requires_payment check (
    fulfillment_status in ('unfulfilled', 'cancelled') or payment_status in ('paid', 'refunded')
  )
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_email_idx on public.orders (lower(customer_email));
create index orders_user_idx on public.orders (user_id);
create index orders_status_idx on public.orders (payment_status, fulfillment_status);

create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  variant_id    uuid references public.product_variants (id) on delete set null,
  product_name  text not null,
  category_slug text not null,
  destination   text not null default '',
  image_url     text,
  data_gb       numeric(7, 2),
  validity_days int not null,
  unit_price    numeric(12, 2) not null check (unit_price >= 0),
  quantity      int not null check (quantity between 1 and 20),
  line_total    numeric(12, 2) not null,
  activation_steps jsonb not null default '[]',
  created_at    timestamptz not null default now(),
  constraint line_total_consistent check (line_total = unit_price * quantity)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id                      uuid primary key default gen_random_uuid(),
  order_id                uuid not null references public.orders (id) on delete cascade,
  provider                text not null check (provider in ('midtrans', 'mock')),
  transaction_ref         text not null unique,
  provider_transaction_id text,
  amount                  numeric(12, 2) not null check (amount >= 0),
  currency                text not null default 'USD',
  -- Midtrans settles in IDR. The rate used is stored with the payment.
  charge_amount           numeric(14, 0) not null check (charge_amount >= 0),
  charge_currency         text not null default 'IDR',
  fx_rate                 numeric(14, 4) not null,
  fx_source               text not null,
  status                  text not null default 'pending'
    check (status in ('pending', 'challenge', 'paid', 'failed', 'expired', 'cancelled', 'refunded')),
  payment_type            text,
  snap_token              text,
  redirect_url            text,
  paid_at                 timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create index payments_created_idx on public.payments (created_at desc);

-- Append-only log of every notification received, including rejected ones.
create table public.payment_events (
  id                 uuid primary key default gen_random_uuid(),
  payment_id         uuid references public.payments (id) on delete cascade,
  provider           text not null,
  transaction_ref    text not null,
  transaction_status text not null,
  source             text not null check (source in ('webhook', 'status_api', 'mock')),
  outcome            text not null check (outcome in ('applied', 'duplicate', 'ignored', 'rejected')),
  detail             text,
  payload            jsonb not null default '{}',
  created_at         timestamptz not null default now()
);
create index payment_events_created_idx on public.payment_events (created_at desc);

create table public.order_events (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  type       text not null,
  message    text not null,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

-- ───────────────────────────── content
create table public.banners (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null default '',
  cta_label   text not null default '',
  cta_href    text not null default '',
  coupon_code text,
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.faqs (
  id         uuid primary key default gen_random_uuid(),
  question   text not null,
  answer     text not null,
  topic      text not null default 'general',
  is_active  boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_content (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- ───────────────────────────── operations
create table public.automation_events (
  id              uuid primary key default gen_random_uuid(),
  event_type      text not null check (event_type in ('order.created', 'payment.succeeded')),
  order_id        uuid references public.orders (id) on delete cascade,
  order_reference text,
  -- 'skipped' = n8n is not configured, so nothing was sent.
  status          text not null default 'pending' check (status in ('pending', 'success', 'failed', 'skipped')),
  attempts        int not null default 0,
  response_code   int,
  execution_id    text,
  result          jsonb,
  error           text,
  payload         jsonb not null default '{}',
  executed_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index automation_events_created_idx on public.automation_events (created_at desc);
-- One event per type and order: duplicate payment notifications cannot fire twice.
create unique index automation_events_once_idx on public.automation_events (event_type, order_id);

create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (key, window_start)
);

do $$
declare t text;
begin
  foreach t in array array['profiles','categories','destinations','products','product_variants','coupons',
    'orders','payments','banners','faqs','site_content','automation_events'] loop
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
