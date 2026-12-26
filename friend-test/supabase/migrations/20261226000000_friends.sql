alter table events drop constraint events_kind_check;
alter table events add constraint events_kind_check check (kind in ('joined', 'opened', 'posted', 'bit', 'reviewed', 'played', 'told_post', 'told_review', 'tapped_push', 'push_on', 'push_off', 'reported', 'looked_back', 'searched', 'invited', 'came_back', 'told_comeback', 'swatted', 'cleaned_plate', 'garnished', 'told_chomps', 'told_devour',
  'looked_up', 'asked_friend', 'made_friend', 'made_group', 'joined_group', 'left_group', 'told_ask', 'told_yes', 'told_invite'));

alter table settings add column most_joins_an_hour int not null default 60;
alter table settings add column most_knocks_an_hour int not null default 120;
alter table members add column username text unique check (username ~ '^[a-z0-9_]{3,20}$');
alter table members add column sounds jsonb check (jsonb_typeof(sounds) = 'object' and sounds ?& array['ba', 'ki', 'mo']);
alter table members add column squeak int not null default 45 check (squeak between 0 and 100);
alter table members add column findable boolean not null default true;
alter table members add column time_zone text not null default 'America/Chicago';
update members m set time_zone = g.time_zone from groups g where g.code = m.group_code;
drop index members_group_code_join_id_idx;
create unique index on members (join_id);

alter table groups add column by_code boolean not null default true;
alter table groups add column make_id uuid unique;

create table seats (
  group_code text not null references groups on delete cascade,
  member_id uuid not null references members on delete cascade,
  invited_by uuid references members on delete set null,
  asked_at timestamptz not null default now(),
  joined_at timestamptz,
  primary key (group_code, member_id)
);
create index on seats (member_id);

create table friendships (
  low uuid not null references members on delete cascade,
  high uuid not null references members on delete cascade,
  asked_by uuid not null,
  asked_at timestamptz not null default now(),
  accepted_at timestamptz,
  refused_by uuid,
  primary key (low, high),
  check (low < high),
  check (asked_by in (low, high)),
  check (refused_by in (low, high)),
  check (accepted_at is null or refused_by is null)
);
create index on friendships (high);

create table friend_codes (
  code text primary key,
  member_id uuid not null references members on delete cascade,
  kind text not null check (kind in ('scan', 'link')),
  ends_at timestamptz
);
create unique index on friend_codes (member_id) where kind = 'link';
create index on friend_codes (member_id);

create table blocks (
  member_id uuid not null references members on delete cascade,
  who uuid not null references members on delete cascade,
  primary key (member_id, who)
);
create index on blocks (who);

create table knocks (
  who text not null,
  at timestamptz not null default now()
);
create index on knocks (who, at);
create index on knocks (at);

insert into seats (group_code, member_id, asked_at, joined_at) select group_code, id, agreed_at, agreed_at from members;
insert into friendships (low, high, asked_by, asked_at, accepted_at)
  select a.id, b.id, a.id, greatest(a.agreed_at, b.agreed_at), greatest(a.agreed_at, b.agreed_at) from members a join members b on b.group_code = a.group_code and a.id < b.id;

do $$
declare thing text;
begin
  foreach thing in array array['seats', 'friendships', 'friend_codes', 'blocks', 'knocks'] loop
    execute format('alter table %I enable row level security', thing);
    execute format('revoke all on %I from anon, authenticated', thing);
    execute format('grant all on %I to service_role', thing);
  end loop;
end $$;

create function friends_of(who uuid) returns uuid[]
language sql stable as $$
  select coalesce(array_agg(case when f.low = who then f.high else f.low end), '{}') from friendships f where who in (f.low, f.high) and f.accepted_at is not null
$$;

create function are_blocked(one uuid, other uuid) returns boolean
language sql stable as $$
  select exists (select from blocks b where (b.member_id, b.who) in ((one, other), (other, one)))
$$;

create function share_group(one uuid, other uuid) returns boolean
language sql stable as $$
  select exists (select from seats a join seats b on b.group_code = a.group_code where a.member_id = one and b.member_id = other and a.joined_at is not null and b.joined_at is not null)
$$;

create function circle(who uuid) returns uuid[]
language sql stable as $$
  select array_agg(x) from (
    select who as x
    union select unnest(friends_of(who))
    union select b.member_id from seats a join seats b on b.group_code = a.group_code where a.member_id = who and a.joined_at is not null and b.joined_at is not null
  ) near where not are_blocked(who, x)
$$;

create function standing(viewer uuid, who uuid) returns text
language sql stable as $$
  select coalesce((select case
      when f.accepted_at is not null then 'friends'
      when f.asked_by = viewer and f.refused_by is distinct from viewer then 'asked'
      when f.asked_by = who and f.refused_by is null then 'asks'
    end from friendships f where f.low = least(viewer, who) and f.high = greatest(viewer, who)), 'none')
$$;

create function card_of(viewer uuid, m members) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', m.id, 'name', m.name, 'username', m.username, 'hat', m.hat, 'standing', standing(viewer, m.id),
    'common', (select count(*) from unnest(friends_of(viewer)) x where x = any(friends_of(m.id)) and not are_blocked(m.id, x)))
$$;

create function count_today(who uuid, what text, span interval) returns bigint
language sql stable as $$
  select count(*) from events e where e.member_id = who and e.kind = what and e.at > now() - span
$$;

create function safe_zone(zone text) returns text
language sql stable as $$
  select coalesce((select z.name from pg_timezone_names z where z.name = zone), 'America/Chicago')
$$;

create function knock(address text) returns void
language plpgsql volatile as $$
declare visitor text;
begin
  select encode(extensions.digest(s.timer_secret || address, 'sha256'), 'hex') into visitor from settings s;
  delete from knocks k where k.at < now() - interval '1 hour';
  if (select count(*) from knocks k where k.who = visitor) >= (select most_knocks_an_hour from settings) then raise exception 'slow_down'; end if;
  insert into knocks (who) values (visitor);
end $$;

create function room_for_one_more() returns void
language plpgsql stable as $$
begin
  if (select count(*) from events e where e.kind = 'joined' and e.at > now() - interval '1 hour') >= (select most_joins_an_hour from settings) then raise exception 'busy_kitchen'; end if;
end $$;

create function name_is_free(username text, join_id uuid) returns void
language plpgsql stable as $$
begin
  if name_is_free.username !~ '^[a-z0-9_]{3,20}$' then raise exception 'bad_username'; end if;
  if exists (select from members m where m.username = name_is_free.username and m.join_id is distinct from name_is_free.join_id) then raise exception 'username_taken'; end if;
end $$;

create function sign_up(name text, hat text, face_closed text, face_open text, username text, time_zone text, join_id uuid) returns jsonb
language plpgsql volatile as $$
declare me members;
begin
  perform pg_advisory_xact_lock(hashtextextended(join_id::text, 0));
  perform name_is_free(username, join_id);
  select * into me from members m where m.join_id = sign_up.join_id;
  if me.id is not null then
    update members m set name = trim(sign_up.name), hat = sign_up.hat, face_closed = sign_up.face_closed, face_open = sign_up.face_open, username = sign_up.username where m.id = me.id;
    return jsonb_build_object('key', me.chef_key, 'replaced', jsonb_build_array(me.face_closed, me.face_open));
  end if;
  perform room_for_one_more();
  insert into members (chef_key, name, hat, face_closed, face_open, username, time_zone, join_id)
    values (random_code(20), trim(sign_up.name), sign_up.hat, sign_up.face_closed, sign_up.face_open, sign_up.username, safe_zone(sign_up.time_zone), sign_up.join_id) returning * into me;
  insert into events (member_id, kind) values (me.id, 'joined');
  return jsonb_build_object('key', me.chef_key, 'replaced', '[]'::jsonb);
exception when unique_violation then raise exception 'username_taken';
end $$;

create function pick_username(key text, username text) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  if pick_username.username !~ '^[a-z0-9_]{3,20}$' then raise exception 'bad_username'; end if;
  update members m set username = pick_username.username where m.id = me.id;
exception when unique_violation then raise exception 'username_taken';
end $$;

create function set_sounds(key text, sounds jsonb, dropped text[] default '{}') returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  old jsonb;
  kept jsonb;
begin
  select m.sounds into old from members m where m.id = me.id for update;
  kept := (coalesce(old, '{}') - dropped) || set_sounds.sounds;
  if not kept ?& array['ba', 'ki', 'mo'] then raise exception 'first_three'; end if;
  update members m set sounds = kept where m.id = me.id;
  return array(select unnest(sound_files(old)) except select unnest(sound_files(kept)));
end $$;

create function drop_sounds(key text) returns text[]
language plpgsql volatile as $$
declare
  me members := who_is(key);
  old jsonb;
begin
  select m.sounds into old from members m where m.id = me.id for update;
  update members m set sounds = null where m.id = me.id;
  return sound_files(old);
end $$;

create function set_squeak(key text, squeak int) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  update members m set squeak = set_squeak.squeak where m.id = me.id;
end $$;

create function sound_files(sounds jsonb) returns text[]
language sql immutable as $$
  select coalesce(array_agg(value order by key), '{}') from jsonb_each_text(coalesce(sounds, '{}'))
$$;

create function set_findable(key text, findable boolean) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  update members m set findable = set_findable.findable where m.id = me.id;
end $$;

create function find_people(key text, words text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  wanted text := lower(ltrim(trim(words), '@'));
begin
  if count_today(me.id, 'looked_up', '1 hour') >= 120 then raise exception 'slow_down'; end if;
  insert into events (member_id, kind) values (me.id, 'looked_up');
  if char_length(wanted) < 3 then return '[]'; end if;
  return coalesce((select jsonb_agg(found.card order by found.exact desc, (found.card ->> 'common')::int desc, found.username) from (
    select card_of(me.id, m) as card, m.username = wanted as exact, m.username from members m
    where m.username is not null and m.id <> me.id and not are_blocked(me.id, m.id)
      and (m.findable or m.id = any(friends_of(me.id)))
      and (starts_with(m.username, wanted) or starts_with(lower(m.name), wanted))
    order by m.username = wanted desc, m.username limit 10
  ) found), '[]');
end $$;

create function make_friends(one uuid, other uuid) returns void
language sql volatile as $$
  insert into friendships (low, high, asked_by, accepted_at) values (least(one, other), greatest(one, other), one, now())
    on conflict (low, high) do update set accepted_at = coalesce(friendships.accepted_at, now()), refused_by = null
$$;

create function ask_friend(me members, who uuid, invited boolean) returns jsonb
language plpgsql volatile as $$
declare
  them members;
  tie friendships;
begin
  select * into them from members m where m.id = ask_friend.who;
  if them.id is null or them.id = me.id or are_blocked(me.id, them.id) then raise exception 'unknown_person'; end if;
  select * into tie from friendships f where f.low = least(me.id, them.id) and f.high = greatest(me.id, them.id) for update;
  if tie.accepted_at is not null then return jsonb_build_object('who', them.id, 'name', them.name, 'standing', 'friends'); end if;
  if tie.asked_by = them.id and tie.refused_by is null then
    perform make_friends(them.id, me.id);
    insert into events (member_id, kind) values (me.id, 'made_friend');
    return jsonb_build_object('who', them.id, 'name', them.name, 'standing', 'friends', 'tell', 'told_yes');
  end if;
  if tie.asked_by = me.id and tie.refused_by is distinct from me.id then return jsonb_build_object('who', them.id, 'name', them.name, 'standing', 'asked'); end if;
  if tie.low is null and not invited and not them.findable and not them.id = any(circle(me.id)) then raise exception 'unknown_person'; end if;
  if count_today(me.id, 'asked_friend', '1 day') >= 30 then raise exception 'slow_down'; end if;
  insert into events (member_id, kind) values (me.id, 'asked_friend');
  if tie.low is not null then
    update friendships f set asked_by = me.id, asked_at = now(), refused_by = nullif(f.refused_by, me.id) where f.low = tie.low and f.high = tie.high;
  else
    insert into friendships (low, high, asked_by) values (least(me.id, them.id), greatest(me.id, them.id), me.id) on conflict do nothing;
    if not found then return ask_friend(me, who, invited); end if;
  end if;
  return jsonb_build_object('who', them.id, 'name', them.name, 'standing', 'asked', 'tell', case when tie.refused_by is distinct from them.id then 'told_ask' end);
end $$;

create function befriend(key text, who uuid) returns jsonb
language plpgsql volatile as $$
begin
  return ask_friend(who_is(key), who, false);
end $$;

create function let_go(key text, who uuid) returns void
language plpgsql volatile as $$
declare
  me members := who_is(key);
  tie friendships;
begin
  select * into tie from friendships f where f.low = least(me.id, let_go.who) and f.high = greatest(me.id, let_go.who) for update;
  if tie.low is null or (tie.accepted_at is null and tie.asked_by <> me.id and tie.refused_by = let_go.who) then return; end if;
  if tie.accepted_at is null and tie.asked_by = me.id then
    if tie.refused_by is null then delete from friendships f where f.low = tie.low and f.high = tie.high;
    else update friendships f set asked_by = tie.refused_by where f.low = tie.low and f.high = tie.high; end if;
    return;
  end if;
  update friendships f set accepted_at = null, refused_by = me.id, asked_by = case when tie.accepted_at is null then f.asked_by else me.id end where f.low = tie.low and f.high = tie.high;
  if tie.accepted_at is not null then
    perform stop_waiting(me.id, let_go.who);
    perform stop_waiting(let_go.who, me.id);
  end if;
end $$;

create function block(key text, who uuid) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  if me.id = block.who or not exists (select from members m where m.id = block.who) then raise exception 'unknown_person'; end if;
  insert into blocks (member_id, who) values (me.id, block.who) on conflict do nothing;
  delete from friendships f where f.low = least(me.id, block.who) and f.high = greatest(me.id, block.who) and f.refused_by is distinct from block.who;
  delete from seats s where s.joined_at is null and (s.member_id, s.invited_by) in ((me.id, block.who), (block.who, me.id));
  perform stop_waiting(me.id, block.who);
  perform stop_waiting(block.who, me.id);
end $$;

create function unblock(key text, who uuid) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  delete from blocks b where b.member_id = me.id and b.who = unblock.who;
end $$;

create function make_code(key text, kind text, fresh boolean default false) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  made friend_codes;
begin
  perform from members m where m.id = me.id for no key update;
  delete from friend_codes c where c.member_id = me.id and (c.ends_at < now() or (fresh and c.kind = 'link' and make_code.kind = 'link'));
  if make_code.kind = 'link' then select * into made from friend_codes c where c.member_id = me.id and c.kind = 'link'; end if;
  if made.code is null then
    if (select count(*) from friend_codes c where c.member_id = me.id) >= 60 then raise exception 'slow_down'; end if;
    insert into friend_codes (code, member_id, kind, ends_at) values (random_code(case when make_code.kind = 'link' then 8 else 20 end), me.id, make_code.kind, case when make_code.kind = 'scan' then now() + interval '10 minutes' end) returning * into made;
  end if;
  return jsonb_build_object('code', made.code, 'endsAt', made.ends_at);
end $$;

create function whose_code(code text) returns jsonb
language sql stable as $$
  select jsonb_build_object('name', m.name, 'username', m.username, 'hat', m.hat, 'kind', c.kind)
  from friend_codes c join members m on m.id = c.member_id where c.code = upper(whose_code.code) and (c.ends_at is null or c.ends_at > now())
$$;

create function use_code(key text, code text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  held friend_codes;
begin
  select * into held from friend_codes c where c.code = upper(use_code.code) and (c.ends_at is null or c.ends_at > now());
  if held.code is null or are_blocked(me.id, held.member_id) then raise exception 'unknown_code'; end if;
  if held.member_id = me.id then raise exception 'own_code'; end if;
  if held.kind = 'link' or held.member_id = any(friends_of(me.id)) then return ask_friend(me, held.member_id, true); end if;
  perform make_friends(me.id, held.member_id);
  insert into events (member_id, kind) values (me.id, 'made_friend');
  return jsonb_build_object('who', held.member_id, 'name', (select m.name from members m where m.id = held.member_id), 'standing', 'friends', 'tell', 'told_yes');
end $$;

create function seated(me members, room text) returns groups
language plpgsql stable as $$
declare found_room groups;
begin
  select g.* into found_room from groups g join seats s on s.group_code = g.code where g.code = room and s.member_id = me.id and s.joined_at is not null;
  if found_room.code is null then raise exception 'unknown_group'; end if;
  return found_room;
end $$;

create function seat_friends(me members, room text, who uuid[]) returns uuid[]
language plpgsql volatile as $$
declare added uuid[];
begin
  perform from groups g where g.code = room for update;
  if not who <@ friends_of(me.id) then raise exception 'not_friends'; end if;
  with new as (
    insert into seats (group_code, member_id, invited_by) select room, x, me.id from unnest(who) x on conflict do nothing returning member_id
  ) select coalesce(array_agg(member_id), '{}') into added from new;
  if (select count(*) from seats s where s.group_code = room) > 8 then raise exception 'group_full'; end if;
  return added;
end $$;

create function make_group(key text, name text, who uuid[], make_id uuid) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  room groups;
begin
  perform from members m where m.id = me.id for no key update;
  select g.* into room from groups g join seats s on s.group_code = g.code where g.make_id = make_group.make_id and s.member_id = me.id;
  if room.code is not null then return jsonb_build_object('id', room.code, 'name', room.name, 'invited', '[]'::jsonb); end if;
  if coalesce(cardinality(who), 0) = 0 then raise exception 'empty_group'; end if;
  if (select count(*) from seats s where s.member_id = me.id and s.joined_at is not null) >= 20 then raise exception 'too_many_groups'; end if;
  insert into groups (code, name, food_rule, by_code, time_zone, make_id) values (random_code(12), trim(make_group.name), 'anything', false, me.time_zone, make_group.make_id) returning * into room;
  insert into seats (group_code, member_id, joined_at) values (room.code, me.id, now());
  insert into events (member_id, kind, detail) values (me.id, 'made_group', room.code);
  return jsonb_build_object('id', room.code, 'name', room.name, 'invited', to_jsonb(seat_friends(me, room.code, who)));
end $$;

create function invite_to(key text, room text, who uuid[]) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  here groups := seated(me, room);
begin
  return jsonb_build_object('name', here.name, 'invited', to_jsonb(seat_friends(me, here.code, who)));
end $$;

create function answer_invite(key text, room text, yes boolean) returns void
language plpgsql volatile as $$
declare me members := who_is(key);
begin
  perform from groups g where g.code = room for update;
  if not exists (select from seats s where s.group_code = room and s.member_id = me.id and s.joined_at is null) then raise exception 'unknown_group'; end if;
  if not yes then
    delete from seats s where s.group_code = room and s.member_id = me.id;
    return;
  end if;
  update seats s set joined_at = now() where s.group_code = room and s.member_id = me.id;
  insert into events (member_id, kind, detail) values (me.id, 'joined_group', room);
  perform meet_everybody(me.id, room);
end $$;

create function meet_everybody(who uuid, room text) returns void
language sql volatile as $$
  select make_friends(who, s.member_id) from seats s
  where s.group_code = room and s.joined_at is not null and s.member_id <> who and not are_blocked(who, s.member_id)
    and not exists (select from friendships f where f.low = least(who, s.member_id) and f.high = greatest(who, s.member_id) and (f.accepted_at is not null or f.refused_by = s.member_id))
$$;

create function leave_group(key text, room text) returns void
language plpgsql volatile as $$
declare
  me members := who_is(key);
  here groups := seated(me, room);
begin
  perform from groups g where g.code = here.code for update;
  delete from seats s where s.group_code = here.code and s.member_id = me.id;
  insert into events (member_id, kind, detail) values (me.id, 'left_group', here.code);
  perform stop_waiting(me.id, null, here.code);
  delete from races r using dishes d where d.id = r.dish_id and d.member_id = me.id and r.group_code = here.code and r.cleaned_at is null;
  perform drop_empty_groups(array[here.code]);
end $$;

create function drop_empty_groups(rooms text[]) returns void
language sql volatile as $$
  delete from groups g where g.code = any(rooms) and not g.by_code and not exists (select from seats s where s.group_code = g.code and s.joined_at is not null)
$$;

create function friends_page(key text) returns jsonb
language plpgsql stable as $$
declare me members := who_is(key);
begin
  return jsonb_build_object(
    'username', me.username, 'findable', me.findable,
    'friends', coalesce((select jsonb_agg(card_of(me.id, m) order by lower(m.name), m.id) from members m where m.id = any(friends_of(me.id))), '[]'),
    'asks', coalesce((select jsonb_agg(card_of(me.id, m) order by f.asked_at desc) from friendships f join members m on m.id = f.asked_by where me.id in (f.low, f.high) and f.asked_by <> me.id and f.accepted_at is null and f.refused_by is null), '[]'),
    'asked', coalesce((select jsonb_agg(card_of(me.id, m) order by f.asked_at desc) from friendships f join members m on m.id = case when f.low = me.id then f.high else f.low end where f.asked_by = me.id and f.accepted_at is null and f.refused_by is distinct from me.id), '[]'),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('group', g.code, 'name', g.name, 'from', i.name,
        'people', (select jsonb_agg(card_of(me.id, m) order by o.joined_at) from seats o join members m on m.id = o.member_id where o.group_code = g.code and o.joined_at is not null and not are_blocked(me.id, m.id))) order by s.asked_at desc)
      from seats s join groups g on g.code = s.group_code left join members i on i.id = s.invited_by where s.member_id = me.id and s.joined_at is null), '[]'),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'username', m.username) order by lower(m.name)) from blocks b join members m on m.id = b.who where b.member_id = me.id), '[]'));
end $$;

create function tell_person(key text, who uuid[], about text) returns jsonb
language plpgsql volatile as $$
declare
  me members := who_is(key);
  told jsonb;
begin
  with ears as (
    select x as id from unnest(who) x where x <> me.id and not is_hidden(x, 'chef', me.id::text) and exists (select from push_subscriptions p where p.member_id = x)
  ), logged as (
    insert into events (member_id, kind) select id, about from ears returning member_id
  )
  select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', p.keys)) into told from push_subscriptions p join logged on logged.member_id = p.member_id;
  return jsonb_build_object('me', me.id, 'from', me.name, 'to', coalesce(told, '[]'));
end $$;
