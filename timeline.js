/* 街區脈絡頁：內容在 data/timeline.json，分期、事件、出處都是資料，不必改程式。
   左側（手機在上緣）的年代尺依各期的起訖年按比例畫出，捲動時標示目前讀到哪一期。 */
(function () {
  'use strict';
  var T = window.I18N.t;
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var ARROW = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var cite = function (refs) {
    if (!refs || !refs.length) return '';
    return '<sup class="cite">' + refs.map(function (n) {
      return '<a href="about.html#ref-' + n + '" aria-label="' + esc(T('tl.citeAria', { n: n })) + '">[' + n + ']</a>';
    }).join('') + '</sup>';
  };

  function drawRuler(d) {
    var y0 = d.axis.from, y1 = d.axis.to, span = y1 - y0;
    var h = '<div class="axis" aria-hidden="true"></div>';
    for (var y = Math.ceil(y0 / 10) * 10; y < y1; y += 10) {
      var major = y % 20 === 0;
      h += '<div class="tick' + (major ? '' : ' minor') + '" aria-hidden="true" style="top:' +
        ((y - y0) / span * 100).toFixed(2) + '%">' + (major ? '<span>' + y + '</span>' : '') + '</div>';
    }
    h += '<ol>';
    d.periods.forEach(function (p) {
      var yrs = String(p.years).split('–');
      h += '<li><a href="#' + p.id + '" style="--a:' + ((p.from - y0) / span).toFixed(4) + ';--b:' +
        ((p.to - p.from) / span).toFixed(4) + '"><span class="y">' + esc(yrs[0]) +
        (yrs[1] ? '<span class="to">–' + esc(yrs[1]) + '</span>' : '') + '</span>' +
        '<span class="nm">' + esc(p.name) + '</span></a></li>';
    });
    h += '</ol>';
    document.getElementById('ruler').innerHTML = h;
  }

  function spy() {
    var links = document.querySelectorAll('#ruler a');
    var secs = document.querySelectorAll('.period');
    var ticking = false;
    function update() {
      ticking = false;
      var line = window.innerHeight * 0.38, cur = 0;
      for (var i = 0; i < secs.length; i++) {
        if (secs[i].getBoundingClientRect().top <= line) cur = i;
      }
      for (var j = 0; j < links.length; j++) {
        if (j === cur) links[j].setAttribute('aria-current', 'true'); else links[j].removeAttribute('aria-current');
      }
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  window.I18N.fetchData('timeline', 7).then(function (d) {
    document.getElementById('tlTitle').textContent = d.title;
    document.getElementById('tlSub').textContent = d.subtitle;
    document.getElementById('tlLede').textContent = d.lede;
    var h = '';
    d.periods.forEach(function (p) {
      h += '<section class="period" id="' + p.id + '" aria-labelledby="' + p.id + '-h">' +
        '<h2 id="' + p.id + '-h"><span class="yrs">' + esc(p.years) + '</span><span class="nm">' + esc(p.name) + '</span></h2>';
      h += '<div class="basis"><b>' + esc(T('tl.basis')) + '</b>' + esc(p.basis) + '</div>';
      (p.text || []).forEach(function (t) { h += '<p>' + esc(t.p) + cite(t.ref) + '</p>'; });
      h += '<ol class="events" aria-label="' + esc(T('tl.eventsAria', { name: p.name })) + '">';
      p.events.forEach(function (e) {
        h += '<li><span class="y">' + esc(e.y) + '</span><span class="t">' + esc(e.t) + cite(e.ref) + '</span></li>';
      });
      h += '</ol>';
      if (p.see && p.see.length) {
        h += '<div class="see">' + p.see.map(function (s) {
          return '<a href="' + esc(s.href) + '">' + esc(s.text) + ARROW + '</a>';
        }).join('') + '</div>';
      }
      h += '</section>';
    });
    h += '<p class="endnote">' + T('tl.endnote') + '</p>';
    document.getElementById('paper').innerHTML = h;
    drawRuler(d);
    if (location.hash) {
      var t = document.getElementById(location.hash.slice(1));
      if (t) t.scrollIntoView({ behavior: 'auto' });
    }
    spy();
  }).catch(function () {
    document.getElementById('paper').innerHTML = '<p>' + esc(T('loadError')) + '</p>';
  });
})();
