// Formulaire de candidature.
(function () {
  'use strict';
  const form = document.querySelector('#signup');
  const button = form.querySelector('[type="submit"]');
  const alertBox = document.querySelector('#form-alert');
  const success = document.querySelector('#success');
  // Identifiant fixé à l'ouverture : un renvoi après coupure réseau ne crée pas de doublon.
  let applicationId = newId();
  let sending = false;

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
      (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
  }

  document.querySelector('#domains').append(...MM.DOMAINS.map((name) =>
    MM.el('label', { class: 'check' },
      MM.el('input', { type: 'checkbox', name: 'domains', value: name }),
      MM.el('span', {}, name))));

  form.querySelectorAll('textarea').forEach((area) => {
    const counter = document.querySelector(`#${area.id}-count`);
    area.addEventListener('input', () => {
      counter.textContent = `${area.value.length}/${area.maxLength} caractères`;
      counter.classList.toggle('limit', area.value.length >= area.maxLength);
    });
  });

  function showErrors(errors) {
    form.querySelectorAll('[data-error]').forEach((node) => {
      const key = node.dataset.error;
      node.textContent = errors[key] || '';
      const field = form.elements[key];
      if (field && field.setAttribute) field.setAttribute('aria-invalid', String(Boolean(errors[key])));
    });
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;
    const field = form.elements[firstKey];
    (field.length && !field.tagName ? field[0] : field).focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    alertBox.hidden = true;

    const formData = new FormData(form);
    const values = Object.fromEntries(formData);
    values.domains = formData.getAll('domains');
    const { data, errors } = MMValidate(values);
    if (!form.elements.consent.checked) errors.consent = 'Votre accord est nécessaire pour envoyer la candidature.';
    showErrors(errors);
    if (Object.keys(errors).length) {
      alertBox.textContent = 'Veuillez corriger les champs signalés.';
      alertBox.hidden = false;
      return;
    }
    if (values.website) return; // champ piège rempli uniquement par les robots

    sending = true;
    MM.setLoading(button, true, 'Envoi en cours…');
    try {
      const { error } = await MM.getPublicClient().from('profiles').insert({ id: applicationId, ...data });
      if (error && error.code !== '23505') throw error; // 23505 : déjà enregistrée
      form.hidden = true;
      success.hidden = false;
      success.focus();
      form.reset();
      applicationId = newId();
    } catch (error) {
      alertBox.textContent = MM.errorMessage(error);
      alertBox.hidden = false;
    } finally {
      sending = false;
      MM.setLoading(button, false);
    }
  });
})();
