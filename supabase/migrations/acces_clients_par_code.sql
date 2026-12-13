-- Accès client : e-mail + code attribué par Coach Oswald, blocable.
-- À appliquer une fois sur le projet Supabase, AVANT de fusionner la branche « acces-client ».
create table public.acces_clients (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contacts(id) on delete cascade,
  email text not null unique check (email = lower(trim(email))),
  code_hash text not null,
  bloque boolean not null default false,
  motif_blocage text,
  essais_rates int not null default 0,
  verrou_jusqu_a timestamptz,
  derniere_connexion timestamptz,
  created_at timestamptz not null default now()
);
create table public.sessions_clients (
  jeton_hash text primary key,
  acces_id uuid not null references public.acces_clients(id) on delete cascade,
  expire_le timestamptz not null
);
alter table public.acces_clients enable row level security;
alter table public.sessions_clients enable row level security;
revoke all on public.acces_clients, public.sessions_clients from anon, authenticated;

-- Côté coach (éditeur SQL uniquement)
create function public.definir_code_client(p_email text, p_code text) returns text
language plpgsql set search_path = '' as $$
declare v_email text := lower(trim(p_email)); v_id uuid;
begin
  if length(coalesce(p_code,'')) < 6 then raise exception 'Le code doit contenir au moins 6 caractères'; end if;
  insert into public.acces_clients (email, code_hash, contact_id)
  values (v_email, extensions.crypt(p_code, extensions.gen_salt('bf', 10)),
          (select c.id from public.contacts c where lower(c.email) = v_email limit 1))
  on conflict (email) do update set code_hash = excluded.code_hash, essais_rates = 0, verrou_jusqu_a = null
  returning id into v_id;
  delete from public.sessions_clients where acces_id = v_id;
  return 'Code enregistré pour ' || v_email;
end $$;

create function public.bloquer_client(p_email text, p_motif text default 'Non-paiement') returns text
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  update public.acces_clients set bloque = true, motif_blocage = p_motif
  where email = lower(trim(p_email)) returning id into v_id;
  if v_id is null then return 'Aucun accès pour cet e-mail'; end if;
  delete from public.sessions_clients where acces_id = v_id;
  return 'Accès bloqué';
end $$;

create function public.debloquer_client(p_email text) returns text
language plpgsql set search_path = '' as $$
begin
  update public.acces_clients set bloque = false, motif_blocage = null, essais_rates = 0, verrou_jusqu_a = null
  where email = lower(trim(p_email));
  return case when found then 'Accès débloqué' else 'Aucun accès pour cet e-mail' end;
end $$;

-- Côté client (appelé par l'application)
create function public.connexion_client(p_email text, p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare a public.acces_clients; v_jeton text;
begin
  select * into a from public.acces_clients where email = lower(trim(p_email)) for update;
  if a.id is null then return json_build_object('ok', false, 'erreur', 'identifiants'); end if;
  if a.verrou_jusqu_a > now() then return json_build_object('ok', false, 'erreur', 'verrou'); end if;
  if a.code_hash <> extensions.crypt(coalesce(p_code,''), a.code_hash) then
    update public.acces_clients set
      essais_rates = case when essais_rates >= 4 then 0 else essais_rates + 1 end,
      verrou_jusqu_a = case when essais_rates >= 4 then now() + interval '15 minutes' else null end
    where id = a.id;
    return json_build_object('ok', false, 'erreur', 'identifiants');
  end if;
  if a.bloque then return json_build_object('ok', false, 'erreur', 'bloque'); end if;
  v_jeton := encode(extensions.gen_random_bytes(32), 'hex');
  delete from public.sessions_clients where expire_le < now();
  insert into public.sessions_clients values (encode(extensions.digest(v_jeton, 'sha256'), 'hex'), a.id, now() + interval '30 days');
  update public.acces_clients set essais_rates = 0, verrou_jusqu_a = null, derniere_connexion = now() where id = a.id;
  return json_build_object('ok', true, 'jeton', v_jeton, 'email', a.email);
end $$;

create function public.verifier_session(p_jeton text) returns json
language sql security definer set search_path = '' as $$
  select coalesce(
    (select json_build_object('ok', true, 'email', a.email)
     from public.sessions_clients s join public.acces_clients a on a.id = s.acces_id
     where s.jeton_hash = encode(extensions.digest(p_jeton, 'sha256'), 'hex') and s.expire_le > now() and not a.bloque),
    json_build_object('ok', false))
$$;

create function public.deconnexion_client(p_jeton text) returns void
language sql security definer set search_path = '' as $$
  delete from public.sessions_clients where jeton_hash = encode(extensions.digest(p_jeton, 'sha256'), 'hex')
$$;

revoke execute on function public.definir_code_client(text,text), public.bloquer_client(text,text), public.debloquer_client(text) from public, anon, authenticated;
revoke execute on function public.connexion_client(text,text), public.verifier_session(text), public.deconnexion_client(text) from public;
grant execute on function public.connexion_client(text,text), public.verifier_session(text), public.deconnexion_client(text) to anon, authenticated;
