// Annuaire : chargement, recherche et filtre.
(function () {
  'use strict';
  const grid = document.querySelector('#members');
  const state = document.querySelector('#members-state');
  const search = document.querySelector('#search');
  const domain = document.querySelector('#domain');
  const count = document.querySelector('#count');
  const retry = document.querySelector('#retry');
  let members = [];

  domain.append(...MM.DOMAINS.map((name) => MM.el('option', { value: name }, name)));

  function render() {
    const term = MM.normalize(search.value);
    const visible = members.filter((member) =>
      (!term || MM.normalize(`${member.first_name} ${member.last_name} ${member.first_name}`).includes(term)) &&
      (!domain.value || member.domains.includes(domain.value)));
    grid.replaceChildren(...visible.map(MM.memberCard));
    count.textContent = members.length ? `${visible.length} membre${visible.length > 1 ? 's' : ''}` : '';
    state.hidden = visible.length > 0;
    state.textContent = members.length
      ? 'Aucun membre ne correspond à votre recherche.'
      : "Aucun membre n'est encore publié dans l'annuaire.";
  }

  async function load() {
    retry.hidden = true;
    state.hidden = false;
    state.replaceChildren(MM.el('span', { class: 'spinner', 'aria-hidden': 'true' }), ' Chargement des membres…');
    try {
      members = await MM.fetchPublicMembers();
      render();
    } catch (error) {
      state.textContent = MM.errorMessage(error);
      retry.hidden = false;
    }
  }

  search.addEventListener('input', render);
  domain.addEventListener('change', render);
  retry.addEventListener('click', load);
  load();
})();
