/* ===== Elemech – animowane tła spokojnych sekcji (inspiracja: React Bits „Backgrounds”, napisane od zera w czystym JS)
   Każde tło to jeden <canvas> pod treścią. Rysuje tylko, gdy sekcja jest na ekranie, ok. 30 klatek na sekundę.
   Przy „ograniczonym ruchu” w systemie zostaje jedna nieruchoma klatka. ===== */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BLUE = [41, 151, 255];
  const rgba = a => `rgba(${odcien.rgb},${a})`;

  function mount(section, draw, setup) {
    if (!section) return;
    const c = document.createElement('canvas');
    c.className = 'tlo'; c.setAttribute('aria-hidden', 'true');
    section.prepend(c);
    section.classList.add('ma-tlo');
    const ctx = c.getContext('2d');
    let W = 0, H = 0, state = {}, visible = false, raf = 0, last = 0, t = Math.random() * 100;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = c.clientWidth; H = c.clientHeight;
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state = setup ? setup(W, H) : {};
      if (reduced || !visible) { ctx.clearRect(0, 0, W, H); draw(ctx, W, H, t, 0, state); }
    };
    const frame = now => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (now - last < 32) return; // ~30 kl./s wystarczy, oszczędza baterię
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t += dt;
      ctx.clearRect(0, 0, W, H);
      draw(ctx, W, H, t, dt, state);
    };
    const start = () => { if (!raf && visible && !reduced) { last = 0; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { rootMargin: '100px' }).observe(section);
    document.addEventListener('visibilitychange', start);
    new ResizeObserver(size).observe(section);
    size();
  }

  /* Wybrane przez emila: tylko dwa subtelne tła, na zmianę w kolejnych sekcjach */
  // falujące kropki: siatka, która faluje jak pole prądu
  const kropki = [(ctx, W, H, t, dt, s) => {
    for (const p of s.dots) {
      const k = (Math.sin(p.x * 0.012 + t * 1.1) + Math.sin(p.y * 0.018 - t * 0.8) + Math.sin((p.x + p.y) * 0.006 + t * 0.5) + 3) / 6; // 0..1
      const a = 0.04 + Math.pow(k, 3) * 0.5, r = 0.7 + k * 1.1;
      ctx.fillStyle = rgba(a.toFixed(3));
      ctx.fillRect(p.x - r, p.y - r - k * 4, r * 2, r * 2);
    }
  }, (W, H) => {
    const g = W < 700 ? 20 : 24, dots = [];
    for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) dots.push({ x, y });
    return { dots };
  }];
  // unoszące się iskry: drobne punkty powoli płynące w górę
  const iskry = [(ctx, W, H, t, dt, s) => {
    for (const p of s.ps) {
      p.y -= p.v * dt; p.x += Math.sin(t * p.f + p.ph) * 6 * dt;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      ctx.fillStyle = rgba((p.a * (0.6 + 0.4 * Math.sin(t * 2 + p.ph))).toFixed(3));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
  }, (W, H) => ({
    ps: Array.from({ length: Math.round(W * H / 14000) }, () => ({
      x: Math.random() * W, y: Math.random() * H, v: 8 + Math.random() * 22, r: 0.6 + Math.random() * 1.4,
      a: 0.25 + Math.random() * 0.45, f: 0.3 + Math.random() * 0.6, ph: Math.random() * 6.283
    }))
  })];
  mount(document.querySelector('.stats'), ...kropki);
  mount(document.querySelector('.steps'), ...iskry);
  mount(document.querySelector('.faq'), ...kropki);
  mount(document.querySelector('.contact'), ...iskry);
})();

/* ===== Filmy w nagłówku i przy ciągniku: płynna pętla zamiast twardego cięcia.
   Pod koniec filmu druga kopia startuje od początku i miękko się przenika, więc światło nie „skacze”. ===== */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const FADE = 1.2; // sekundy przenikania
  document.querySelectorAll('.hero__video, .heavy__video').forEach(a => {
    const b = a.cloneNode(false);
    b.removeAttribute('id'); b.removeAttribute('poster'); b.removeAttribute('src'); b.removeAttribute('autoplay'); b.autoplay = false;
    b.preload = 'auto'; b.muted = true; b.loop = false; b.setAttribute('aria-hidden', 'true');
    b.style.opacity = '0'; b.style.transition = `opacity ${FADE}s linear`;
    a.after(b); // b leży nad a; a zawsze widoczny, b się pojawia albo znika
    a.loop = false;
    let cur = a, busy = false, visible = true;
    const stopped = () => document.documentElement.classList.contains('film-stopped'); // przycisk „Zatrzymaj film” (script.js)
    const update = () => {
      if (!visible || stopped()) { a.pause(); b.pause(); return; }
      (busy ? [a, b] : [cur]).forEach(v => { if (v.currentSrc || v.src) v.play().catch(() => {}); });
    };
    addEventListener('film-stop', update);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(a.parentElement);
    const swap = () => {
      const next = cur === a ? b : a;
      next.currentTime = 0;
      next.play().catch(() => {});
      busy = true;
      if (next === b) b.style.opacity = '1'; else b.style.opacity = '0';
      setTimeout(() => { cur.pause(); cur = next; busy = false; }, FADE * 1000 + 50);
    };
    const tick = () => {
      // kopia wczytuje ten sam film zawczasu (z pamięci przeglądarki), żeby była gotowa przed przenikaniem
      if (cur === a && a.currentSrc && b.src !== a.currentSrc) { b.src = a.currentSrc; b.load(); b.pause(); }
      if (visible && !stopped() && !busy && cur.duration && cur.currentSrc && cur.duration - cur.currentTime < FADE + 0.1) swap();
      requestAnimationFrame(tick);
    };
    // awaryjnie: gdyby film się skończył bez przenikania (np. karta w tle), zaczynamy od nowa
    [a, b].forEach(v => v.addEventListener('ended', () => { if (v === cur && !busy && !stopped()) { v.currentTime = 0; v.play().catch(() => {}); } }));
    requestAnimationFrame(tick);
  });
})();
