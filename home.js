/* 首頁：1937 年與今日的對照圖，以及兩個街區的站點目錄（資料來自 data/points.json）。 */
(function () {
  'use strict';
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  /* 對照圖：兩張不能拖動的地圖疊在一起，上層是老地圖，用滑桿決定露出多少 */
  var stage = document.getElementById('stage');
  var split = document.getElementById('split');
  if (stage && window.L) {
    var CENTER = [25.0595, 121.5266], ZOOM = 17;
    var opts = {
      zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false,
      touchZoom: false, boxZoom: false, keyboard: false, tap: false, attributionControl: false,
      zoomSnap: 0.25
    };
    var now = L.map('cmapNow', opts).setView(CENTER, ZOOM);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(now);
    L.control.attribution({ prefix: false })
      .addAttribution('&copy; OpenStreetMap 貢獻者｜老地圖：中央研究院 GIS 專題中心').addTo(now);
    var old = L.map('cmapOld', opts).setView(CENTER, ZOOM);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, opacity: 0.35 }).addTo(old);
    L.tileLayer('https://gis.sinica.edu.tw/taipei/file-exists.php?img={id}-{fmt}-{z}-{x}-{y}', {
      id: 'Taipei_3K_1937', fmt: 'png', maxNativeZoom: 18, maxZoom: 19
    }).addTo(old);
    var home = L.divIcon({
      className: '', iconSize: [36, 36], iconAnchor: [18, 36],
      html: '<div class="pin home-pin"><span>家</span></div>'
    });
    L.marker([25.0595, 121.5269], { icon: home, interactive: false, keyboard: false }).addTo(now);
    L.marker([25.0595, 121.5269], { icon: home, interactive: false, keyboard: false }).addTo(old);
    var apply = function () { stage.style.setProperty('--split', split.value + '%'); };
    split.addEventListener('input', apply);
    apply();
    window.addEventListener('resize', function () { now.invalidateSize(); old.invalidateSize(); });
  }

  /* 站點目錄 */
  fetch('data/points.json?v=6').then(function (r) { return r.json(); }).then(function (json) {
    json.areas.forEach(function (a) {
      var ol = document.querySelector('#blocks ol[data-area="' + a.id + '"]');
      if (!ol) return;
      ol.innerHTML = a.points.map(function (p, i) {
        return '<li><a href="map.html#' + a.id + '/' + i + (p.layer ? '/' + p.layer : '') + '">' +
          '<span class="n' + (p.home ? ' home-pin' : '') + '" aria-hidden="true">' + (p.home ? '家' : p.no) + '</span>' +
          '<span>' + esc(p.title) + '</span></a></li>';
      }).join('');
    });
  }).catch(function () { /* 目錄載入失敗時保留原本的連結 */ });
})();
