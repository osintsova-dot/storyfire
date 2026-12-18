// Статистика ссылок учителей. На каждый код — свой случайный идентификатор браузера.
(function () {
  'use strict';
  var endpoint = 'https://d5d7vnes0rc58ciog8jp.bu9mdbe1.apigw.yandexcloud.net/sf/link-event';
  var until = Date.parse('2026-12-26T00:00:00+07:00');
  var stores = ['localStorage', 'sessionStorage'];
  if (location.origin !== 'https://storyfire.ru') return;
  if (Date.now() >= until) {
    stores.forEach(function (name) {
      try {
        var storage = window[name];
        for (var i = storage.length - 1; i >= 0; --i) {
          var key = storage.key(i);
          if (/^sf-link:2026:t[a-z0-9]{6}$/.test(key)) storage.removeItem(key);
        }
      } catch (_) {}
    });
    // Сохраняем путь обратно к учителю даже после завершения сбора статистики.
  }

  function visitorFor(school, create) {
    var key = 'sf-link:2026:' + school;
    for (var name of stores) {
      try {
        var storage = window[name];
        var id = storage.getItem(key);
        if (/^[0-9a-f]{32}$/.test(id)) return id;
        if (!create) continue;
        var bytes = crypto.getRandomValues(new Uint8Array(16));
        id = Array.from(bytes, function (n) { return n.toString(16).padStart(2, '0'); }).join('');
        storage.setItem(key, id);
        if (storage.getItem(key) === id) return id;
      } catch (_) {} // Хранилище может быть отключено в браузере или встроенном просмотрщике.
    }
    // Без хранилища не считаем перезагрузки новыми посетителями.
  }

  function record(school, event) {
    if (Date.now() >= until || document.visibilityState !== 'visible') return;
    var visitor = visitorFor(school, event === 'visit');
    if (!visitor) return;
    try {
      fetch(endpoint, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        keepalive: true, redirect: 'error', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ school: school, event: event, visitor: visitor })
      }).catch(function () {});
    } catch (_) {} // Сбой статистики не должен мешать записи или игре.
  }

  var path = location.pathname.replace(/index\.html$/, '');
  if (path === '/p/school/') {
    var codes = location.search.slice(1).split('&').filter(function (p) { return /^(?:r|%[57]2)(?:=|$)/i.test(p); });
    if (codes.length !== 1 || !/^r=t[a-z0-9]{6}$/i.test(codes[0])) return;
    var school = codes[0].slice(2).toLowerCase();
    // Во фрагменте ссылки только открытый код учителя. Обычный Пролог идёт без метки.
    document.querySelectorAll('a[href="../../prolog/"]').forEach(function (a) {
      a.hash = 'school=' + school;
    });
    function onVisible() {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', onVisible);
      record(school, 'visit');
    }
    document.addEventListener('visibilitychange', onVisible);
    onVisible();
  } else if (path === '/prolog/') {
    var play = document.getElementById('iplay');
    if (play) play.addEventListener('click', function () {
      var source = location.hash.match(/^#school=(t[a-z0-9]{6})$/);
      if (source) record(source[1], 'prolog');
    }, { once: true });
  }
})();
