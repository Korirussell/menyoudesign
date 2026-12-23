alter table events drop constraint events_kind_check;
alter table events add constraint events_kind_check check (kind in ('joined', 'opened', 'posted', 'bit', 'reviewed', 'played', 'told_post', 'told_review', 'tapped_push', 'push_on', 'push_off', 'reported', 'looked_back', 'searched', 'invited'));

create function plate_of(d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
    'daysAgo', today - food_day(d.created_at, zone),
    'bites', coalesce((select jsonb_agg(b.member_id order by b.created_at) from bites b where b.dish_id = d.id), '[]'),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('who', r.member_id, 'kind', r.kind, 'words', r.words, 'recording', r.recording, 'levels', r.levels, 'at', r.created_at) order by r.created_at)
      from reviews r where r.dish_id = d.id), '[]')
  )
$$;

create or replace function read_feed(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  room groups;
  today date;
begin
  select * into room from groups where groups.code = me.group_code;
  today := food_day(now(), room.time_zone);
  return jsonb_build_object(
    'me', me.id, 'group', room.name, 'code', room.code,
    'cookingOnly', room.food_rule = 'cooking',
    'pushKey', (select push_public from settings),
    'pushOn', exists (select from push_subscriptions p where p.member_id = me.id),
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'hat', m.hat, 'closed', m.face_closed, 'open', m.face_open) order by m.agreed_at)
      from members m where m.group_code = room.code),
    'dishes', coalesce((select jsonb_agg(plate_of(d, today, room.time_zone) order by d.created_at desc)
      from dishes d join members m on m.id = d.member_id
      where m.group_code = room.code and food_day(d.created_at, room.time_zone) >= today - 3
        and not exists (select from events e where e.member_id = me.id and e.kind = 'reported' and e.dish_id = d.id)), '[]')
  );
end $$;

create function past_dishes(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  zone text := (select g.time_zone from groups g where g.code = me.group_code);
begin
  return coalesce((select jsonb_agg(plate_of(d, food_day(now(), zone), zone) order by d.created_at desc) from dishes d where d.member_id = me.id), '[]');
end $$;

create or replace function add_dish(key text, name text, source text, photo text) returns uuid
language plpgsql volatile as $$
declare
  me members := who_is(key);
  room groups;
  today date;
  made uuid;
begin
  perform from members where id = me.id for update;
  select * into room from groups where groups.code = me.group_code;
  today := food_day(now(), room.time_zone);
  if (select count(*) from dishes d where d.member_id = me.id and food_day(d.created_at, room.time_zone) = today) >= 3 then raise exception 'three_a_day'; end if;
  if room.food_rule = 'cooking' and add_dish.source <> 'cooked' then raise exception 'cooking_only'; end if;
  insert into dishes (member_id, name, source, photo) values (me.id, trim(add_dish.name), add_dish.source, add_dish.photo) returning id into made;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', made, add_dish.source);
  return made;
end $$;

drop view food_switch;
alter table settings drop column any_food_from;

create view cooking_or_anything with (security_invoker = true) as
  select g.food_rule, count(distinct g.code) as groups, count(distinct m.id) as members,
    round(count(a.*) filter (where a.kind = 'posted')::numeric / nullif(count(distinct m.id), 0), 1) as dishes_each,
    round(count(a.*) filter (where a.kind = 'reviewed')::numeric / nullif(count(distinct m.id), 0), 1) as reviews_each,
    (select count(*) from week_four w where w.food_rule = g.food_rule and w.still_going) as still_going_in_week_four
  from groups g left join members m on m.group_code = g.code left join activity a on a.member_id = m.id and a.test_day between 1 and 28
  where not g.practice group by g.food_rule;

create view looked_back with (security_invoker = true) as
  select g.name as group_name, (select count(*) from members m where m.group_code = g.code) as members,
    count(distinct a.member_id) as members_who_looked,
    count(*) filter (where a.kind = 'looked_back' and a.dish_id is null) as visits,
    count(*) filter (where a.kind = 'searched') as searches,
    count(*) filter (where a.kind = 'looked_back' and a.at > d.created_at + interval '4 days') as old_dishes_opened
  from groups g left join activity a on a.code = g.code and a.kind in ('looked_back', 'searched') left join dishes d on d.id = a.dish_id
  where not g.practice group by g.code;

create view brought_friends with (security_invoker = true) as
  select g.name as group_name, g.practice, min(m.agreed_at) as first_joined,
    greatest(count(*) - 1, 0) as friends, count(*) filter (where m.agreed_at <= f.at + interval '3 days') - 1 as friends_within_3_days,
    exists (select from activity a where a.code = g.code and a.kind = 'invited') as sent_an_invite
  from groups g join members m on m.group_code = g.code cross join lateral (select min(x.agreed_at) as at from members x where x.group_code = g.code) f
  group by g.code;

revoke all on cooking_or_anything, looked_back, brought_friends from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant select on cooking_or_anything, looked_back, brought_friends to service_role;
grant execute on all functions in schema public to service_role;
