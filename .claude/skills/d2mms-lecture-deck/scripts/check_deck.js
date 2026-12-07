// Deck check. Run in the browser on a rendered deck (slides.html), e.g. through the browser tool's JavaScript runner.
// Reports: slide count, KaTeX errors, applets mounted, slides taller than the 700 px frame with folds closed and open.
// The first reading after a reload can be off while fonts load: re-measure a flagged slide before fixing it.
(async () => {
  await document.fonts.ready;
  Reveal.configure({ transition: 'none' });
  const closed = [], open = [];
  for (const s of Reveal.getSlides()) {
    const i = Reveal.getIndices(s);
    Reveal.slide(i.h, i.v);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const name = (s.querySelector('h2,h3')?.textContent || 'title').slice(0, 40);
    if (s.scrollHeight > 700) closed.push(name + ': ' + s.scrollHeight);
    const folds = s.querySelectorAll('details');
    if (folds.length) {
      folds.forEach(d => (d.open = true));
      if (s.scrollHeight > 700) open.push(name + ': ' + s.scrollHeight);
      folds.forEach(d => (d.open = false));
    }
  }
  Reveal.slide(0);
  return {
    slides: Reveal.getTotalSlides(),
    katexErrors: document.querySelectorAll('.katex-error').length,
    appletsMounted: document.querySelectorAll('[data-mounted]').length,
    appletsInDeck: document.querySelectorAll('.viz[data-viz]').length,
    overflowClosed: closed,
    overflowWithFoldsOpen: open, // proofs may scroll; Show-answer folds should fit
  };
})();
