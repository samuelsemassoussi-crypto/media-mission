// Tableau de bord. La sécurité réelle est assurée par les politiques RLS.
(async function () {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const { el, fullName } = MM;
  const STATUS = { pending: 'En attente', approved: 'Validé', rejected: 'Refusé' };
  const PAGE = 1000;
  let client;
  let profiles = [];

  const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
  const app = $('#app');
  const gate = $('#gate');
  const rows = $('#rows');
  const state = $('#table-state');
  const detail = $('#detail');
  const editor = $('#editor');
  const editForm = $('#edit-form');
  const confirmBox = $('#confirm');

  function notify(message, isError) {
    const toast = el('p', { class: `toast${isError ? ' error' : ''}`, role: isError ? 'alert' : 'status' }, message);
    $('#toasts').append(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  function ask(title, message, actionLabel) {
    $('#confirm-title').textContent = title;
    $('#confirm-text').textContent = message;
    $('#confirm-ok').textContent = actionLabel;
    confirmBox.returnValue = '';
    confirmBox.showModal();
    return new Promise((resolve) => confirmBox.addEventListener('close',
      () => resolve(confirmBox.returnValue === 'ok'), { once: true }));
  }

  /* ---------- Données ---------- */
  async function load() {
    const refresh = $('#refresh');
    MM.setLoading(refresh, true, 'Actualisation…');
    state.hidden = false;
    state.textContent = 'Chargement des candidatures…';
    try {
      const all = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await client.from('profiles').select('*')
          .order('created_at', { ascending: false }).range(from, from + PAGE - 1);
        if (error) throw error;
        all.push(...data);
        if (data.length < PAGE) break;
      }
      profiles = all;
      render();
    } catch (error) {
      state.textContent = MM.errorMessage(error);
      notify(MM.errorMessage(error), true);
    } finally {
      MM.setLoading(refresh, false);
    }
  }

  async function update(profile, changes, message, button) {
    if (button) button.disabled = true;
    try {
      const { data, error } = await client.from('profiles').update(changes).eq('id', profile.id).select().single();
      if (error) throw error;
      profiles = profiles.map((item) => (item.id === data.id ? data : item));
      render();
      notify(message);
      return data;
    } catch (error) {
      notify(MM.errorMessage(error), true);
      if (button) button.disabled = false;
      return null;
    }
  }

  /* ---------- Actions ---------- */
  async function approve(profile, button) {
    const updated = await update(profile, { status: 'approved' }, 'Candidature acceptée.', button);
    if (!updated) return;
    // La publication reste une action distincte, proposée après la validation.
    if (await ask('Publier dans l’annuaire ?', `${fullName(updated)} est validé(e). Rendre ce profil visible au public ?`, 'Publier')) {
      await update(updated, { is_published: true }, 'Profil publié dans l’annuaire.');
    }
  }

  async function reject(profile, button) {
    if (await ask('Refuser la candidature ?', `${fullName(profile)} sera refusé(e) et retiré(e) de l’annuaire.`, 'Refuser')) {
      await update(profile, { status: 'rejected', is_published: false }, 'Candidature refusée.', button);
    }
  }

  async function remove(profile) {
    if (!(await ask('Supprimer ce profil ?', `La suppression de ${fullName(profile)} est définitive.`, 'Supprimer'))) return;
    try {
      const { data, error } = await client.from('profiles').delete().eq('id', profile.id).select('id');
      if (error) throw error;
      if (!data.length) throw new Error('permission denied');
      profiles = profiles.filter((item) => item.id !== profile.id);
      render();
      notify('Profil supprimé.');
    } catch (error) {
      notify(MM.errorMessage(error), true);
    }
  }

  function showDetail(profile) {
    const link = (url) => (url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, url) : '—');
    const entries = [
      ['Nom', profile.last_name], ['Prénom', profile.first_name], ['E-mail', profile.email],
      ['WhatsApp', profile.whatsapp], ['Ville', profile.city], ['Domaines', profile.domains.join(', ')],
      ['Parcours et expérience', profile.experience], ['Motivation', profile.motivation],
      ['LinkedIn', link(profile.linkedin)], ['Facebook', link(profile.facebook)],
      ['Statut', STATUS[profile.status]], ['Publié', profile.is_published ? 'Oui' : 'Non'],
      ['Candidature du', dateFormat.format(new Date(profile.created_at))],
      ['Dernière modification', dateFormat.format(new Date(profile.updated_at))]
    ];
    $('#detail-title').textContent = fullName(profile);
    $('#detail-list').replaceChildren(...entries.flatMap(([term, value]) => [el('dt', {}, term), el('dd', {}, value)]));
    detail.showModal();
  }

  function openEditor(profile) {
    editForm.reset();
    editForm.dataset.id = profile.id;
    ['last_name', 'first_name', 'email', 'whatsapp', 'city', 'experience', 'motivation', 'linkedin', 'facebook']
      .forEach((key) => { editForm.elements[key].value = profile[key] || ''; });
    editForm.querySelectorAll('[name="domains"]').forEach((box) => { box.checked = profile.domains.includes(box.value); });
    $('#edit-error').hidden = true;
    editor.showModal();
  }

  editForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(editForm);
    const values = Object.fromEntries(formData);
    values.domains = formData.getAll('domains');
    const { data, errors } = MMValidate(values);
    const messages = Object.values(errors);
    $('#edit-error').textContent = messages.join(' ');
    $('#edit-error').hidden = !messages.length;
    if (messages.length) return;
    const profile = profiles.find((item) => item.id === editForm.dataset.id);
    const button = editForm.querySelector('[type="submit"]');
    MM.setLoading(button, true, 'Enregistrement…');
    const saved = profile && (await update(profile, data, 'Modifications enregistrées.'));
    MM.setLoading(button, false);
    if (saved) editor.close();
  });

  /* ---------- Affichage ---------- */
  function actionButton(label, profile, handler, style = '') {
    return el('button', {
      type: 'button', class: `btn small ${style}`, 'aria-label': `${label} : ${fullName(profile)}`,
      onclick: (event) => handler(profile, event.currentTarget)
    }, label);
  }

  function row(profile) {
    const actions = [
      actionButton('Détails', profile, showDetail),
      profile.status !== 'approved' && actionButton('Accepter', profile, approve, 'success-btn'),
      profile.status !== 'rejected' && actionButton('Refuser', profile, reject),
      profile.status === 'approved' && (profile.is_published
        ? actionButton('Retirer', profile, (p, b) => update(p, { is_published: false }, 'Profil retiré de l’annuaire.', b))
        : actionButton('Publier', profile, (p, b) => update(p, { is_published: true }, 'Profil publié dans l’annuaire.', b), 'gold')),
      actionButton('Modifier', profile, openEditor),
      actionButton('Supprimer', profile, remove, 'danger')
    ];
    const cell = (label, ...content) => el('td', { 'data-label': label }, ...content);
    return el('tr', {},
      cell('Nom complet', el('strong', {}, fullName(profile))),
      cell('E-mail', el('a', { href: `mailto:${profile.email}` }, profile.email)),
      cell('WhatsApp', el('a', {
        href: `https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`, target: '_blank', rel: 'noopener noreferrer'
      }, profile.whatsapp)),
      cell('Domaines', profile.domains.join(', ')),
      cell('Date', dateFormat.format(new Date(profile.created_at))),
      cell('Statut',
        el('span', { class: `badge ${profile.status}` }, STATUS[profile.status]),
        profile.is_published ? el('span', { class: 'badge published' }, 'Publié') : null),
      cell('Actions', el('div', { class: 'actions' }, ...actions.filter(Boolean)))
    );
  }

  function render() {
    const byStatus = (status) => profiles.filter((item) => item.status === status).length;
    $('#stat-total').textContent = profiles.length;
    $('#stat-pending').textContent = byStatus('pending');
    $('#stat-approved').textContent = byStatus('approved');
    $('#stat-rejected').textContent = byStatus('rejected');

    const term = MM.normalize($('#search').value);
    const domain = $('#domain').value;
    const status = $('#status').value;
    const direction = $('#sort').value === 'asc' ? 1 : -1;
    const visible = profiles
      .filter((p) =>
        (!term || MM.normalize(`${p.first_name} ${p.last_name} ${p.first_name}`).includes(term)) &&
        (!domain || p.domains.includes(domain)) &&
        (!status || p.status === status))
      .sort((a, b) => direction * (new Date(a.created_at) - new Date(b.created_at)));
    rows.replaceChildren(...visible.map(row));
    state.hidden = visible.length > 0;
    state.textContent = profiles.length ? 'Aucune candidature ne correspond à ces critères.' : 'Aucune candidature pour le moment.';
  }

  /* ---------- Démarrage ---------- */
  try {
    client = MM.getClient();
    const { data } = await client.auth.getSession();
    if (!data.session) return window.location.replace('connexion.html');
    const admin = await client.from('admins').select('full_name').eq('user_id', data.session.user.id).maybeSingle();
    if (admin.error) throw admin.error;
    if (!admin.data) {
      await client.auth.signOut();
      return window.location.replace('connexion.html');
    }
    $('#admin-name').textContent = admin.data.full_name;
  } catch (error) {
    gate.textContent = MM.errorMessage(error);
    return undefined;
  }

  gate.hidden = true;
  app.hidden = false;
  $('#domain').append(...MM.DOMAINS.map((name) => el('option', { value: name }, name)));
  $('#edit-domains').append(...MM.DOMAINS.map((name) =>
    el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'domains', value: name }), el('span', {}, name))));

  $('#search').addEventListener('input', render);
  ['#domain', '#status', '#sort'].forEach((id) => $(id).addEventListener('change', render));
  $('#refresh').addEventListener('click', load);
  document.querySelectorAll('[data-close]').forEach((button) =>
    button.addEventListener('click', () => button.closest('dialog').close()));
  $('#logout').addEventListener('click', async () => {
    await client.auth.signOut({ scope: 'local' });
    window.location.replace('connexion.html');
  });
  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') window.location.replace('connexion.html');
  });
  load();
  return undefined;
})();
