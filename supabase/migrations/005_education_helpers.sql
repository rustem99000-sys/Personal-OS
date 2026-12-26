-- Supabase'e uygulandı (2026-12-22). Kayıt amaçlı kopya.
alter table public.user_settings add column if not exists education_goals jsonb not null default '{}';

create or replace function public.sync_topic_last_studied() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and old.topic_id is not null then
    update topics set last_studied_at = (select max(started_at) from study_sessions where topic_id = old.topic_id)
      where id = old.topic_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.topic_id is not null then
    update topics set last_studied_at = (select max(started_at) from study_sessions where topic_id = new.topic_id)
      where id = new.topic_id;
  end if;
  return null;
end $$;

create trigger study_sessions_sync_topic
  after insert or update or delete on public.study_sessions
  for each row execute function public.sync_topic_last_studied();

create or replace function public.save_exam(
  p_exam_id uuid, p_exam_type text, p_name text, p_taken_on date, p_notes text, p_items jsonb
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  it jsonb;
begin
  if v_user is null then raise exception 'Oturum gerekli.'; end if;
  if p_exam_id is null then
    insert into exam_results (user_id, exam_type, name, taken_on, notes)
      values (v_user, p_exam_type, p_name, p_taken_on, p_notes) returning id into v_id;
  else
    update exam_results set exam_type = p_exam_type, name = p_name, taken_on = p_taken_on, notes = p_notes
      where id = p_exam_id and user_id = v_user returning id into v_id;
    if v_id is null then raise exception 'Deneme bulunamadı.'; end if;
    delete from exam_result_items where exam_id = v_id and user_id = v_user;
  end if;
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    insert into exam_result_items (exam_id, user_id, subject_id, correct, wrong, blank)
      values (v_id, v_user, (it->>'subject_id')::uuid, (it->>'correct')::int, (it->>'wrong')::int, coalesce((it->>'blank')::int, 0));
  end loop;
  return v_id;
end $$;

revoke execute on function public.save_exam(uuid, text, text, date, text, jsonb) from public, anon;
grant execute on function public.save_exam(uuid, text, text, date, text, jsonb) to authenticated;
revoke execute on function public.sync_topic_last_studied() from public, anon, authenticated;
