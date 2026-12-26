-- Supabase'e uygulandı (2026-12-24). Kayıt amaçlı kopya.
create or replace function public.save_workout(
  p_workout_id uuid, p_program_id uuid, p_name text, p_performed_on date,
  p_duration int, p_completed boolean, p_notes text, p_sets jsonb
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  it jsonb;
begin
  if v_user is null then raise exception 'Oturum gerekli.'; end if;
  if p_workout_id is null then
    insert into workouts (user_id, program_id, name, performed_on, duration_minutes, completed_at, notes)
      values (v_user, p_program_id, p_name, p_performed_on, p_duration, case when p_completed then now() end, p_notes)
      returning id into v_id;
  else
    update workouts set program_id = p_program_id, name = p_name, performed_on = p_performed_on,
        duration_minutes = p_duration, notes = p_notes,
        completed_at = case when p_completed then coalesce(completed_at, now()) else null end
      where id = p_workout_id and user_id = v_user returning id into v_id;
    if v_id is null then raise exception 'Antrenman bulunamadı.'; end if;
    delete from workout_sets where workout_id = v_id and user_id = v_user;
  end if;
  for it in select * from jsonb_array_elements(coalesce(p_sets, '[]'::jsonb)) loop
    insert into workout_sets (workout_id, user_id, exercise_id, set_number, reps, weight_kg)
      values (v_id, v_user, (it->>'exercise_id')::uuid, (it->>'set_number')::smallint,
              nullif(it->>'reps', '')::smallint, nullif(it->>'weight_kg', '')::numeric);
  end loop;
  return v_id;
end $$;

revoke execute on function public.save_workout(uuid, uuid, text, date, int, boolean, text, jsonb) from public, anon;
grant execute on function public.save_workout(uuid, uuid, text, date, int, boolean, text, jsonb) to authenticated;
