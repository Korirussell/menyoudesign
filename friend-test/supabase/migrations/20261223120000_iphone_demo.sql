alter table events drop constraint events_kind_check;
alter table events add constraint events_kind_check check (kind in ('joined', 'opened', 'posted', 'bit', 'reviewed', 'played', 'told_post', 'told_review', 'tapped_push', 'push_on', 'push_off', 'reported', 'looked_back', 'searched', 'invited', 'came_back', 'told_comeback', 'swatted', 'cleaned_plate', 'garnished'));

alter table dishes add column plate text check (plate in ('porcelain', 'paper', 'diner', 'tray', 'foil', 'cloche', 'photo'));
alter table dishes add column stickers jsonb not null default '[]' check (jsonb_typeof(stickers) = 'array' and jsonb_array_length(stickers) <= 5 and pg_column_size(stickers) < 2000);
alter table bites add column size text not null default 'chomp' check (size in ('nibble', 'chomp', 'devour'));
alter table bites add column swatted_at timestamptz;

create table comebacks (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null,
  review_by uuid not null,
  member_id uuid not null references members on delete cascade,
  kind text not null check (kind in ('voice', 'typed')),
  words text check (char_length(words) <= 60),
  recording text,
  levels jsonb,
  created_at timestamptz not null default now(),
  foreign key (dish_id, review_by) references reviews on delete cascade
);
create index on comebacks (dish_id, review_by, created_at);
create index on comebacks (member_id);

create or replace function plate_of(d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
    'plate', d.plate, 'stickers', d.stickers,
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

create or replace function add_dish(key text, name text, source text, photo text) returns uuid
language plpgsql volatile as $$
declare
  me members := who_is(key);
  room groups;
  made uuid;
begin
  select * into room from groups where groups.code = me.group_code;
  if room.food_rule = 'cooking' and add_dish.source <> 'cooked' then raise exception 'cooking_only'; end if;
  insert into dishes (member_id, name, source, photo) values (me.id, trim(add_dish.name), add_dish.source, add_dish.photo) returning id into made;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', made, add_dish.source);
  return made;
end $$;

create function my_dish(me members, dish uuid) returns dishes
language plpgsql stable as $$
declare mine dishes := dish_in_reach(me, dish);
begin
  if mine.member_id <> me.id then raise exception 'unknown_dish'; end if;
  return mine;
end $$;

create function set_plate(key text, dish uuid, plate text) returns void
language plpgsql volatile as $$
declare mine dishes := my_dish(who_is(key), dish);
begin
  update dishes d set plate = set_plate.plate where d.id = mine.id;
end $$;

create function garnish(key text, dish uuid, stickers jsonb) returns void
language plpgsql volatile as $$
declare
  me members := who_is(key);
  mine dishes := my_dish(me, dish);
begin
  update dishes d set stickers = garnish.stickers where d.id = mine.id;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'garnished', mine.id, jsonb_array_length(garnish.stickers)::text);
end $$;

create function add_sized_bite(key text, dish uuid, size text) returns void
language plpgsql volatile as $$
declare
  me members := who_is(key);
  plate dishes;
begin
  perform others_dish(me, dish);
  select * into plate from dishes d where d.id = dish for update;
  insert into bites (dish_id, member_id, size) values (dish, me.id, add_sized_bite.size) on conflict do nothing;
  if not found then return; end if;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'bit', dish, add_sized_bite.size);
  if not exists (select from members m where m.group_code = me.group_code and m.id <> plate.member_id and not exists (select from bites b where b.dish_id = dish and b.member_id = m.id)) then
    insert into events (member_id, kind, dish_id) values (me.id, 'cleaned_plate', dish);
  end if;
end $$;

create or replace function add_bite(key text, dish uuid) returns void
language sql volatile as $$ select add_sized_bite(key, dish, 'chomp') $$;

create function swat(key text, dish uuid, who uuid) returns void
language plpgsql volatile as $$
declare
  me members := who_is(key);
  mine dishes := my_dish(me, dish);
begin
  update bites b set swatted_at = now() where b.dish_id = mine.id and b.member_id = who and b.swatted_at is null;
  if found then insert into events (member_id, kind, dish_id) values (me.id, 'swatted', mine.id); end if;
end $$;

create function clear_thread(dish uuid, review_by uuid) returns text[]
language sql volatile as $$
  with gone as (delete from comebacks c where c.dish_id = clear_thread.dish and c.review_by = clear_thread.review_by returning c.recording)
  select coalesce(array_agg(recording) filter (where recording is not null), '{}') from gone
$$;

create function redo_review(key text, dish uuid, kind text, words text, recording text, levels jsonb) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  replaced text;
begin
  replaced := add_review(key, dish, kind, words, recording, levels);
  return array_remove(clear_thread(dish, me.id) || replaced, null);
end $$;

create function add_comeback(key text, dish uuid, review_by uuid, kind text, words text, recording text, levels jsonb) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  last comebacks;
  gone text[] := '{}';
begin
  perform dish_in_reach(me, dish);
  perform from reviews r where r.dish_id = dish and r.member_id = add_comeback.review_by for update;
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

create function remove_comeback(key text, comeback uuid) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  sound text;
begin
  delete from comebacks c where c.id = comeback and c.member_id = me.id returning c.recording into sound;
  return array_remove(array[sound], null);
end $$;

create or replace function remove_dish(key text, dish uuid) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  files text[];
begin
  select array_agg(f) into files from (
    select d.photo f from dishes d where d.id = dish and d.member_id = me.id
    union select r.recording from reviews r join dishes d on d.id = r.dish_id where d.id = dish and d.member_id = me.id
    union select c.recording from comebacks c join dishes d on d.id = c.dish_id where d.id = dish and d.member_id = me.id
  ) x where f is not null;
  delete from dishes where id = dish and member_id = me.id;
  return coalesce(files, '{}');
end $$;

create or replace function files_of(who uuid) returns text[]
language sql stable as $$
  select coalesce(array_agg(f), '{}') from (
    select unnest(array[face_closed, face_open]) f from members where id = who
    union select photo from dishes where member_id = who
    union select r.recording from reviews r join dishes d on d.id = r.dish_id where r.member_id = who or d.member_id = who
    union select c.recording from comebacks c join dishes d on d.id = c.dish_id where who in (c.member_id, c.review_by, d.member_id)
  ) x where f is not null
$$;

create function tell_comeback(key text, dish uuid, review_by uuid) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  plate dishes := dish_in_reach(me, dish);
  ear uuid;
begin
  select c.member_id into ear from comebacks c where c.dish_id = dish and c.review_by = tell_comeback.review_by and c.member_id <> me.id order by c.created_at desc limit 1;
  ear := coalesce(ear, tell_comeback.review_by);
  if ear = me.id or not exists (select from push_subscriptions p where p.member_id = ear) then return jsonb_build_object('to', '[]'::jsonb); end if;
  insert into events (member_id, kind, dish_id) values (ear, 'told_comeback', dish);
  return jsonb_build_object('from', me.name, 'dish', plate.name, 'to', (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p where p.member_id = ear));
end $$;

alter table comebacks enable row level security;
revoke all on comebacks from anon, authenticated;
grant all on comebacks to service_role;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
