/* 研究方法與文獻頁：內容同樣來自 data/timeline.json（method 與 refs）。
   時間軸的引註 [n] 會連到這一頁的 #ref-n。 */
(function () {
  'use strict';
  var T = window.I18N.t;
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  function mark() {
    var old = document.querySelector('.refs li.hit');
    if (old) old.classList.remove('hit');
    if (!location.hash) return;
    var t = document.getElementById(location.hash.slice(1));
    if (!t) return;
    if (/^ref-\d+$/.test(t.id)) t.classList.add('hit');
    t.scrollIntoView({ block: /^ref-/.test(t.id) ? 'center' : 'start' });
  }
  window.I18N.fetchData('timeline', 7).then(function (d) {
    document.getElementById('methodList').innerHTML = d.method.map(function (m) {
      return '<section><h3>' + esc(m.h) + '</h3><p>' + esc(m.p) + '</p></section>';
    }).join('');
    document.getElementById('refList').innerHTML = d.refs.map(function (r, i) {
      return '<li id="ref-' + (i + 1) + '">' + esc(r.text) +
        (r.url ? ' <a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(T('about.openLink')) + '</a>' : '') + '</li>';
    }).join('');
    mark();
    window.addEventListener('hashchange', mark);
  }).catch(function () {
    document.getElementById('methodList').innerHTML = '<p>' + esc(T('loadError')) + '</p>';
  });
})();
