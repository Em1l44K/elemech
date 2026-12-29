/* ===== Tło sekcji „Umów wizytę” i brama warsztatu ===== */
/* Światła mijania przejeżdżającego auta przesuwają się po ścianie warsztatu. Sam CSS (transform); ruch stoi, gdy sekcji nie widać. */
(() => {
  const s = document.querySelector('.contact'), e = document.createElement('div');
  e.className = 'swiatla'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div><i></i><i></i></div>'; s.prepend(e);
  new IntersectionObserver(([x]) => e.classList.toggle('jada', x.isIntersecting)).observe(s);
})();
/* Brama */
(() => {
  if (!window.gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const brama = document.querySelector('.brama');
  brama.classList.add('jest');
  // brama jest sztywna: cała jedzie w górę razem z przewijaniem i chowa się za krawędzią sekcji
  gsap.fromTo(brama, { yPercent: 0 }, { yPercent: -101, ease: 'none',
    scrollTrigger: { trigger: '.services', start: 'top 80%', end: 'top 4%', scrub: true } });
})();
/* Zdjęcie w sekcji „Jak działamy” powoli się oddala przy przewijaniu */
(() => {
  if (!window.gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.fromTo('.konkrety__kadr>img', { scale: 1.14 }, { scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.konkrety__kadr', start: 'top bottom', end: 'bottom top', scrub: true } });
})();
