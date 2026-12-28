/* Kolory strony: niebieski = prąd i przyciski, ciepła biel = napisy i przewody. Czytają je iskry, tła i modele 3D. */
window.odcien = { a: '#2997ff', kon: '#c9c4ba', rgb: '41,151,255', iskra: '201,196,186', mat: [], tex: [] };
{ // przewody w aucie świecą ciepłą bielą; model wczytuje się później, więc sprawdzamy co chwilę, aż się pojawi
  const t = setInterval(() => {
    const p = odcien.mat.filter(([, e]) => e.color === 1713459);
    if (p.length) { p.forEach(([m]) => m.emissive.set(odcien.kon)); clearInterval(t); }
  }, 300);
}
