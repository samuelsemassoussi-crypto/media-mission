// Accueil : aperçu de quelques membres publiés.
(async function () {
  'use strict';
  const grid = document.querySelector('#team-preview');
  const state = document.querySelector('#team-state');
  try {
    const members = await MM.fetchPublicMembers(4);
    state.textContent = members.length ? '' : "Les premiers membres de l'équipe seront bientôt présentés ici.";
    state.hidden = members.length > 0;
    grid.append(...members.map((member) => MM.el('article', { class: 'card member' },
      MM.el('div', { class: 'avatar', 'aria-hidden': 'true' }, MM.initials(member)),
      MM.el('h3', {}, MM.fullName(member)),
      MM.el('ul', { class: 'tags' }, ...member.domains.map((domain) => MM.el('li', {}, domain)))
    )));
  } catch (error) {
    state.textContent = MM.errorMessage(error);
  }
})();
