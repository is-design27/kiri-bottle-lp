/* KIRI BOTTLE LP — スクロール時のふわり表示のみ。
   画面外のセクションだけを一時的に隠し、近づいたら表示する。
   このスクリプトが動かない環境では何も隠さない（画像は常に見える）。 */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var targets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var vh = window.innerHeight || document.documentElement.clientHeight;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-shown');
        entry.target.classList.remove('is-pending');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  targets.forEach(function (el) {
    if (el.getBoundingClientRect().top < vh) return; // 初期表示内は隠さない
    el.classList.add('is-pending');
    io.observe(el);
  });
})();
