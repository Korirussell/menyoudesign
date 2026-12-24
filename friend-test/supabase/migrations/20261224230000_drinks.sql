alter table dishes add column serving text not null default 'food' check (serving in ('food', 'drink'));

create or replace function plate_of(d dishes, today date, zone text) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', d.id, 'who', d.member_id, 'name', d.name, 'source', d.source, 'photo', d.photo, 'at', d.created_at,
    'plate', d.plate, 'stickers', d.stickers, 'setting', d.setting, 'serving', d.serving,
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

drop function post_dish(text, text, text, text, text, uuid, jsonb, text, text, text, jsonb);
create function post_dish(key text, name text, source text, photo text, plate text default null, post_id uuid default null, setting jsonb default '[]',
  story_kind text default null, story_words text default null, story_recording text default null, story_levels jsonb default null, serving text default 'food') returns jsonb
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
    update dishes d set name = trim(post_dish.name), source = post_dish.source, photo = post_dish.photo, plate = post_dish.plate, setting = post_dish.setting, serving = post_dish.serving,
      story_kind = post_dish.story_kind, story_words = post_dish.story_words, story_recording = post_dish.story_recording, story_levels = post_dish.story_levels where d.id = mine.id;
    return jsonb_build_object('id', mine.id, 'repeat', true, 'replaced', to_jsonb(array[mine.photo, mine.story_recording] || setting_files(mine.setting)));
  end if;
  insert into dishes (member_id, name, source, photo, plate, post_id, setting, story_kind, story_words, story_recording, story_levels, serving)
    values (me.id, trim(post_dish.name), post_dish.source, post_dish.photo, post_dish.plate, post_dish.post_id, post_dish.setting,
      post_dish.story_kind, post_dish.story_words, post_dish.story_recording, post_dish.story_levels, post_dish.serving) returning * into mine;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', mine.id, post_dish.source);
  return jsonb_build_object('id', mine.id, 'repeat', false, 'replaced', '[]'::jsonb);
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
    where not is_hidden(due.member_id, 'chef', m.id::text) and exists (select from push_subscriptions p where p.member_id = due.member_id)
    group by due.id, due.member_id, due.name, due.serving
  ), logged as (
    insert into events (member_id, kind, dish_id) select member_id, 'told_chomps', id from eaten
  )
  select jsonb_agg(jsonb_build_object('dish', e.id, 'name', e.name, 'serving', e.serving, 'friends', e.friends,
    'to', (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) from push_subscriptions p where p.member_id = e.member_id))) into notes from eaten e;
  return coalesce(notes, '[]');
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
