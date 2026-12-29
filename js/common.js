// Fonctions partagées par toutes les pages.
(function () {
  'use strict';

  const DOMAINS = [
    'Graphisme et design graphique', 'Photographie', 'Vidéographie et prise de vue',
    'Montage vidéo', 'Community management', 'Rédaction et création de contenus',
    'Développement web', "Design UI/UX et conception d'interfaces",
    'Présentation et animation', 'Technique audiovisuelle et livestreaming',
    'Stratégie de communication digitale', 'Autre'
  ];

  // Lien du portfolio de la signature « by Samuel Webcraft ».
  const PORTFOLIO_URL = 'https://samuelsms.netlify.app/';
  const config = window.MM_CONFIG || {};
  const isConfigured = Boolean(config.SUPABASE_URL && config.SUPABASE_ANON_KEY);
  let client = null;

  /** Client Supabase unique. Lève une erreur explicite si la configuration manque. */
  function getClient() {
    if (!isConfigured) throw new Error('CONFIG_MISSING');
    if (!client) client = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
    return client;
  }

  /** Client sans session : utilisé par les pages publiques, même si un responsable est connecté. */
  function getPublicClient() {
    if (!isConfigured) throw new Error('CONFIG_MISSING');
    return window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'mm-public' }
    });
  }

  function errorMessage(error) {
    const text = String((error && error.message) || error || '');
    if (text === 'CONFIG_MISSING') return "La plateforme n'est pas encore reliée à sa base de données (voir README.md).";
    if (/Failed to fetch|NetworkError|Load failed|fetch failed/i.test(text)) return 'Connexion impossible. Vérifiez votre accès à Internet puis réessayez.';
    if (/Invalid login credentials/i.test(text)) return 'Adresse e-mail ou mot de passe incorrect.';
    if (/Email not confirmed/i.test(text)) return "Cette adresse e-mail n'est pas encore confirmée.";
    if (/violates check constraint/i.test(text)) return 'Certaines informations ne sont pas valides. Vérifiez les champs.';
    if (/permission denied|row-level security|JWT/i.test(text)) return 'Accès refusé. Reconnectez-vous ou contactez un responsable.';
    return 'Une erreur est survenue. Veuillez réessayer dans un instant.';
  }

  /** Crée un élément DOM sans jamais interpréter de HTML provenant des données. */
  function el(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(attributes).forEach(([name, value]) => {
      if (value === false || value === null || value === undefined) return;
      if (name === 'class') node.className = value;
      else if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
      else node.setAttribute(name, value === true ? '' : value);
    });
    node.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
    return node;
  }

  const initials = (person) =>
    [person.first_name, person.last_name].map((part) => Array.from((part || '').trim())[0] || '').join('').toUpperCase();

  const fullName = (person) => `${person.first_name} ${person.last_name}`.trim();

  const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  /** Retourne l'URL nettoyée, '' si vide, ou null si elle est invalide pour ce réseau. */
  function cleanSocialUrl(value, hosts) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const url = new URL(candidate);
      const valid = hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
      return valid && url.pathname.length > 1 && url.href.length <= 300 ? url.href : null;
    } catch {
      return null;
    }
  }

  function memberCard(member) {
    const links = [['LinkedIn', member.linkedin], ['Facebook', member.facebook]]
      .filter(([, url]) => url && /^https?:\/\//i.test(url))
      .map(([label, url]) => el('a', {
        href: url, target: '_blank', rel: 'noopener noreferrer',
        'aria-label': `${label} de ${fullName(member)}`
      }, label));

    return el('article', { class: 'card member' },
      el('div', { class: 'avatar', 'aria-hidden': 'true' }, initials(member)),
      el('h3', {}, fullName(member)),
      el('ul', { class: 'tags' }, ...(member.domains || []).map((domain) => el('li', {}, domain))),
      el('p', { class: 'member-text' }, member.experience || ''),
      links.length ? el('div', { class: 'member-links' }, ...links) : null
    );
  }

  /** Récupère les profils publiés (colonnes publiques uniquement). */
  async function fetchPublicMembers(limit) {
    let query = getPublicClient().from('profiles')
      .select('id, first_name, last_name, domains, experience, linkedin, facebook')
      .order('last_name').order('first_name');
    if (limit) query = query.limit(limit);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  function setLoading(button, loading, label) {
    if (loading) {
      button.dataset.label = button.textContent;
      button.textContent = label;
    } else if (button.dataset.label) {
      button.textContent = button.dataset.label;
    }
    button.disabled = loading;
    button.setAttribute('aria-busy', String(loading));
  }

  function initLayout() {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('#menu');
    if (toggle && nav) {
      const close = () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); };
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      nav.addEventListener('click', (event) => { if (event.target.closest('a')) close(); });
      document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
    }

    if (PORTFOLIO_URL) {
      document.querySelectorAll('[data-signature]').forEach((node) => node.replaceChildren(
        el('a', { href: PORTFOLIO_URL, target: '_blank', rel: 'noopener' }, node.textContent)));
    }

    document.querySelectorAll('[data-year]').forEach((node) => { node.textContent = new Date().getFullYear(); });

    const social = document.querySelector('[data-social]');
    if (social) {
      const names = { facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube' };
      const links = Object.entries(config.SOCIAL || {})
        .filter(([key, url]) => names[key] && /^https:\/\//.test(url))
        .map(([key, url]) => el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, names[key]));
      if (links.length) social.append(...links);
      else social.closest('[data-social-block]').hidden = true;
    }
  }

  window.MM = {
    DOMAINS, getClient, getPublicClient, errorMessage, el, initials, fullName, normalize,
    cleanSocialUrl, memberCard, fetchPublicMembers, setLoading
  };
  initLayout();
})();
