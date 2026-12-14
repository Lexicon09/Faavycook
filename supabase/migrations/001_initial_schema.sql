-- Favycook's Online Ordering - Initial Schema & RLS Policies
-- All money amounts are stored in kobo as whole integers (e.g., ₦1,500 = 150000).

-- 1. Menu Items
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  category text not null default 'Meals',
  price integer not null check (price >= 0),
  addons jsonb not null default '[]'::jsonb,
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Store Settings (single-row config table, id = 1)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  flat_delivery_fee integer not null check (flat_delivery_fee >= 0),
  is_store_open boolean not null default true
);

-- 3. Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number serial not null,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  items jsonb not null,
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  transaction_fee integer not null check (transaction_fee >= 0),
  total_amount integer not null check (total_amount >= 0),
  paystack_reference text not null unique,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  fulfillment_status text not null default 'new' check (fulfillment_status in ('new', 'delivered')),
  created_at timestamptz not null default now()
);

-- Index for fast lookup by paystack_reference and vendor feed sorting
create index if not exists idx_orders_paystack_reference on public.orders (paystack_reference);
create index if not exists idx_orders_paid_created_at on public.orders (payment_status, created_at desc);

-- Enable Row-Level Security (RLS) on all tables
alter table public.menu_items enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;

-- Public buyers can ONLY read menu_items and store_settings.
-- All order reads/writes and vendor mutations happen strictly via server routes using service_role.
drop policy if exists "Public can read menu_items" on public.menu_items;
create policy "Public can read menu_items"
  on public.menu_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read store_settings" on public.store_settings;
create policy "Public can read store_settings"
  on public.store_settings
  for select
  to anon, authenticated
  using (true);

-- Explicit table grants required for PostgREST / anon key alongside RLS
grant usage on schema public to anon, authenticated, service_role;
grant select on public.menu_items, public.store_settings to anon, authenticated;
grant all on public.menu_items, public.store_settings, public.orders to service_role;
grant usage, select on all sequences in schema public to service_role;
