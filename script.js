/* ===== Elemech – interakcje i animacje ===== */
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 700px)').matches;

  /* --- Menu mobilne --- */
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('.nav__links a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

  if (!document.getElementById('start')) return; // podstrony: potrzebne jest tylko menu

  /* --- Film w hero (lżejszy na telefonie). Przy ograniczonym ruchu stoi na pierwszej klatce --- */
  const heroVideo = document.getElementById('heroVideo');
  if (reduced) heroVideo.addEventListener('loadedmetadata', () => { heroVideo.currentTime = 0.1; }, { once: true });
  else heroVideo.autoplay = true;
  heroVideo.src = isMobile ? heroVideo.dataset.srcMobile : heroVideo.dataset.srcDesktop;

  /* --- Przycisk zatrzymujący filmy w tle i iskry (tla.js i pętla iskier sprawdzają klasę „film-stop”).
         Przy ograniczonym ruchu filmy i tak stoją, więc przycisku nie ma --- */
  const root = document.documentElement, filmBtn = document.getElementById('filmStop');
  const filmStopped = () => root.classList.contains('film-stopped');
  if (!reduced) {
    filmBtn.hidden = false;
    filmBtn.addEventListener('click', () => {
      const label = root.classList.toggle('film-stopped') ? 'Odtwórz film' : 'Zatrzymaj film';
      filmBtn.setAttribute('aria-label', label); filmBtn.title = label;
      dispatchEvent(new Event('film-stop'));
    });
  }

  /* --- Mapa Google wczytuje się dopiero po kliknięciu --- */
  document.querySelectorAll('.map[data-map]').forEach(map => {
    map.querySelector('button').addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.title = map.dataset.title; f.referrerPolicy = 'no-referrer'; f.src = map.dataset.map; f.tabIndex = 0;
      map.replaceChildren(f); map.classList.add('is-open'); f.focus();
    });
  });

  /* --- Film w sekcji ciężarowej ładowany dopiero przy zbliżeniu --- */
  const heavyVideo = document.querySelector('.heavy__video');
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) {
      heavyVideo.src = isMobile ? heavyVideo.dataset.src.replace('-720', '-360') : heavyVideo.dataset.src;
      if (filmStopped()) heavyVideo.preload = 'auto';
      else if (!reduced) heavyVideo.play().catch(() => {});
      else heavyVideo.addEventListener('loadedmetadata', () => { heavyVideo.currentTime = 0.1; }, { once: true });
      obs.disconnect();
    }
  }, { rootMargin: '800px' }).observe(heavyVideo);

  /* --- Obrazki zastępcze modeli i filmu: dopiero po pokazaniu startu (albo przy pierwszym przewinięciu) --- */
  const posters = () => { document.documentElement.classList.add('plakaty'); heavyVideo.poster = heavyVideo.dataset.poster; };
  addEventListener('scroll', posters, { once: true, passive: true });
  setTimeout(posters, 2500);

  /* --- Modele 3D (duże pliki) ładowane dopiero przy zbliżeniu do ich sekcji --- */
  // zanim się wczytają, w ich miejscu stoi gotowy obrazek (plakat) z pliku modele/plakat-*.webp
  // scena (lekka) wczytuje się przy akumulatorze, a plik auta (duży) dopiero przy sekcji z autem
  const added = new Set();
  const ev = document.getElementById('hybrydy');
  const start3d = entries => {
    const near = entries.filter(e => e.isIntersecting).map(e => e.target);
    if (!near.length) return;
    ['three-scene.bundle.js', ...(near.includes(ev) ? ['modele/auto-glb.js'] : [])].filter(src => !added.has(src)).forEach(src => {
      added.add(src);
      if (src.includes('auto-glb') && location.protocol.startsWith('http')) { // w internecie: mniejszy plik, bez przerabiania tekstu na model
        fetch('modele/auto.glb').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
          .then(b => { window.ELEMECH_CAR = b; dispatchEvent(new Event('auto-glb')); }).catch(() => {}); // bez modelu zostaje obrazek
        return;
      }
      const s = document.createElement('script');
      s.src = src; if (src.includes('auto-glb')) s.onload = () => dispatchEvent(new Event('auto-glb')); // car-scene.js czeka na ten sygnał
      document.body.append(s);
    });
  };
  const watch3d = margin => {
    const io = new IntersectionObserver(start3d, { rootMargin: margin });
    io.observe(document.getElementById('wnetrze')); io.observe(ev);
  };
  watch3d('200px');
  // na komputerze modele przygotowują się po cichu, gdy oglądasz start; na telefonie dopiero blisko sekcji (oszczędność danych)
  if (!isMobile && !(navigator.connection && navigator.connection.saveData)) setTimeout(() => {
    start3d([{ isIntersecting: true, target: document.getElementById('wnetrze') }]);
    setTimeout(() => start3d([{ isIntersecting: true, target: ev }]), 2500);
  }, 2500);
  // po pierwszym przewinięciu zaczynamy wcześniej, żeby model był gotowy na czas
  addEventListener('scroll', () => watch3d('1300px'), { once: true, passive: true });

  /* Panel pozostaje poza pierwszym ekranem i formularzem. */
  const dock = document.getElementById('dock');
  const start = document.getElementById('start'), contact = document.getElementById('kontakt');
  let introVisible = true, contactVisible = false;
  const panelObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === start) introVisible = entry.isIntersecting;
      if (entry.target === contact) contactVisible = entry.isIntersecting;
    }
    dock.classList.toggle('show', !introVisible && !contactVisible);
    document.body.classList.toggle('at-contact', contactVisible);
  });
  panelObserver.observe(start);
  panelObserver.observe(contact);

  /* --- Formularz: projekt przykładowy, więc nic nie wysyła. U prawdziwego klienta: demo = false (wysyłka przez Netlify) --- */
  const form = document.getElementById('form');
  const demo = true;
  form.addEventListener('submit', e => {
    if (demo) {
      e.preventDefault();
      setTimeout(() => form.dispatchEvent(new Event('input')));
      document.getElementById('formOk').hidden = false;
      form.reset();
    }
  });

  /* --- Formularz jako obwód: wypełnione pole zapala swój punkt, a komplet domyka obwód przy przycisku --- */
  const wire = document.createElement('div');
  wire.className = 'form__wire'; wire.setAttribute('aria-hidden', 'true'); wire.innerHTML = '<span></span>';
  form.prepend(wire);
  const fields = [...form.querySelectorAll('label')], send = form.querySelector('.btn');
  let closed = false;
  const flow = () => {
    let reach = 0, gap = false; // prąd nie przeskoczy pustego wymaganego pola
    fields.forEach(l => {
      const f = l.querySelector('input,textarea');
      const on = f.type === 'checkbox' ? f.checked : f.value.trim() !== '' && f.checkValidity();
      l.classList.toggle('is-on', on);
      if (f.required && !on) gap = true;
      if (on && !gap) reach = l.offsetTop + 10 - wire.offsetTop;
    });
    const ok = form.checkValidity();
    wire.style.setProperty('--fill', (ok ? wire.offsetHeight : reach) + 'px');
    wire.classList.toggle('is-closed', ok);
    if (ok && !closed) { send.classList.remove('zap'); void send.offsetWidth; send.classList.add('zap'); }
    closed = ok;
  };
  form.addEventListener('input', flow);
  addEventListener('resize', flow);

  /* --- Iskry / impulsy prądu w hero --- */
  const canvas = document.getElementById('sparks');
  const ctx = canvas.getContext('2d');
  let W, H, dpr, wires = [], pulses = [], sparks = [];
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // „przewody”: łamane linie biegnące przez ekran
    wires = [];
    const n = isMobile ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const pts = []; let x = -40, y = Math.random() * H;
      pts.push([x, y]);
      while (x < W + 40) {
        x += 80 + Math.random() * 160;
        if (Math.random() < 0.5) y += (Math.random() - 0.5) * 160;
        y = Math.max(20, Math.min(H - 20, y));
        pts.push([x, pts[pts.length - 1][1]]);
        pts.push([x, y]);
      }
      let len = 0; const seg = [];
      for (let j = 1; j < pts.length; j++) {
        const l = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
        seg.push(l); len += l;
      }
      wires.push({ pts, seg, len });
    }
  }
  function pointAt(w, d) {
    for (let j = 0; j < w.seg.length; j++) {
      if (d <= w.seg[j]) {
        const t = d / w.seg[j], a = w.pts[j], b = w.pts[j + 1];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      d -= w.seg[j];
    }
    return w.pts[w.pts.length - 1];
  }
  // przewody zasilające główny przycisk: jeden z lewej krawędzi, drugi z prawej, od dołu
  const callBtn = document.querySelector('.hero__cta .btn');
  let feeds = [], feedTurn = 0;
  function makeWire(pts) {
    const seg = []; let len = 0;
    for (let j = 1; j < pts.length; j++) { const l = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); seg.push(l); len += l; }
    return { pts, seg, len, feed: true };
  }
  function placeFeeds() {
    const c = canvas.getBoundingClientRect(), r = callBtn.getBoundingClientRect();
    if (!r.width) return;
    const L = r.left - c.left, B = r.bottom - c.top, cy = B - r.height / 2, cx = L + r.width / 2, low = Math.min(B + 34, H - 12);
    feeds = [
      makeWire([[-40, cy + 70], [L * 0.45, cy + 70], [L * 0.45 + Math.min(40, L * 0.2), cy], [L - 2, cy]]),
      makeWire([[W + 40, low - 60], [W * 0.82, low - 60], [W * 0.82 - 40, low], [cx, low], [cx, B + 2]])
    ];
  }
  function spawnPulse() {
    // na zmianę: impuls do przycisku i impuls w tle
    if (feedTurn++ % 2 === 0) placeFeeds();
    const w = feedTurn % 2 && feeds.length ? feeds[(feedTurn >> 1) % feeds.length] : wires[Math.floor(Math.random() * wires.length)];
    pulses.push({ w, d: 0, speed: (w.feed ? Math.max(3, w.len / 200) : 1.8 + Math.random() * 1.2), tail: 170 });
  }
  function zap(w) {
    const [x, y] = w.pts[w.pts.length - 1];
    burst(x, y);
    callBtn.classList.remove('zap'); void callBtn.offsetWidth; callBtn.classList.add('zap');
  }
  function burst(x, y) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 2.4;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1 });
    }
  }
  let last = 0, heroVisible = true;
  new IntersectionObserver(([e]) => heroVisible = e.isIntersecting).observe(canvas);
  let prev = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const ms = t - prev;
    if (!heroVisible || filmStopped() || ms < 24) return; // ok. 40 klatek na sekundę wystarczy na iskry
    prev = t;
    const k = Math.min(ms, 50) / 12; // tempo niezależne od odświeżania ekranu
    ctx.clearRect(0, 0, W, H);
    // słabo widoczne przewody
    ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${odcien.rgb},0.07)`;
    wires.concat(feeds).forEach(w => { ctx.beginPath(); w.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); });
    if (t - last > 1600 && pulses.length < 3) { spawnPulse(); last = t; }
    ctx.globalCompositeOperation = 'lighter';
    pulses = pulses.filter(p => {
      p.d += p.speed * k;
      const steps = 14;
      for (let s = 0; s < steps; s++) {
        const dd = p.d - (p.tail / steps) * s;
        if (dd < 0) break;
        const [x, y] = pointAt(p.w, Math.min(dd, p.w.len));
        const alpha = (1 - s / steps) * 0.75;
        ctx.fillStyle = `rgba(${s ? odcien.rgb : '200,235,255'},${alpha})`;
        ctx.beginPath(); ctx.arc(x, y, s ? 1.5 : 2.2, 0, Math.PI * 2); ctx.fill();
      }
      const [hx, hy] = pointAt(p.w, Math.min(p.d, p.w.len));
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
      g.addColorStop(0, `rgba(${odcien.rgb},.3)`); g.addColorStop(1, `rgba(${odcien.rgb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 26, 0, Math.PI * 2); ctx.fill();
      if (p.w.feed && !p.hit && p.d >= p.w.len) { p.hit = true; zap(p.w); }
      return p.d - (p.w.feed ? 0 : p.tail) < p.w.len;
    });
    sparks = sparks.filter(s => {
      s.x += s.vx * k; s.y += s.vy * k; s.vy += 0.12 * k; s.life -= 0.03 * k;
      ctx.fillStyle = `rgba(${odcien.iskra},${Math.max(s.life, 0)})`;
      ctx.fillRect(s.x, s.y, 2, 2);
      return s.life > 0;
    });
    ctx.globalCompositeOperation = 'source-over';
  }
  if (!reduced) { resize(); window.addEventListener('resize', resize); requestAnimationFrame(frame); }

  /* --- Animacje przewijania (GSAP) --- */
  if (!window.gsap || !window.ScrollTrigger || reduced) {
    document.documentElement.classList.remove('js');
    document.querySelectorAll('.stat__num').forEach(el => el.textContent = el.dataset.count + (el.hasAttribute('data-plus') ? '+' : ''));
    document.querySelectorAll('.current').forEach(p => p.style.strokeDasharray = 'none');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const returned = document.documentElement.classList.contains('returned');

  // Lenis: płynne, „maślane” przewijanie zsynchronizowane z animacjami GSAP
  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.2, anchors: { offset: -52 } });
    window.lenis = lenis; // potrzebne do przejścia z zasłoną w efekty.js
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.documentElement.style.scrollBehavior = 'auto';
  }

  /* ===== Efekty inspirowane React Bits (odtworzone bez Reacta) ===== */
  // pomocnik: dzieli tekst elementu na słowa i (opcjonalnie) litery, zachowując <br> i <span>
  function split(el, chars) {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'fx-word';
            if (chars) [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'fx-char'; c.textContent = ch; w.append(c); });
            else w.textContent = part;
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return el;
  }

  // 1) Split Text – tytuł hero wjeżdża litera po literze
  const heroTitle = document.querySelector('.hero__title');
  split(heroTitle, true);
  gsap.set(heroTitle, { opacity: 1, y: 0 });
  heroTitle.classList.remove('reveal');
  gsap.from(heroTitle.querySelectorAll('.fx-word'), { clipPath: 'inset(100% -10% -20% -10%)', yPercent: 40, duration: 0.8, ease: 'expo.out', stagger: 0.12, delay: 0.15 });

  // 2) Scroll Reveal – nagłówki sekcji rozjaśniają się słowo po słowie w rytm przewijania
  if (!returned) document.querySelectorAll('.section-head h2, .heavy h2, .ev h2').forEach(h => {
    split(h, false);
    gsap.fromTo(h.querySelectorAll('.fx-word'), { opacity: 0.12 }, {
      opacity: 1, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: h, start: 'top 85%', end: 'top 45%', scrub: true }
    });
  });

  // (efekt „szyfrowania” małych etykiet usunięty na prośbę – etykiety są statyczne)

  // hero wjeżdża na starcie
  gsap.to('.hero .reveal', { opacity: 1, y: 0, duration: 1.4, ease: 'power4.out', stagger: 0.15, delay: 0.2 });
  // tytuł hero oddala się i zanika przy przewijaniu
  gsap.to('.hero__content', { yPercent: -30, opacity: 0, scale: .94, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // pozostałe elementy wjeżdżają przy przewijaniu
  if (!returned) ScrollTrigger.batch('main > section:not(.hero) .reveal', {
    start: 'top 88%',
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: { amount: 0.28 } })
  });

  // licznik w sekcji liczb
  document.querySelectorAll('.stat__num').forEach(el => {
    const target = +el.dataset.count, plus = el.hasAttribute('data-plus');
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () =>
      gsap.to(o, { v: target, duration: 2.2, ease: 'power2.out',
        onUpdate: () => el.textContent = Math.round(o.v).toLocaleString('pl-PL') + (plus && o.v >= target ? '+' : '') }) });
  });

  // EV: auto 3D i jego uruchamianie obsługuje car-scene.js

  // filmy w tle stoją w miejscu: skalowanie ich przy przewijaniu mocno obciążało Firefoksa
})();
