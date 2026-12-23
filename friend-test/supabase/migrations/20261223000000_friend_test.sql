create table settings (
  only_row boolean primary key default true check (only_row),
  starts_on date not null default '2027-02-01',
  any_food_from date not null default '2027-02-15',
  push_public text,
  push_private text
);
insert into settings default values;

create table groups (
  code text primary key,
  name text not null,
  food_rule text not null check (food_rule in ('cooking', 'anything')),
  practice boolean not null default false,
  time_zone text not null default 'America/Chicago',
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  group_code text not null references groups on delete cascade,
  chef_key text not null unique,
  name text not null check (char_length(name) between 1 and 20),
  hat text not null default 'classic',
  face_closed text not null,
  face_open text not null,
  agreed_at timestamptz not null default now()
);

create table dishes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  source text not null check (source in ('cooked', 'takeout', 'dorm')),
  photo text not null,
  created_at timestamptz not null default now()
);

create table bites (
  dish_id uuid references dishes on delete cascade,
  member_id uuid references members on delete cascade,
  created_at timestamptz not null default now(),
  primary key (dish_id, member_id)
);

create table reviews (
  dish_id uuid references dishes on delete cascade,
  member_id uuid references members on delete cascade,
  kind text not null check (kind in ('voice', 'typed')),
  words text check (char_length(words) <= 80),
  recording text,
  levels jsonb,
  created_at timestamptz not null default now(),
  primary key (dish_id, member_id)
);

create table push_subscriptions (
  endpoint text primary key,
  member_id uuid not null references members on delete cascade,
  keys jsonb not null
);

create table events (
  id bigint generated always as identity primary key,
  member_id uuid not null references members on delete cascade,
  kind text not null check (kind in ('joined', 'opened', 'posted', 'bit', 'reviewed', 'played', 'told_post', 'told_review', 'tapped_push', 'push_on', 'push_off', 'reported')),
  detail text,
  dish_id uuid,
  at timestamptz not null default now()
);
create index on events (member_id, kind, at);
create index on dishes (member_id, created_at);

insert into storage.buckets (id, name, public, file_size_limit) values ('kitchen', 'kitchen', false, 5000000);

create function food_day(at timestamptz, zone text) returns date
language sql stable as $$ select ((at at time zone zone) - interval '4 hours')::date $$;

create function random_code(size int) returns text
language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '')
  from (select extensions.gen_random_bytes(size) b) bytes, generate_series(0, size - 1) i
$$;

create function add_group(name text, food_rule text, practice boolean default false, time_zone text default 'America/Chicago') returns text
language sql volatile as $$
  insert into groups (code, name, food_rule, practice, time_zone) values (random_code(6), name, food_rule, practice, time_zone) returning code
$$;

create function who_is(key text) returns members
language plpgsql stable as $$
declare me members;
begin
  select * into me from members where chef_key = key;
  if me.id is null then raise exception 'unknown_chef'; end if;
  return me;
end $$;

create function group_info(code text) returns jsonb
language sql stable as $$
  select jsonb_build_object('name', g.name, 'size', (select count(*) from members m where m.group_code = g.code)) from groups g where g.code = upper(group_info.code)
$$;

create function join_group(code text, name text, hat text, face_closed text, face_open text) returns text
language plpgsql volatile as $$
declare
  room groups;
  me members;
begin
  select * into room from groups g where g.code = upper(join_group.code) for update;
  if room.code is null then raise exception 'unknown_group'; end if;
  if (select count(*) from members m where m.group_code = room.code) >= 8 then raise exception 'group_full'; end if;
  insert into members (group_code, chef_key, name, hat, face_closed, face_open)
    values (room.code, random_code(12), trim(join_group.name), join_group.hat, join_group.face_closed, join_group.face_open) returning * into me;
  insert into events (member_id, kind) values (me.id, 'joined');
  return me.chef_key;
end $$;

create function note(key text, kind text, dish uuid default null, detail text default null) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  if dish is not null then perform dish_in_reach(me, dish); end if;
  insert into events (member_id, kind, dish_id, detail) values (me.id, note.kind, dish, left(note.detail, 200));
end $$;

create function others_dish(me members, dish uuid) returns void
language plpgsql stable as $$
begin
  if (dish_in_reach(me, dish)).member_id = me.id then raise exception 'own_dish'; end if;
end $$;

create function dish_in_reach(me members, dish uuid) returns dishes
language plpgsql stable as $$
declare found_dish dishes;
begin
  select d.* into found_dish from dishes d join members m on m.id = d.member_id where d.id = dish and m.group_code = me.group_code;
  if found_dish.id is null then raise exception 'unknown_dish'; end if;
  return found_dish;
end $$;

create function read_feed(key text) returns jsonb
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
    'cookingOnly', room.food_rule = 'cooking' and today < (select any_food_from from settings),
    'anyFoodFrom', (select any_food_from from settings),
    'pushKey', (select push_public from settings),
    'pushOn', exists (select from push_subscriptions p where p.member_id = me.id),
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'hat', m.hat, 'closed', m.face_closed, 'open', m.face_open) order by m.agreed_at)
      from members m where m.group_code = room.code),
    'dishes', coalesce((select jsonb_agg(jsonb_build_object(
        'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
        'daysAgo', today - food_day(d.created_at, room.time_zone),
        'bites', coalesce((select jsonb_agg(b.member_id order by b.created_at) from bites b where b.dish_id = d.id), '[]'),
        'reviews', coalesce((select jsonb_agg(jsonb_build_object('who', r.member_id, 'kind', r.kind, 'words', r.words, 'recording', r.recording, 'levels', r.levels, 'at', r.created_at) order by r.created_at)
          from reviews r where r.dish_id = d.id), '[]')
      ) order by d.created_at desc)
      from dishes d join members m on m.id = d.member_id
      where m.group_code = room.code and food_day(d.created_at, room.time_zone) >= today - 3
        and not exists (select from events e where e.member_id = me.id and e.kind = 'reported' and e.dish_id = d.id)), '[]')
  );
end $$;

create function add_dish(key text, name text, source text, photo text) returns uuid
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
  if room.food_rule = 'cooking' and add_dish.source <> 'cooked' and today < (select any_food_from from settings) then raise exception 'cooking_only'; end if;
  insert into dishes (member_id, name, source, photo) values (me.id, trim(add_dish.name), add_dish.source, add_dish.photo) returning id into made;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', made, add_dish.source);
  return made;
end $$;

create function add_bite(key text, dish uuid) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  perform others_dish(me, dish);
  insert into bites (dish_id, member_id) values (dish, me.id) on conflict do nothing;
  if found then insert into events (member_id, kind, dish_id) values (me.id, 'bit', dish); end if;
end $$;

create function add_review(key text, dish uuid, kind text, words text, recording text, levels jsonb) returns text
language plpgsql volatile as $$
declare
  me members := who_is(key);
  replaced text;
begin
  perform others_dish(me, dish);
  select r.recording into replaced from reviews r where r.dish_id = dish and r.member_id = me.id for update;
  insert into reviews (dish_id, member_id, kind, words, recording, levels)
    values (dish, me.id, add_review.kind, add_review.words, add_review.recording, add_review.levels)
    on conflict (dish_id, member_id) do update set kind = excluded.kind, words = excluded.words, recording = excluded.recording, levels = excluded.levels, created_at = now();
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'reviewed', dish, add_review.kind);
  return replaced;
end $$;

create function remove_dish(key text, dish uuid) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  files text[];
begin
  select array_remove(array_agg(r.recording) || d.photo, null) into files from dishes d left join reviews r on r.dish_id = d.id where d.id = dish and d.member_id = me.id group by d.id;
  delete from dishes where id = dish and member_id = me.id;
  return coalesce(files, '{}');
end $$;

create function change_face(key text, hat text, face_closed text, face_open text) returns text[]
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  update members m set hat = change_face.hat, face_closed = change_face.face_closed, face_open = change_face.face_open where m.id = me.id;
  return array[me.face_closed, me.face_open];
end $$;

create function files_of(who uuid) returns text[]
language sql stable as $$
  select coalesce(array_agg(f), '{}') from (
    select unnest(array[face_closed, face_open]) f from members where id = who
    union select photo from dishes where member_id = who
    union select r.recording from reviews r join dishes d on d.id = r.dish_id where r.member_id = who or d.member_id = who
  ) x where f is not null
$$;

create function leave_test(key text) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  files text[] := files_of(me.id);
begin
  delete from members where id = me.id;
  return files;
end $$;

create function keep_push_keys(public_key text, private_key text) returns settings
language plpgsql volatile as $$
declare kept settings;
begin
  update settings set push_public = public_key, push_private = private_key where push_public is null and public_key is not null;
  select * into kept from settings;
  return kept;
end $$;

create function set_push(key text, endpoint text, keys jsonb) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  insert into push_subscriptions (endpoint, member_id, keys) values (set_push.endpoint, me.id, set_push.keys)
    on conflict on constraint push_subscriptions_pkey do update set member_id = excluded.member_id, keys = excluded.keys;
  insert into events (member_id, kind) values (me.id, 'push_on');
end $$;

create function drop_push(key text) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  delete from push_subscriptions p where p.member_id = me.id;
  insert into events (member_id, kind) values (me.id, 'push_off');
end $$;

create function tell_about(key text, dish uuid, about text) returns jsonb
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
      and case when about = 'told_review' then m.id = plate.member_id
        else (select count(*) from events e where e.member_id = m.id and e.kind = 'told_post' and food_day(e.at, zone) = food_day(now(), zone)) < 2 end
  ), logged as (
    insert into events (member_id, kind, dish_id) select id, about, dish from ears returning member_id
  )
  select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) into told from push_subscriptions p join logged on logged.member_id = p.member_id;
  return jsonb_build_object('from', me.name, 'dish', plate.name, 'to', coalesce(told, '[]'));
end $$;

create function forget_push(gone text) returns void
language sql volatile as $$ delete from push_subscriptions where endpoint = gone $$;

create view activity with (security_invoker = true) as
  select g.code, g.name as group_name, g.food_rule, g.practice, e.member_id, e.kind, e.dish_id, e.detail, e.at,
    food_day(e.at, g.time_zone) as day, food_day(e.at, g.time_zone) - s.starts_on + 1 as test_day
  from events e join members m on m.id = e.member_id join groups g on g.code = m.group_code cross join settings s;

create view week_four with (security_invoker = true) as
  select g.name as group_name, g.food_rule,
    (select count(*) from members m where m.group_code = g.code) as members,
    count(distinct a.member_id) as members_active, count(distinct a.day) as days_active,
    count(distinct a.member_id) >= 3 and count(distinct a.day) >= 4 as still_going
  from groups g left join activity a on a.code = g.code and a.kind in ('posted', 'reviewed') and a.test_day between 22 and 28
  where not g.practice group by g.code;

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
    count(*) filter (where r.first_at <= d.created_at + interval '1 day') as reviewed_within_a_day
  from dishes d join members m on m.id = d.member_id join groups g on g.code = m.group_code
  left join lateral (select min(e.at) as first_at from events e where e.dish_id = d.id and e.kind = 'reviewed' and e.member_id <> d.member_id) r on true
  where not g.practice and d.created_at < now() - interval '1 day' group by g.code;

create view food_switch with (security_invoker = true) as
  select g.name as group_name, g.food_rule,
    round(count(*) filter (where a.test_day between 1 and 14)::numeric / nullif((select count(*) from members m where m.group_code = g.code), 0), 1) as dishes_each_days_1_to_14,
    round(count(*) filter (where a.test_day between 15 and 28)::numeric / nullif((select count(*) from members m where m.group_code = g.code), 0), 1) as dishes_each_days_15_to_28
  from groups g left join activity a on a.code = g.code and a.kind = 'posted'
  where not g.practice group by g.code;

do $$
declare thing text;
begin
  foreach thing in array array['settings', 'groups', 'members', 'dishes', 'bites', 'reviews', 'push_subscriptions', 'events'] loop
    execute format('alter table %I enable row level security', thing);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
