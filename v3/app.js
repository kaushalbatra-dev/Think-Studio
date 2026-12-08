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
  // Hide on scroll down, show on scroll up
  let lastY = window.scrollY;
  const setNavHidden = () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 6) return;
    nav.classList.toggle('is-hidden', y > lastY && y > 140 && !nav.classList.contains('menu-open'));
    lastY = y;
  };
  window.addEventListener('scroll', setNavHidden, { passive: true });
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
  // Always play by default (the button still lets people pause it)
  video.muted = true;
  setPaused(false);
  video.addEventListener('canplay', () => { if (!pauseBtn.classList.contains('is-paused')) video.play().catch(() => {}); }, { once: true });
  pauseBtn.addEventListener('click', () => setPaused(!video.paused));

  // Wrap each headline word in a mask so it can rise into place
  const title = $('#hero-title');
  // Three fixed lines (split at <br>), each word masked so it can rise into place
  title.innerHTML = title.innerHTML.split(/<br\s*\/?>/i).map(line =>
    `<span class="tl">${line.trim().split(/\s+/).map(w => `<span class="wl"><span>${w}</span></span>`).join(' ')}</span>`).join('');

  /* ---------- Who we are: split statement into words for the scroll scrub ---------- */
  const about = $('#about-text');
  about.innerHTML = about.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');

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
  $$('.bhead').forEach(h => {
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

  // Technology expertise: cards rise in, images settle
  $$('.xcard').forEach((c, i) => {
    gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 88%' } })
      .from(c, { y: 48, autoAlpha: 0, duration: .9, ease: 'power3.out', delay: (i % 3) * .1 })
      .fromTo($('img', c), { scale: 1.18 }, { scale: 1, duration: 1.6, ease: 'power3.out' }, 0);
  });

  // Assessment: six stage segments light up in turn, orbit turns slowly with scroll
  gsap.timeline({ scrollTrigger: { trigger: '.assess', start: 'top 65%' } })
    .from('.sdlc', { scale: .9, autoAlpha: 0, duration: 1, ease: 'power3.out' })
    .fromTo('.seg', { strokeDashoffset: 54, opacity: .2 }, { strokeDashoffset: 0, opacity: 1, duration: .5, stagger: .18, ease: 'power2.out' }, .3)
    .from('.sdlc__s', { autoAlpha: 0, duration: .4, stagger: .18 }, .4)
    .from('.assess__text > *', { y: 26, autoAlpha: 0, stagger: .09, duration: .8, ease: 'power3.out' }, .1);
  gsap.to('.sdlc__orbit', { rotate: 120, ease: 'none', scrollTrigger: { trigger: '.assess', start: 'top bottom', end: 'bottom top', scrub: true } });

  // What you can expect
  up('.promise', '.promises', { stagger: .1, y: 40 });

  // Footer: question rises line by line, e-mail row follows, then the wordmark draws up
  gsap.timeline({ scrollTrigger: { trigger: '.footer', start: 'top 75%' } })
    .from('.footer__title .ln > span', { yPercent: 110, duration: 1.1, stagger: .09, ease: 'power4.out' })
    .from('.footer__cta', { y: 20, autoAlpha: 0, duration: .8, ease: 'power3.out' }, .3);
  gsap.fromTo('.footer__logo', { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 30 }, {
    clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.footer__mark', start: 'top 95%', end: 'bottom bottom', scrub: true },
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
