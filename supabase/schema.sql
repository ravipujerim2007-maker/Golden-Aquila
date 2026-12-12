create extension if not exists "pgcrypto";

create type public.user_role as enum ('citizen', 'admin');
create type public.shelter_status as enum ('open', 'full', 'closed');
create type public.hazard_severity as enum ('low', 'moderate', 'high', 'critical');
create type public.hazard_type as enum (
  'waterlogging', 'blockedBridge', 'downedPowerLines',
  'floodedRoad', 'landslide', 'blockedRoad', 'fallenTree', 'other'
);
create type public.report_status as enum ('pending', 'verified', 'rejected', 'resolved');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role public.user_role not null default 'citizen',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shelters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  status public.shelter_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shelter_resources (
  shelter_id uuid primary key references public.shelters(id) on delete cascade,
  capacity integer not null check (capacity >= 0),
  occupied_beds integer not null default 0 check (occupied_beds >= 0),
  available_capacity integer not null check (available_capacity between 0 and capacity),
  food_units integer not null default 0 check (food_units >= 0),
  water_liters integer not null default 0 check (water_liters >= 0),
  medical_kits integer not null default 0 check (medical_kits >= 0),
  has_medical_staff boolean not null default false,
  has_accessibility_support boolean not null default false,
  last_updated_at timestamptz not null default now(),
  constraint shelter_resources_beds check (occupied_beds <= capacity)
);

alter table public.shelter_resources
  add column if not exists occupied_beds integer not null default 0;

create table public.road_nodes (
  id text primary key,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  is_safe boolean not null default true,
  is_traversable boolean not null default true
);

create table public.roads (
  id text primary key,
  source_node_id text not null references public.road_nodes(id) on delete cascade,
  target_node_id text not null references public.road_nodes(id) on delete cascade,
  distance_meters integer not null check (distance_meters >= 0),
  risk_weight integer not null default 0 check (risk_weight >= 0),
  is_bidirectional boolean not null default true,
  is_blocked boolean not null default false,
  constraint roads_distinct_nodes check (source_node_id <> target_node_id)
);

create table public.hazards (
  id uuid primary key default gen_random_uuid(),
  type public.hazard_type not null,
  severity public.hazard_severity not null,
  road_segment text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  description text not null,
  is_verified boolean not null default false,
  expires_at timestamptz,
  verified_by uuid references public.users(id),
  verified_at timestamptz,
  reported_at timestamptz not null default now(),
  constraint hazards_verified_requires_verifier
    check (not is_verified or (verified_by is not null and verified_at is not null))
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reported_by uuid references public.users(id) on delete set null,
  hazard_id uuid references public.hazards(id) on delete set null,
  location text,
  road_segment text,
  status public.report_status not null default 'pending',
  evidence_image_urls text[] not null default '{}',
  review_note text,
  reviewed_by uuid references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.emergency_requests (
  id uuid primary key default gen_random_uuid(),
  citizen_id uuid not null references public.users(id) on delete cascade,
  shelter_id uuid references public.shelters(id) on delete set null,
  required_beds integer not null check (required_beds > 0),
  status text not null default 'pending' check (status in ('pending', 'assigned', 'completed', 'cancelled')),
  start_latitude double precision not null,
  start_longitude double precision not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shelters_status_idx on public.shelters(status);
create index hazards_active_idx on public.hazards(is_verified, expires_at);
create index reports_pending_idx on public.reports(status, created_at);
create index roads_source_idx on public.roads(source_node_id);

alter table public.users enable row level security;
alter table public.shelters enable row level security;
alter table public.shelter_resources enable row level security;
alter table public.road_nodes enable row level security;
alter table public.roads enable row level security;
alter table public.hazards enable row level security;
alter table public.reports enable row level security;
alter table public.emergency_requests enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'admin' from public.users where id = auth.uid()),
    false
  );
$$;

create or replace function public.prevent_user_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role <> new.role and not public.is_admin() then
    raise exception 'Only admins can change user roles';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_prevent_role_escalation
  before update on public.users
  for each row execute function public.prevent_user_role_escalation();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users(id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    'citizen'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create policy "Users can read own profile"
  on public.users for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "Users can update own profile"
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Public can read shelters"
  on public.shelters for select
  to anon, authenticated
  using (true);

create policy "Admins manage shelters"
  on public.shelters for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public can read shelter resources"
  on public.shelter_resources for select
  to anon, authenticated
  using (true);

create policy "Admins manage shelter resources"
  on public.shelter_resources for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public can read road nodes"
  on public.road_nodes for select to anon, authenticated using (true);

create policy "Admins manage road nodes"
  on public.road_nodes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Public can read roads"
  on public.roads for select to anon, authenticated using (true);

create policy "Admins manage roads"
  on public.roads for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Public can read verified active hazards"
  on public.hazards for select
  to anon, authenticated
  using (
    is_verified = true
    and (expires_at is null or expires_at > now())
  );

create policy "Citizens can insert hazard reports"
  on public.hazards for insert
  to authenticated
  with check (is_verified = false);

create policy "Admins manage hazards"
  on public.hazards for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users can create reports"
  on public.reports for insert
  to authenticated
  with check (reported_by = auth.uid());

create policy "Users can read own reports"
  on public.reports for select
  to authenticated
  using (reported_by = auth.uid() or public.is_admin());

create policy "Admins update reports"
  on public.reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users manage own emergency requests"
  on public.emergency_requests for all
  to authenticated
  using (citizen_id = auth.uid())
  with check (citizen_id = auth.uid());

create policy "Admins read emergency requests"
  on public.emergency_requests for select
  to authenticated
  using (public.is_admin());

create or replace function public.approve_hazard_report(
  report_id uuid,
  review_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_report public.reports%rowtype;
  target_hazard_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can approve hazard reports';
  end if;

  select * into target_report
  from public.reports
  where id = report_id
  for update;

  if not found then
    raise exception 'Report not found';
  end if;

  if target_report.status <> 'pending' then
    raise exception 'Report has already been processed';
  end if;

  target_hazard_id := target_report.hazard_id;
  if target_hazard_id is null then
    raise exception 'Report has no associated hazard';
  end if;

  update public.hazards
  set
    is_verified = true,
    verified_by = auth.uid(),
    verified_at = now()
  where id = target_hazard_id
    and is_verified = false;

  update public.reports
  set
    status = 'verified',
    review_note = approve_hazard_report.review_note,
    reviewed_by = auth.uid(),
    updated_at = now()
  where id = report_id
    and status = 'pending';
end;
$$;

create or replace function public.reject_hazard_report(
  report_id uuid,
  review_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_report public.reports%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can reject hazard reports';
  end if;

  select * into target_report
  from public.reports
  where id = report_id
  for update;

  if not found then
    raise exception 'Report not found';
  end if;

  if target_report.status <> 'pending' then
    raise exception 'Report has already been processed';
  end if;

  if btrim(coalesce(reject_hazard_report.review_note, '')) = '' then
    raise exception 'A rejection reason is required';
  end if;

  update public.reports
  set
    status = 'rejected',
    review_note = reject_hazard_report.review_note,
    reviewed_by = auth.uid(),
    updated_at = now()
  where id = report_id
    and status = 'pending';
end;
$$;

create or replace function public.update_shelter_management(
  shelter_id uuid,
  total_beds integer,
  occupied_beds integer,
  food_units integer,
  medical_supplies integer,
  shelter_status public.shelter_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  available_beds integer;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can update shelter resources';
  end if;

  if total_beds < 0 or occupied_beds < 0 or food_units < 0 or medical_supplies < 0 then
    raise exception 'Inventory and capacity values cannot be negative';
  end if;

  if occupied_beds > total_beds then
    raise exception 'Occupied beds cannot exceed total beds';
  end if;

  available_beds := total_beds - occupied_beds;

  update public.shelters
  set
    status = case
      when shelter_status = 'closed' then 'closed'::public.shelter_status
      when available_beds = 0 then 'full'::public.shelter_status
      else shelter_status
    end,
    updated_at = now()
  where id = shelter_id;

  update public.shelter_resources
  set
    capacity = total_beds,
    occupied_beds = occupied_beds,
    available_capacity = available_beds,
    food_units = food_units,
    medical_kits = medical_supplies,
    last_updated_at = now()
  where shelter_id = update_shelter_management.shelter_id;

  if not found then
    raise exception 'Shelter resource record not found';
  end if;
end;
$$;
