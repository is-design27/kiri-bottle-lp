/* KIRI BOTTLE LP — 控えめなモーションとカラー切替のみ（外部ライブラリなし） */
(function () {
  'use strict';

  var COLORS = {
    sand:   'sand-beige',
    ash:    'ash-black',
    fog:    'fog-white',
    forest: 'forest-green'
  };
  var STORE_URL = 'https://store.example.com/kiri-bottle'; // ONLINE STORE 想定のプレースホルダ

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- FV：読み込み時に静かに表示 ---------- */
  function showFv() {
    requestAnimationFrame(function () {
      document.body.classList.add('is-loaded');
    });
  }

  /* ---------- スクロールでふわりと表示 ---------- */
  function setupReveal() {
    var targets = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- カラー切替（COLOR と PRICE CTA を同期） ---------- */
  function setupColor() {
    var buttons = document.querySelectorAll('[data-color]');
    var bottles = document.querySelectorAll('.js-selected-bottle');
    var buyLinks = document.querySelectorAll('.js-buy-color');
    var current = 'sand';

    function applyBottleColor(color) {
      bottles.forEach(function (svg) {
        Object.keys(COLORS).forEach(function (key) { svg.classList.remove('c-' + key); });
        svg.classList.add('c-' + color);
      });
    }

    function select(color) {
      if (!COLORS[color] || color === current) return;
      current = color;

      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-color') === color ? 'true' : 'false');
      });
      buyLinks.forEach(function (a) {
        a.setAttribute('href', STORE_URL + '?color=' + COLORS[color]);
      });

      if (reduceMotion) {
        applyBottleColor(color);
        return;
      }
      bottles.forEach(function (svg) { svg.classList.add('is-switching'); });
      setTimeout(function () {
        applyBottleColor(current); // 連続クリック時も最後に選んだ色を反映
        bottles.forEach(function (svg) { svg.classList.remove('is-switching'); });
      }, 350);
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        select(btn.getAttribute('data-color'));
      });
    });
  }

  function init() {
    showFv();
    setupReveal();
    setupColor();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
