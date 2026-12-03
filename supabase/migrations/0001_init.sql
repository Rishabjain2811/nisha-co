-- ============================================================
-- NISHA & CO. — Database schema, RLS, RPCs, seed data
-- Run this entire file in the Supabase SQL Editor.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- ENUMS ----------
create type booking_status as enum ('PENDING','CONFIRMED','REJECTED','COMPLETED','CANCELLED','EXPIRED');
create type travel_mode as enum ('FIXED','AREA','MANUAL','TBC');

-- ---------- PROFILES ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  email text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

-- ---------- SERVICE CATEGORIES ----------
create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text,
  description text,
  image_url text,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- SERVICE TYPES ----------
create table public.service_types (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories(id) on delete cascade,
  name text not null,
  description text,
  price numeric(10,2),               -- null = price on request / TBD by Nisha
  duration_minutes int not null default 120,
  fields jsonb not null default '[]',  -- extra form fields config
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- ADDRESSES ----------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  house_no text,
  street text,
  area text,
  city text,
  pincode text,
  landmark text,
  maps_url text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- BOOKINGS ----------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_ref text unique not null,         -- e.g. NC-8F3K2
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_type_id uuid references public.service_types(id) on delete set null,
  category_slug text not null,
  service_name text not null,               -- snapshot
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  duration_minutes int not null,
  people_count int,
  event_type text,
  preferred_style text,
  details jsonb not null default '{}',
  address_text text not null,
  address_id uuid references public.addresses(id) on delete set null,
  service_charge numeric(10,2),             -- null = TBD
  travel_charge numeric(10,2),              -- null = TBD / negotiable
  total_estimate numeric(10,2),
  status booking_status not null default 'PENDING',
  admin_notes text,
  customer_notes text,
  hold_expires_at timestamptz,              -- pending slot hold expiry
  confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  reschedule_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index bookings_date_idx on public.bookings(booking_date);
create index bookings_user_idx on public.bookings(user_id);
create index bookings_status_idx on public.bookings(status);

-- ---------- AVAILABILITY SETTINGS (singleton) ----------
create table public.availability_settings (
  id int primary key default 1 check (id = 1),
  weekly_hours jsonb not null default '{
    "0":{"active":false,"start":"09:00","end":"18:00"},
    "1":{"active":true,"start":"09:00","end":"18:00"},
    "2":{"active":true,"start":"09:00","end":"18:00"},
    "3":{"active":true,"start":"09:00","end":"18:00"},
    "4":{"active":true,"start":"09:00","end":"18:00"},
    "5":{"active":true,"start":"09:00","end":"18:00"},
    "6":{"active":false,"start":"09:00","end":"18:00"}
  }',
  slot_interval_minutes int not null default 60,
  hold_duration_hours int not null default 24,
  travel_mode travel_mode not null default 'TBC',
  fixed_travel_charge numeric(10,2),
  updated_at timestamptz not null default now()
);
insert into public.availability_settings(id) values (1) on conflict do nothing;

-- ---------- BLOCKED DATES / SLOTS ----------
create table public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  block_date date not null unique,
  reason text,
  created_at timestamptz not null default now()
);

create table public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  block_date date not null,
  start_time time not null,
  end_time time not null,
  reason text,
  created_at timestamptz not null default now()
);

-- ---------- AREA TRAVEL CHARGES ----------
create table public.area_travel_charges (
  id uuid primary key default gen_random_uuid(),
  area_name text not null unique,
  charge numeric(10,2) not null,
  created_at timestamptz not null default now()
);

-- ---------- PAYMENTS (cash only) ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(10,2) not null,
  method text not null default 'cash' check (method = 'cash'),
  status text not null default 'pending' check (status in ('pending','received')),
  received_at timestamptz,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- BOOKING NOTIFICATIONS LOG ----------
create table public.booking_notifications (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete cascade,
  channel text not null default 'whatsapp',
  direction text not null default 'outbound',
  message text,
  created_at timestamptz not null default now()
);

-- ---------- updated_at trigger ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();
create trigger avail_touch before update on public.availability_settings for each row execute function public.touch_updated_at();

-- ---------- HELPER: is admin ----------
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- RPC: create booking atomically ----------
-- Validates slot availability inside a transaction to prevent double booking.
create or replace function public.create_booking(
  p_user_id uuid,
  p_service_type_id uuid,
  p_category_slug text,
  p_service_name text,
  p_booking_date date,
  p_start_time time,
  p_end_time time,
  p_duration_minutes int,
  p_people_count int,
  p_event_type text,
  p_preferred_style text,
  p_details jsonb,
  p_address_text text,
  p_address_id uuid,
  p_service_charge numeric,
  p_travel_charge numeric,
  p_total_estimate numeric,
  p_customer_notes text,
  p_hold_hours int
) returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  v_booking public.bookings;
  v_ref text;
  v_conflict boolean;
begin
  if auth.uid() is not null and p_user_id <> auth.uid() then
    raise exception 'FORBIDDEN';
  end if;

  -- check overlap with confirmed bookings OR live pending holds
  select exists(
    select 1 from public.bookings b
    where b.booking_date = p_booking_date
      and b.status in ('CONFIRMED','COMPLETED')
      and b.start_time < p_end_time and b.end_time > p_start_time
  ) or exists(
    select 1 from public.bookings b
    where b.booking_date = p_booking_date
      and b.status = 'PENDING'
      and b.hold_expires_at > now()
      and b.start_time < p_end_time and b.end_time > p_start_time
  ) into v_conflict;

  if v_conflict then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  v_ref := 'NC-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));

  insert into public.bookings (
    booking_ref, user_id, service_type_id, category_slug, service_name,
    booking_date, start_time, end_time, duration_minutes,
    people_count, event_type, preferred_style, details,
    address_text, address_id, service_charge, travel_charge, total_estimate,
    customer_notes, hold_expires_at
  ) values (
    v_ref, p_user_id, p_service_type_id, p_category_slug, p_service_name,
    p_booking_date, p_start_time, p_end_time, p_duration_minutes,
    p_people_count, p_event_type, p_preferred_style, coalesce(p_details,'{}'),
    p_address_text, p_address_id, p_service_charge, p_travel_charge, p_total_estimate,
    p_customer_notes, now() + (p_hold_hours || ' hours')::interval
  ) returning * into v_booking;

  return v_booking;
end $$;

-- ---------- expire stale pending holds ----------
create or replace function public.expire_stale_holds() returns int language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  update public.bookings set status = 'EXPIRED', cancelled_at = now()
  where status = 'PENDING' and hold_expires_at is not null and hold_expires_at < now();
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.service_types enable row level security;
alter table public.addresses enable row level security;
alter table public.bookings enable row level security;
alter table public.availability_settings enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.area_travel_charges enable row level security;
alter table public.payments enable row level security;
alter table public.booking_notifications enable row level security;

-- profiles
create policy "profiles_select_own_or_admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "profiles_admin_all" on public.profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- service catalog: public read of active rows
create policy "categories_public_read" on public.service_categories for select using (active = true or public.is_admin());
create policy "categories_admin_write" on public.service_categories for all using (public.is_admin()) with check (public.is_admin());
create policy "types_public_read" on public.service_types for select using (active = true or public.is_admin());
create policy "types_admin_write" on public.service_types for all using (public.is_admin()) with check (public.is_admin());

-- addresses: owner only (admin read via service role)
create policy "addresses_owner" on public.addresses for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- bookings: customer reads own + inserts via RPC only; admin manages all
create policy "bookings_customer_read" on public.bookings for select
  using (user_id = auth.uid() or public.is_admin());
create policy "bookings_customer_insert" on public.bookings for insert
  with check (user_id = auth.uid() and status = 'PENDING');
create policy "bookings_admin_all" on public.bookings for all
  using (public.is_admin()) with check (public.is_admin());

-- availability settings: public read, admin write
create policy "avail_public_read" on public.availability_settings for select using (true);
create policy "avail_admin_write" on public.availability_settings for all
  using (public.is_admin()) with check (public.is_admin());

create policy "blocked_dates_public_read" on public.blocked_dates for select using (true);
create policy "blocked_dates_admin_write" on public.blocked_dates for all
  using (public.is_admin()) with check (public.is_admin());
create policy "blocked_slots_public_read" on public.blocked_slots for select using (true);
create policy "blocked_slots_admin_write" on public.blocked_slots for all
  using (public.is_admin()) with check (public.is_admin());
create policy "travel_public_read" on public.area_travel_charges for select using (true);
create policy "travel_admin_write" on public.area_travel_charges for all
  using (public.is_admin()) with check (public.is_admin());

create policy "payments_customer_read" on public.payments for select
  using (exists(select 1 from public.bookings b where b.id = booking_id and b.user_id = auth.uid()) or public.is_admin());
create policy "payments_admin_write" on public.payments for all
  using (public.is_admin()) with check (public.is_admin());

create policy "notif_admin" on public.booking_notifications for all
  using (public.is_admin()) with check (public.is_admin());

-- auto-create profile on signup
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', new.phone::text, ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- grant execute on RPCs to authenticated users
revoke all on function public.create_booking from public, anon;
grant execute on function public.create_booking to authenticated;
grant execute on function public.expire_stale_holds to authenticated;

-- ============================================================
-- SEED DATA
-- ============================================================
insert into public.service_categories (slug, name, tagline, description, sort_order) values
('home-cooking', 'Home Cooking', 'Freshly prepared meals, made with care in the comfort of your home.',
 'Nisha visits your home and prepares wholesome, customised meals — from quiet weeknight dinners to festive feasts.', 1),
('makeup', 'Makeup Services', 'Feel confident and beautiful with makeup experiences tailored to your special moments.',
 'Party, bridal, engagement and occasion makeup — curated and applied with artistry, in the comfort of your home.', 2);

insert into public.service_types (category_id, name, description, price, duration_minutes, sort_order)
select c.id, v.name, v.description, v.price::numeric, v.duration, v.ord
from public.service_categories c
join (values
  ('home-cooking','One-time Cooking','A single visit for a freshly prepared meal of your choice.', null, 180, 1),
  ('home-cooking','Daily Cooking','Recurring home cooking on a schedule that suits your household.', null, 120, 2),
  ('home-cooking','Special Occasion Cooking','Festive menus and celebration meals crafted for gatherings.', null, 240, 3),
  ('makeup','Party Makeup','Flawless party-ready makeup for evenings and social events.', null, 90, 1),
  ('makeup','Bridal Makeup','Timeless bridal artistry for your once-in-a-lifetime day.', null, 180, 2),
  ('makeup','Engagement Makeup','Elegant engagement-day makeup tailored to your style.', null, 120, 3),
  ('makeup','Function & Occasion Makeup','Makeup for functions, festivals and special occasions.', null, 120, 4)
) as v(cat, name, description, price, duration, ord) on v.cat = c.slug;
-- ============================================================
-- CREATE THE ADMIN USER (run manually after deploy)
-- In Supabase Dashboard > Authentication > Add user (email+password),
-- then run:  update public.profiles set role='admin' where email='nisha@example.com';
-- ============================================================
