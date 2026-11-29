-- Welcome to Joe's, step 3 (kitchen and bell).
--
-- The cook can undo a mis-tapped "food ready" for a minute after the tap.
-- The ticket is kept and marked voided (so history stays complete) and
-- jd_commit now saves that mark.

alter table public.jd_tickets add column if not exists voided_at timestamptz;

create or replace function public.jd_commit(
  p_shift uuid,
  p_expected integer,
  p_shift_row jsonb,
  p_servers jsonb,
  p_visits jsonb,
  p_tickets jsonb,
  p_events jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_version integer;
  v jsonb;
begin
  select version into current_version from jd_shifts where id = p_shift for update;
  if current_version is null then
    raise exception 'jd_no_shift';
  end if;
  if current_version <> p_expected then
    raise exception 'jd_conflict';
  end if;

  update jd_shifts
     set opened_at = (p_shift_row ->> 'opened_at')::timestamptz,
         closed_at = (p_shift_row ->> 'closed_at')::timestamptz,
         version = current_version + 1
   where id = p_shift;

  insert into jd_shift_servers as s (
    shift_id, staff_id, name, joined_at, left_at, start_offset, actual_guests, paused, last_seated_at
  )
  select p_shift, x.staff_id, x.name, x.joined_at, x.left_at, x.start_offset, x.actual_guests, x.paused, x.last_seated_at
    from jsonb_to_recordset(coalesce(p_servers, '[]'::jsonb)) as x (
      staff_id uuid, name text, joined_at timestamptz, left_at timestamptz, start_offset integer,
      actual_guests integer, paused boolean, last_seated_at timestamptz
    )
  on conflict (shift_id, staff_id) do update
    set name = excluded.name, joined_at = excluded.joined_at, left_at = excluded.left_at,
        start_offset = excluded.start_offset, actual_guests = excluded.actual_guests,
        paused = excluded.paused, last_seated_at = excluded.last_seated_at;

  for v in select * from jsonb_array_elements(coalesce(p_visits, '[]'::jsonb)) loop
    insert into jd_visits (
      id, shift_id, token, name, party_size, seating_choice, source, phone, text_consent, status,
      all_here, checked_in_at, queue_at, quoted_minutes, called_at, seated_at, server_id,
      server_override, first_food_ready_at, guests_left_at, table_ready_at, ready_by, ended_at
    ) values (
      (v ->> 'id')::uuid, p_shift, v ->> 'token', v ->> 'name', (v ->> 'party_size')::integer,
      v ->> 'seating_choice', v ->> 'source', v ->> 'phone', (v ->> 'text_consent')::boolean,
      v ->> 'status', (v ->> 'all_here')::boolean, (v ->> 'checked_in_at')::timestamptz,
      (v ->> 'queue_at')::double precision, (v ->> 'quoted_minutes')::integer,
      (v ->> 'called_at')::timestamptz, (v ->> 'seated_at')::timestamptz, (v ->> 'server_id')::uuid,
      (v ->> 'server_override')::boolean, (v ->> 'first_food_ready_at')::timestamptz,
      (v ->> 'guests_left_at')::timestamptz, (v ->> 'table_ready_at')::timestamptz,
      (v ->> 'ready_by')::uuid, (v ->> 'ended_at')::timestamptz
    )
    on conflict (id) do update set
      name = excluded.name, party_size = excluded.party_size, seating_choice = excluded.seating_choice,
      phone = excluded.phone, text_consent = excluded.text_consent, status = excluded.status,
      all_here = excluded.all_here, queue_at = excluded.queue_at, quoted_minutes = excluded.quoted_minutes,
      called_at = excluded.called_at, seated_at = excluded.seated_at, server_id = excluded.server_id,
      server_override = excluded.server_override, first_food_ready_at = excluded.first_food_ready_at,
      guests_left_at = excluded.guests_left_at, table_ready_at = excluded.table_ready_at,
      ready_by = excluded.ready_by, ended_at = excluded.ended_at;

    delete from jd_visit_seats where visit_id = (v ->> 'id')::uuid;
    insert into jd_visit_seats (visit_id, seat_code)
    select (v ->> 'id')::uuid, code
      from jsonb_array_elements_text(coalesce(v -> 'seat_codes', '[]'::jsonb)) as code;
  end loop;

  insert into jd_tickets as t (id, visit_id, seat_code, ready_at, picked_up_at, voided_at)
  select x.id, x.visit_id, x.seat_code, x.ready_at, x.picked_up_at, x.voided_at
    from jsonb_to_recordset(coalesce(p_tickets, '[]'::jsonb)) as x (
      id uuid, visit_id uuid, seat_code text, ready_at timestamptz, picked_up_at timestamptz, voided_at timestamptz
    )
  on conflict (id) do update set picked_up_at = excluded.picked_up_at, voided_at = excluded.voided_at;

  insert into jd_events (shift_id, type, occurred_at, visit_id, seat_codes, staff_id, device_id, data)
  select p_shift, x.type, x.occurred_at, x.visit_id, coalesce(x.seat_codes, '{}'), x.staff_id, x.device_id,
         coalesce(x.data, '{}'::jsonb)
    from jsonb_to_recordset(coalesce(p_events, '[]'::jsonb)) as x (
      type text, occurred_at timestamptz, visit_id uuid, seat_codes text[], staff_id uuid,
      device_id uuid, data jsonb
    );

  return current_version + 1;
end;
$$;

revoke all on function public.jd_commit(uuid, integer, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.jd_commit(uuid, integer, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;
