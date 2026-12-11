create schema if not exists hpr_private;
revoke all on schema hpr_private from public, anon, authenticated;
create table hpr_private.gate (id boolean primary key default true check(id), pin_hash text not null, failures integer not null default 0, window_start timestamptz not null default now());
create table hpr_private.sessions (digest bytea primary key, expires_at timestamptz not null);
alter table public.articles add column visibility text not null default 'professional' check (visibility='professional' or (visibility='private' and is_short is true));
create function public.hpr_login(pin text) returns text language plpgsql security definer set search_path='' as $$
declare gate hpr_private.gate; token text;
begin
 select * into gate from hpr_private.gate where id for update;
 if not found then return null; end if;
 if gate.window_start < now()-interval '1 minute' then update hpr_private.gate set failures=0, window_start=now() where id=true; gate.failures:=0; end if;
 if gate.failures>=10 then return null; end if;
 if pin is null or length(pin)<>6 or extensions.crypt(pin,gate.pin_hash)<>gate.pin_hash then update hpr_private.gate set failures=failures+1 where id=true; return null; end if;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 delete from hpr_private.sessions where expires_at<=now();
 insert into hpr_private.sessions values(extensions.digest(token,'sha256'),now()+interval '8 hours');
 return token;
end $$;
create function public.hpr_session_valid() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from hpr_private.sessions where digest=extensions.digest(current_setting('request.headers',true)::json->>'x-hpr-session','sha256') and expires_at>now())
$$;
create function public.hpr_logout() returns void language sql security definer set search_path='' as $$
 delete from hpr_private.sessions where digest=extensions.digest(current_setting('request.headers',true)::json->>'x-hpr-session','sha256')
$$;
revoke all on function public.hpr_login(text),public.hpr_logout(),public.hpr_session_valid() from public;
grant execute on function public.hpr_login(text),public.hpr_logout(),public.hpr_session_valid() to anon,authenticated;
alter policy "Public can read published articles" on public.articles using (published and (visibility='professional' or (select public.hpr_session_valid())));
alter policy "Signed-in users can read visible articles" on public.articles using ((select public.is_site_admin()) or (published and (visibility='professional' or (select public.hpr_session_valid()))));
insert into storage.buckets(id,name,public) values ('note-covers','note-covers',false);
create policy "Read visible note covers" on storage.objects for select to anon,authenticated using(bucket_id='note-covers' and (exists(select from public.articles where image_url='hpr-cover/'||storage.objects.name)));
create policy "Admin adds note covers" on storage.objects for insert to authenticated with check(bucket_id='note-covers' and (select public.is_site_admin()));

create policy "Admins can inspect uploaded note covers" on storage.objects for select to authenticated using(bucket_id='note-covers' and (select public.is_site_admin()));
create policy "Admins inspect blog covers" on storage.objects for select to authenticated using(bucket_id='blog-covers' and (select public.is_site_admin()));
