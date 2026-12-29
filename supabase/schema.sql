-- MEDIA MISSION : schéma complet + politiques RLS
-- À exécuter en une fois dans Supabase > SQL Editor. Le script peut être relancé.

-- 1. TABLES -----------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key default gen_random_uuid(),
  first_name   text not null check (char_length(btrim(first_name)) between 1 and 80),
  last_name    text not null check (char_length(btrim(last_name)) between 1 and 80),
  email        text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp     text not null check (whatsapp ~ '^\+?[0-9 ().-]{8,25}$'),
  city         text not null check (char_length(btrim(city)) between 1 and 100),
  domains      text[] not null check (
    cardinality(domains) between 1 and 12 and domains <@ array[
      'Graphisme et design graphique',
      'Photographie',
      'Vidéographie et prise de vue',
      'Montage vidéo',
      'Community management',
      'Rédaction et création de contenus',
      'Développement web',
      'Design UI/UX et conception d''interfaces',
      'Présentation et animation',
      'Technique audiovisuelle et livestreaming',
      'Stratégie de communication digitale',
      'Autre'
    ]::text[]),
  experience   text not null check (char_length(btrim(experience)) between 1 and 500),
  motivation   text not null check (char_length(btrim(motivation)) between 1 and 100),
  linkedin     text check (linkedin is null or (char_length(linkedin) <= 300 and linkedin ~* '^https?://([a-z0-9-]+\.)*linkedin\.com/[^\s]*$')),
  facebook     text check (facebook is null or (char_length(facebook) <= 300 and facebook ~* '^https?://([a-z0-9-]+\.)*(facebook\.com|fb\.com)/[^\s]*$')),
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- un profil ne peut être publié que s'il est approuvé
  constraint published_requires_approval check (not is_published or status = 'approved')
);

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);

create table if not exists public.admins (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  full_name text not null
);

-- 2. FONCTIONS ET DÉCLENCHEURS ----------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.profiles_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  if new.status <> 'approved' then
    new.is_published := false;   -- refuser un profil le retire de l'annuaire
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_before_update on public.profiles;
create trigger profiles_before_update before update on public.profiles
  for each row execute function public.profiles_before_update();

-- 3. PRIVILÈGES -------------------------------------------------------------
-- Les visiteurs (anon) ne peuvent lire ni l'e-mail, ni le WhatsApp, ni la ville,
-- ni la motivation, même pour un profil publié.
revoke all on public.profiles from anon, authenticated;
revoke all on public.admins   from anon, authenticated;

grant select (id, first_name, last_name, domains, experience, linkedin, facebook)
  on public.profiles to anon;
grant insert (id, first_name, last_name, email, whatsapp, city, domains,
              experience, motivation, linkedin, facebook)
  on public.profiles to anon;

grant select, update, delete on public.profiles to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to authenticated;

-- 4. ROW LEVEL SECURITY -----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.admins   enable row level security;

drop policy if exists "candidature publique"       on public.profiles;
drop policy if exists "annuaire public"            on public.profiles;
drop policy if exists "admin lecture"              on public.profiles;
drop policy if exists "admin modification"         on public.profiles;
drop policy if exists "admin suppression"          on public.profiles;
drop policy if exists "admin lit sa propre fiche"  on public.admins;

create policy "candidature publique" on public.profiles
  for insert to anon
  with check (status = 'pending' and is_published = false);

create policy "annuaire public" on public.profiles
  for select to anon
  using (status = 'approved' and is_published = true);

create policy "admin lecture" on public.profiles
  for select to authenticated using (public.is_admin());

create policy "admin modification" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admin suppression" on public.profiles
  for delete to authenticated using (public.is_admin());

create policy "admin lit sa propre fiche" on public.admins
  for select to authenticated using (user_id = auth.uid());
-- Aucune politique d'écriture sur admins : seul le SQL Editor peut en ajouter.
