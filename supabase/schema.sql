-- ============================================================
--  ABO MULTI POWER TECHNOLOGIES — Admin backend schema
--  Run this whole file in: Supabase → SQL Editor → Run
--  (assumes a FRESH project; the client creates Supabase first)
--
--  Security model (least privilege):
--  · anon (public browser key) has NO grants on any table.
--    Contact-form leads enter ONLY through save-message.js,
--    which validates + throttles and uses the server key.
--  · authenticated users (staff) get exactly what their role
--    needs, enforced by Row Level Security below.
--  · admin-only writes additionally require an MFA-level
--    session (auth.jwt() ->> 'aal' = 'aal2'), i.e. the manager
--    must have two-factor authentication enabled and verified.
-- ============================================================

-- 1) staff  (administrators + staff accounts)
create table if not exists public.staff (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text unique not null check (length(email) <= 160),
  full_name   text not null check (length(full_name) between 2 and 120),
  role        text not null default 'staff' check (role in ('admin','staff','technician')),
  created_at  timestamptz not null default now()
);

-- 2) customers  (all client/project records)
create table if not exists public.customers (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null check (length(name) between 1 and 120),
  phone                  text check (length(phone) <= 32),
  address                text check (length(address) <= 200),
  system_installed       text check (length(system_installed) <= 120),
  install_date           date,
  amount_paid            numeric check (amount_paid is null or amount_paid >= 0),
  next_maintenance_date  date,
  maintenance_fee        numeric check (maintenance_fee is null or maintenance_fee >= 0),
  complaint              text check (length(complaint) <= 1000),
  complaint_status       text not null default 'open' check (complaint_status in ('open','sorted')),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- 3) messages  (contact-form leads — written ONLY by save-message.js)
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 2 and 120),
  phone       text not null check (length(phone) between 7 and 20),
  email       text check (email is null or (length(email) <= 160)),
  service     text not null check (service in (
                'Design & Engineering','Procurement','Sales / Equipment supply',
                'Installation','Maintenance / Repair','Monitoring','Training',
                'Consultancy','Solar Street Lights','Not sure — need advice')),
  message     text not null check (length(message) between 5 and 2000),
  status      text not null default 'new' check (status in ('new','read')),
  created_at  timestamptz not null default now()
);

-- 4) tasks  (manager assigns work to staff; staff see only their own)
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  assigned_to  uuid not null references public.staff(id) on delete cascade,
  created_by   uuid references public.staff(id) on delete set null,
  title        text not null check (length(title) between 2 and 160),
  description  text check (length(description) <= 2000),
  status       text not null default 'pending' check (status in ('pending','in_progress','done')),
  due_date     date,
  created_at   timestamptz not null default now()
);

-- helper: is the current user an admin (manager)?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and role = 'admin');
$$;

-- helper: does the current session hold an MFA-verified (aal2) token?
create or replace function public.has_mfa()
returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

-- helper: can the current user see the customer database + messages?
-- (admins and staff YES; technicians NO — they only see their own tasks)
create or replace function public.can_view_crm()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and role in ('admin','staff'));
$$;

-- keep customers.updated_at fresh
create or replace function public.touch_updated()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists trg_customers_updated on public.customers;
create trigger trg_customers_updated
  before update on public.customers
  for each row execute function public.touch_updated();

-- ============================================================
--  Row Level Security — ON for every table
-- ============================================================
alter table public.staff     enable row level security;
alter table public.customers enable row level security;
alter table public.messages  enable row level security;
alter table public.tasks     enable row level security;

-- staff: a user sees their own row; writes need admin AND an MFA session
drop policy if exists staff_select on public.staff;
create policy staff_select on public.staff for select using (auth.uid() = id or public.is_admin());
drop policy if exists staff_insert on public.staff;
create policy staff_insert on public.staff for insert with check (public.is_admin() and public.has_mfa());
drop policy if exists staff_update on public.staff;
create policy staff_update on public.staff for update using (public.is_admin() and public.has_mfa()) with check (public.is_admin() and public.has_mfa());
drop policy if exists staff_delete on public.staff;
create policy staff_delete on public.staff for delete using (public.is_admin() and public.has_mfa());

-- customers: only admins + staff (technicians blocked by can_view_crm)
drop policy if exists customers_all on public.customers;
create policy customers_all on public.customers
  for all using (public.can_view_crm())
  with check (public.can_view_crm());

-- messages: NO public policies at all — leads arrive only via the server
-- function (service role bypasses RLS). Staff/admin may read + mark status.
drop policy if exists messages_select_auth on public.messages;
create policy messages_select_auth on public.messages for select using (public.can_view_crm());
drop policy if exists messages_update_auth on public.messages;
create policy messages_update_auth on public.messages
  for update using (public.can_view_crm()) with check (public.can_view_crm());
drop policy if exists messages_delete_auth on public.messages;
create policy messages_delete_auth on public.messages for delete using (public.can_view_crm());

-- tasks: admin manages all (requires MFA session); assignee updates own status
drop policy if exists tasks_select on public.tasks;
create policy tasks_select on public.tasks
  for select using (public.is_admin() or assigned_to = auth.uid());
drop policy if exists tasks_admin on public.tasks;
create policy tasks_admin on public.tasks
  for all using (public.is_admin() and public.has_mfa()) with check (public.is_admin() and public.has_mfa());
drop policy if exists tasks_update_own on public.tasks;
create policy tasks_update_own on public.tasks
  for update using (assigned_to = auth.uid()) with check (assigned_to = auth.uid());

-- ============================================================
--  Explicit grants — anon gets NOTHING; authenticated gets the minimum
--  (Supabase grants broad rights by default, so we revoke first)
-- ============================================================
revoke all on all tables in schema public from anon, authenticated;

grant select, insert, update, delete on public.staff     to authenticated;  -- policies scope rows
grant select, insert, update, delete on public.customers to authenticated;
grant select, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.tasks     to authenticated;

-- ============================================================
--  FIRST ADMIN  (run AFTER you create the user in the dashboard)
-- ============================================================
-- 1. Supabase → Authentication → Users → "Add user"
--    (email + a strong password, "Auto Confirm User" ON)
-- 2. Copy that user's UUID (the "User ID" column)
-- 3. Uncomment + run the line below, filling in the values:
--
-- insert into public.staff (id, email, full_name, role)
-- values ('PASTE_USER_UUID_HERE', 'admin@yourcompany.com', 'Churchill E.O.', 'admin');
--
-- 4. Log in at /admin with those credentials.
-- 5. IMPORTANT — enable two-factor now (Profile tab → "Enable 2FA"):
--    staff management and task management require an MFA-verified
--    session, by design. Technicians see only their own tasks.
