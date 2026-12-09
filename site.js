/* 街角解碼：全站共用。手機版的左側抽屜選單。 */
(function () {
  'use strict';
  var btn = document.getElementById('menuBtn');
  var nav = document.getElementById('siteNav');
  var scrim = document.getElementById('scrim');
  var closeBtn = document.getElementById('navClose');
  if (!btn || !nav) return;
  var wide = window.matchMedia('(min-width:900px)');

  function setOpen(open, keepFocus) {
    nav.classList.toggle('open', open);
    scrim.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) {
      var cur = nav.querySelector('a[aria-current]') || nav.querySelector('a');
      if (cur) cur.focus();
    } else if (!keepFocus) {
      btn.focus();
    }
  }
  function isOpen() { return nav.classList.contains('open'); }

  btn.addEventListener('click', function () { setOpen(!isOpen()); });
  closeBtn.addEventListener('click', function () { setOpen(false); });
  scrim.addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') { setOpen(false); return; }
    /* 抽屜開著時，Tab 只在抽屜裡循環 */
    if (e.key === 'Tab') {
      var f = nav.querySelectorAll('a,button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a') && isOpen()) setOpen(false, true);
  });
  var onWide = function () { if (wide.matches && isOpen()) setOpen(false, true); };
  if (wide.addEventListener) wide.addEventListener('change', onWide); else wide.addListener(onWide);
})();
