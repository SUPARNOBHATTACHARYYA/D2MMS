/* Zoom for lecture decks.
   Click a figure to see it filling the slide; click again (or press Esc) to close.
   Every applet gets a "Zoom" button that shows it larger, still interactive. */
(function () {
  var overlay = null, back = null;

  var host = null;   // the slide that holds the overlay
  function currentSlide() { return (window.Reveal && Reveal.getCurrentSlide()) || document.querySelector('.reveal .slides section.present'); }

  function close() {
    if (!overlay) return;
    if (back) {                      // put the applet back where it was
      back.viz.classList.remove('zoomed');
      back.btn.textContent = '⤢ Zoom';
      back.mark.parentNode.insertBefore(back.viz, back.mark);
      back.mark.remove();
      back = null;
    }
    overlay.remove(); overlay = null;
    if (host) { host.style.overflowY = ''; host = null; }
    window.dispatchEvent(new Event('la-viz:resize'));
  }

  function open(content, closeOnClick) {
    close();
    overlay = document.createElement('div');
    overlay.className = 'zoom-overlay';
    overlay.appendChild(content);
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'zoom-close'; x.textContent = '✕ Close'; x.title = 'Close (Esc)';
    x.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    overlay.appendChild(x);
    if (closeOnClick) overlay.addEventListener('click', close);
    host = currentSlide();
    // Cover exactly the visible part of the slide, even if the slide is scrolled.
    overlay.style.top = host.scrollTop + 'px';
    overlay.style.height = host.clientHeight + 'px';
    host.style.overflowY = 'hidden';
    host.appendChild(overlay);
  }

  function zoomImage(img) {
    var big = img.cloneNode(true);
    big.removeAttribute('style'); big.removeAttribute('width'); big.removeAttribute('height');
    big.className = 'zoom-img';
    if (!big.getAttribute('src') && img.dataset.src) big.src = img.dataset.src;
    open(big, true);
  }

  function zoomApplet(viz, btn) {
    if (back && back.viz === viz) { close(); return; }
    var mark = document.createComment('applet');
    viz.parentNode.insertBefore(mark, viz);
    open(viz, false);
    back = { viz: viz, mark: mark, btn: btn };
    viz.classList.add('zoomed');
    btn.textContent = '⤡ Back';
    setTimeout(function () { window.dispatchEvent(new Event('la-viz:resize')); }, 30);
  }

  function setup() {
    document.querySelectorAll('.reveal .slides section img').forEach(function (img) {
      if (img.closest('.viz') || img.closest('#title-slide')) return;
      img.classList.add('zoomable');
      img.addEventListener('click', function () { zoomImage(img); });
    });
    document.querySelectorAll('.reveal .slides .viz').forEach(function (viz) {
      var head = viz.querySelector('.viz-head');
      if (!head || head.querySelector('.viz-zoom')) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'viz-zoom'; b.textContent = '⤢ Zoom';
      b.addEventListener('click', function () { zoomApplet(viz, b); });
      head.appendChild(b);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (overlay && (e.key === 'Escape' || e.key === 'Esc')) { e.preventDefault(); e.stopImmediatePropagation(); close(); }
  }, true);

  window.addEventListener('load', function () {
    if (!window.Reveal) return;
    var go = function () { setTimeout(setup, 0); };
    if (Reveal.isReady()) go(); else Reveal.on('ready', go);
    Reveal.on('slidechanged', close);
  });
})();
