create or replace function add_sized_bite(key text, dish uuid, size text) returns void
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
  if (select count(*) >= 3 and bool_and(exists (select from bites b where b.dish_id = dish and b.member_id = m.id)) from members m where m.group_code = me.group_code and m.id <> plate.member_id) then
    insert into events (member_id, kind, dish_id) values (me.id, 'cleaned_plate', dish);
  end if;
end $$;
