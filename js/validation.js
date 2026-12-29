// Validation commune (inscription et modification par un responsable).
window.MMValidate = function (values) {
  'use strict';
  const errors = {};
  const data = {};
  const required = {
    last_name: ['Indiquez le nom.', 80], first_name: ['Indiquez le prénom.', 80],
    city: ['Indiquez la ville de résidence.', 100],
    experience: ['Présentez le parcours et l’expérience.', 500],
    motivation: ['Indiquez la motivation.', 100]
  };
  Object.entries(required).forEach(([key, [message, max]]) => {
    data[key] = String(values[key] || '').replace(/\r\n/g, '\n').trim();
    if (!data[key]) errors[key] = message;
    else if (data[key].length > max) errors[key] = `${max} caractères maximum.`;
  });
  data.email = String(values.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) || data.email.length > 254) errors.email = 'Saisissez une adresse e-mail valide.';
  data.whatsapp = String(values.whatsapp || '').trim();
  if (!/^\+?[0-9 ().-]{8,25}$/.test(data.whatsapp) || data.whatsapp.replace(/\D/g, '').length < 8) {
    errors.whatsapp = 'Saisissez un numéro valide, avec l’indicatif du pays.';
  }
  data.domains = (values.domains || []).filter((name) => MM.DOMAINS.includes(name));
  if (!data.domains.length) errors.domains = 'Sélectionnez au moins un domaine.';

  [['linkedin', ['linkedin.com'], 'LinkedIn'], ['facebook', ['facebook.com', 'fb.com'], 'Facebook']].forEach(([key, hosts, label]) => {
    const url = MM.cleanSocialUrl(values[key], hosts);
    if (url === null) errors[key] = `Saisissez l’adresse complète d’un profil ${label}.`;
    data[key] = url || null;
  });
  return { data, errors };
};
