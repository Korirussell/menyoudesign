alter table events drop constraint events_kind_check;
alter table events add constraint events_kind_check check (kind in ('joined', 'opened', 'posted', 'bit', 'reviewed', 'played', 'told_post', 'told_review', 'tapped_push', 'push_on', 'push_off', 'reported', 'looked_back', 'searched', 'invited', 'came_back', 'told_comeback', 'swatted', 'cleaned_plate', 'garnished', 'told_chomps', 'told_devour'));

alter table dishes add column called_at timestamptz;
alter table dishes add column waiting boolean not null default false;
alter table dishes add column table_for uuid[];
alter table dishes add column cleaned_at timestamptz;
create index on dishes (called_at) where waiting;

create function call_time(at timestamptz, zone text) returns timestamptz
language sql stable as $$
  select case when (at at time zone zone)::time >= '01:00' and (at at time zone zone)::time < '09:00' then ((at at time zone zone)::date + time '09:00') at time zone zone else at end
$$;

create function monday_of(at timestamptz, zone text) returns date
language sql stable as $$ select date_trunc('week', food_day(at, zone)::timestamp)::date $$;

create function table_at(cook members) returns uuid[]
language sql stable as $$
  select coalesce(array_agg(m.id), '{}') from members m
  where m.group_code = cook.group_code and m.id <> cook.id and not is_hidden(m.id, 'chef', cook.id::text)
    and exists (select from events e where e.member_id = m.id and e.kind not like 'told%' and e.at > now() - interval '7 days')
$$;

create function is_finished(d dishes) returns boolean
language sql stable as $$
  select count(*) >= 3 and bool_and(exists (select from bites b where b.dish_id = d.id and b.member_id = m.id)) from members m where m.id = any(d.table_for)
$$;

create function took(d dishes) returns double precision
language sql stable as $$
  select extract(epoch from d.cleaned_at - d.called_at)::double precision
  where d.cleaned_at >= d.called_at and not exists (select from bites b where b.dish_id = d.id and b.member_id = any(d.table_for) and b.created_at < d.called_at)
$$;

create function clean_in(d dishes) returns int
language sql stable as $$ select greatest(1, floor(took(d)))::int where took(d) <= 3600 $$;

create function golden(room text, monday date, zone text) returns dishes
language sql stable as $$
  select d.* from dishes d join members m on m.id = d.member_id
  where m.group_code = room and monday_of(d.called_at, zone) = monday and took(d) <= 3600
  order by took(d), d.cleaned_at limit 1
$$;

create function devour_spent(who uuid, zone text) returns boolean
language sql stable as $$
  select exists (select from events e where e.member_id = who and e.kind = 'bit' and e.detail = 'devour' and food_day(e.at, zone) = food_day(now(), zone))
$$;

create or replace function plate_of(d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
    'plate', d.plate, 'stickers', d.stickers, 'setting', d.setting, 'serving', d.serving,
    'calledAt', d.called_at, 'clean', case when d.table_for is not null then d.cleaned_at is not null end, 'cleanIn', clean_in(d),
    'tableFor', case when d.table_for is not null then (select coalesce(jsonb_agg(m.id order by m.agreed_at), '[]') from members m where m.id = any(d.table_for)) end,
    'story', case when d.story_kind is not null then jsonb_build_object('kind', d.story_kind, 'words', d.story_words, 'recording', d.story_recording, 'levels', d.story_levels) end,
    'daysAgo', today - food_day(d.created_at, zone),
    'bites', coalesce((select jsonb_agg(b.member_id order by b.created_at) from bites b where b.dish_id = d.id), '[]'),
    'biteSizes', coalesce((select jsonb_object_agg(b.member_id, b.size) from bites b where b.dish_id = d.id), '{}'),
    'swatted', coalesce((select jsonb_agg(b.member_id order by b.swatted_at) from bites b where b.dish_id = d.id and b.swatted_at is not null), '[]'),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('who', r.member_id, 'kind', r.kind, 'words', r.words, 'recording', r.recording, 'levels', r.levels, 'at', r.created_at,
        'comebacks', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'who', c.member_id, 'kind', c.kind, 'words', c.words, 'recording', c.recording, 'levels', c.levels, 'at', c.created_at) order by c.created_at)
          from comebacks c where c.dish_id = r.dish_id and c.review_by = r.member_id), '[]')) order by r.created_at)
      from reviews r where r.dish_id = d.id), '[]')
  )
$$;

create or replace function post_dish(key text, name text, source text, photo text, plate text default null, post_id uuid default null, setting jsonb default '[]',
  story_kind text default null, story_words text default null, story_recording text default null, story_levels jsonb default null, serving text default 'food') returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  room groups;
  mine dishes;
  call timestamptz;
begin
  perform from members m where m.id = me.id for no key update;
  select * into room from groups g where g.code = me.group_code;
  if room.food_rule = 'cooking' and post_dish.source <> 'cooked' then raise exception 'cooking_only'; end if;
  select * into mine from dishes d where d.member_id = me.id and d.post_id = post_dish.post_id;
  if mine.id is not null then
    update dishes d set name = trim(post_dish.name), source = post_dish.source, photo = post_dish.photo, plate = post_dish.plate, setting = post_dish.setting, serving = post_dish.serving,
      story_kind = post_dish.story_kind, story_words = post_dish.story_words, story_recording = post_dish.story_recording, story_levels = post_dish.story_levels where d.id = mine.id;
    return jsonb_build_object('id', mine.id, 'repeat', true, 'replaced', to_jsonb(array[mine.photo, mine.story_recording] || setting_files(mine.setting)));
  end if;
  call := call_time(now(), room.time_zone);
  insert into dishes (member_id, name, source, photo, plate, post_id, setting, story_kind, story_words, story_recording, story_levels, serving, called_at, waiting, table_for)
    values (me.id, trim(post_dish.name), post_dish.source, post_dish.photo, post_dish.plate, post_dish.post_id, post_dish.setting,
      post_dish.story_kind, post_dish.story_words, post_dish.story_recording, post_dish.story_levels, post_dish.serving,
      call, call > now(), table_at(me)) returning * into mine;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', mine.id, post_dish.source);
  return jsonb_build_object('id', mine.id, 'repeat', false, 'held', mine.waiting, 'replaced', '[]'::jsonb);
end $$;

drop function add_sized_bite(text, uuid, text);
create function add_sized_bite(key text, dish uuid, size text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  zone text := (select g.time_zone from groups g where g.code = me.group_code);
  plate dishes;
  given text;
  fresh boolean;
begin
  perform others_dish(me, dish);
  select * into plate from dishes d where d.id = dish for update;
  perform from members m where m.id = me.id for no key update;
  given := case when add_sized_bite.size = 'devour' and devour_spent(me.id, zone) then 'chomp' else add_sized_bite.size end;
  insert into bites (dish_id, member_id, size) values (dish, me.id, given) on conflict do nothing;
  fresh := found;
  if fresh then
    insert into events (member_id, kind, dish_id, detail) values (me.id, 'bit', dish, given);
    if plate.cleaned_at is null and is_finished(plate) then
      update dishes d set cleaned_at = clock_timestamp() where d.id = plate.id returning d.* into plate;
      insert into events (member_id, kind, dish_id) values (me.id, 'cleaned_plate', dish);
    end if;
  else
    select b.size into given from bites b where b.dish_id = plate.id and b.member_id = me.id;
  end if;
  return jsonb_build_object('size', given, 'fresh', fresh, 'serving', plate.serving, 'devourLeft', not devour_spent(me.id, zone), 'clean', plate.cleaned_at is not null, 'cleanIn', clean_in(plate));
end $$;

create or replace function add_bite(key text, dish uuid) returns void
language plpgsql volatile as $$
begin
  perform add_sized_bite(key, dish, 'chomp');
end $$;

create or replace function leave_test(key text) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  files text[] := files_of(me.id);
begin
  perform from dishes d where me.id = any(d.table_for) and d.cleaned_at is null order by d.id for update;
  delete from members where id = me.id;
  update dishes d set cleaned_at = clock_timestamp() where me.id = any(d.table_for) and d.cleaned_at is null and is_finished(d);
  return files;
end $$;

create or replace function read_feed(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  room groups;
  today date;
  best dishes;
begin
  select * into room from groups where groups.code = me.group_code;
  today := food_day(now(), room.time_zone);
  best := golden(room.code, monday_of(now(), room.time_zone), room.time_zone);
  return jsonb_build_object(
    'me', me.id, 'group', room.name, 'code', room.code,
    'cookingOnly', room.food_rule = 'cooking',
    'pushKey', (select push_public from settings),
    'pushOn', exists (select from push_subscriptions p where p.member_id = me.id),
    'hidden', coalesce((select jsonb_agg(h.target order by h.target) from hidden h where h.member_id = me.id and h.about = 'chef'), '[]'),
    'devourLeft', not devour_spent(me.id, room.time_zone),
    'gold', case when best.id is not null and not is_hidden(me.id, 'dish', best.id::text) and not is_hidden(me.id, 'chef', best.member_id::text)
      then jsonb_build_object('dish', best.id, 'who', best.member_id, 'name', best.name, 'photo', best.photo, 'serving', best.serving, 'seconds', clean_in(best)) end,
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'hat', m.hat, 'closed', m.face_closed, 'open', m.face_open) order by m.agreed_at)
      from members m where m.group_code = room.code),
    'dishes', coalesce((select jsonb_agg(plate_for(me.id, d, today, room.time_zone) order by d.created_at desc)
      from dishes d join members m on m.id = d.member_id
      where m.group_code = room.code and food_day(d.created_at, room.time_zone) >= today - 3
        and not is_hidden(me.id, 'dish', d.id::text) and not is_hidden(me.id, 'chef', d.member_id::text)
        and not exists (select from events e where e.member_id = me.id and e.kind = 'reported' and e.dish_id = d.id)), '[]')
  );
end $$;

create or replace function tell_about(key text, dish uuid, about text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  plate dishes := dish_in_reach(me, dish);
  zone text;
  told jsonb;
begin
  select time_zone into zone from groups where groups.code = me.group_code;
  with ears as (
    select m.id from members m
    where m.group_code = me.group_code and m.id <> me.id and exists (select from push_subscriptions p where p.member_id = m.id)
      and not is_hidden(m.id, 'chef', me.id::text) and not is_hidden(m.id, 'review', dish || ':' || me.id)
      and case when about in ('told_review', 'told_devour') then m.id = plate.member_id
        else not exists (select from bites b where b.dish_id = plate.id and b.member_id = m.id) and (select count(*) from events e where e.member_id = m.id and e.kind = 'told_post' and food_day(e.at, zone) = food_day(now(), zone)) < 2 end
  ), logged as (
    insert into events (member_id, kind, dish_id) select id, about, dish from ears returning member_id
  )
  select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) into told from push_subscriptions p join logged on logged.member_id = p.member_id;
  return jsonb_build_object('from', me.name, 'dish', plate.name, 'to', coalesce(told, '[]'));
end $$;

create or replace function dishes_to_note() returns setof dishes
language sql stable as $$
  select * from dishes d where d.noted_at is null and coalesce(d.called_at, d.created_at) between now() - interval '2 hours' and now() - interval '30 minutes'
$$;

create function late_calls(secret text) returns jsonb
language plpgsql volatile as $$
declare
  due dishes;
  calls jsonb := '[]';
begin
  if not exists (select from settings s where s.timer_secret = secret) then raise exception 'unknown_ask'; end if;
  for due in select * from dishes d where d.waiting and d.called_at <= now() order by d.called_at, d.created_at for update skip locked loop
    update dishes d set waiting = false where d.id = due.id;
    continue when due.cleaned_at is not null or due.called_at < now() - interval '2 hours';
    update dishes d set called_at = now() where d.id = due.id;
    calls := calls || jsonb_build_array(tell_about((select m.chef_key from members m where m.id = due.member_id), due.id, 'told_post') || jsonb_build_object('id', due.id, 'serving', due.serving));
  end loop;
  return calls;
end $$;

create or replace function ring_timer() returns void
language plpgsql volatile as $$
declare s settings;
begin
  select * into s from settings;
  if s.door is not null and (exists (select from dishes_to_note()) or exists (select from dishes d where d.waiting and d.called_at <= now())) then
    perform net.http_post(url := s.door, body := jsonb_build_object('do', 'chompNotes', 'secret', s.timer_secret));
  end if;
end $$;

create function week_awards(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  zone text := (select g.time_zone from groups g where g.code = me.group_code);
  monday date := monday_of(now(), zone);
  best dishes := golden(me.group_code, monday, zone);
  first_bite jsonb;
  most_devoured jsonb;
  comeback jsonb;
begin
  with firsts as (
    select distinct on (b.dish_id) b.member_id as who from bites b join dishes d on d.id = b.dish_id join members m on m.id = d.member_id
    where m.group_code = me.group_code and monday_of(d.called_at, zone) = monday order by b.dish_id, b.created_at
  ), counted as (select who, count(*) as n, rank() over (order by count(*) desc) as place from firsts group by who)
  select jsonb_build_object('who', min(who::text), 'count', min(n)) into first_bite from counted where place = 1 having count(*) = 1;

  with counted as (
    select d.id, d.member_id as who, d.name, count(*) as n, rank() over (order by count(*) desc) as place
    from bites b join dishes d on d.id = b.dish_id join members m on m.id = d.member_id
    where m.group_code = me.group_code and monday_of(d.called_at, zone) = monday and b.size = 'devour' group by d.id
  )
  select jsonb_build_object('who', min(who::text), 'dish', min(id::text), 'name', min(name), 'count', min(n)) into most_devoured from counted where place = 1 having count(*) = 1;

  with usual as (
    select d.member_id as who, monday_of(d.called_at, zone) as week, percentile_cont(0.5) within group (order by took(d)) as middle
    from dishes d join members m on m.id = d.member_id
    where m.group_code = me.group_code and monday_of(d.called_at, zone) in (monday, monday - 7) and took(d) is not null group by 1, 2 having count(*) >= 2
  ), faster as (
    select a.who, floor(b.middle - a.middle)::int as saved, rank() over (order by floor(b.middle - a.middle) desc) as place
    from usual a join usual b on b.who = a.who and a.week = monday and b.week = monday - 7 where b.middle - a.middle >= 60
  )
  select jsonb_build_object('who', min(who::text), 'faster', min(saved)) into comeback from faster where place = 1 having count(*) = 1;

  return jsonb_build_object(
    'monday', monday,
    'gold', case when best.id is not null and not is_hidden(me.id, 'dish', best.id::text) and not is_hidden(me.id, 'chef', best.member_id::text) then jsonb_build_object(
      'dish', best.id, 'who', best.member_id, 'name', best.name, 'photo', best.photo, 'serving', best.serving, 'seconds', clean_in(best),
      'bites', (select jsonb_agg(jsonb_build_object('who', b.member_id, 'size', b.size, 'after', round(extract(epoch from b.created_at - best.called_at), 1)) order by b.created_at)
        from bites b where b.dish_id = best.id and b.created_at between best.called_at and best.cleaned_at and not is_hidden(me.id, 'chef', b.member_id::text))) end,
    'firstBite', case when not is_hidden(me.id, 'chef', first_bite ->> 'who') then first_bite end,
    'mostDevoured', case when not is_hidden(me.id, 'chef', most_devoured ->> 'who') and not is_hidden(me.id, 'dish', most_devoured ->> 'dish') then most_devoured end,
    'comeback', case when not is_hidden(me.id, 'chef', comeback ->> 'who') then comeback end);
end $$;

create function my_stats(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  zone text := (select g.time_zone from groups g where g.code = me.group_code);
begin
  return jsonb_build_object(
    'fastest', (select jsonb_build_object('dish', d.id, 'name', d.name, 'at', d.called_at, 'seconds', greatest(1, floor(took(d)))::int) from dishes d where d.member_id = me.id and took(d) is not null order by took(d), d.cleaned_at limit 1),
    'usual', (select floor(percentile_cont(0.5) within group (order by took(d)))::int from dishes d where d.member_id = me.id and d.called_at > now() - interval '30 days'),
    'firstBites', (select count(*) from bites b where b.member_id = me.id and not exists (select from bites o where o.dish_id = b.dish_id and (o.created_at, o.member_id) < (b.created_at, b.member_id))),
    'devoursGot', (select count(*) from bites b join dishes d on d.id = b.dish_id where d.member_id = me.id and b.size = 'devour'),
    'devoursGiven', (select count(*) from bites b where b.member_id = me.id and b.size = 'devour'),
    'times', (with parts as (
        select case when h >= 4 and h < 11 then 'morning' when h >= 11 and h < 17 then 'afternoon' when h >= 17 and h < 22 then 'evening' else 'night' end as part, took(d) as seconds
        from dishes d cross join lateral (select extract(hour from d.called_at at time zone zone) as h) x where d.member_id = me.id and took(d) is not null
      ), usual as (select part, count(*) as plates, floor(percentile_cont(0.5) within group (order by seconds))::int as seconds from parts group by part having count(*) >= 4)
      select case when count(*) >= 2 then jsonb_agg(jsonb_build_object('part', part, 'plates', plates, 'usual', seconds) order by seconds) else '[]' end from usual));
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
