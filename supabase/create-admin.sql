-- 1) Créez d'abord l'utilisateur dans Supabase > Authentication > Users > Add user
--    (cochez « Auto Confirm User »).
-- 2) Remplacez l'e-mail et le nom ci-dessous, puis exécutez dans le SQL Editor.
insert into public.admins (user_id, full_name)
select id, 'Votre Nom Complet' from auth.users where email = 'vous@exemple.org'
on conflict (user_id) do update set full_name = excluded.full_name;

-- Vérification : une ligne doit apparaître.
select a.full_name, u.email from public.admins a join auth.users u on u.id = a.user_id;
