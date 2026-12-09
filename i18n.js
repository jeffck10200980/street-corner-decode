/* 街角解碼：多語系。
   語言的決定順序：網址 ?lang= → 上次選的（localStorage）→ 瀏覽器語言 → 繁體中文。
   介面文字在 i18n/strings.js（由 i18n/ui.json 產生）；故事內容是 data/<名稱>.<語言>.json，缺檔時退回繁中。
   HTML 標記：data-i18n＝換文字、data-i18n-html＝換含連結的內容、data-i18n-attr="屬性:鍵;屬性:鍵"。 */
(function () {
  'use strict';
  var LANGS = ['zh-Hant', 'zh-Hans', 'en', 'ja'];
  var BASE = 'zh-Hant';
  var KEY = 'scd-lang';
  var S = window.I18N_STRINGS || {};
  var root = document.documentElement;

  function pick() {
    var m = /[?&]lang=([^&#]+)/.exec(location.search);
    if (m && LANGS.indexOf(decodeURIComponent(m[1])) >= 0) {
      try { localStorage.setItem(KEY, decodeURIComponent(m[1])); } catch (e) { /* 無痕模式等 */ }
      return decodeURIComponent(m[1]);
    }
    try {
      var saved = localStorage.getItem(KEY);
      if (LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) { /* ignore */ }
    var nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
    for (var i = 0; i < nav.length; i++) {
      var l = String(nav[i]).toLowerCase();
      if (/^zh-(tw|hk|mo|hant)/.test(l)) return 'zh-Hant';
      if (/^zh/.test(l)) return 'zh-Hans';
      if (/^ja/.test(l)) return 'ja';
      if (/^en/.test(l)) return 'en';
    }
    return BASE;
  }

  var lang = pick();
  root.lang = lang;
  root.setAttribute('data-lang', lang);

  /* 字型：繁中用思源宋體 TC；簡中、日文各載入對應的字形，避免字形錯誤 */
  var FONT = {
    'zh-Hans': ['Noto+Serif+SC', '"Noto Serif SC","Source Han Serif SC","Songti SC",serif'],
    'en': ['Noto+Serif', '"Noto Serif","Noto Serif TC",Georgia,serif'],
    'ja': ['Noto+Serif+JP', '"Noto Serif JP","Source Han Serif JP","Hiragino Mincho ProN","Yu Mincho",serif']
  }[lang];
  if (FONT) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + FONT[0] + ':wght@400;500;700&display=swap';
    document.head.appendChild(link);
    root.style.setProperty('--font', FONT[1]);
  }

  function t(key, vars) {
    var v = (S[lang] && S[lang][key]) || (S[BASE] && S[BASE][key]);
    if (v == null) return key;
    if (vars) v = v.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return v;
  }

  function apply(scope) {
    scope = scope || document;
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n-html]'), function (el) {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n-attr]'), function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':');
        if (p.length === 2) el.setAttribute(p[0], t(p[1]));
      });
    });
  }

  /* 資料檔：非繁中先讀對應語言，讀不到就退回繁中原稿 */
  function dataUrl(name, l) {
    return 'data/' + name + (l === BASE ? '' : '.' + l) + '.json';
  }
  function fetchData(name, ver) {
    var q = ver ? '?v=' + ver : '';
    var get = function (l) {
      return fetch(dataUrl(name, l) + q).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    };
    return lang === BASE ? get(BASE) : get(lang).catch(function () { return get(BASE); });
  }

  /* 語言選單：桌機是頁首右側的下拉，手機在抽屜選單底部展開 */
  var GLOBE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/>' +
    '<path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
  function buildMenu() {
    var box = document.getElementById('langMenu');
    if (!box) return;
    var url = function (l) {
      var q = location.search.replace(/([?&])lang=[^&#]*&?/, '$1').replace(/[?&]$/, '');
      return location.pathname + (q ? q + '&' : '?') + 'lang=' + l + location.hash;
    };
    var items = LANGS.map(function (l) {
      var cur = l === lang ? ' aria-current="true"' : '';
      return '<li><a href="' + url(l) + '" lang="' + l + '" hreflang="' + l + '" data-l="' + l + '"' + cur + '>' +
        S[l]['lang.name'] + '</a></li>';
    }).join('');
    box.innerHTML = '<button type="button" class="lang-btn" aria-expanded="false" aria-controls="langList" aria-label="' +
      t('lang.aria') + '">' + GLOBE + '<span>' + t('lang.short') + '</span></button>' +
      '<ul class="lang-list" id="langList">' + items + '</ul>';
    var btn = box.querySelector('.lang-btn');
    var setOpen = function (open) {
      box.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!box.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('open')) { setOpen(false); btn.focus(); }
    });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-l]');
      if (!a) return;
      try { localStorage.setItem(KEY, a.getAttribute('data-l')); } catch (err) { /* ignore */ }
    });
  }

  function run() {
    var page = root.getAttribute('data-page');
    if (page) {
      var home = t('brand.name') + t('brand.colon') + t('brand.sub');
      document.title = page === 'home' ? home : t('nav.' + page) + t('title.sep') + home;
      var d = document.querySelector('meta[name="description"]');
      if (d) d.setAttribute('content', t('desc.' + page));
    }
    if (lang !== BASE) apply();
    buildMenu();
    root.classList.remove('i18n-pending');
  }

  /* 非繁中時，先把畫面藏起來等文字換好，避免閃一下繁中 */
  if (lang !== BASE) {
    root.classList.add('i18n-pending');
    setTimeout(function () { root.classList.remove('i18n-pending'); }, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();

  window.I18N = { lang: lang, langs: LANGS, t: t, apply: apply, fetchData: fetchData };
})();
