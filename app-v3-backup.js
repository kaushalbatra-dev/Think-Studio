/* Think Studio v3: interactions
   GSAP + ScrollTrigger + Lenis from CDN; every feature still works without them. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (G) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    window.__lenis = lenis;
    if (G) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollToEl = el => {
    const y = el.id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - 76;
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- Nav ---------- */
  const nav = $('#nav');
  const themed = $$('[data-nav]');
  const setNavTheme = () => {
    const probe = nav.offsetHeight / 2;
    const hit = themed.find(el => { const r = el.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
    const theme = hit ? hit.dataset.nav : 'light';
    if (nav.dataset.theme !== theme) nav.dataset.theme = theme;
  };
  window.addEventListener('scroll', setNavTheme, { passive: true });
  lenis && lenis.on('scroll', setNavTheme);
  window.addEventListener('resize', setNavTheme);
  setNavTheme();

  const burger = $('#burger');
  const closeMenu = () => { nav.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); lenis && lenis.start(); };
  burger.addEventListener('click', () => {
    const open = !nav.classList.contains('menu-open');
    nav.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    lenis && (open ? lenis.stop() : lenis.start());
  });

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(target);
  }));

  const navLinks = $$('.nav__links a');
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(l => l.classList.toggle('is-current', l.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach(s => io.observe(s));

  /* ---------- Hero video ---------- */
  const video = $('#hero-video');
  const pauseBtn = $('#hero-pause');
  const setPaused = p => {
    p ? video.pause() : video.play().catch(() => {});
    pauseBtn.classList.toggle('is-paused', p);
    pauseBtn.setAttribute('aria-label', p ? 'Play background video' : 'Pause background video');
  };
  if (reduce) setPaused(true);
  pauseBtn.addEventListener('click', () => setPaused(!video.paused));

  // Wrap each headline word in a mask so it can rise into place
  const title = $('#hero-title');
  // Three fixed lines (split at <br>), each word masked so it can rise into place
  title.innerHTML = title.innerHTML.split(/<br\s*\/?>/i).map(line =>
    `<span class="tl">${line.trim().split(/\s+/).map(w => `<span class="wl"><span>${w}</span></span>`).join(' ')}</span>`).join('');

  /* ---------- Who we are: split statement into words for the scroll scrub ---------- */
  const about = $('#about-text');
  about.innerHTML = about.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');

  /* ---------- Form ---------- */
  const form = $('#form');
  const status = $('#form-status');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const checks = [
      ['#f-first', el => el.value.trim().length > 0],
      ['#f-email', el => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())],
      ['#f-msg', el => el.value.trim().length > 3],
    ];
    let bad = null;
    checks.forEach(([sel, ok]) => {
      const el = $(sel);
      const fail = !ok(el);
      el.closest('.field').classList.toggle('has-error', fail);
      el.setAttribute('aria-invalid', String(fail));
      if (fail && !bad) bad = el;
    });
    if (bad) {
      status.textContent = 'Please add your name, a valid work email and a short message.';
      bad.focus();
      return;
    }
    status.textContent = '';
    // PLACEHOLDER: connect to a form service or CRM here.
    const first = $('#f-first').value.trim().split(' ')[0];
    $('#sent-title').textContent = `Thank you, ${first}.`;
    const topic = $('#f-topic').value;
    $('#sent-text').textContent = topic === 'Not sure yet'
      ? `We'll reply within one working day.`
      : `We'll match you with a ${topic.toLowerCase()} specialist and reply within one working day.`;
    const sent = $('#sent');
    form.hidden = true;
    sent.hidden = false;
    sent.focus();
    if (G && !reduce) gsap.from(sent.children, { y: 20, autoAlpha: 0, duration: .7, stagger: .08, ease: 'power3.out' });
  });

  /* ---------- Motion ---------- */
  if (!G || reduce) return;

  // Hero intro
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.nav__inner', { y: -10, autoAlpha: 0, duration: .8 }, 0)
    .fromTo('.hero__media video', { scale: 1.08 }, { scale: 1, duration: 2.2 }, 0)
    .from('.hero__title .wl > span', { yPercent: 110, duration: 1, stagger: .04 }, .35)
    .from('.hero__lead, .hero__ctas', { y: 18, autoAlpha: 0, duration: .8, stagger: .1 }, .8)
    .from('.hero__pause', { autoAlpha: 0, duration: .6 }, 1.1);

  const up = (targets, trigger, extra = {}) => gsap.from(targets, { y: 28, autoAlpha: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger, start: 'top 86%' }, ...extra });

  // Big headings: masked lines rise in, eyebrow and lead follow
  $$('.bhead, .contact__head').forEach(h => {
    gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 82%' } })
      .from($$('.eyebrow', h), { y: 14, autoAlpha: 0, duration: .7, ease: 'power3.out' })
      .from($$('.ln > span', h), { yPercent: 110, duration: 1.1, stagger: .09, ease: 'power4.out' }, .05)
      .from($$('.bhead__lead, .sec-lead', h), { y: 20, autoAlpha: 0, duration: .8, ease: 'power3.out' }, .35);
  });

  // Who we are: words light up as you read down, photo opens, list rises
  gsap.to('#about-text .w', { color: '#0F1424', stagger: .1, ease: 'none', scrollTrigger: { trigger: '#about-text', start: 'top 78%', end: 'bottom 42%', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: '.about__grid', start: 'top 80%' } })
    .fromTo('.about__media', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut' })
    .fromTo('.about__media img', { scale: 1.2 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0)
    .from('.about__h, .does li', { y: 30, autoAlpha: 0, stagger: .08, duration: .8, ease: 'power3.out' }, .3);

  // Technology: pinned horizontal scroll on desktop
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const track = $('.tech__track');
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.tech__pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    const count = $('#tech-n');
    const nPanels = $$('.panel').length;
    gsap.to('.tech__progress span', { scaleX: 1, ease: 'none', scrollTrigger: {
      trigger: '.tech__pin', start: 'top top', end: () => '+=' + dist(), scrub: true,
      onUpdate: self => { count.textContent = String(Math.min(nPanels, Math.floor(self.progress * nPanels) + 1)).padStart(2, '0'); },
    } });
    $$('.panel').forEach(p => {
      gsap.fromTo($('img', p), { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'center center', scrub: true } });
      gsap.from($$('.panel__num, h3, .panel__body > p, li', p), { y: 24, autoAlpha: 0, stagger: .04, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left 70%' } });
    });
  });
  mm.add('(max-width: 900px)', () => { $$('.panel').forEach(p => up(p, p)); });

  // How it works: the line draws across as you scroll, steps rise in
  gsap.to('.steps', { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 55%', scrub: true } });
  up('.step', '.steps', { stagger: .12, y: 40 });

  // What you can expect
  up('.promise', '.promises', { stagger: .1, y: 40 });

  // Contact
  up('.field, .form__foot', '.form', { stagger: .06 });
  gsap.fromTo('.contact__media img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // Footer: question rises line by line, e-mail row follows, then the wordmark draws up
  gsap.timeline({ scrollTrigger: { trigger: '.footer', start: 'top 75%' } })
    .from('.footer__title .ln > span', { yPercent: 110, duration: 1.1, stagger: .09, ease: 'power4.out' })
    .from('.footer__lead', { y: 20, autoAlpha: 0, duration: .8, ease: 'power3.out' }, .3)
    .from('.footer__mail', { y: 30, autoAlpha: 0, duration: .9, ease: 'power3.out' }, .4)
    .from('.footer__circle', { scale: 0, rotate: -90, duration: .9, ease: 'back.out(1.6)' }, .6);
  gsap.fromTo('.footer__logo', { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 30 }, {
    clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.footer__mark', start: 'top 95%', end: 'bottom bottom', scrub: true },
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
