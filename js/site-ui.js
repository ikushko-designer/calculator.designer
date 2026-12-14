/* Информационные блоки страницы: карточка юриста, оригинал шаблона,
   баннер об окончании пробного периода и строка о сроке под заголовком формы.

   Файл не обращается к полям формы и не вызывает функции app.js:
   любая ошибка здесь не должна мешать заполнению и скачиванию договора. */
(function () {
  'use strict';

  var C = window.SiteConfig || {};
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  /* Приватный режим Safari бросает исключение при обращении к localStorage. */
  var store = {
    get: function (key) {
      try { return window.localStorage.getItem(key); } catch (e) { return null; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, value); } catch (e) { /* закроется до перезагрузки */ }
    }
  };

  /* «2027-01-15» → локальная полночь 15.01.2027.
     new Date('2027-01-15') читается как полночь по UTC и в части поясов дала бы не тот день. */
  function parseISODate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return (d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]) ? d : null;
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function formatDate(d) {
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  /* Сравниваем только календарные дни по часам пользователя, без времени суток. */
  function trialEnded(end) {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return today.getTime() >= end.getTime();
  }

  function setLink(el, href) {
    if (!el) return;
    if (href) el.href = href;
    else el.hidden = true;
  }

  function initials(name) {
    return String(name || '').trim().split(/\s+/).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
  }

  /* ---------- карточка юриста ---------- */
  function initLawyer() {
    var L = C.lawyer || {};
    $('lawyer-badge').textContent = L.badge || '';
    $('lawyer-badge').hidden = !L.badge;
    $('lawyer-name').textContent = L.name || '';
    $('lawyer-role').textContent = L.role || '';
    $('lawyer-role').hidden = !L.role;

    var photo = $('lawyer-photo');
    var showInitials = function () {
      photo.innerHTML = '';
      photo.textContent = initials(L.name);
    };
    if (L.photo) {
      var img = new Image();
      img.alt = '';
      img.onerror = showInitials;
      img.src = L.photo;
      photo.appendChild(img);
    } else {
      showInitials();
    }

    var phone = $('lawyer-phone');
    if (L.phone) {
      $('lawyer-phone-text').textContent = L.phone;
      if (L.phoneHref) phone.href = L.phoneHref;
      else phone.removeAttribute('href');      /* заглушка — просто текст */
    } else {
      phone.hidden = true;
    }
    setLink($('lawyer-telegram'), L.telegram);
    setLink($('lawyer-max'), L.max);
  }

  /* ---------- оригинал шаблона ---------- */
  function initTemplate() {
    var T = C.originalTemplate || {};
    var card = $('template-card');
    var link = $('template-download');
    if (!T.url) return;
    link.href = T.url;
    link.setAttribute('download', T.fileName || '');
    /* Карточка появляется, только если файл действительно лежит в репозитории. */
    if (!window.fetch) { card.hidden = false; return; }
    fetch(T.url, { method: 'HEAD', cache: 'no-cache' })
      .then(function (r) { if (r.ok) card.hidden = false; })
      .catch(function () { /* файла нет — карточку не показываем */ });
  }

  /* ---------- контакты команды Docsy ---------- */
  function initDocsyLinks() {
    var D = C.docsy || {};
    all('[data-docsy-link="telegram"]').forEach(function (a) { setLink(a, D.telegram); });
    all('[data-docsy-link="max"]').forEach(function (a) { setLink(a, D.max); });
    var both = !!(D.telegram && D.max);
    all('[data-docsy-or]').forEach(function (el) { el.hidden = !both; });
    all('[data-docsy-renew]').forEach(function (el) { el.hidden = !(D.telegram || D.max); });
  }

  /* ---------- пробный период ---------- */
  function initTrial() {
    var end = parseISODate(C.trialEnd);
    if (!end) {
      if (window.console) console.warn('site-config.js: trialEnd должен быть в формате ГГГГ-ММ-ДД');
      return;                              /* строка о сроке и баннер остаются скрытыми */
    }
    var label = formatDate(end);
    all('[data-trial-date]').forEach(function (el) { el.textContent = label; });
    $('form-trial').hidden = false;

    if (!trialEnded(end)) return;          /* до даты баннера на странице нет */

    var key = 'docsy-trial-dismissed:' + C.trialEnd +
              (C.pageId && C.pageId !== 'default' ? ':' + C.pageId : '');
    if (store.get(key) === '1') return;

    var banner = $('trial-banner');
    banner.hidden = false;
    $('trial-close').addEventListener('click', function () {
      banner.hidden = true;
      store.set(key, '1');
    });
  }

  [initLawyer, initTemplate, initDocsyLinks, initTrial].forEach(function (fn) {
    try { fn(); } catch (e) { if (window.console) console.error('site-ui.js:', e); }
  });
})();
