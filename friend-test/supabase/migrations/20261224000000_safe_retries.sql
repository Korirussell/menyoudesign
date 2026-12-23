alter table members add column join_id uuid;
create unique index on members (group_code, join_id);
alter table dishes add column post_id uuid;
create unique index on dishes (member_id, post_id);

create function join_once(code text, name text, hat text, face_closed text, face_open text, join_id uuid default null) returns jsonb
language plpgsql volatile as $$
declare
  room groups;
  me members;
begin
  select * into room from groups g where g.code = upper(join_once.code) for update;
  if room.code is null then raise exception 'unknown_group'; end if;
  select * into me from members m where m.group_code = room.code and m.join_id = join_once.join_id;
  if me.id is not null then
    update members m set name = trim(join_once.name), hat = join_once.hat, face_closed = join_once.face_closed, face_open = join_once.face_open where m.id = me.id;
    return jsonb_build_object('key', me.chef_key, 'replaced', jsonb_build_array(me.face_closed, me.face_open));
  end if;
  if (select count(*) from members m where m.group_code = room.code) >= 8 then raise exception 'group_full'; end if;
  insert into members (group_code, chef_key, name, hat, face_closed, face_open, join_id)
    values (room.code, random_code(12), trim(join_once.name), join_once.hat, join_once.face_closed, join_once.face_open, join_once.join_id) returning * into me;
  insert into events (member_id, kind) values (me.id, 'joined');
  return jsonb_build_object('key', me.chef_key, 'replaced', '[]'::jsonb);
end $$;

create function post_dish(key text, name text, source text, photo text, plate text default null, post_id uuid default null) returns jsonb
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
    update dishes d set name = trim(post_dish.name), source = post_dish.source, photo = post_dish.photo, plate = post_dish.plate where d.id = mine.id;
    return jsonb_build_object('id', mine.id, 'repeat', true, 'replaced', jsonb_build_array(mine.photo));
  end if;
  insert into dishes (member_id, name, source, photo, plate, post_id)
    values (me.id, trim(post_dish.name), post_dish.source, post_dish.photo, post_dish.plate, post_dish.post_id) returning * into mine;
  insert into events (member_id, kind, dish_id, detail) values (me.id, 'posted', mine.id, post_dish.source);
  return jsonb_build_object('id', mine.id, 'repeat', false, 'replaced', '[]'::jsonb);
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
