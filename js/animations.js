// Apparition progressive au défilement et ombre de l'en-tête.
(function () {
  'use strict';
  const header = document.querySelector('.header');
  if (header) {
    const update = () => header.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = document.querySelectorAll(
    'main .section:not(:first-child) h2, #mission h2, .intro, .about > .card, #mission h3, .goals li, .domain, .steps > li, .cta .container > *, #signup fieldset, .footer-grid > *');

  const observer = new IntersectionObserver((entries) => {
    let order = 0;
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      observer.unobserve(target);
      const delay = Math.min(order++, 5) * 90; // effet en cascade
      target.style.transitionDelay = `${delay}ms`;
      target.classList.add('visible');
      // Nettoyage pour rendre aux cartes leur effet de survol.
      setTimeout(() => {
        target.classList.remove('reveal', 'visible');
        target.style.transitionDelay = '';
      }, delay + 800);
    });
  }, { threshold: 0.08 });

  targets.forEach((target) => {
    if (target.getBoundingClientRect().top < window.innerHeight) return; // déjà à l'écran : on ne le masque pas
    target.classList.add('reveal');
    observer.observe(target);
  });
})();
