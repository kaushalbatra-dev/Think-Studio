/* =========================================================
   Think Studio: page interactions
   ========================================================= */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---- Year ---- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---- Nav: shadow on scroll ---- */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- Mobile menu ---- */
  const toggle = $('.nav__toggle');
  const menu = $('#mobile-menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
  }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('resize', () => { if (window.innerWidth > 900) setMenu(false); });

  /* ---- Active section in nav ---- */
  const links = $$('.nav__links a');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));

  /* ---- Reveal on scroll (staggered within a group) ---- */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const siblings = $$('.reveal', el.parentElement);
      const i = Math.max(0, siblings.indexOf(el));
      el.style.transitionDelay = Math.min(i * 80, 400) + 'ms';
      el.classList.add('is-visible');
      reveal.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => reveal.observe(el));

  /* ---- Animated counters ---- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const counters = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const end = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      counters.unobserve(el);
      if (reduce) { el.textContent = end + suffix; return; }
      const dur = 1400, t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * eased) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => counters.observe(el));

  /* ---- Service links pre-fill the form ---- */
  const serviceSelect = $('#service');
  $$('[data-service]').forEach((a) => a.addEventListener('click', () => {
    serviceSelect.value = a.dataset.service;
  }));

  /* ---- Contact form (front-end only; connect to a backend or form service) ---- */
  const form = $('#contact-form');
  const success = $('.form__success', form);
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function validate() {
    let ok = true;
    const checks = [
      ['name', (v) => v.trim().length > 1],
      ['email', emailOk],
      ['message', (v) => v.trim().length > 4],
    ];
    checks.forEach(([id, test]) => {
      const input = $('#' + id);
      const valid = test(input.value);
      input.closest('.field').classList.toggle('is-invalid', !valid);
      input.setAttribute('aria-invalid', String(!valid));
      if (!valid) ok = false;
    });
    const consent = form.elements.consent;
    consent.closest('.check').classList.toggle('is-invalid', !consent.checked);
    if (!consent.checked) ok = false;
    return ok;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    success.hidden = true;
    if (!validate()) {
      const firstBad = $('.is-invalid input, .is-invalid textarea', form) || form.elements.consent;
      firstBad.focus();
      return;
    }
    // TODO: send the form data to your backend / form provider here.
    form.reset();
    success.hidden = false;
  });

  form.addEventListener('input', (e) => {
    const field = e.target.closest('.field');
    if (field && field.classList.contains('is-invalid')) validate();
  });
})();
