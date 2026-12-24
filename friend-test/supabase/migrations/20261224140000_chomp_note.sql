create extension if not exists pg_cron;
create extension if not exists pg_net;

alter table events drop constraint events_kind_check;
alter table events add constraint events_kind_check check (kind in ('joined', 'opened', 'posted', 'bit', 'reviewed', 'played', 'told_post', 'told_review', 'tapped_push', 'push_on', 'push_off', 'reported', 'looked_back', 'searched', 'invited', 'came_back', 'told_comeback', 'swatted', 'cleaned_plate', 'garnished', 'told_chomps'));

alter table dishes add column noted_at timestamptz;
update dishes set noted_at = now();
create index on dishes (created_at) where noted_at is null;
alter table settings add column door text;
alter table settings add column timer_secret text not null default encode(extensions.gen_random_bytes(24), 'hex');

create function dishes_to_note() returns setof dishes
language sql stable as $$
  select * from dishes d where d.noted_at is null and d.created_at between now() - interval '2 hours' and now() - interval '30 minutes'
$$;

create function chomp_notes(secret text) returns jsonb
language plpgsql volatile as $$
declare notes jsonb;
begin
  if not exists (select from settings s where s.timer_secret = secret) then raise exception 'unknown_ask'; end if;
  with due as (
    update dishes d set noted_at = now() where d.id in (select n.id from dishes_to_note() n for update skip locked) returning d.*
  ), eaten as (
    select due.id, due.member_id, due.name, jsonb_agg(m.name order by b.created_at) as friends
    from due join bites b on b.dish_id = due.id join members m on m.id = b.member_id
    where not is_hidden(due.member_id, 'chef', m.id::text) and exists (select from push_subscriptions p where p.member_id = due.member_id)
    group by due.id, due.member_id, due.name
  ), logged as (
    insert into events (member_id, kind, dish_id) select member_id, 'told_chomps', id from eaten
  )
  select jsonb_agg(jsonb_build_object('dish', e.id, 'name', e.name, 'friends', e.friends,
    'to', (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p where p.member_id = e.member_id))) into notes from eaten e;
  return coalesce(notes, '[]');
end $$;

create function ring_timer() returns void
language plpgsql volatile as $$
declare s settings;
begin
  select * into s from settings;
  if s.door is not null and exists (select from dishes_to_note()) then
    perform net.http_post(url := s.door, body := jsonb_build_object('do', 'chompNotes', 'secret', s.timer_secret));
  end if;
end $$;

select cron.schedule('chomp-notes', '*/5 * * * *', 'select public.ring_timer()');

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
