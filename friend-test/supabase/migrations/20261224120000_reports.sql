create table reports (
  id uuid primary key default gen_random_uuid(),
  made_at timestamptz not null default now(),
  handled_at timestamptz,
  group_code text not null,
  reporter uuid not null,
  reporter_name text not null,
  about text not null check (about in ('dish', 'review', 'comeback', 'chef')),
  who uuid not null,
  who_name text not null,
  dish uuid,
  comeback uuid,
  words text,
  file text
);

create table hidden (
  member_id uuid not null references members on delete cascade,
  about text not null check (about in ('dish', 'review', 'comeback', 'chef')),
  target text not null,
  primary key (member_id, about, target)
);

alter table settings add column alerts_to uuid references members on delete set null;
alter table reports enable row level security;
alter table hidden enable row level security;

create function is_hidden(viewer uuid, about text, target text) returns boolean
language sql stable as $$
  select exists (select from hidden h where h.member_id = viewer and h.about = is_hidden.about and h.target = is_hidden.target)
$$;

create function thing_in_reach(me members, about text, dish uuid, who uuid, comeback uuid) returns jsonb
language plpgsql stable as $$
declare found_thing jsonb;
begin
  if about = 'chef' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', m.name, 'file', m.face_open, 'target', m.id) into found_thing
      from members m where m.id = thing_in_reach.who and m.group_code = me.group_code;
  else
    perform dish_in_reach(me, dish);
  end if;
  if about = 'dish' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', d.name, 'file', d.photo, 'target', d.id) into found_thing
      from dishes d join members m on m.id = d.member_id where d.id = thing_in_reach.dish;
  elsif about = 'review' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', r.words, 'file', r.recording, 'target', r.dish_id || ':' || r.member_id) into found_thing
      from reviews r join members m on m.id = r.member_id where r.dish_id = thing_in_reach.dish and r.member_id = thing_in_reach.who;
  elsif about = 'comeback' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', c.words, 'file', c.recording, 'target', c.id) into found_thing
      from comebacks c join members m on m.id = c.member_id where c.id = thing_in_reach.comeback and c.dish_id = thing_in_reach.dish;
  end if;
  if found_thing is null or (found_thing ->> 'who')::uuid = me.id then raise exception 'unknown_thing'; end if;
  return found_thing;
end $$;

create function hide(key text, about text, dish uuid default null, who uuid default null, comeback uuid default null) returns void
language plpgsql volatile as $$
declare
  me members := who_is(key);
  thing jsonb := thing_in_reach(me, about, dish, who, comeback);
begin
  insert into hidden (member_id, about, target) values (me.id, hide.about, thing ->> 'target') on conflict do nothing;
end $$;

create function show_chef(key text, who uuid) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  delete from hidden h where h.member_id = me.id and h.about = 'chef' and h.target = show_chef.who::text;
end $$;

create function report(key text, about text, dish uuid default null, who uuid default null, comeback uuid default null) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  thing jsonb := thing_in_reach(me, about, dish, who, comeback);
begin
  insert into reports (group_code, reporter, reporter_name, about, who, who_name, dish, comeback, words, file)
    values (me.group_code, me.id, me.name, report.about, (thing ->> 'who')::uuid, thing ->> 'who_name', report.dish, report.comeback, thing ->> 'words', thing ->> 'file');
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'reported', case when about = 'dish' then report.dish end, report.about);
  if about <> 'chef' then perform hide(key, about, dish, who, comeback); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p join settings s on s.alerts_to = p.member_id), '[]');
end $$;

create function remove_review(key text, dish uuid) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  mine reviews;
  files text[];
begin
  select * into mine from reviews r where r.dish_id = remove_review.dish and r.member_id = me.id for update;
  if mine.dish_id is null then return '{}'; end if;
  files := array_remove(clear_thread(dish, me.id) || mine.recording, null);
  delete from reviews r where r.dish_id = remove_review.dish and r.member_id = me.id;
  return files;
end $$;

create function take_down(report uuid) returns text[]
language plpgsql volatile as $$
declare
  it reports;
  cook text;
  sound text;
  files text[] := '{}';
begin
  select * into it from reports r where r.id = take_down.report;
  select m.chef_key into cook from members m where m.id = it.who;
  if it.about = 'dish' and cook is not null then
    files := remove_dish(cook, it.dish);
  elsif it.about = 'review' and cook is not null then
    files := remove_review(cook, it.dish);
  elsif it.about = 'comeback' then
    delete from comebacks c where c.id = it.comeback returning c.recording into sound;
    files := array_remove(array[sound], null);
  end if;
  update reports r set handled_at = now() where r.id = it.id;
  return files;
end $$;

create function plate_for(viewer uuid, d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select plate_of(d, today, zone) || jsonb_build_object('reviews', coalesce((
    select jsonb_agg(r || jsonb_build_object('comebacks', coalesce((
        select jsonb_agg(c order by at) from jsonb_array_elements(r -> 'comebacks') with ordinality as t(c, at)
        where not is_hidden(viewer, 'comeback', c ->> 'id') and not is_hidden(viewer, 'chef', c ->> 'who')), '[]')) order by place)
    from jsonb_array_elements(plate_of(d, today, zone) -> 'reviews') with ordinality as x(r, place)
    where not is_hidden(viewer, 'review', d.id || ':' || (r ->> 'who')) and not is_hidden(viewer, 'chef', r ->> 'who')), '[]'))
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
    'hidden', coalesce((select jsonb_agg(h.target order by h.target) from hidden h where h.member_id = me.id and h.about = 'chef'), '[]'),
    'members', (select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'hat', m.hat, 'closed', m.face_closed, 'open', m.face_open) order by m.agreed_at)
      from members m where m.group_code = room.code),
    'dishes', coalesce((select jsonb_agg(plate_for(me.id, d, today, room.time_zone) order by d.created_at desc)
      from dishes d join members m on m.id = d.member_id
      where m.group_code = room.code and food_day(d.created_at, room.time_zone) >= today - 3
        and not is_hidden(me.id, 'dish', d.id::text) and not is_hidden(me.id, 'chef', d.member_id::text)
        and not exists (select from events e where e.member_id = me.id and e.kind = 'reported' and e.dish_id = d.id)), '[]')
  );
end $$;

create or replace function past_dishes(key text) returns jsonb
language plpgsql stable as $$
declare
  me members := who_is(key);
  zone text := (select g.time_zone from groups g where g.code = me.group_code);
begin
  return coalesce((select jsonb_agg(plate_for(me.id, d, food_day(now(), zone), zone) order by d.created_at desc) from dishes d where d.member_id = me.id), '[]');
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
      and case when about = 'told_review' then m.id = plate.member_id
        else (select count(*) from events e where e.member_id = m.id and e.kind = 'told_post' and food_day(e.at, zone) = food_day(now(), zone)) < 2 end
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
  if ear = me.id or not exists (select from push_subscriptions p where p.member_id = ear)
    or is_hidden(ear, 'chef', me.id::text) or is_hidden(ear, 'chef', plate.member_id::text) or is_hidden(ear, 'dish', dish::text) or is_hidden(ear, 'review', dish || ':' || tell_comeback.review_by)
  then return jsonb_build_object('to', '[]'::jsonb); end if;
  insert into events (member_id, kind, dish_id) values (ear, 'told_comeback', dish);
  return jsonb_build_object('from', me.name, 'dish', plate.name, 'to', (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p where p.member_id = ear));
end $$;

revoke all on reports, hidden from anon, authenticated;
grant all on reports, hidden to service_role;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
