alter table dishes add column setting jsonb not null default '[]' check (jsonb_typeof(setting) = 'array' and jsonb_array_length(setting) <= 4);
alter table dishes add column story_kind text check (story_kind in ('voice', 'typed'));
alter table dishes add column story_words text check (char_length(story_words) <= 300);
alter table dishes add column story_recording text;
alter table dishes add column story_levels jsonb;
alter table reports add column more text[] not null default '{}';
alter table reports drop constraint reports_about_check;
alter table reports add constraint reports_about_check check (about in ('dish', 'review', 'comeback', 'chef', 'photo'));
alter table hidden drop constraint hidden_about_check;
alter table hidden add constraint hidden_about_check check (about in ('dish', 'review', 'comeback', 'chef', 'photo'));

alter table reviews drop constraint reviews_words_check;
alter table reviews add constraint reviews_words_check check (char_length(words) <= 300);
alter table comebacks drop constraint comebacks_words_check;
alter table comebacks add constraint comebacks_words_check check (char_length(words) <= 300);

create function setting_files(setting jsonb) returns text[]
language sql immutable as $$
  select coalesce(array_agg(thing ->> 'photo') filter (where thing ? 'photo'), '{}') from jsonb_array_elements(setting) thing
$$;

create function setting_words(setting jsonb) returns text
language sql immutable as $$
  select string_agg(nullif(concat_ws(' ', thing ->> 'name', thing ->> 'from', thing ->> 'total', thing ->> 'caption'), ''), ' / ') from jsonb_array_elements(setting) thing
$$;

create or replace function plate_of(d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
    'plate', d.plate, 'stickers', d.stickers, 'setting', d.setting,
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

drop function post_dish(text, text, text, text, text, uuid);
create function post_dish(key text, name text, source text, photo text, plate text default null, post_id uuid default null, setting jsonb default '[]',
  story_kind text default null, story_words text default null, story_recording text default null, story_levels jsonb default null) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  room groups;
  mine dishes;
begin
  perform from members m where m.id = me.id for no key update;
  select * into room from groups g where g.code = me.group_code;
  if room.food_rule = 'cooking' and post_dish.source <> 'cooked' then raise exception 'cooking_only'; end if;
  select * into mine from dishes d where d.member_id = me.id and d.post_id = post_dish.post_id;
  if mine.id is not null then
    update dishes d set name = trim(post_dish.name), source = post_dish.source, photo = post_dish.photo, plate = post_dish.plate, setting = post_dish.setting,
      story_kind = post_dish.story_kind, story_words = post_dish.story_words, story_recording = post_dish.story_recording, story_levels = post_dish.story_levels where d.id = mine.id;
    return jsonb_build_object('id', mine.id, 'repeat', true, 'replaced', to_jsonb(array[mine.photo, mine.story_recording] || setting_files(mine.setting)));
  end if;
  insert into dishes (member_id, name, source, photo, plate, post_id, setting, story_kind, story_words, story_recording, story_levels)
    values (me.id, trim(post_dish.name), post_dish.source, post_dish.photo, post_dish.plate, post_dish.post_id, post_dish.setting,
      post_dish.story_kind, post_dish.story_words, post_dish.story_recording, post_dish.story_levels) returning * into mine;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', mine.id, post_dish.source);
  return jsonb_build_object('id', mine.id, 'repeat', false, 'replaced', '[]'::jsonb);
end $$;

create or replace function remove_dish(key text, dish uuid) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  files text[];
begin
  select array_agg(f) into files from (
    select unnest(array[d.photo, d.story_recording] || setting_files(d.setting)) f from dishes d where d.id = dish and d.member_id = me.id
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
    union select unnest(array[photo, story_recording] || setting_files(setting)) from dishes where member_id = who
    union select r.recording from reviews r join dishes d on d.id = r.dish_id where r.member_id = who or d.member_id = who
    union select c.recording from comebacks c join dishes d on d.id = c.dish_id where who in (c.member_id, c.review_by, d.member_id)
  ) x where f is not null
$$;

create or replace function thing_in_reach(me members, about text, dish uuid, who uuid, comeback uuid) returns jsonb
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
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', concat_ws(' / ', nullif(d.name, ''), setting_words(d.setting), d.story_words), 'file', d.photo, 'more', array_remove(setting_files(d.setting) || d.story_recording, null), 'target', d.id) into found_thing
      from dishes d join members m on m.id = d.member_id where d.id = thing_in_reach.dish;
  elsif about = 'photo' then
    select jsonb_build_object('who', m.id, 'who_name', m.name, 'words', t ->> 'caption', 'file', t ->> 'photo', 'target', d.id) into found_thing
      from dishes d join members m on m.id = d.member_id cross join jsonb_array_elements(d.setting) t where d.id = thing_in_reach.dish and t ->> 'kind' = 'photo';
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

create or replace function report(key text, about text, dish uuid default null, who uuid default null, comeback uuid default null) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  thing jsonb := thing_in_reach(me, about, dish, who, comeback);
begin
  insert into reports (group_code, reporter, reporter_name, about, who, who_name, dish, comeback, words, file, more)
    values (me.group_code, me.id, me.name, report.about, (thing ->> 'who')::uuid, thing ->> 'who_name', report.dish, report.comeback, thing ->> 'words', thing ->> 'file', array(select jsonb_array_elements_text(thing -> 'more')));
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'reported', case when about = 'dish' then report.dish end, report.about);
  if about <> 'chef' then perform hide(key, about, dish, who, comeback); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p join settings s on s.alerts_to = p.member_id), '[]');
end $$;

create function remove_photo(key text, dish uuid) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  mine dishes;
begin
  select * into mine from dishes d where d.id = remove_photo.dish and d.member_id = me.id for update;
  if mine.id is null then return '{}'; end if;
  update dishes d set setting = coalesce((select jsonb_agg(t order by place) from jsonb_array_elements(mine.setting) with ordinality as x(t, place) where t ->> 'kind' <> 'photo'), '[]') where d.id = mine.id;
  return array(select t ->> 'photo' from jsonb_array_elements(mine.setting) t where t ->> 'kind' = 'photo');
end $$;

create or replace function take_down(report uuid) returns text[]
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
  elsif it.about = 'photo' and cook is not null then
    files := remove_photo(cook, it.dish);
  elsif it.about = 'review' and cook is not null then
    files := remove_review(cook, it.dish);
  elsif it.about = 'comeback' then
    delete from comebacks c where c.id = it.comeback returning c.recording into sound;
    files := array_remove(array[sound], null);
  end if;
  update reports r set handled_at = now() where r.id = it.id;
  return files;
end $$;

create or replace function plate_for(viewer uuid, d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select plate_of(d, today, zone) || jsonb_build_object(
    'setting', coalesce((select jsonb_agg(t order by place) from jsonb_array_elements(d.setting) with ordinality as s(t, place)
      where t ->> 'kind' <> 'photo' or not is_hidden(viewer, 'photo', d.id::text)), '[]'),
    'reviews', coalesce((
    select jsonb_agg(r || jsonb_build_object('comebacks', coalesce((
        select jsonb_agg(c order by at) from jsonb_array_elements(r -> 'comebacks') with ordinality as t(c, at)
        where not is_hidden(viewer, 'comeback', c ->> 'id') and not is_hidden(viewer, 'chef', c ->> 'who')), '[]')) order by place)
    from jsonb_array_elements(plate_of(d, today, zone) -> 'reviews') with ordinality as x(r, place)
    where not is_hidden(viewer, 'review', d.id || ':' || (r ->> 'who')) and not is_hidden(viewer, 'chef', r ->> 'who')), '[]'))
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
