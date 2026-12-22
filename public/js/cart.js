/* Mua hàng: chọn sản phẩm (lưu trên máy khách), thanh tổng tiền, trang thanh toán, trang đơn.
   Số tiền ở đây chỉ để hiển thị; máy chủ tính lại toàn bộ khi đặt hàng. */
(function () {
  'use strict';
  var KEY = 'noben-cart';
  var MAX = 999;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var vnd = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ'; };
  var clamp = function (n) { return Math.max(0, Math.min(MAX, parseInt(n, 10) || 0)); };
  var cart = {};
  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); cart = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { cart = {}; }
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* chế độ riêng tư */ } }
  function set(slug, n) { n = clamp(n); if (n) cart[slug] = n; else delete cart[slug]; store(); draw(); }
  load();

  var bar = document.querySelector('[data-cart-bar]');
  var prices = bar ? JSON.parse(bar.getAttribute('data-prices')) : null;
  var form = document.querySelector('[data-checkout]');

  function draw() {
    $$('[data-buy]').forEach(function (box) {
      var n = clamp(cart[box.getAttribute('data-buy')]);
      box.querySelector('[data-buy-add]').hidden = n > 0;
      box.querySelector('[data-buy-step]').hidden = n === 0;
      box.querySelector('[data-buy-n]').textContent = n;
    });
    if (bar) {
      var count = 0, total = 0;
      Object.keys(cart).forEach(function (s) { if (prices[s]) { count += clamp(cart[s]); total += clamp(cart[s]) * prices[s]; } });
      bar.hidden = count === 0;
      document.body.classList.toggle('has-cart', count > 0);
      bar.querySelector('[data-cart-count]').textContent = count + ' sản phẩm';
      bar.querySelector('[data-cart-total]').textContent = vnd(total);
    }
    if (form) drawCheckout();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-buy-add], [data-buy] [data-step]');
    if (!t) return;
    e.preventDefault();
    var box = t.closest('[data-buy]');
    var slug = box.getAttribute('data-buy');
    var n = clamp(cart[slug]) + (t.hasAttribute('data-step') ? Number(t.getAttribute('data-step')) : 1);
    set(slug, n);
    var next = box.querySelector(n > 0 ? '[data-step="1"]' : '[data-buy-add]');
    if (next && (t.hasAttribute('data-buy-add') || n <= 0)) next.focus({ preventScroll: true });
  });

  /* Trang thanh toán */
  function rows() { return $$('[data-item]', form); }
  function drawCheckout() {
    var total = 0, count = 0;
    rows().forEach(function (li) {
      var slug = li.getAttribute('data-slug');
      var n = clamp(cart[slug]);
      var input = li.querySelector('input');
      if (document.activeElement !== input || !input.value) input.value = n;
      li.hidden = n === 0;
      var sum = n * Number(li.getAttribute('data-price'));
      li.querySelector('[data-sum]').textContent = vnd(sum);
      form.querySelector('[data-add-row="' + slug + '"]').hidden = n > 0;
      total += sum; count += n;
    });
    $$('[data-total]', form).forEach(function (el) { el.textContent = vnd(total); });
    form.querySelector('[data-total-field]').value = total;
    form.querySelector('[data-empty]').hidden = count > 0;
    form.querySelector('[data-submit]').disabled = count === 0;
    if (!count) form.querySelector('[data-add]').open = true;
  }
  if (form) {
    // Mở từ ?sp=... hoặc sau khi máy chủ báo lỗi: số lượng có sẵn trên trang được đưa vào giỏ.
    rows().forEach(function (li) {
      var n = clamp(li.querySelector('input').value);
      var slug = li.getAttribute('data-slug');
      if (n && !cart[slug]) cart[slug] = n;
    });
    store();
    form.addEventListener('click', function (e) {
      var add = e.target.closest('[data-add-slug]');
      if (add) { set(add.getAttribute('data-add-slug'), 1); return; }
      var b = e.target.closest('[data-item] [data-step]');
      if (!b) return;
      var slug = b.closest('[data-item]').getAttribute('data-slug');
      set(slug, clamp(cart[slug]) + Number(b.getAttribute('data-step')));
    });
    form.addEventListener('change', function (e) {
      var li = e.target.closest('[data-item]');
      if (li) { e.target.value = clamp(e.target.value); set(li.getAttribute('data-slug'), e.target.value); }
    });
    form.addEventListener('submit', function () {
      var b = form.querySelector('[data-submit]');
      b.disabled = true; b.textContent = 'Đang đặt hàng…';
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { load(); form.querySelector('[data-submit]').textContent = 'Đặt hàng'; draw(); }
    });
    var bad = form.querySelector('[aria-invalid="true"]');
    if (bad) bad.focus();
  }

  /* Trang đơn: xóa giỏ một lần cho mỗi đơn, nút sao chép */
  var done = document.querySelector('[data-order-done]');
  if (done) {
    var code = done.getAttribute('data-order-done');
    try {
      if (localStorage.getItem('noben-last-order') !== code) { localStorage.setItem('noben-last-order', code); cart = {}; store(); }
    } catch (e) { /* chế độ riêng tư */ }
    $$('[data-copy]', done).forEach(function (b) {
      if (!navigator.clipboard) { b.hidden = true; return; }
      b.addEventListener('click', function () {
        navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () {
          b.textContent = 'Đã chép';
          setTimeout(function () { b.textContent = 'Sao chép'; }, 1110);
        });
      });
    });
  }

  window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); draw(); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { load(); draw(); } });
  draw();
})();
