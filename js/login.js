// Connexion des responsables (Supabase Auth).
(async function () {
  'use strict';
  const form = document.querySelector('#login');
  const button = form.querySelector('[type="submit"]');
  const alertBox = document.querySelector('#form-alert');
  const show = (message) => { alertBox.textContent = message; alertBox.hidden = !message; };

  async function isAdmin(client) {
    const { data, error } = await client.rpc('is_admin');
    if (error) throw error;
    return data === true;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    show('');
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    if (!email || !password) return show('Renseignez votre e-mail et votre mot de passe.');
    MM.setLoading(button, true, 'Connexion…');
    try {
      const client = MM.getClient();
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!(await isAdmin(client))) {
        await client.auth.signOut();
        show("Ce compte n'est pas autorisé à accéder à l'administration.");
        return;
      }
      window.location.replace('dashboard.html');
    } catch (error) {
      show(MM.errorMessage(error));
    } finally {
      MM.setLoading(button, false);
    }
  });

  try {
    const client = MM.getClient();
    const { data } = await client.auth.getSession();
    if (data.session && (await isAdmin(client))) window.location.replace('dashboard.html');
  } catch (error) {
    show(MM.errorMessage(error));
  }
})();
