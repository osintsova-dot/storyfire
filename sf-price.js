// На публичной странице можно только прочитать сумму. Выбор подтверждает учитель в своём диалоге MAX.
(function () {
  'use strict';
  var query = location.search.slice(1).split('&').filter(function (p) { return /^(?:r|%[57]2)(?:=|$)/i.test(p); });
  if (query.length !== 1 || !/^r=t[a-z0-9]{6}$/i.test(query[0])) return;
  var school = query[0].slice(2).toLowerCase();
  var url = 'https://d5d7vnes0rc58ciog8jp.bu9mdbe1.apigw.yandexcloud.net/sf/school-price?r=' + school;
  var id = function (k) { return document.getElementById(k); };
  var cells = document.querySelectorAll('[data-school-price]');
  var kit = id('priceControls');
  if (!cells.length && (!kit || kit.hidden)) return;
  var status = id('priceStatus'), input = id('price'), active = null, serial = 0;
  var pending = false;
  function label(n) {
    return n === 0 ? 'Бесплатно' : n.toLocaleString('ru-RU') + '\u00a0₽';
  }
  function command() {
    var raw = input.value.trim();
    var n = /^(?:0|[1-9]\d{0,5}|[1-9]\d{0,2}[ \u00a0\u202f]\d{3})$/.test(raw) ? Number(raw.replace(/\s/g,'')) : null;
    id('priceCommand').textContent = n === null ? 'Введите целое число от 0 до 999 999.' : 'Установить цену ' + n;
    id('copyPrice').disabled = n === null;
    id('priceHint').textContent = n === null ? '' : n === active
      ? 'Эта цена уже стоит на странице и в текстах.'
      : 'Скопируйте команду и отправьте её отдельным сообщением боту в MAX. После ответа вернитесь сюда.';
  }
  function show(n, failed) {
    active = n;
    cells.forEach(function (el) {
      el.textContent = n === null ? 'Стоимость уточните у учителя' : label(n);
      if (n === null) el.removeAttribute('data-price-set');
      else el.setAttribute('data-price-set','true');
    });
    if (!kit) return;
    if (failed) status.textContent = 'Не удалось проверить цену. Пока показываем тексты без суммы. Попробуйте обновить.';
    else if (n === null) status.textContent = 'Цена ещё не задана. Родители увидят «Стоимость уточните у учителя». В текстах суммы пока нет.';
    else status.textContent = 'На странице и в текстах для родителей — ' + label(n) + '.';
    if (!pending && n !== null) input.value = String(n);
    command();
    if (n !== null && !id('copyPrice').disabled && Number(input.value.replace(/\s/g,'')) === n) pending = false;
    document.dispatchEvent(new CustomEvent('sf-family-price', {detail:n}));
  }
  async function refresh() {
    var mine = ++serial;
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 6000);
    try {
      var response = await fetch(url, {credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', redirect:'error', signal:controller.signal});
      if (!response.ok) throw Error();
      var price = (await response.json()).price;
      if (price !== null && !(Number.isInteger(price) && price >= 0 && price <= 999999)) throw Error();
      if (mine === serial) show(price, false);
    } catch (_) {
      if (mine === serial) show(null, true);
    } finally { clearTimeout(timer); }
  }
  if (kit) {
    command();
    input.addEventListener('input', function () { pending = true; command(); });
    id('reloadPrice').addEventListener('click', refresh);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') refresh();
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) refresh(); });
  refresh();
})();
