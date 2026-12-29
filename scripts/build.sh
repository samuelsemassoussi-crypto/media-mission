#!/usr/bin/env bash
# Exécuté par Netlify : copie le site dans dist/ et génère la configuration publique.
set -euo pipefail

: "${SUPABASE_URL:?Variable SUPABASE_URL manquante}"
: "${SUPABASE_ANON_KEY:?Variable SUPABASE_ANON_KEY manquante}"

[[ "$SUPABASE_URL" =~ ^https://[A-Za-z0-9.-]+/?$ ]] || { echo "SUPABASE_URL invalide" >&2; exit 1; }
[[ "$SUPABASE_ANON_KEY" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "SUPABASE_ANON_KEY invalide" >&2; exit 1; }

# Refuse de publier une clé privée.
if [[ "$SUPABASE_ANON_KEY" == sb_secret_* ]]; then echo "Clé secrète refusée" >&2; exit 1; fi
payload=$(printf '%s' "$SUPABASE_ANON_KEY" | cut -s -d. -f2 | tr '_-' '/+')
if [[ -n "$payload" ]]; then
  while (( ${#payload} % 4 )); do payload+="="; done
  if printf '%s' "$payload" | base64 -d 2>/dev/null | grep -q 'service_role'; then
    echo "Clé service_role refusée" >&2; exit 1
  fi
fi

# Seuls les liens https simples sont acceptés.
social() { [[ "$1" =~ ^https://[A-Za-z0-9._~:/?=\&%@-]+$ ]] && printf '%s' "$1" || true; }

rm -rf dist && mkdir dist
cp -r ./*.html favicon.ico css js assets dist/
cat > dist/js/config.js <<CONFIG
window.MM_CONFIG = {
  SUPABASE_URL: '${SUPABASE_URL%/}',
  SUPABASE_ANON_KEY: '${SUPABASE_ANON_KEY}',
  SOCIAL: {
    facebook: '$(social "${SOCIAL_FACEBOOK:-}")',
    instagram: '$(social "${SOCIAL_INSTAGRAM:-}")',
    youtube: '$(social "${SOCIAL_YOUTUBE:-}")'
  }
};
CONFIG
echo "Site construit dans dist/"
