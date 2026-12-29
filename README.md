# MEDIA MISSION

**Servir Dieu. Propager l'Évangile.**

Plateforme de candidature, d'annuaire et de gestion des membres.
HTML5, CSS3, JavaScript vanilla, Supabase (base de données et authentification), Netlify.

## Structure

    index.html  membres.html  inscription.html  connexion.html  dashboard.html
    css/        base.css (commun), pages.css (pages)
    js/         config.js, common.js, home.js, members.js, signup.js,
                validation.js, login.js, dashboard.js, vendor/supabase.js
    assets/     images/ (logo), icons/
    supabase/   schema.sql (tables + RLS), create-admin.sql
    scripts/    build.sh (construction sur Netlify)
    netlify.toml

La bibliothèque officielle supabase-js est incluse dans `js/vendor/` : aucun CDN ni serveur Node.js.

## 1. Configurer Supabase

1. Créez un projet sur https://supabase.com (notez le mot de passe de la base).
2. **SQL Editor > New query** : collez tout `supabase/schema.sql`, puis **Run**.
3. **Authentication > Sign In / Providers** : désactivez « Allow new users to sign up ».
4. Récupérez dans **Project Settings** l'URL du projet et la clé **anon** ou **publishable**.

Ne copiez jamais la clé `service_role` ni une clé `sb_secret_…` dans ce projet.

## 2. Créer le premier administrateur

1. **Authentication > Users > Add user** : e-mail, mot de passe fort, cochez « Auto Confirm User ».
2. Dans `supabase/create-admin.sql`, remplacez l'e-mail et le nom, puis exécutez-le dans le SQL Editor.
3. La requête de vérification doit afficher une ligne. Si elle est vide, l'e-mail ne correspond pas.

Pour retirer un accès : `delete from public.admins where user_id = '…';`

## 3. Mettre le code sur GitHub

    git init
    git add .
    git commit -m "Première version de MEDIA MISSION"
    git branch -M main
    git remote add origin https://github.com/VOTRE-COMPTE/media-mission.git
    git push -u origin main

## 4. Déployer sur Netlify

1. **Add new site > Import an existing project**, puis choisissez le dépôt.
2. La commande (`bash scripts/build.sh`) et le dossier publié (`dist`) sont lus dans `netlify.toml`.
3. **Site configuration > Environment variables** :

| Variable | Obligatoire | Valeur |
|---|---|---|
| `SUPABASE_URL` | oui | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | oui | clé anon ou publishable |
| `SOCIAL_FACEBOOK` | non | adresse de votre page |
| `SOCIAL_INSTAGRAM` | non | adresse de votre compte |
| `SOCIAL_YOUTUBE` | non | adresse de votre chaîne |

4. **Deploys > Trigger deploy**. La construction s'arrête si une variable manque ou si une clé privée est fournie.

Déployez depuis GitHub : un glisser-déposer du dossier ne lance pas la construction. Dans ce cas,
remplissez d'abord `js/config.js` à la main.

Si vous utilisez un domaine Supabase personnalisé, ajoutez-le à `connect-src` dans `netlify.toml`.

## 5. Essayer en local

Renseignez `js/config.js`, puis :

    python3 -m http.server 8000

et ouvrez http://localhost:8000. Ne publiez pas ce fichier avec une clé privée.

## Logo et signature

Logos : `assets/images/logo-icone.png` (en-tête) et `logo.png` (pied de page).
Icônes : `assets/icons/`. Pour changer de logo, remplacez ces fichiers en gardant les mêmes noms.

Signature « by Samuel Webcraft » : le lien se change avec `PORTFOLIO_URL` au début de `js/common.js`.

## Fonctionnement et sécurité

| Qui | Peut |
|---|---|
| Visiteur | envoyer une candidature ; lire nom, domaines, parcours, LinkedIn et Facebook des profils **validés et publiés** |
| Utilisateur connecté non administrateur | rien |
| Administrateur | tout lire, modifier, valider, refuser, publier, supprimer |

- L'e-mail, le WhatsApp, la ville et la motivation ne sont jamais lisibles par le public.
- Une candidature arrive toujours « en attente » et non publiée.
- Valider et publier sont deux actions distinctes. Refuser retire le profil de l'annuaire.
- Les longueurs, domaines et liens sont aussi contrôlés par la base.
- Les liens sociaux doivent pointer vers linkedin.com, facebook.com ou fb.com.

## Vérification après mise en ligne

1. Envoyez une candidature avec vos propres informations.
2. Elle ne doit pas apparaître dans « Notre équipe ».
3. Connectez-vous, acceptez-la, puis publiez-la : elle apparaît.
4. Supprimez-la depuis le tableau de bord.

## Limites et entretien

- Le formulaire est public. Un champ piège arrête les robots simples, pas un envoi massif ciblé.
  En cas d'abus, ajoutez un CAPTCHA vérifié côté Supabase (Edge Function).
- Une même personne peut postuler deux fois ; supprimez le doublon depuis le tableau de bord.
- Un projet Supabase gratuit peut être mis en pause après une période d'inactivité.
- Faites régulièrement une sauvegarde de la table `profiles`.
