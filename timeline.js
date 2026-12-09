/* 街區脈絡頁：內容在 data/timeline.json，分期、事件、出處都是資料，不必改程式。 */
(function () {
  'use strict';
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var cite = function (refs) {
    if (!refs || !refs.length) return '';
    return '<sup>' + refs.map(function (n) { return '<a href="#ref' + n + '">[' + n + ']</a>'; }).join('') + '</sup>';
  };
  fetch('data/timeline.json?v=5').then(function (r) { return r.json(); }).then(function (d) {
    var h = '<h2>' + esc(d.title) + '</h2><p class="lede">' + esc(d.lede) + '</p>';
    h += '<h3 id="method">研究方法與限制</h3><div class="method">';
    d.method.forEach(function (m) { h += '<div><h4>' + esc(m.h) + '</h4><p>' + esc(m.p) + '</p></div>'; });
    h += '</div>';
    var toc = '<a href="#method"><small>方法</small>研究方法與限制</a>';
    d.periods.forEach(function (p) {
      toc += '<a href="#' + p.id + '"><small>' + esc(p.years) + '</small>' + esc(p.name) + '</a>';
      h += '<section class="period" id="' + p.id + '"><div class="yrs">' + esc(p.years) + '</div><h3>' + esc(p.name) + '</h3>';
      h += '<div class="basis"><b>分期依據　</b>' + esc(p.basis) + '</div>';
      (p.text || []).forEach(function (t) { h += '<p>' + esc(t.p) + cite(t.ref) + '</p>'; });
      h += '<ul class="events">';
      p.events.forEach(function (e) {
        h += '<li' + (e.open ? ' class="open"' : '') + '><span class="y">' + esc(e.y) + '</span><span>' +
          esc(e.t) + cite(e.ref) + '</span></li>';
      });
      h += '</ul>';
      if (p.questions && p.questions.length) {
        h += '<div class="q"><b>還沒有答案的問題　</b>' + p.questions.map(esc).join('；') + '</div>';
      }
      if (p.see && p.see.length) {
        h += '<div class="see">' + p.see.map(function (s) {
          return '<a href="' + esc(s.href) + '">' + esc(s.text) + '</a>';
        }).join('') + '</div>';
      }
      h += '</section>';
    });
    toc += '<a href="#refs"><small>文獻</small>參考文獻</a>';
    h += '<h3 id="refs">參考文獻</h3><ol class="refs">';
    d.refs.forEach(function (r, i) {
      h += '<li id="ref' + (i + 1) + '">' + esc(r.text) +
        (r.url ? ' <a href="' + esc(r.url) + '" target="_blank" rel="noopener">連結</a>' : '') + '</li>';
    });
    h += '</ol>';
    document.getElementById('paper').innerHTML = h;
    document.getElementById('toc').innerHTML = toc;
  }).catch(function () {
    document.getElementById('paper').innerHTML = '<p>資料載入失敗，請重新整理。</p>';
  });
})();
