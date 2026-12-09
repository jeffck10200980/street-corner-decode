/* 街角解碼：地圖走讀
   資料在 data/points.json，一個地點一筆；新增故事只要加一筆資料，不必改程式。 */
(function () {
  'use strict';
  var T = window.I18N.t;
  var label = function (layer) { return T('layer.' + (layer.id || 'today')); };

  var SINICA = 'https://gis.sinica.edu.tw/taipei/file-exists.php?img={id}-{fmt}-{z}-{x}-{y}';
  var LAYERS = [
    { id: null },
    { id: 'Taipei_1895b', areas: ['jinzhou'] },
    { id: 'Taipei_1928', areas: ['jinzhou'] },
    { id: 'Taipei_3K_1937', areas: ['jinzhou'] },
    { id: 'Taipei_aerialphoto_194504' },
    { id: 'TaipeiTamsui_1947' },
    { id: 'Taipei_aerialphoto_1956' },
    { id: 'Taipei_1.2K_1958', areas: ['jinzhou'] },
    { id: 'Taipei_aerialphoto_1963' },
    { id: 'Taipei_10K_1966', fmt: 'jpg' },
    { id: 'Taipei_aerialphoto_1980_AI' }
  ];
  var ICON = {
    left: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    right: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    layers: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 5-9 5-9-5 9-5zM3 14l9 5 9-5"/></svg>',
    locate: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>'
  };

  var narrow = window.matchMedia('(max-width:899px)');
  var calm = window.matchMedia('(prefers-reduced-motion:reduce)');
  var map = L.map('map', { zoomControl: false, maxZoom: 19, minZoom: 13 });
  L.control.zoom({ position: 'topleft', zoomInTitle: T('map.zoomIn'), zoomOutTitle: T('map.zoomOut') }).addTo(map);
  map.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: T('map.osm')
  }).addTo(map);

  var overlay = null, currentLayer = LAYERS[0], data = null, area = null, markers = [], booting = true;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var badge = function (p) {
    return '<span class="n' + (p.home ? ' home-pin' : '') + '" aria-hidden="true">' + (p.home ? T('pin.home') : p.no) + '</span>';
  };

  function setLayer(layer) {
    if (overlay) { map.removeLayer(overlay); overlay = null; }
    currentLayer = layer;
    if (layer.id) {
      overlay = L.tileLayer(SINICA, {
        id: layer.id, fmt: layer.fmt || 'png', maxNativeZoom: 18, maxZoom: 19,
        opacity: $('opacity').value / 100,
        attribution: T('map.sinica')
      }).addTo(map);
    }
    $('layerName').textContent = layer.id ? label(layer) : T('map.today');
    drawChips();
    syncHash();
  }

  function drawChips() {
    var box = $('chips'); box.innerHTML = '';
    LAYERS.forEach(function (layer) {
      if (layer.areas && layer.areas.indexOf(area.id) < 0) return;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label(layer);
      b.setAttribute('aria-pressed', layer === currentLayer);
      b.onclick = function () { setLayer(layer); };
      box.appendChild(b);
      if (layer === currentLayer && !booting && b.scrollIntoView) {
        b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
  }

  function pinIcon(p) {
    return L.divIcon({
      className: '', iconSize: [36, 36], iconAnchor: [18, 36],
      html: '<div class="pin' + (p.home ? ' home-pin' : '') + '"><span>' + (p.home ? T('pin.home') : p.no) + '</span></div>'
    });
  }

  var shown = null;
  function syncHash() {
    if (booting || !area) return;
    var idx = shown ? area.points.indexOf(shown) : -1;
    var h = '#' + area.id;
    if (idx >= 0) h += '/' + idx + (currentLayer.id ? '/' + currentLayer.id : '');
    history.replaceState(null, '', h);
  }

  function showList() {
    shown = null;
    var html = '<div class="card"><h2>' + esc(T('map.around', { name: area.name })) + '</h2>' +
      '<p class="where">' + esc(area.title) + '</p><p>' + esc(area.intro) + '</p><ul class="list">';
    area.points.forEach(function (p, i) {
      html += '<li><button type="button" data-i="' + i + '">' + badge(p) + '<span>' + esc(p.title) + '</span></button></li>';
    });
    html += '</ul>';
    if (area.id === 'jinzhou') {
      html += '<p class="more">' + T('map.more') + '</p>';
    }
    html += '</div>';
    $('card').innerHTML = html;
    Array.prototype.forEach.call($('card').querySelectorAll('button[data-i]'), function (b) {
      b.onclick = function () { showPoint(area.points[+b.dataset.i], true); };
    });
    syncHash();
  }

  function showPoint(p, fly) {
    shown = p;
    var html = '<div class="card"><button class="back" type="button">' + ICON.left + esc(T('map.back')) + '</button>' +
      '<h2>' + badge(p) + '<span><span class="sr-only">' + (p.home ? T('map.srHome') : T('map.srStop', { n: p.no })) + '</span>' +
      esc(p.title) + '</span></h2>';
    if (p.clue) html += '<div class="clue"><b>' + esc(T('map.clue')) + '</b>' + esc(p.clue) + '</div>';
    (p.body || []).forEach(function (t) { html += '<p>' + esc(t) + '</p>'; });
    if (p.layer) {
      var lay = LAYERS.filter(function (x) { return x.id === p.layer; })[0];
      if (lay) html += '<div class="try"><button type="button" id="tryLayer">' + ICON.layers +
        '<span>' + esc(T('map.tryLayer', { layer: label(lay) })) + '</span></button></div>';
    }
    if (p.sources && p.sources.length) {
      html += '<div class="src"><h3>' + esc(T('map.sources')) + '</h3><ol>';
      p.sources.forEach(function (s) {
        html += '<li>' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' +
          esc(s.text) + '</a>' : esc(s.text)) + '</li>';
      });
      html += '</ol></div>';
    }
    var idx = area.points.indexOf(p), prev = area.points[idx - 1], next = area.points[idx + 1];
    html += '<div class="step">' +
      (prev ? '<button type="button" id="goPrev">' + ICON.left + esc(T('map.prev')) + '</button>' : '<span></span>') +
      (next ? '<button type="button" id="goNext">' + esc(T('map.next')) + ICON.right + '</button>' : '<span></span>') + '</div>';
    html += '</div>';
    $('card').innerHTML = html;
    $('card').querySelector('.back').onclick = showList;
    if (prev) $('goPrev').onclick = function () { showPoint(prev, true); };
    if (next) $('goNext').onclick = function () { showPoint(next, true); };
    syncHash();
    var t = $('tryLayer');
    if (t) t.onclick = function () {
      setLayer(LAYERS.filter(function (x) { return x.id === p.layer; })[0]);
      if (narrow.matches) $('map').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    };
    if (fly) {
      var z = Math.max(map.getZoom(), 17);
      if (calm.matches) map.setView([p.lat, p.lng], z); else map.flyTo([p.lat, p.lng], z, { duration: 0.6 });
    }
    $('panel').scrollTop = 0;
    /* 手機是上下排列：點了圖釘就把故事卡捲進畫面；從卡片換站則捲回地圖 */
    if (narrow.matches && !booting) {
      (fly ? $('map') : $('panel')).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function setArea(a) {
    area = a;
    markers.forEach(function (m) { map.removeLayer(m); }); markers = [];
    a.points.forEach(function (p) {
      var m = L.marker([p.lat, p.lng], {
        icon: pinIcon(p), title: p.title, alt: (p.home ? T('map.srHome') : T('map.srStop', { n: p.no })) + p.title, keyboard: true
      }).addTo(map);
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
      var b = L.DomUtil.create('button', 'locate');
      b.type = 'button'; b.title = T('map.locate'); b.setAttribute('aria-label', T('map.locateAria'));
      b.innerHTML = ICON.locate;
      L.DomEvent.disableClickPropagation(b);
      b.onclick = function () {
        $('mapMsg').textContent = T('map.locating');
        map.locate({ setView: true, maxZoom: 18, enableHighAccuracy: true });
      };
      return b;
    }
  });
  map.addControl(new Locate());
  map.on('locationfound', function (e) {
    $('mapMsg').textContent = '';
    if (me) { map.removeLayer(me); map.removeLayer(meRing); }
    meRing = L.circle(e.latlng, { radius: e.accuracy, color: '#2f6f8f', weight: 1, fillOpacity: 0.12 }).addTo(map);
    me = L.circleMarker(e.latlng, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f6f8f', fillOpacity: 1 }).addTo(map);
  });
  map.on('locationerror', function () {
    $('mapMsg').textContent = T('map.locateErr');
  });

  $('opacity').oninput = function () { if (overlay) overlay.setOpacity(this.value / 100); };

  /* 網址可帶 #社宅/第幾站/圖層，例如 #jinzhou/0/Taipei_3K_1937，方便分享某一則 */
  function fromHash() {
    var want = decodeURIComponent((location.hash || '').replace('#', '')).split('/');
    var a0 = data.areas.filter(function (a) { return a.id === want[0]; })[0] || data.areas[0];
    booting = true;
    setArea(a0);
    if (want[1] !== undefined && want[1] !== '' && a0.points[+want[1]]) {
      var p0 = a0.points[+want[1]];
      showPoint(p0, false); map.setView([p0.lat, p0.lng], 17);
    }
    if (want[2]) {
      var l0 = LAYERS.filter(function (x) { return x.id === want[2]; })[0];
      if (l0 && !(l0.areas && l0.areas.indexOf(a0.id) < 0)) setLayer(l0);
    }
    booting = false;
  }

  window.I18N.fetchData('points', 7).then(function (json) {
    data = json;
    data.areas.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = a.name; b.dataset.id = a.id;
      b.onclick = function () { setArea(a); };
      $('areas').appendChild(b);
    });
    fromHash();
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('resize', function () { map.invalidateSize(); });
  }).catch(function () {
    $('card').innerHTML = '<p>' + esc(T('loadError')) + '</p>';
  });
})();
