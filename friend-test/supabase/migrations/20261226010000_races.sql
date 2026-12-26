create table races (
  dish_id uuid not null references dishes on delete cascade,
  group_code text not null references groups on delete cascade,
  table_for uuid[] not null,
  cleaned_at timestamptz,
  primary key (dish_id, group_code)
);
create index on races (group_code);
alter table races enable row level security;
revoke all on races from anon, authenticated;
grant all on races to service_role;

create table eaten_lines (
  dish_id uuid not null references dishes on delete cascade,
  review_by uuid,
  comeback_id uuid references comebacks on delete cascade,
  member_id uuid not null references members on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(review_by, comeback_id) <= 1),
  unique nulls not distinct (dish_id, review_by, comeback_id, member_id),
  foreign key (dish_id, review_by) references reviews on delete cascade
);
create index on eaten_lines (comeback_id);
create index on eaten_lines (member_id);
alter table eaten_lines enable row level security;
revoke all on eaten_lines from anon, authenticated;
grant all on eaten_lines to service_role;

insert into races (dish_id, group_code, table_for, cleaned_at)
  select d.id, m.group_code, d.table_for, d.cleaned_at from dishes d join members m on m.id = d.member_id where d.table_for is not null;

drop view week_four, by_week, dishes_answered, cooking_or_anything, looked_back, brought_friends, activity;
drop function join_group, add_dish, add_bite, add_sized_bite, read_feed, plate_for, plate_of, week_awards, golden, clean_in, took, is_finished, table_at;

alter table dishes drop column table_for;
alter table dishes drop column cleaned_at;
alter table members drop column group_code;
alter table reports alter column group_code drop not null;

create or replace function group_info(code text) returns jsonb
language sql stable as $$
  select jsonb_build_object('name', g.name, 'size', (select count(*) from seats s where s.group_code = g.code and s.joined_at is not null)) from groups g where g.code = upper(group_info.code) and g.by_code
$$;

create or replace function join_once(code text, name text, hat text, face_closed text, face_open text, join_id uuid default null) returns jsonb
language plpgsql volatile as $$
declare
  room groups;
  me members;
begin
  select * into room from groups g where g.code = upper(join_once.code) and g.by_code for update;
  if room.code is null then raise exception 'unknown_group'; end if;
  if join_id is not null then perform pg_advisory_xact_lock(hashtextextended(join_id::text, 0)); end if;
  select * into me from members m where m.join_id = join_once.join_id;
  if not exists (select from seats s where s.group_code = room.code and s.member_id = me.id) and (select count(*) from seats s where s.group_code = room.code) >= 8 then raise exception 'group_full'; end if;
  if me.id is null then
    insert into members (chef_key, name, hat, face_closed, face_open, time_zone, join_id)
      values (random_code(12), trim(join_once.name), join_once.hat, join_once.face_closed, join_once.face_open, room.time_zone, join_once.join_id) returning * into me;
    insert into events (member_id, kind) values (me.id, 'joined');
  else
    update members m set name = trim(join_once.name), hat = join_once.hat, face_closed = join_once.face_closed, face_open = join_once.face_open where m.id = me.id;
  end if;
  insert into seats (group_code, member_id, joined_at) values (room.code, me.id, now()) on conflict (group_code, member_id) do update set joined_at = coalesce(seats.joined_at, now());
  perform meet_everybody(me.id, room.code);
  return jsonb_build_object('key', me.chef_key, 'replaced', case when me.face_closed <> join_once.face_closed then jsonb_build_array(me.face_closed, me.face_open) else '[]'::jsonb end);
end $$;

create or replace function dish_in_reach(me members, dish uuid) returns dishes
language plpgsql stable as $$
declare found_dish dishes;
begin
  select d.* into found_dish from dishes d where d.id = dish and (d.member_id = me.id or d.member_id = any(friends_of(me.id)));
  if found_dish.id is null then raise exception 'unknown_dish'; end if;
  return found_dish;
end $$;

create function first_room(who uuid) returns groups
language sql stable as $$
  select g.* from groups g join seats s on s.group_code = g.code where s.member_id = who and s.joined_at is not null order by s.joined_at, g.code limit 1
$$;

create function table_at(cook members, room text) returns uuid[]
language sql stable as $$
  select coalesce(array_agg(s.member_id), '{}') from seats s
  where s.group_code = room and s.joined_at is not null and s.member_id = any(friends_of(cook.id)) and not is_hidden(s.member_id, 'chef', cook.id::text)
    and exists (select from events e where e.member_id = s.member_id and e.kind not like 'told%' and e.at > now() - interval '7 days')
$$;

create function is_finished(r races) returns boolean
language sql stable as $$
  select count(*) >= 3 and bool_and(exists (select from bites b where b.dish_id = r.dish_id and b.member_id = m.id)) from members m where m.id = any(r.table_for)
$$;

create function took(r races) returns double precision
language sql stable as $$
  select extract(epoch from r.cleaned_at - d.called_at)::double precision from dishes d
  where d.id = r.dish_id and r.cleaned_at >= d.called_at and not exists (select from bites b where b.dish_id = r.dish_id and b.member_id = any(r.table_for) and b.created_at < d.called_at)
$$;

create function clean_in(r races) returns int
language sql stable as $$ select greatest(1, floor(took(r)))::int where took(r) <= 3600 $$;

create function best_time(dish uuid) returns double precision
language sql stable as $$ select min(took(r)) from races r where r.dish_id = dish $$;

create function golden(room text, monday date, zone text) returns races
language sql stable as $$
  select r.* from races r join dishes d on d.id = r.dish_id join seats s on s.group_code = r.group_code and s.member_id = d.member_id and s.joined_at is not null
  where r.group_code = room and monday_of(d.called_at, zone) = monday and took(r) <= 3600
  order by took(r), r.cleaned_at limit 1
$$;

create function stop_waiting(who uuid, cook uuid default null, room text default null) returns void
language plpgsql volatile as $$
declare open_dishes uuid[];
begin
  select array_agg(d.id order by d.id) into open_dishes from races r join dishes d on d.id = r.dish_id
    where r.cleaned_at is null and who = any(r.table_for) and (cook is null or d.member_id = cook) and (room is null or r.group_code = room)
      and not exists (select from bites b where b.dish_id = d.id and b.member_id = who);
  perform from dishes d where d.id = any(open_dishes) order by d.id for update;
  update races r set table_for = array_remove(r.table_for, who)
    where r.dish_id = any(open_dishes) and r.cleaned_at is null and (room is null or r.group_code = room) and not exists (select from bites b where b.dish_id = r.dish_id and b.member_id = who);
  update races r set cleaned_at = clock_timestamp() where r.dish_id = any(open_dishes) and r.cleaned_at is null and is_finished(r);
end $$;

create function gold_of(viewer uuid, room groups) returns jsonb
language sql stable as $$
  select jsonb_build_object('dish', d.id, 'who', d.member_id, 'name', d.name, 'photo', d.photo, 'serving', d.serving, 'seconds', clean_in(best))
  from golden(room.code, monday_of(now(), room.time_zone), room.time_zone) best join dishes d on d.id = best.dish_id
  where (d.member_id = viewer or d.member_id = any(friends_of(viewer))) and not is_hidden(viewer, 'dish', d.id::text) and not is_hidden(viewer, 'chef', d.member_id::text)
$$;

create function races_for(viewer uuid, dish uuid, known uuid[]) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('group', r.group_code,
      'tableFor', (select coalesce(jsonb_agg(m.id order by m.agreed_at), '[]') from members m where m.id = any(r.table_for) and m.id = any(known)),
      'size', (select count(*) from members m where m.id = any(r.table_for)),
      'ate', (select count(*) from bites b where b.dish_id = r.dish_id and b.member_id = any(r.table_for)),
      'clean', r.cleaned_at is not null, 'cleanIn', clean_in(r)) order by s.joined_at, r.group_code), '[]')
  from races r join seats s on s.group_code = r.group_code and s.member_id = viewer and s.joined_at is not null where r.dish_id = dish
$$;

create function eaten_by(viewer uuid, dish uuid, review_by uuid default null, comeback uuid default null) returns jsonb
language sql stable as $$
  select jsonb_build_object('eaten', count(*), 'iAte', coalesce(bool_or(l.member_id = viewer), false)) from eaten_lines l
  where l.dish_id = eaten_by.dish and l.review_by is not distinct from eaten_by.review_by and l.comeback_id is not distinct from eaten_by.comeback
    and not are_blocked(viewer, l.member_id) and not is_hidden(viewer, 'chef', l.member_id::text)
$$;

create function line_author(me members, about text, dish uuid, who uuid, comeback uuid) returns uuid
language plpgsql stable as $$
declare
  plate dishes := dish_in_reach(me, dish);
  known uuid[] := circle(me.id);
  thread uuid := who;
  author uuid;
begin
  if about = 'story' then
    author := case when plate.story_kind is not null then plate.member_id end;
  elsif about = 'comeback' then
    select c.member_id, c.review_by into author, thread from comebacks c where c.id = comeback and c.dish_id = plate.id;
  else
    select r.member_id into author from reviews r where r.dish_id = plate.id and r.member_id = who;
  end if;
  if author is null or not author = any(known) or is_hidden(me.id, 'dish', plate.id::text) or is_hidden(me.id, 'chef', plate.member_id::text) or is_hidden(me.id, 'chef', author::text)
    or (about <> 'story' and (not thread = any(known) or is_hidden(me.id, 'chef', thread::text) or is_hidden(me.id, 'review', plate.id || ':' || thread)))
    or (about = 'comeback' and is_hidden(me.id, 'comeback', comeback::text))
  then raise exception 'unknown_thing'; end if;
  return author;
end $$;

create function eat_line(key text, about text, dish uuid, who uuid, comeback uuid, eaten boolean) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  author uuid := line_author(me, about, dish, who, comeback);
  review_of uuid := case when about = 'review' then author end;
  reply uuid := case when about = 'comeback' then comeback end;
begin
  if author = me.id then raise exception 'own_line'; end if;
  if eaten then
    insert into eaten_lines (dish_id, review_by, comeback_id, member_id) values (dish, review_of, reply, me.id) on conflict do nothing;
  else
    delete from eaten_lines l where l.dish_id = dish and l.review_by is not distinct from review_of and l.comeback_id is not distinct from reply and l.member_id = me.id;
  end if;
  return eaten_by(me.id, dish, review_of, reply);
exception when foreign_key_violation then raise exception 'unknown_thing';
end $$;

create or replace function clear_thread(dish uuid, review_by uuid) returns text[]
language sql volatile as $$
  delete from eaten_lines l where l.dish_id = clear_thread.dish and l.review_by = clear_thread.review_by;
  with gone as (delete from comebacks c where c.dish_id = clear_thread.dish and c.review_by = clear_thread.review_by returning c.recording)
  select coalesce(array_agg(recording) filter (where recording is not null), '{}') from gone
$$;

create function plate_for(viewer uuid, d dishes, today date, zone text, known uuid[]) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
    'plate', d.plate, 'stickers', d.stickers, 'serving', d.serving, 'calledAt', d.called_at,
    'races', x.races, 'clean', x.races #> '{0,clean}', 'cleanIn', x.races #> '{0,cleanIn}', 'tableFor', x.races #> '{0,tableFor}',
    'setting', coalesce((select jsonb_agg(t order by place) from jsonb_array_elements(d.setting) with ordinality as s(t, place)
      where t ->> 'kind' <> 'photo' or ((d.member_id = viewer or share_group(viewer, d.member_id)) and not is_hidden(viewer, 'photo', d.id::text))), '[]'),
    'story', case when d.story_kind is not null then jsonb_build_object('kind', d.story_kind, 'words', d.story_words, 'recording', d.story_recording, 'levels', d.story_levels) || eaten_by(viewer, d.id) end,
    'daysAgo', today - food_day(d.created_at, zone),
    'bites', coalesce((select jsonb_agg(b.member_id order by b.created_at) from bites b where b.dish_id = d.id and b.member_id = any(known)), '[]'),
    'othersAte', (select count(*) from bites b where b.dish_id = d.id and not b.member_id = any(known)),
    'biteSizes', coalesce((select jsonb_object_agg(b.member_id, b.size) from bites b where b.dish_id = d.id and b.member_id = any(known)), '{}'),
    'swatted', coalesce((select jsonb_agg(b.member_id order by b.swatted_at) from bites b where b.dish_id = d.id and b.swatted_at is not null and b.member_id = any(known)), '[]'),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('who', r.member_id, 'kind', r.kind, 'words', r.words, 'recording', r.recording, 'levels', r.levels, 'at', r.created_at) || eaten_by(viewer, d.id, r.member_id) || jsonb_build_object(
        'comebacks', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'who', c.member_id, 'kind', c.kind, 'words', c.words, 'recording', c.recording, 'levels', c.levels, 'at', c.created_at) || eaten_by(viewer, d.id, null, c.id) order by c.created_at)
          from comebacks c where c.dish_id = r.dish_id and c.review_by = r.member_id and c.member_id = any(known) and not is_hidden(viewer, 'comeback', c.id::text) and not is_hidden(viewer, 'chef', c.member_id::text)), '[]')) order by r.created_at)
      from reviews r where r.dish_id = d.id and r.member_id = any(known) and not is_hidden(viewer, 'review', d.id || ':' || r.member_id) and not is_hidden(viewer, 'chef', r.member_id::text)), '[]')
  ) from (select races_for(viewer, d.id, known) as races) x
$$;

create function groups_for(viewer uuid, known uuid[]) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.code, 'name', g.name, 'code', case when g.by_code then g.code end, 'gold', gold_of(viewer, g),
      'members', (select jsonb_agg(o.member_id order by o.joined_at, o.member_id) from seats o where o.group_code = g.code and o.joined_at is not null and o.member_id = any(known)),
      'waiting', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'hat', m.hat) order by o.asked_at, m.id), '[]') from seats o join members m on m.id = o.member_id where o.group_code = g.code and o.joined_at is null and not are_blocked(viewer, m.id))
    ) order by s.joined_at, g.code), '[]')
  from seats s join groups g on g.code = s.group_code where s.member_id = viewer and s.joined_at is not null
$$;

create function read_feed(key text, before timestamptz default null) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  room groups := first_room(me.id);
  known uuid[] := circle(me.id);
  cooks uuid[] := friends_of(me.id) || me.id;
  today date := food_day(now(), me.time_zone);
  most int := 30;
  plates uuid[];
begin
  select array_agg(id order by created_at desc) into plates from (
    select d.id, d.created_at from dishes d
    where d.member_id = any(cooks) and food_day(d.created_at, me.time_zone) >= today - 3 and (before is null or d.created_at < before)
      and not is_hidden(me.id, 'dish', d.id::text) and not is_hidden(me.id, 'chef', d.member_id::text)
      and not exists (select from events e where e.member_id = me.id and e.kind = 'reported' and e.dish_id = d.id)
    order by d.created_at desc limit most + 1
  ) newest;
  return jsonb_build_object(
    'me', me.id, 'username', me.username, 'group', room.name, 'code', case when room.by_code then room.code end,
    'cookingOnly', cooks_only(me.id),
    'pushKey', (select push_public from settings),
    'pushOn', exists (select from push_subscriptions p where p.member_id = me.id),
    'hidden', coalesce((select jsonb_agg(h.target order by h.target) from hidden h where h.member_id = me.id and h.about = 'chef'), '[]'),
    'devourLeft', not devour_spent(me.id, me.time_zone),
    'gold', gold_of(me.id, room),
    'groups', groups_for(me.id, known),
    'friends', to_jsonb(array(select unnest(friends_of(me.id)) order by 1)),
    'asksWaiting', (select count(*) from friendships f where me.id in (f.low, f.high) and f.asked_by <> me.id and f.accepted_at is null and f.refused_by is null) + (select count(*) from seats s where s.member_id = me.id and s.joined_at is null),
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'username', m.username, 'hat', m.hat, 'closed', m.face_closed, 'open', m.face_open, 'sounds', m.sounds, 'squeak', m.squeak) order by m.agreed_at, m.id) from members m where m.id = any(known)),
    'more', coalesce(cardinality(plates), 0) > most,
    'dishes', coalesce((select jsonb_agg(plate_for(me.id, d, today, me.time_zone, known) order by d.created_at desc) from dishes d where d.id = any(plates[1:most])), '[]')
  );
end $$;

create function cooks_only(who uuid) returns boolean
language sql stable as $$
  select exists (select from groups g join seats s on s.group_code = g.code where s.member_id = who and s.joined_at is not null and g.food_rule = 'cooking')
$$;

create or replace function past_dishes(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  known uuid[] := circle(me.id);
begin
  return coalesce((select jsonb_agg(plate_for(me.id, d, food_day(now(), me.time_zone), me.time_zone, known) order by d.created_at desc) from dishes d where d.member_id = me.id), '[]');
end $$;

create or replace function post_dish(key text, name text, source text, photo text, plate text default null, post_id uuid default null, setting jsonb default '[]',
  story_kind text default null, story_words text default null, story_recording text default null, story_levels jsonb default null, serving text default 'food') returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  mine dishes;
  call timestamptz;
begin
  perform from members m where m.id = me.id for no key update;
  if post_dish.source <> 'cooked' and cooks_only(me.id) then raise exception 'cooking_only'; end if;
  select * into mine from dishes d where d.member_id = me.id and d.post_id = post_dish.post_id;
  if mine.id is not null then
    update dishes d set name = trim(post_dish.name), source = post_dish.source, photo = post_dish.photo, plate = post_dish.plate, setting = post_dish.setting, serving = post_dish.serving,
      story_kind = post_dish.story_kind, story_words = post_dish.story_words, story_recording = post_dish.story_recording, story_levels = post_dish.story_levels where d.id = mine.id;
    return jsonb_build_object('id', mine.id, 'repeat', true, 'replaced', to_jsonb(array[mine.photo, mine.story_recording] || setting_files(mine.setting)));
  end if;
  if count_today(me.id, 'posted', '1 day') >= 30 then raise exception 'slow_down'; end if;
  call := call_time(now(), me.time_zone);
  insert into dishes (member_id, name, source, photo, plate, post_id, setting, story_kind, story_words, story_recording, story_levels, serving, called_at, waiting)
    values (me.id, trim(post_dish.name), post_dish.source, post_dish.photo, post_dish.plate, post_dish.post_id, post_dish.setting,
      post_dish.story_kind, post_dish.story_words, post_dish.story_recording, post_dish.story_levels, post_dish.serving, call, call > now()) returning * into mine;
  insert into races (dish_id, group_code, table_for) select mine.id, s.group_code, table_at(me, s.group_code) from seats s where s.member_id = me.id and s.joined_at is not null;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', mine.id, post_dish.source);
  return jsonb_build_object('id', mine.id, 'repeat', false, 'held', mine.waiting, 'replaced', '[]'::jsonb);
end $$;

create function add_sized_bite(key text, dish uuid, size text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  plate dishes;
  given text;
  fresh boolean;
  won jsonb := '[]';
  shown jsonb;
begin
  perform from dishes d where d.id = dish for update;
  perform others_dish(me, dish);
  select * into plate from dishes d where d.id = dish;
  perform from members m where m.id = me.id for no key update;
  given := case when add_sized_bite.size = 'devour' and devour_spent(me.id, me.time_zone) then 'chomp' else add_sized_bite.size end;
  insert into bites (dish_id, member_id, size) values (dish, me.id, given) on conflict do nothing;
  fresh := found;
  if fresh then
    insert into events (member_id, kind, dish_id, detail) values (me.id, 'bit', dish, given);
    with done as (
      update races r set cleaned_at = clock_timestamp() where r.dish_id = plate.id and r.cleaned_at is null and me.id = any(r.table_for) and is_finished(r) returning r.*
    ), noted as (
      insert into events (member_id, kind, dish_id, detail) select me.id, 'cleaned_plate', dish, group_code from done
    )
    select coalesce(jsonb_agg(jsonb_build_object('group', done.group_code) order by done.group_code), '[]') into won from done join seats s on s.group_code = done.group_code and s.member_id = me.id and s.joined_at is not null;
    won := coalesce((select jsonb_agg(w || jsonb_build_object('cleanIn', clean_in(r)) order by r.group_code) from jsonb_array_elements(won) w join races r on r.dish_id = plate.id and r.group_code = w ->> 'group'), '[]');
  else
    select b.size into given from bites b where b.dish_id = plate.id and b.member_id = me.id;
  end if;
  shown := races_for(me.id, plate.id, '{}') -> 0;
  return jsonb_build_object('size', given, 'fresh', fresh, 'serving', plate.serving, 'devourLeft', not devour_spent(me.id, me.time_zone), 'clean', coalesce(shown -> 'clean', 'false'), 'cleanIn', shown -> 'cleanIn', 'won', won);
end $$;

create or replace function add_comeback(key text, dish uuid, review_by uuid, kind text, words text, recording text, levels jsonb) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  last comebacks;
  gone text[] := '{}';
begin
  perform dish_in_reach(me, dish);
  perform from reviews r where r.dish_id = dish and r.member_id = add_comeback.review_by and r.member_id = any(circle(me.id)) for update;
  if not found then raise exception 'unknown_review'; end if;
  select * into last from comebacks c where c.dish_id = dish and c.review_by = add_comeback.review_by order by c.created_at desc limit 1;
  if last.id is null and add_comeback.review_by = me.id then raise exception 'your_turn_is_over'; end if;
  if last.member_id = me.id then
    delete from comebacks where id = last.id;
    gone := array_remove(array[last.recording], null);
  end if;
  insert into comebacks (dish_id, review_by, member_id, kind, words, recording, levels)
    values (dish, add_comeback.review_by, me.id, add_comeback.kind, add_comeback.words, add_comeback.recording, add_comeback.levels);
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'came_back', dish, add_comeback.kind);
  return gone;
end $$;

create or replace function leave_test(key text) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  files text[] := files_of(me.id);
  rooms text[] := array(select s.group_code from seats s where s.member_id = me.id);
begin
  perform stop_waiting(me.id);
  delete from members where id = me.id;
  perform drop_empty_groups(rooms);
  return files;
end $$;

create or replace function files_of(who uuid) returns text[]
language sql stable as $$
  select coalesce(array_agg(f), '{}') from (
    select unnest(array[face_closed, face_open] || sound_files(sounds)) f from members where id = who
    union select unnest(array[photo, story_recording] || setting_files(setting)) from dishes where member_id = who
    union select r.recording from reviews r join dishes d on d.id = r.dish_id where r.member_id = who or d.member_id = who
    union select c.recording from comebacks c join dishes d on d.id = c.dish_id where who in (c.member_id, c.review_by, d.member_id)
  ) x where f is not null
$$;

create or replace function thing_in_reach(me members, about text, dish uuid, who uuid, comeback uuid) returns jsonb
language plpgsql stable as $$
declare
  found_thing jsonb;
  known uuid[] := circle(me.id);
begin
  if about = 'chef' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', concat_ws(' / ', m.name, m.username), 'file', m.face_open, 'more', sound_files(m.sounds), 'target', m.id) into found_thing
      from members m where m.id = thing_in_reach.who and (m.id = any(known) or standing(me.id, m.id) in ('asks', 'asked')
        or exists (select from seats a join seats b on b.group_code = a.group_code where a.member_id = me.id and b.member_id = m.id));
  else
    perform dish_in_reach(me, dish);
  end if;
  if about = 'dish' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', concat_ws(' / ', nullif(d.name, ''), setting_words(d.setting), d.story_words), 'file', d.photo, 'more', array_remove(setting_files(d.setting) || d.story_recording, null), 'target', d.id) into found_thing
      from dishes d join members m on m.id = d.member_id where d.id = thing_in_reach.dish;
  elsif about = 'photo' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', t ->> 'caption', 'file', t ->> 'photo', 'target', d.id) into found_thing
      from dishes d join members m on m.id = d.member_id cross join jsonb_array_elements(d.setting) t where d.id = thing_in_reach.dish and t ->> 'kind' = 'photo' and share_group(me.id, m.id);
  elsif about = 'review' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', r.words, 'file', r.recording, 'target', r.dish_id || ':' || r.member_id) into found_thing
      from reviews r join members m on m.id = r.member_id where r.dish_id = thing_in_reach.dish and r.member_id = thing_in_reach.who and m.id = any(known);
  elsif about = 'comeback' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', c.words, 'file', c.recording, 'target', c.id) into found_thing
      from comebacks c join members m on m.id = c.member_id where c.id = thing_in_reach.comeback and c.dish_id = thing_in_reach.dish and m.id = any(known) and c.review_by = any(known);
  end if;
  if found_thing is null or (found_thing ->> 'who')::uuid = me.id then raise exception 'unknown_thing'; end if;
  return found_thing;
end $$;

create or replace function report(key text, about text, dish uuid default null, who uuid default null, comeback uuid default null) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  thing jsonb := thing_in_reach(me, about, dish, who, comeback);
  room text;
begin
  select a.group_code into room from seats a join seats b on b.group_code = a.group_code where a.member_id = me.id and b.member_id = (thing ->> 'who')::uuid order by a.asked_at limit 1;
  insert into reports (group_code, reporter, reporter_name, about, who, who_name, dish, comeback, words, file, more)
    values (room, me.id, me.name, report.about, (thing ->> 'who')::uuid, thing ->> 'who_name', report.dish, report.comeback, thing ->> 'words', thing ->> 'file', array(select jsonb_array_elements_text(thing -> 'more')));
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'reported', case when about = 'dish' then report.dish end, report.about);
  if about <> 'chef' then perform hide(key, about, dish, who, comeback); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p join settings s on s.alerts_to = p.member_id), '[]');
end $$;

create or replace function tell_about(key text, dish uuid, about text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  plate dishes := dish_in_reach(me, dish);
  alone boolean := not exists (select from unnest(friends_of(me.id)) x where share_group(me.id, x));
  told jsonb;
begin
  with ears as (
    select m.id from members m
    where m.id = any(friends_of(me.id)) and exists (select from push_subscriptions p where p.member_id = m.id)
      and not is_hidden(m.id, 'chef', me.id::text) and not is_hidden(m.id, 'review', dish || ':' || me.id)
      and case when about in ('told_review', 'told_devour') then m.id = plate.member_id
        else (alone or share_group(me.id, m.id)) and not exists (select from bites b where b.dish_id = plate.id and b.member_id = m.id)
          and (select count(*) from events e where e.member_id = m.id and e.kind = 'told_post' and food_day(e.at, m.time_zone) = food_day(now(), m.time_zone)) < 2 end
  ), logged as (
    insert into events (member_id, kind, dish_id) select id, about, dish from ears returning member_id
  )
  select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) into told from push_subscriptions p join logged on logged.member_id = p.member_id;
  return jsonb_build_object('from', me.name, 'dish', plate.name, 'to', coalesce(told, '[]'));
end $$;

create or replace function tell_comeback(key text, dish uuid, review_by uuid) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  plate dishes := dish_in_reach(me, dish);
  ear uuid;
begin
  select c.member_id into ear from comebacks c where c.dish_id = dish and c.review_by = tell_comeback.review_by and c.member_id <> me.id order by c.created_at desc limit 1;
  ear := coalesce(ear, tell_comeback.review_by);
  if ear = me.id or not ear = any(circle(me.id)) or not (ear = plate.member_id or plate.member_id = any(friends_of(ear))) or not exists (select from push_subscriptions p where p.member_id = ear)
    or is_hidden(ear, 'chef', me.id::text) or is_hidden(ear, 'chef', plate.member_id::text) or is_hidden(ear, 'dish', dish::text) or is_hidden(ear, 'review', dish || ':' || tell_comeback.review_by)
  then return jsonb_build_object('to', '[]'::jsonb); end if;
  insert into events (member_id, kind, dish_id) values (ear, 'told_comeback', dish);
  return jsonb_build_object('from', me.name, 'dish', plate.name, 'to', (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p where p.member_id = ear));
end $$;

create or replace function chomp_notes(secret text) returns jsonb
language plpgsql volatile as $$
declare notes jsonb;
begin
  if not exists (select from settings s where s.timer_secret = secret) then raise exception 'unknown_ask'; end if;
  with due as (
    update dishes d set noted_at = now() where d.id in (select n.id from dishes_to_note() n for update skip locked) returning d.*
  ), eaten as (
    select due.id, due.member_id, due.name, due.serving, jsonb_agg(m.name order by b.created_at) as friends
    from due join bites b on b.dish_id = due.id join members m on m.id = b.member_id
    where m.id = any(circle(due.member_id)) and not is_hidden(due.member_id, 'chef', m.id::text) and exists (select from push_subscriptions p where p.member_id = due.member_id)
    group by due.id, due.member_id, due.name, due.serving
  ), logged as (
    insert into events (member_id, kind, dish_id) select member_id, 'told_chomps', id from eaten
  )
  select jsonb_agg(jsonb_build_object('dish', e.id, 'name', e.name, 'serving', e.serving, 'friends', e.friends,
    'to', (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p where p.member_id = e.member_id))) into notes from eaten e;
  return coalesce(notes, '[]');
end $$;

create or replace function late_calls(secret text) returns jsonb
language plpgsql volatile as $$
declare
  due dishes;
  calls jsonb := '[]';
begin
  if not exists (select from settings s where s.timer_secret = secret) then raise exception 'unknown_ask'; end if;
  for due in select * from dishes d where d.waiting and d.called_at <= now() order by d.called_at, d.created_at for update skip locked loop
    update dishes d set waiting = false where d.id = due.id;
    continue when due.called_at < now() - interval '2 hours' or (exists (select from races r where r.dish_id = due.id and r.cleaned_at is not null) and not exists (select from races r where r.dish_id = due.id and r.cleaned_at is null));
    update dishes d set called_at = now() where d.id = due.id and not exists (select from races r where r.dish_id = due.id and r.cleaned_at is not null);
    calls := calls || jsonb_build_array(tell_about((select m.chef_key from members m where m.id = due.member_id), due.id, 'told_post') || jsonb_build_object('id', due.id, 'serving', due.serving));
  end loop;
  return calls;
end $$;

create function week_awards(key text, room text default null) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  here groups := case when room is null then first_room(me.id) else seated(me, room) end;
  zone text := here.time_zone;
  monday date := monday_of(now(), coalesce(here.time_zone, me.time_zone));
  known uuid[] := circle(me.id);
  best races := golden(here.code, monday, zone);
  gold jsonb := gold_of(me.id, here);
  first_bite jsonb;
  most_devoured jsonb;
  comeback jsonb;
begin
  with eaten as (
    select b.*, d.member_id as cook, d.name from bites b join dishes d on d.id = b.dish_id join races r on r.dish_id = d.id and r.group_code = here.code
      join seats s on s.group_code = here.code and s.member_id = b.member_id and s.joined_at is not null
      join seats c on c.group_code = here.code and c.member_id = d.member_id and c.joined_at is not null
    where monday_of(d.called_at, zone) = monday
  ), firsts as (select distinct on (dish_id) member_id as who from eaten order by dish_id, created_at)
  , counted as (select who, count(*) as n, rank() over (order by count(*) desc) as place from firsts group by who)
  , devoured as (select dish_id, cook, name, count(*) as n, rank() over (order by count(*) desc) as place from eaten where size = 'devour' group by dish_id, cook, name)
  select (select jsonb_build_object('who', min(who::text), 'count', min(n)) from counted where place = 1 having count(*) = 1),
    (select jsonb_build_object('who', min(cook::text), 'dish', min(dish_id::text), 'name', min(name), 'count', min(n)) from devoured where place = 1 having count(*) = 1)
    into first_bite, most_devoured;

  with usual as (
    select d.member_id as who, monday_of(d.called_at, zone) as week, percentile_cont(0.5) within group (order by took(r)) as middle
    from races r join dishes d on d.id = r.dish_id join seats s on s.group_code = r.group_code and s.member_id = d.member_id and s.joined_at is not null
    where r.group_code = here.code and monday_of(d.called_at, zone) in (monday, monday - 7) and took(r) is not null group by 1, 2 having count(*) >= 2
  ), faster as (
    select a.who, floor(b.middle - a.middle)::int as saved, rank() over (order by floor(b.middle - a.middle) desc) as place
    from usual a join usual b on b.who = a.who and a.week = monday and b.week = monday - 7 where b.middle - a.middle >= 60
  )
  select jsonb_build_object('who', min(who::text), 'faster', min(saved)) into comeback from faster where place = 1 having count(*) = 1;

  return jsonb_build_object(
    'monday', monday, 'group', here.code,
    'gold', gold || jsonb_build_object('bites', (select jsonb_agg(jsonb_build_object('who', b.member_id, 'size', b.size, 'after', round(extract(epoch from b.created_at - d.called_at), 1)) order by b.created_at)
      from bites b join dishes d on d.id = b.dish_id where b.dish_id = best.dish_id and b.member_id = any(best.table_for) and b.member_id = any(known) and b.created_at between d.called_at and best.cleaned_at and not is_hidden(me.id, 'chef', b.member_id::text))),
    'firstBite', case when (first_bite ->> 'who')::uuid = any(known) and not is_hidden(me.id, 'chef', first_bite ->> 'who') then first_bite end,
    'mostDevoured', case when (most_devoured ->> 'who')::uuid = any(friends_of(me.id) || me.id) and not is_hidden(me.id, 'chef', most_devoured ->> 'who') and not is_hidden(me.id, 'dish', most_devoured ->> 'dish') then most_devoured end,
    'comeback', case when (comeback ->> 'who')::uuid = any(known) and not is_hidden(me.id, 'chef', comeback ->> 'who') then comeback end);
end $$;

create or replace function my_stats(key text) returns jsonb
language plpgsql stable as $$
declare me members := who_is(key);
begin
  return (
    with mine as (select d.id, d.name, d.called_at, best_time(d.id) as seconds from dishes d where d.member_id = me.id),
    parts as (
      select case when h >= 4 and h < 11 then 'morning' when h >= 11 and h < 17 then 'afternoon' when h >= 17 and h < 22 then 'evening' else 'night' end as part, seconds
      from mine cross join lateral (select extract(hour from called_at at time zone me.time_zone) as h) x where seconds is not null
    ), usual as (select part, count(*) as plates, floor(percentile_cont(0.5) within group (order by seconds))::int as seconds from parts group by part having count(*) >= 4)
    select jsonb_build_object(
      'fastest', (select jsonb_build_object('dish', id, 'name', name, 'at', called_at, 'seconds', greatest(1, floor(seconds))::int) from mine where seconds is not null order by seconds, called_at limit 1),
      'usual', (select floor(percentile_cont(0.5) within group (order by seconds))::int from mine where called_at > now() - interval '30 days'),
      'firstBites', (select count(*) from bites b where b.member_id = me.id and not exists (select from bites o where o.dish_id = b.dish_id and (o.created_at, o.member_id) < (b.created_at, b.member_id))),
      'devoursGot', (select count(*) from bites b join dishes d on d.id = b.dish_id where d.member_id = me.id and b.size = 'devour'),
      'devoursGiven', (select count(*) from bites b where b.member_id = me.id and b.size = 'devour'),
      'times', (select case when count(*) >= 2 then jsonb_agg(jsonb_build_object('part', part, 'plates', plates, 'usual', seconds) order by seconds) else '[]' end from usual)));
end $$;

create view activity with (security_invoker = true) as
  select g.code, g.name as group_name, g.food_rule, g.practice, e.member_id, e.kind, e.dish_id, e.detail, e.at,
    food_day(e.at, g.time_zone) as day, food_day(e.at, g.time_zone) - st.starts_on + 1 as test_day
  from events e join seats s on s.member_id = e.member_id and e.at >= s.joined_at join groups g on g.code = s.group_code cross join settings st;

create view group_sizes with (security_invoker = true) as
  select g.code, count(s.member_id) as members from groups g left join seats s on s.group_code = g.code and s.joined_at is not null group by g.code;

create view week_four with (security_invoker = true) as
  select g.name as group_name, g.food_rule, z.members,
    count(distinct a.member_id) as members_active, count(distinct a.day) as days_active,
    count(distinct a.member_id) >= 3 and count(distinct a.day) >= 4 as still_going
  from groups g join group_sizes z on z.code = g.code left join activity a on a.code = g.code and a.kind in ('posted', 'reviewed') and a.test_day between 22 and 28
  where not g.practice group by g.code, z.members;

create view by_week with (security_invoker = true) as
  select g.name as group_name, g.food_rule, g.practice, w.week,
    count(*) filter (where a.kind = 'posted') as dishes,
    count(*) filter (where a.kind = 'reviewed' and a.detail = 'voice') as voice_reviews,
    count(*) filter (where a.kind = 'reviewed' and a.detail = 'typed') as typed_reviews,
    count(*) filter (where a.kind = 'bit') as chomps,
    count(*) filter (where a.kind = 'played') as plays,
    count(*) filter (where a.kind = 'opened') as opens,
    count(distinct a.member_id) filter (where a.kind in ('posted', 'reviewed')) as members_active,
    round(count(*) filter (where a.kind = 'reviewed')::numeric / nullif(count(*) filter (where a.kind = 'posted'), 0), 1) as reviews_per_dish
  from groups g cross join generate_series(1, 5) w(week) left join activity a on a.code = g.code and a.test_day between w.week * 7 - 6 and w.week * 7
  group by g.code, w.week;

create view dishes_answered with (security_invoker = true) as
  select g.name as group_name, count(*) as dishes,
    count(*) filter (where a.first_at <= d.created_at + interval '1 day') as reviewed_within_a_day
  from dishes d join races r on r.dish_id = d.id join groups g on g.code = r.group_code
  left join lateral (select min(e.at) as first_at from events e where e.dish_id = d.id and e.kind = 'reviewed' and e.member_id <> d.member_id) a on true
  where not g.practice and d.created_at < now() - interval '1 day' group by g.code;

create view cooking_or_anything with (security_invoker = true) as
  select g.food_rule, count(distinct g.code) as groups, count(distinct s.member_id) as members,
    round(count(a.*) filter (where a.kind = 'posted')::numeric / nullif(count(distinct s.member_id), 0), 1) as dishes_each,
    round(count(a.*) filter (where a.kind = 'reviewed')::numeric / nullif(count(distinct s.member_id), 0), 1) as reviews_each,
    (select count(*) from week_four w where w.food_rule = g.food_rule and w.still_going) as still_going_in_week_four
  from groups g left join seats s on s.group_code = g.code and s.joined_at is not null left join activity a on a.code = g.code and a.member_id = s.member_id and a.test_day between 1 and 28
  where not g.practice group by g.food_rule;

create view looked_back with (security_invoker = true) as
  select g.name as group_name, z.members,
    count(distinct a.member_id) as members_who_looked,
    count(*) filter (where a.kind = 'looked_back' and a.dish_id is null) as visits,
    count(*) filter (where a.kind = 'searched') as searches,
    count(*) filter (where a.kind = 'looked_back' and a.at > d.created_at + interval '4 days') as old_dishes_opened
  from groups g join group_sizes z on z.code = g.code left join activity a on a.code = g.code and a.kind in ('looked_back', 'searched') left join dishes d on d.id = a.dish_id
  where not g.practice group by g.code, z.members;

create view brought_friends with (security_invoker = true) as
  select m.name, m.username, m.agreed_at as first_joined, count(f.*) as friends,
    count(f.*) filter (where f.accepted_at <= m.agreed_at + interval '3 days') as friends_within_3_days
  from members m left join friendships f on m.id in (f.low, f.high) and f.accepted_at is not null group by m.id;

revoke all on activity, group_sizes, week_four, by_week, dishes_answered, cooking_or_anything, looked_back, brought_friends from anon, authenticated;
grant select on activity, group_sizes, week_four, by_week, dishes_answered, cooking_or_anything, looked_back, brought_friends to service_role;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
