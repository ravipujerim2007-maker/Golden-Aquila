alter table public.shelter_resources
  add column if not exists occupied_beds integer not null default 0;

alter table public.shelter_resources
  drop constraint if exists shelter_resources_beds;

alter table public.shelter_resources
  add constraint shelter_resources_beds
  check (occupied_beds <= capacity);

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
      else 'open'::public.shelter_status
    end,
    updated_at = now()
  where id = update_shelter_management.shelter_id;

  update public.shelter_resources
  set
    capacity = total_beds,
    occupied_beds = update_shelter_management.occupied_beds,
    available_capacity = available_beds,
    food_units = update_shelter_management.food_units,
    medical_kits = medical_supplies,
    last_updated_at = now()
  where shelter_id = update_shelter_management.shelter_id;

  if not found then
    raise exception 'Shelter resource record not found';
  end if;
end;
$$;
