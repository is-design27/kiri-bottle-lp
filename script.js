/* KIRI BOTTLE LP — モーション（v3）
   1. FVの登場  2. スクロール連動の出現  3. ゆるやかなパララックス
   <html> に .motion が付いている時だけ動く（JS無効・reduced-motion では何もしない）。 */

/* ---- PRICE カラー切替（v4） ----
   モーションの有無に関係なく動かすため、モーション用とは別の即時関数にしている。
   画像（img/source）と枠線・購入リンクだけを書き換え、.sec__in / .sec__px の
   transform・opacity（出現アニメーション・パララックス）には触れない。 */
(function () {
  'use strict';
  var pic = document.querySelector('.price-pic');
  if (!pic) return;
  var img = pic.querySelector('img');
  var source = pic.querySelector('source');
  var sec = pic.closest('.sec');
  var buy = sec.querySelector('.buy--price');
  var buttons = Array.prototype.slice.call(sec.querySelectorAll('.swatch'));
  var BUY_URL = 'https://store.example.com/kiri-bottle';
  var COLORS = {
    sand:  { pc: 'img/pc-price.webp',       sp: 'img/sp-price.webp',       name: 'SAND BEIGE' },
    black: { pc: 'img/pc-price-black.webp', sp: 'img/sp-price-black.webp', name: 'ASH BLACK' },
    white: { pc: 'img/pc-price-white.webp', sp: 'img/sp-price-white.webp', name: 'FOG WHITE' },
    green: { pc: 'img/pc-price-green.webp', sp: 'img/sp-price-green.webp', name: 'FOREST GREEN' }
  };
  var baseAlt = img.alt.replace(/（表示中のカラー：.*?）$/, '');
  var current = 'sand';
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function select(color) {
    var c = COLORS[color];
    if (!c) return;
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-color') === color ? 'true' : 'false');
    });
    buy.href = BUY_URL + '?color=' + color;
    if (color === current) return;
    current = color;
    source.srcset = c.pc;
    img.src = c.sp;
    img.alt = baseAlt + '（表示中のカラー：' + c.name + '）';
    if (!(reduce && reduce.matches)) {
      // アニメーションを毎回最初から再生する
      img.classList.remove('is-swapping');
      void img.offsetWidth;
      img.classList.add('is-swapping');
    }
  }

  img.addEventListener('animationend', function () { img.classList.remove('is-swapping'); });
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { select(b.getAttribute('data-color')); });
  });

  // 切替用6画像をページ読み込み後にプリロード
  function preload() {
    Object.keys(COLORS).forEach(function (k) {
      if (k === 'sand') return;
      [COLORS[k].pc, COLORS[k].sp].forEach(function (src) { var i = new Image(); i.src = src; });
    });
  }
  if (document.readyState === 'complete') preload();
  else window.addEventListener('load', preload);
})();

(function () {
  'use strict';
  var root = document.documentElement;
  if (!/\bmotion\b/.test(root.className)) return;

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var sections = Array.prototype.slice.call(document.querySelectorAll('.sec'));

  /* ---- 1. FVの登場：画像の読み込みを待ってから表示 ---- */
  var fv = document.querySelector('.sec--fv');
  if (fv) {
    var fvImg = fv.querySelector('img');
    var showFv = function () {
      // 次フレームで付与して、初期状態（opacity 0 / scale 1.04）から確実にトランジションさせる
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { fv.classList.add('is-in'); });
      });
    };
    if (!fvImg || fvImg.complete) showFv();
    else {
      fvImg.addEventListener('load', showFv, { once: true });
      fvImg.addEventListener('error', showFv, { once: true });
    }
  }

  /* ---- 2. スクロール連動の出現 ---- */
  if ('IntersectionObserver' in window) {
    var vh0 = window.innerHeight || root.clientHeight;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-shown');
        el.classList.remove('is-pending');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]'), function (el) {
      if (el.getBoundingClientRect().top < vh0) return; // 初期表示内のセクションは隠さない
      el.classList.add('is-pending');
      io.observe(el);
    });
  }

  /* ---- 3. ゆるやかなパララックス ----
     .sec__px は CSS で scale(1.06) → 上下にそれぞれ高さの3%の余白がある。
     ずらし量は「最大10px」かつ「余白 − 1px」を超えないようにし、継ぎ目に隙間を出さない。 */
  var layers = sections.map(function (sec) {
    return { sec: sec, px: sec.querySelector('.sec__px'), last: null };
  }).filter(function (l) { return l.px && !l.sec.classList.contains('sec--visual'); });

  var MAX_SHIFT = 10;
  var SCALE = 1.06;
  var ticking = false;

  function update() {
    ticking = false;
    var reduce = mq && mq.matches;
    var vh = window.innerHeight || root.clientHeight;
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      var r = l.sec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) continue; // 画面外は計算しない
      var y = 0;
      if (!reduce && r.height > 0) {
        // p: セクション中心が画面中心より下 → 正、上 → 負（-1〜1）
        var p = ((r.top + r.height / 2) - vh / 2) / ((vh + r.height) / 2);
        if (p > 1) p = 1; else if (p < -1) p = -1;
        var room = r.height * (SCALE - 1) / 2 - 1; // 拡大で生まれた片側の余白
        var max = Math.max(0, Math.min(MAX_SHIFT, room));
        y = Math.round(-p * max * 10) / 10; // ページより少し遅れて動く
      }
      if (y !== l.last) {
        l.px.style.transform = reduce ? '' : 'translate3d(0,' + y + 'px,0) scale(' + SCALE + ')';
        l.last = y;
      }
    }
  }

  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  window.addEventListener('load', requestTick);
  if (mq) {
    var onChange = function () { if (mq.matches) { layers.forEach(function (l) { l.px.style.transform = ''; l.last = null; }); } requestTick(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }
  requestTick();
})();
