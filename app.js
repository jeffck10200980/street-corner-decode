/* 街角解碼：社宅街區記憶地圖（雛形）
   資料在 data/points.json，一個地點一筆；新增故事只要加一筆資料，不必改程式。 */
(function () {
  'use strict';

  var SINICA = 'https://gis.sinica.edu.tw/taipei/file-exists.php?img={id}-{fmt}-{z}-{x}-{y}';
  var LAYERS = [
    { id: null, label: '今日' },
    { id: 'Taipei_1895b', label: '1895 地形圖', areas: ['jinzhou'] },
    { id: 'Taipei_1928', label: '1928 職業別明細圖', areas: ['jinzhou'] },
    { id: 'Taipei_3K_1937', label: '1937 地形原圖', areas: ['jinzhou'] },
    { id: 'Taipei_aerialphoto_194504', label: '1945 航照' },
    { id: 'TaipeiTamsui_1947', label: '1947 航照' },
    { id: 'Taipei_aerialphoto_1956', label: '1956 航照' },
    { id: 'Taipei_1.2K_1958', label: '1958 地形圖', areas: ['jinzhou'] },
    { id: 'Taipei_aerialphoto_1963', label: '1963 航照' },
    { id: 'Taipei_10K_1966', label: '1966 地形圖', fmt: 'jpg' },
    { id: 'Taipei_aerialphoto_1980_AI', label: '1980 年代航照' }
  ];

  var map = L.map('map', { zoomControl: true, maxZoom: 19, minZoom: 13 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap 貢獻者'
  }).addTo(map);

  var overlay = null, currentLayer = LAYERS[0], data = null, area = null, markers = [], booting = true;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  function setLayer(layer) {
    if (overlay) { map.removeLayer(overlay); overlay = null; }
    currentLayer = layer;
    if (layer.id) {
      overlay = L.tileLayer(SINICA, {
        id: layer.id, fmt: layer.fmt || 'png', maxNativeZoom: 18, maxZoom: 19,
        opacity: $('opacity').value / 100,
        attribution: '中央研究院 GIS 專題中心'
      }).addTo(map);
    }
    $('layerName').textContent = layer.id ? layer.label : '今日街道';
    drawChips();
  }

  function drawChips() {
    var box = $('chips'); box.innerHTML = '';
    LAYERS.forEach(function (layer) {
      if (layer.areas && layer.areas.indexOf(area.id) < 0) return;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = layer.label;
      b.setAttribute('aria-pressed', layer === currentLayer);
      b.onclick = function () { setLayer(layer); };
      box.appendChild(b);
    });
  }

  function pinIcon(p) {
    var cls = 'pin' + (p.home ? ' home' : (p.status === 'open' ? ' open' : ''));
    return L.divIcon({
      className: '', iconSize: [30, 30], iconAnchor: [15, 30],
      html: '<div class="' + cls + '"><span>' + (p.home ? '家' : p.no) + '</span></div>'
    });
  }

  function showList() {
    var html = '<div class="card"><div class="no">' + esc(area.name) + '</div>' +
      '<h2>' + esc(area.title) + '</h2><p>' + esc(area.intro) + '</p><ul class="list">';
    area.points.forEach(function (p, i) {
      html += '<li><button type="button" data-i="' + i + '"><span class="n">' +
        (p.home ? '家' : p.no) + '</span>' + esc(p.title) + '</button></li>';
    });
    html += '</ul></div>';
    $('card').innerHTML = html;
    Array.prototype.forEach.call($('card').querySelectorAll('button[data-i]'), function (b) {
      b.onclick = function () { showPoint(area.points[+b.dataset.i], true); };
    });
  }

  function showPoint(p, fly) {
    var st = p.status === 'open'
      ? '<span class="status open">待解謎題</span>' : '<span class="status ok">已查證</span>';
    var html = '<div class="card"><button class="back" type="button">← 回到清單</button>' +
      '<div class="no">' + (p.home ? '社宅' : '第 ' + p.no + ' 站') + st + '</div>' +
      '<h2>' + esc(p.title) + '</h2>';
    if (p.clue) html += '<div class="clue"><b>現場線索　</b>' + esc(p.clue) + '</div>';
    (p.body || []).forEach(function (t) { html += '<p>' + esc(t) + '</p>'; });
    if (p.layer) {
      var lay = LAYERS.filter(function (x) { return x.id === p.layer; })[0];
      if (lay) html += '<div class="try">自己看：<button type="button" id="tryLayer">疊上「' +
        esc(lay.label) + '」</button></div>';
    }
    if (p.sources && p.sources.length) {
      html += '<div class="src">出處<ol>';
      p.sources.forEach(function (s) {
        html += '<li>' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' +
          esc(s.text) + '</a>' : esc(s.text)) + '</li>';
      });
      html += '</ol></div>';
    }
    var idx = area.points.indexOf(p), prev = area.points[idx - 1], next = area.points[idx + 1];
    html += '<div class="step">' +
      (prev ? '<button type="button" id="goPrev">← 上一站</button>' : '<span></span>') +
      (next ? '<button type="button" id="goNext">下一站 →</button>' : '<span></span>') + '</div>';
    html += '</div>';
    $('card').innerHTML = html;
    $('card').querySelector('.back').onclick = showList;
    if (prev) $('goPrev').onclick = function () { showPoint(prev, true); };
    if (next) $('goNext').onclick = function () { showPoint(next, true); };
    history.replaceState(null, '', '#' + area.id + '/' + idx + (currentLayer.id ? '/' + currentLayer.id : ''));
    var t = $('tryLayer');
    if (t) t.onclick = function () {
      setLayer(LAYERS.filter(function (x) { return x.id === p.layer; })[0]);
    };
    if (fly) map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 17), { duration: 0.6 });
    $('panel').scrollTop = 0;
    /* 手機是上下排列：點了圖釘就把故事卡捲進畫面；從卡片換站則捲回地圖 */
    if (window.matchMedia('(max-width:820px)').matches && !booting) {
      (fly ? $('map') : $('panel')).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function setArea(a) {
    area = a;
    markers.forEach(function (m) { map.removeLayer(m); }); markers = [];
    a.points.forEach(function (p) {
      var m = L.marker([p.lat, p.lng], { icon: pinIcon(p), title: p.title, keyboard: true }).addTo(map);
      m.on('click', function () { showPoint(p, false); });
      markers.push(m);
    });
    map.setView(a.center, a.zoom);
    Array.prototype.forEach.call($('areas').children, function (b) {
      b.setAttribute('aria-pressed', b.dataset.id === a.id);
    });
    if (currentLayer.areas && currentLayer.areas.indexOf(a.id) < 0) setLayer(LAYERS[0]); else drawChips();
    showList();
  }

  /* 走讀時用：顯示自己現在的位置（只在本機顯示，不上傳） */
  var me = null, meRing = null;
  var Locate = L.Control.extend({
    options: { position: 'topleft' },
    onAdd: function () {
      var b = L.DomUtil.create('button', 'leaflet-bar locate');
      b.type = 'button'; b.title = '我在哪裡'; b.setAttribute('aria-label', '顯示我的位置'); b.textContent = '◎';
      L.DomEvent.disableClickPropagation(b);
      b.onclick = function () { map.locate({ setView: true, maxZoom: 18, enableHighAccuracy: true }); };
      return b;
    }
  });
  map.addControl(new Locate());
  map.on('locationfound', function (e) {
    if (me) { map.removeLayer(me); map.removeLayer(meRing); }
    meRing = L.circle(e.latlng, { radius: e.accuracy, color: '#2f6f8f', weight: 1, fillOpacity: 0.12 }).addTo(map);
    me = L.circleMarker(e.latlng, { radius: 7, color: '#fff', weight: 2, fillColor: '#2f6f8f', fillOpacity: 1 }).addTo(map);
  });
  map.on('locationerror', function () { alert('沒有取得定位。請確認瀏覽器已允許使用位置。'); });

  $('opacity').oninput = function () { if (overlay) overlay.setOpacity(this.value / 100); };

  fetch('data/points.json?v=5').then(function (r) { return r.json(); }).then(function (json) {
    data = json;
    data.areas.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = a.name; b.dataset.id = a.id;
      b.onclick = function () { setArea(a); };
      $('areas').appendChild(b);
    });
    /* 網址可帶 #社宅/第幾站/圖層，例如 #jinzhou/0/Taipei_3K_1937，方便分享某一則 */
    var want = decodeURIComponent((location.hash || '').replace('#', '')).split('/');
    var a0 = data.areas.filter(function (a) { return a.id === want[0]; })[0] || data.areas[0];
    setArea(a0);
    if (want[1] !== undefined && a0.points[+want[1]]) {
      var p0 = a0.points[+want[1]];
      showPoint(p0, false); map.setView([p0.lat, p0.lng], 17);
    }
    if (want[2]) {
      var l0 = LAYERS.filter(function (x) { return x.id === want[2]; })[0];
      if (l0) setLayer(l0);
    }
    booting = false;
  }).catch(function () {
    $('card').innerHTML = '<p>資料載入失敗，請重新整理。</p>';
  });
})();
