/* ===== Elemech – efekty interakcji: przyklejone menu, magnetyczne przyciski, światło kursora, karty 3D ===== */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!window.gsap;

  /* --- 1. Przyklejone menu: po przewinięciu ciemnieje, chowa się przy przewijaniu w dół,
         wraca przy przewijaniu w górę, a znacznik pokazuje, w której sekcji jesteś --- */
  const nav = document.getElementById('nav');
  if (nav) {
    let ticking = false;
    const update = () => {
      const y = scrollY;
      nav.classList.toggle('nav--scrolled', y > 40);
      // menu zostaje widoczne cały czas (na życzenie) – tylko ciemnieje po przewinięciu
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();


    /* Kliknięcie w pozycję menu: ta sama zasłona co przy przejściu do polityki prywatności,
       a pod nią natychmiastowy skok do sekcji */
    const root = document.documentElement;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let busy = false;
    nav.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || still || busy || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault(); e.stopPropagation(); // zamiast płynnego przewijania – zasłona
      busy = true;
      nav.classList.remove('open');
      const burger = document.getElementById('burger'); if (burger) burger.setAttribute('aria-expanded', 'false');
      root.classList.remove('entering'); root.classList.add('leaving');
      setTimeout(() => {
        const y = target.id === 'start' ? 0 : target.getBoundingClientRect().top + scrollY - 52;
        if (window.lenis) window.lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
        if (window.ScrollTrigger) ScrollTrigger.update();
        history.replaceState(null, '', a.getAttribute('href'));
        root.classList.remove('leaving'); root.classList.add('entering');
        target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true });
        setTimeout(() => { root.classList.remove('entering'); busy = false; }, 380);
      }, 230);
    }, true);

    // znacznik aktywnej sekcji
    const links = [...nav.querySelectorAll('.nav__links a[href^="#"]')];
    const bar = document.createElement('span'); bar.className = 'nav__indicator'; bar.setAttribute('aria-hidden', 'true');
    nav.querySelector('.nav__links').appendChild(bar);
    const moveBar = a => {
      if (!a) { bar.style.opacity = 0; return; }
      bar.style.opacity = 1;
      bar.style.width = a.offsetWidth + 'px';
      bar.style.transform = `translateX(${a.offsetLeft}px)`;
    };
    let current = null;
    const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) current = e.target; });
      const visibleNow = sections.filter(s => { const r = s.getBoundingClientRect(); return r.top < innerHeight * 0.45 && r.bottom > innerHeight * 0.45; });
      const sec = visibleNow[0] || null;
      links.forEach(a => {
        const on = sec && a.getAttribute('href') === '#' + sec.id;
        a.classList.toggle('active', !!on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      moveBar(links.find(a => a.classList.contains('active')));
    }, { rootMargin: '-45% 0px -54% 0px' });
    sections.forEach(s => io.observe(s));
    addEventListener('resize', () => moveBar(links.find(a => a.classList.contains('active'))));
  }

  /* --- Usługi: linia prądu biegnie między kartami i zapala je po kolei przy przewijaniu.
         Na telefonie to pionowa linia łącząca ikony na liście --- */
  const grid = document.querySelector('.services__grid');
  if (grid && hasGsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const cards = [...grid.querySelectorAll('.card')];
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'circuit'); svg.setAttribute('aria-hidden', 'true');
    grid.prepend(svg);
    let lit = null, pulse = null, total = 0, stops = [];
    const draw = () => {
      const W = grid.clientWidth, H = grid.clientHeight, list = matchMedia('(max-width:700px)').matches;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const box = cards.map(c => ({ c, x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }));
      let d = '', stubs = '', nodes = [];
      if (list) {
        const x = 46;
        d = `M${x} 0V${box[box.length - 1].y + 52}`;
        nodes = box.map(b => ({ c: b.c, at: b.y + 40 }));
      } else {
        const rows = [...new Set(box.map(b => b.y))].map(y => box.filter(b => b.y === y));
        const up = 22, r = 12; let len = 0;
        rows.forEach((row, i) => {
          const y = row[0].y - up, right = i % 2 === 0, x0 = right ? -r : W + r, x1 = right ? W + r : -r, dir = right ? 1 : -1;
          d += i ? '' : `M${x0} ${y}`;
          d += `H${i < rows.length - 1 ? x1 - dir * r : x1}`;
          row.forEach(b => {
            const nx = b.x + 58;
            // odgałęzienie do karty: szara podkładka + niebieski przewód, który „spływa” w dół, gdy dojdzie prąd
            stubs += `<g class="circuit__stub" data-i="${nodes.length}"><path d="M${nx} ${y}V${b.y}"/><path class="circuit__stub-lit" pathLength="1" d="M${nx} ${y}V${b.y}"/><circle cx="${nx}" cy="${y}" r="4"/></g>`;
            nodes.push({ c: b.c, at: len + Math.abs(nx - x0) });
          });
          if (i < rows.length - 1) {
            const ny = rows[i + 1][0].y - up;
            d += `Q${x1} ${y} ${x1} ${y + r}V${ny - r}Q${x1} ${ny} ${x1 - dir * r} ${ny}`;
            len += W + 2 * r + (ny - y);
          }
        });
      }
      svg.innerHTML = `<path class="circuit__base" d="${d}"/><g class="circuit__stubs">${stubs}</g><path class="circuit__lit" d="${d}"/><path class="circuit__pulse" d="${d}"/>`;
      lit = svg.querySelector('.circuit__lit'); pulse = svg.querySelector('.circuit__pulse');
      total = lit.getTotalLength(); stops = nodes;
      svg.querySelectorAll('.circuit__stub').forEach(g => { stops[+g.dataset.i].stub = g; });
      lit.style.strokeDasharray = total; pulse.style.strokeDasharray = `34 ${total}`;
    };
    let progress = 0;
    const paint = () => {
      const at = progress * total;
      lit.style.strokeDashoffset = total - at;
      stops.forEach(s => { const on = at >= s.at; s.c.classList.toggle('is-live', on); if (s.stub) s.stub.classList.toggle('on', on); });
    };
    const redraw = () => { draw(); paint(); };
    redraw();
    ScrollTrigger.create({ trigger: grid, start: 'top 75%', end: 'bottom 70%', scrub: 0.6, onUpdate: self => { progress = self.progress; paint(); } });
    addEventListener('resize', redraw);
    if (document.fonts) document.fonts.ready.then(redraw);
    // mały impuls krążący po zapalonej części linii
    let seen = false, run = 0;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(grid);
    let wait = 0;
    gsap.ticker.add((t, ms) => {
      if (!seen || (wait += ms) < 30) return; // ok. 30 razy na sekundę wystarczy
      const dt = wait; wait = 0;
      const end = progress * total;
      run = run > end ? 0 : run + dt * 0.45;
      pulse.style.strokeDashoffset = -run;
      pulse.style.opacity = end > 60 ? 1 : 0;
    });
  }

  /* --- Sekcja „Jak działamy”: linia postępu rysuje się przy przewijaniu,
         a gdy dojdzie do kroku, jego cyfra wypełnia się kolorem i karta się „zapala” --- */
  const stepsGrid = document.querySelector('.steps__grid');
  if (stepsGrid && hasGsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const steps = [...stepsGrid.querySelectorAll('.step')];
    const line = document.createElement('div'); line.className = 'steps__line'; line.setAttribute('aria-hidden', 'true');
    line.innerHTML = '<span class="steps__fill"></span>' + steps.map(() => '<i class="steps__dot"></i>').join('');
    stepsGrid.prepend(line);
    const fill = line.querySelector('.steps__fill'), dots = [...line.querySelectorAll('.steps__dot')];
    steps.forEach(st => { const n = st.querySelector('.step__n'); if (n) n.dataset.n = n.textContent; });
    const upright = matchMedia('(max-width:600px)'); // telefon: linia pionowa za kartami
    const placeDots = () => {
      const g = stepsGrid.getBoundingClientRect();
      steps.forEach((st, i) => {
        const r = st.getBoundingClientRect();
        dots[i].style.left = (r.left - g.left + 32) + 'px';
        dots[i].style.top = (r.top - g.top + 32) + 'px';
      });
    };
    placeDots(); addEventListener('resize', placeDots);
    ScrollTrigger.create({
      trigger: stepsGrid, start: 'top 62%', end: 'bottom 30%', scrub: 0.8,
      onUpdate: self => {
        const p = self.progress;
        fill.style.transform = upright.matches ? `scaleY(${p})` : `scaleX(${p})`;
        fill.style.setProperty('--p', p);
        steps.forEach((st, i) => {
          // każdy krok ma swój kawałek drogi; cyfra wypełnia się od dołu
          const local = Math.min(1, Math.max(0, p * steps.length - i));
          st.style.setProperty('--fillp', local);
          const done = local >= 0.98;
          st.classList.toggle('is-done', done);
          dots[i].classList.toggle('on', local > 0.02);
        });
      }
    });
    // przeliczenie pozycji po wczytaniu czcionek i obrazów (inaczej linia rusza za wcześnie)
    addEventListener('load', () => { placeDots(); ScrollTrigger.refresh(); });
    if (document.fonts) document.fonts.ready.then(() => { placeDots(); ScrollTrigger.refresh(); });
  }

  /* --- FAQ: przewód z boku zapala się przy przewijaniu, otwarte pytanie świeci mocniej (reszta w CSS) --- */
  const faq = document.querySelector('.faq__list');
  if (faq && hasGsap && window.ScrollTrigger && !reduced) {
    const rows = [...faq.querySelectorAll('details')];
    const lightFaq = self => {
      const at = self.progress * faq.offsetHeight;
      faq.style.setProperty('--lit', self.progress);
      rows.forEach(r => r.classList.toggle('is-live', at >= r.offsetTop + 40));
    };
    const st = ScrollTrigger.create({ trigger: faq, start: 'top 75%', end: 'bottom 60%', scrub: 0.6, onUpdate: lightFaq });
    // otwarcie pytania zmienia wysokość strony
    rows.forEach(r => r.addEventListener('toggle', () => { ScrollTrigger.refresh(); lightFaq(st); }));
  }

  // na telefonach i przy ograniczonym ruchu – bez efektów kursora (poniżej)
  /* --- Przycisk „wróć na górę” z kółkiem postępu przewijania --- */
  const toTop = document.createElement('a');
  toTop.href = document.getElementById('start') ? '#start' : '#'; toTop.className = 'to-top'; toTop.setAttribute('aria-label', 'Wróć na górę strony');
  toTop.innerHTML = '<svg class="to-top__ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><circle class="to-top__progress" cx="24" cy="24" r="22"/></svg>'
    + '<svg class="to-top__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(toTop);
  const ring = toTop.querySelector('.to-top__progress'), C = 2 * Math.PI * 22;
  ring.style.strokeDasharray = C;
  const small = matchMedia('(max-width:960px)');
  const updTop = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    ring.style.strokeDashoffset = C * (1 - p);
    // na telefonie dopiero przy samej stopce, żeby nie zasłaniał cen i pól formularza
    toTop.classList.toggle('show', small.matches ? scrollY > 300 && max - scrollY < 60 : scrollY > innerHeight * 0.9);
  };
  addEventListener('scroll', updTop, { passive: true }); updTop();

  if (reduced || !finePointer) return;

  /* --- 2. Magnetyczne przyciski: przyciągają się do kursora już z bliska, za każdym razem --- */
  const mags = [...document.querySelectorAll('.dock__btn, .hero .btn, .contact .btn, .btn--magnetic, .to-top')].map(btn => {
    btn.classList.add('is-magnetic');
    // w „wróć na górę” rusza się tylko strzałka; pierścień postępu zostaje na kole przycisku
    const inner = btn.querySelector('.to-top__arrow') || btn.querySelector('svg, span:not(.btn__num)');
    // przycisk w formularzu: słaby magnes z limitem, żeby nigdy nie zasłonił pól i zgody nad nim
    if (btn.closest('form')) return { btn, inner, active: false, strength: 0.15, reach: 24, maxX: 12, minY: 0, maxY: 6 };
    return { btn, inner, active: false, strength: btn.classList.contains('dock__btn') ? 0.4 : 0.45, reach: 60, maxX: 999, minY: -999, maxY: 999 };
  });
  const moveTo = (el, x, y, d, ease) => {
    if (hasGsap) gsap.to(el, { x, y, duration: d, ease, overwrite: true });
    else el.style.translate = `${x}px ${y}px`;
  };
  addEventListener('pointermove', e => {
    // tylko jeden przycisk naraz: ten najbliżej kursora (w zasięgu)
    let best = null, bestD = Infinity;
    mags.forEach(m => {
      const r = m.btn.getBoundingClientRect();
      m.d = null;
      if (!r.width) return;
      // pozycja bez aktualnego przesunięcia (żeby przycisk nie „uciekał”)
      const tx = hasGsap ? gsap.getProperty(m.btn, 'x') : 0, ty = hasGsap ? gsap.getProperty(m.btn, 'y') : 0;
      const cx = r.left - tx + r.width / 2, cy = r.top - ty + r.height / 2;
      m.dx = e.clientX - cx; m.dy = e.clientY - cy;
      // odległość od krawędzi przycisku (0 = kursor nad przyciskiem)
      const ex = Math.max(0, Math.abs(m.dx) - r.width / 2), ey = Math.max(0, Math.abs(m.dy) - r.height / 2);
      const d = Math.hypot(ex, ey);
      if (d < m.reach && d < bestD) { best = m; bestD = d; }
    });
    mags.forEach(m => {
      if (m === best) {
        m.active = true;
        const mx = Math.max(-m.maxX, Math.min(m.maxX, m.dx * m.strength));
        const my = Math.max(m.minY, Math.min(m.maxY, m.dy * m.strength));
        moveTo(m.btn, mx, my, 0.5, 'power3.out');
        if (m.inner) moveTo(m.inner, m.dx * m.strength * 0.35, m.dy * m.strength * 0.35, 0.5, 'power3.out');
      } else if (m.active) {
        m.active = false;
        moveTo(m.btn, 0, 0, 1, 'elastic.out(1, 0.35)');
        if (m.inner) moveTo(m.inner, 0, 0, 1, 'elastic.out(1, 0.35)');
      }
    });
  }, { passive: true });

  /* --- 3. Światło kursora: jasny środek przy kursorze, miękko rozchodzi się w ciemność.
         Gaśnie nad filmami, modelami 3D, mapą i zdjęciami – świeci tylko na ciemnych sekcjach z tekstem --- */
  const spot = document.createElement('div');
  spot.className = 'spotlight'; spot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(spot);
  const graphics = '.hero, .ev__car, .heavy, .map, iframe, video, canvas, img, .contact__map';
  let sx = innerWidth / 2, sy = innerHeight / 2, tx = sx, ty = sy, raf = 0, checkT = 0, overFrame = false, inside = false;
  const loop = () => {
    // szybkie, ale miękkie podążanie; pętla działa, dopóki światło nie dogoni kursora
    sx += (tx - sx) * 0.35; sy += (ty - sy) * 0.35;
    if (Math.abs(tx - sx) + Math.abs(ty - sy) < 0.5) { sx = tx; sy = ty; }
    spot.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
    raf = (sx !== tx || sy !== ty) ? requestAnimationFrame(loop) : 0;
  };
  const checkGraphic = () => {
    checkT = 0;
    if (overFrame || !inside) { spot.classList.remove('on'); return; }
    const el = document.elementFromPoint(tx, ty);
    spot.classList.toggle('on', !!el && (!el.closest(graphics) || !!el.closest('.explode'))); // sekcja z akumulatorem: światło działa
  };
  const frames = [...document.querySelectorAll('iframe')];
  const queueCheck = d => { if (!checkT) checkT = setTimeout(checkGraphic, d); };
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    overFrame = false; inside = true;
    tx = e.clientX; ty = e.clientY;
    // tuż przy mapie gasimy od razu (po wejściu na nią strona nie dostaje już ruchów myszy)
    if (frames.some(f => { const r = f.getBoundingClientRect(); return tx > r.left - 40 && tx < r.right + 40 && ty > r.top - 40 && ty < r.bottom + 40; })) {
      overFrame = true; spot.classList.remove('on');
    }
    queueCheck(50);
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  addEventListener('scroll', () => queueCheck(80), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { inside = false; spot.classList.remove('on'); });
  // mapa (iframe) „zjada” ruch myszy, więc gasimy światło przy wejściu na nią i nie zapalamy, dopóki kursor z niej nie zejdzie
  document.querySelectorAll('iframe').forEach(f => f.addEventListener('pointerenter', () => { overFrame = true; spot.classList.remove('on'); }));
  addEventListener('blur', () => { inside = false; spot.classList.remove('on'); });

  /* --- 4. Karty usług przechylające się w 3D za kursorem (do tego, co już jest) --- */
  if (!hasGsap) return;
  document.querySelectorAll('.services .card, #uslugi .card, .steps .step').forEach(card => {
    card.classList.add('is-tilt');
    const icon = card.querySelector('.card__icon');
    const price = card.querySelector('.card__price');
    gsap.set(card, { transformPerspective: 900, transformStyle: 'preserve-3d' });
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    card.addEventListener('pointerenter', () => {
      gsap.to(card, { y: -6, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      if (icon) gsap.to(icon, { z: 40, duration: 0.4, ease: 'power3.out' });
      if (price) gsap.to(price, { z: 24, duration: 0.4, ease: 'power3.out' });
    });
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 12); rx(-py * 12);
    });
    card.addEventListener('pointerleave', () => {
      rx(0); ry(0);
      gsap.to(card, { y: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      if (icon) gsap.to(icon, { z: 0, duration: 0.5 });
      if (price) gsap.to(price, { z: 0, duration: 0.5 });
    });
  });
})();
