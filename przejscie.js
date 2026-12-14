/* ===== Elemech – przejście między podstronami: ciemna zasłona z niebieską linią prądu ===== */
(() => {
  const root = document.documentElement, KEY = 'elemech-przejscie';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } },
    set: () => { try { sessionStorage.setItem(KEY, '1'); } catch {} }, del: () => { try { sessionStorage.removeItem(KEY); } catch {} } };
  if (store.get() && !still) {
    root.classList.add('entering');
    setTimeout(() => root.classList.remove('entering'), 400);
  }
  store.del();
  // powrót z pamięci przeglądarki: zasłona nie może zostać na ekranie
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving', 'entering'); });
  if (still) return;
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const to = new URL(a.href, location.href);
    if (to.protocol !== location.protocol || to.host !== location.host || !/(\.html|\/)$/.test(to.pathname) || to.pathname === location.pathname) return;
    e.preventDefault();
    store.set();
    root.classList.add('leaving');
    setTimeout(() => { location.href = to.href; }, 230);
  });
})();
