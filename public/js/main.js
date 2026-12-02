/* Thủy sản Noben – progressive enhancement. Every feature here also works without JavaScript. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Same diacritic folding as the server, so "phan trang" matches "phân trắng".
  function fold(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  /* ---------- Mobile menu (header shadow on scroll: see "Scroll motion" below) ---------- */
  var toggle = $('[data-menu-toggle]');
  var menu = $('#menu');
  if (toggle && menu) {
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.sr-only').textContent = open ? 'Đóng menu' : 'Mở menu';
      menu.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
    };
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- Home: pond-problem finder ---------- */
  var finder = $('[data-finder]');
  if (finder) {
    var data = JSON.parse($('[data-finder-data]', finder).textContent);
    var list = $('[data-finder-list]', finder);
    var more = $('[data-finder-more]', finder);
    var count = $('[data-finder-count]', finder);
    var chips = $$('.chip', finder);
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var show = function (chip) {
      var sym = chip.getAttribute('data-sym');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      var matches = data.filter(function (p) { return p.s.indexOf(sym) > -1; }).sort(function (a, b) { return b.r[sym] - a.r[sym]; });
      list.classList.add('is-swapping');
      window.setTimeout(function () {
        list.innerHTML = matches.slice(0, 5).map(function (p) {
          return '<li><a href="' + esc(p.u) + '"><span class="finder__shot"><img src="' + esc(p.i) + '" alt="" decoding="async"></span><span>' + esc(p.n) + '</span></a></li>';
        }).join('');
        list.classList.remove('is-swapping');
      }, 120);
      count.textContent = matches.length;
      more.href = '/san-pham?van-de=' + encodeURIComponent(sym);
    };
    chips.forEach(function (chip) {
      chip.setAttribute('role', 'button');
      chip.addEventListener('click', function (e) { e.preventDefault(); show(chip); chip.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); });
      chip.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); show(chip); } });
    });
  }

  var EN = document.documentElement.lang === 'en';
  /* Landing pages: keep the ad campaign (utm_*, gclid, fbclid) with the lead so you can see which ad brought it. */
  (function () {
    var q = new URLSearchParams(location.search), tags = [];
    q.forEach(function (v, k) { if (/^(utm_|gclid$|fbclid$)/.test(k)) tags.push(k + '=' + v.slice(0, 40)); });
    if (!tags.length) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-page-field]'), function (i) { i.value = (i.value + ' ' + tags.join('&')).slice(0, 190); });
  })();
  /* ---------- Catalog: instant filtering ---------- */
  var catalog = $('[data-catalog]');
  if (catalog) {
    var form = $('[data-filters]', catalog);
    var cards = $$('[data-product]', catalog);
    var countEl = $('[data-count]', catalog);
    var empty = $('[data-empty]', catalog);
    var q = $('[data-filter-q]', form);
    var locked = catalog.getAttribute('data-locked') === 'true';
    var timer;
    var current = function (name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; };
    var apply = function () {
      var cat = locked ? '' : current(EN ? 'category' : 'nhom');
      var sym = current(EN ? 'issue' : 'van-de');
      var words = fold(q.value).trim().split(/\s+/).filter(Boolean);
      var n = 0;
      cards.forEach(function (card) {
        var ok = (!cat || card.getAttribute('data-cat') === cat) &&
          (!sym || (' ' + card.getAttribute('data-sym') + ' ').indexOf(' ' + sym + ' ') > -1) &&
          words.every(function (w) { return card.getAttribute('data-search').indexOf(w) > -1; });
        card.hidden = !ok;
        if (ok) n++;
      });
      countEl.textContent = n;
      empty.hidden = n > 0;
      var params = new URLSearchParams();
      if (cat) params.set(EN ? 'category' : 'nhom', cat);
      if (sym) params.set(EN ? 'issue' : 'van-de', sym);
      if (q.value.trim()) params.set('q', q.value.trim());
      var qs = params.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    };
    // Bring the active chip into view inside horizontally scrolling rows on phones.
    $$('input:checked', form).forEach(function (i) {
      var row = i.closest('.filters__radios, .filters__chips');
      var lab = i.closest('label');
      if (row && lab && row.scrollWidth > row.clientWidth) row.scrollLeft = lab.offsetLeft - row.offsetLeft - 16;
    });
    form.addEventListener('change', apply);
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(apply, 157); });
    form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
    var reset = $('[data-reset]', catalog);
    if (reset) reset.addEventListener('click', function (e) {
      e.preventDefault();
      q.value = '';
      $$('input[type="radio"][value=""]', form).forEach(function (r) { r.checked = true; });
      apply();
      q.focus();
    });
  }

  /* ---------- Lead forms: inline validation + fetch submit ---------- */
  $$('[data-lead-form]').forEach(function (f) {
    // Time-trap stamp (see POST /lien-he); set as the default value so form.reset() keeps it.
    var stamp = document.createElement('input');
    stamp.type = 'hidden'; stamp.name = 't'; stamp.setAttribute('value', String(Date.now()));
    f.appendChild(stamp);
    var status = $('[data-form-status]', f);
    var btn = $('button[type="submit"]', f);
    var setError = function (name, msg) {
      var input = f.elements[name];
      var out = $('[data-error-for="' + name + '"]', f);
      if (!input || !out) return;
      out.textContent = msg || '';
      if (!out.id) out.id = input.id + '-err';
      if (msg) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', out.id); }
      else { input.removeAttribute('aria-invalid'); }
    };
    var check = function () {
      var errs = {};
      if (f.elements.name.value.trim().length < 2) errs.name = EN ? 'Please enter your name.' : 'Nhập họ tên để chúng tôi biết cách xưng hô.';
      var digits = f.elements.phone.value.replace(/\D/g, '');
      if (EN ? !/^\d{7,15}$/.test(digits) : !/^(0|84)\d{8,10}$/.test(digits)) errs.phone = EN ? 'Please enter a valid phone number with country code, e.g. +84 934 246 420.' : 'Số điện thoại chưa đúng. Ví dụ: 0934 246 420.';
      return errs;
    };
    ['name', 'phone'].forEach(function (n) {
      f.elements[n].addEventListener('blur', function () { if (f.elements[n].value) setError(n, check()[n]); });
      f.elements[n].addEventListener('input', function () { if (f.elements[n].getAttribute('aria-invalid')) setError(n, check()[n]); });
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var errs = check();
      setError('name', errs.name); setError('phone', errs.phone);
      var first = Object.keys(errs)[0];
      if (first) { f.elements[first].focus(); return; }
      btn.disabled = true;
      var label = btn.textContent;
      btn.textContent = EN ? 'Sending…' : 'Đang gửi…';
      status.className = 'form__status';
      status.textContent = '';
      fetch(f.action, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          if (res.ok) {
            f.reset();
            status.className = 'form__status is-ok';
            status.textContent = f.getAttribute('data-success') || (EN ? 'Sent. Our team will contact you soon.' : 'Đã gửi. Kỹ thuật viên Noben sẽ gọi lại cho bạn trong giờ làm việc.');
            f.dispatchEvent(new CustomEvent('lead:sent'));
          } else if (res.body.errors) {
            Object.keys(res.body.errors).forEach(function (k) { setError(k, res.body.errors[k]); });
          } else {
            throw new Error(res.body.message);
          }
        })
        .catch(function (err) {
          status.className = 'form__status is-error';
          status.textContent = (err && err.message) || (EN ? 'Could not send because of a connection error. Please try again or email us.' : 'Chưa gửi được do lỗi kết nối. Vui lòng thử lại hoặc gọi hotline.');
        })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });

  /* ---------- Lightbox for product labels, certificates and photos ---------- */
  var lb = $('[data-lightbox]');
  if (lb && typeof lb.showModal === 'function') {
    var lbImg = $('[data-lb-img]', lb);
    var lbCap = $('[data-lb-caption]', lb);
    var items = [];
    var idx = 0;
    var opener = null;
    var render = function () {
      var it = items[idx];
      lbImg.src = it.src;
      lbImg.alt = it.caption || '';
      lbCap.textContent = it.caption ? it.caption + (items.length > 1 ? ' (' + (idx + 1) + '/' + items.length + ')' : '') : '';
    };
    var open = function (group, i, from) {
      items = group; idx = i; opener = from;
      lb.toggleAttribute('data-single', items.length < 2);
      render();
      lb.showModal();
    };
    var step = function (d) { idx = (idx + d + items.length) % items.length; render(); };
    $$('[data-gallery]').forEach(function (g) {
      var links = $$('[data-lb]', g);
      var group = links.map(function (a) { return { src: a.getAttribute('data-lb'), caption: a.getAttribute('data-caption') }; });
      links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(group, i, a); }); });
      // Images inside article bodies.
      var imgs = $$('.prose img', g.parentNode).filter(function (im) { return g.contains(im); });
      if (!links.length && imgs.length) {
        var igroup = imgs.map(function (im) { return { src: im.currentSrc || im.src, caption: im.alt }; });
        imgs.forEach(function (im, i) {
          im.tabIndex = 0;
          im.setAttribute('role', 'button');
          im.addEventListener('click', function () { open(igroup, i, im); });
          im.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(igroup, i, im); } });
        });
      }
    });
    $('[data-lb-close]', lb).addEventListener('click', function () { lb.close(); });
    $('[data-lb-prev]', lb).addEventListener('click', function () { step(-1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    lb.addEventListener('close', function () { lbImg.removeAttribute('src'); if (opener) opener.focus(); });
  }

  /* ---------- YouTube: load the player only when asked ---------- */
  $$('[data-yt]').forEach(function (box) {
    var a = $('.yt__play', box);
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + box.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = 'Video Noben';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      box.appendChild(f);
      a.remove();
    });
  });
  /* ---------- Copy article link ---------- */
  $$('[data-copy-link]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.getAttribute('data-copy-link');
      var done = function () { var old = b.textContent; b.textContent = 'Đã sao chép'; setTimeout(function () { b.textContent = old; }, 1571); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Sao chép liên kết:', url); });
      else window.prompt('Sao chép liên kết:', url);
    });
  });
})();

// Product tabs on the home page (arrow keys move between tabs).
(function () {
  document.querySelectorAll('[data-tabs]').forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = null;
        if (k === 'ArrowRight') j = (i + 1) % n;
        else if (k === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  });
})();

// Motion-graphic videos: play only while on screen, never for visitors who ask for reduced motion.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var lean = conn.saveData || /(^|-)2g$|3g/.test(conn.effectiveType || '');
  var phone = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
  // Phones play the motion graphics too (vertical cuts where provided); only slow or data-saver
  // connections fall back to posters.
  var videos = Array.prototype.slice.call(document.querySelectorAll('[data-hero-video], [data-inview-play]'));
  if (lean) reduce = true; // slow or data-saver: every video stays a poster (tap to play)
  if (!videos.length) return;
  var EN = document.documentElement.lang === 'en';
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  // Vertical cuts: some browsers (in-app webviews of Zalo/Facebook, older Safari) ignore <source media>,
  // and the 16:9 poster would be cropped in the 9:16 frame. Pick the right file and poster here.
  videos.forEach(function (v) {
    var alt = v.querySelector('source[media]');
    if (!alt || !window.matchMedia) return;
    var fits = window.matchMedia(alt.getAttribute('media')).matches;
    Array.prototype.slice.call(v.querySelectorAll('source')).forEach(function (s) {
      if (fits ? s !== alt : s.hasAttribute('media')) s.remove();
    });
    // Lazy films (data-poster) get their 9:16 poster from data-poster-m when they near the viewport.
    if (fits && !v.hasAttribute('data-poster')) v.poster = alt.getAttribute('src').replace(/\.mp4$/, '-poster.webp');
    if (v.preload !== 'none' || v.currentSrc) v.load();
  });
  videos.forEach(function (v) {
    v.muted = true;
    v.setAttribute('playsinline', '');
    v.disablePictureInPicture = true;
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); v.dataset.userPaused = '1'; }
  });
  if ('IntersectionObserver' in window) {
    // 1) Buffer early: start loading a screen ahead so playback begins without a stall.
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !reduce && e.target.preload === 'none') e.target.preload = 'auto';
      });
    }, { rootMargin: '100% 0px' });
    // 2) Play only the single most visible video; everything else pauses. One decoder at a time
    //    keeps scrolling smooth, especially on phones.
    var ratio = new Map();
    var pick = function () {
      var best = null, bestR = 0.35;
      ratio.forEach(function (r, v) { if (r > bestR && !v.dataset.userPaused) { best = v; bestR = r; } });
      videos.forEach(function (v) { if (v !== best && !v.paused) v.pause(); });
      if (best && best.paused && !document.hidden) play(best);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { ratio.set(e.target, e.isIntersecting ? e.intersectionRatio : 0); });
      pick();
    }, { threshold: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1] });
    var watch = function () { videos.forEach(function (v) { near.observe(v); io.observe(v); }); };
    if (document.readyState === 'complete') watch(); else window.addEventListener('load', watch);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) videos.forEach(function (v) { v.pause(); }); else pick();
    });
    videos.forEach(function (v) { v.addEventListener('ended', pick); });
  }
  var boxVideo = function (btn) { return btn.parentNode.querySelector('video') || btn.parentNode.parentNode.querySelector('video'); };
  // Sound: films with a sound bed start muted; this button turns the sound on (and starts playback).
  document.querySelectorAll('[data-video-sound]').forEach(function (btn) {
    var v = boxVideo(btn);
    if (!v) return;
    function label() {
      var on = !v.muted;
      btn.querySelector('span').textContent = on ? (EN ? 'Mute' : 'Tắt tiếng') : (EN ? 'Sound on' : 'Bật tiếng');
      btn.setAttribute('aria-label', on ? (EN ? 'Mute' : 'Tắt tiếng') : (EN ? 'Turn sound on' : 'Bật tiếng'));
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('use').setAttribute('href', on ? '#i-sound-on' : '#i-sound-off');
    }
    v.addEventListener('volumechange', label);
    btn.addEventListener('click', function () {
      v.muted = !v.muted;
      if (!v.muted && v.paused) { delete v.dataset.userPaused; if (v.preload === 'none') v.preload = 'auto'; play(v); }
    });
    label();
  });
  document.querySelectorAll('[data-video-toggle]').forEach(function (btn) {
    var v = boxVideo(btn);
    if (!v) return;
    function label() {
      var paused = v.paused;
      btn.querySelector('span').textContent = paused ? (EN ? 'Play' : 'Phát video') : (EN ? 'Pause' : 'Tạm dừng');
      btn.setAttribute('aria-label', paused ? (EN ? 'Play video' : 'Phát video') : (EN ? 'Pause video' : 'Tạm dừng video'));
      btn.querySelector('use').setAttribute('href', paused ? '#i-play' : '#i-pause');
    }
    v.addEventListener('play', label);
    v.addEventListener('pause', label);
    btn.addEventListener('click', function () {
      if (v.paused) { delete v.dataset.userPaused; play(v); } else { v.dataset.userPaused = '1'; v.pause(); }
    });
    label();
  });
})();

// Scroll motion: blocks rise in when scrolling down and settle in from above when scrolling up.
// Added by script only, so without JavaScript (and for search engines) everything stays visible.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var header = document.querySelector('[data-header]');
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  // Touch screens: blocks rise in once and stay, so a long list never re-animates under the finger.
  var touch = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  var lastY = window.scrollY, dirDown = true, ticking = false, scrolled = null, max = 0;
  function measure() { max = root.scrollHeight - innerHeight; }
  measure();
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('load', measure);
  function onScroll() {
    var y = window.scrollY;
    dirDown = y >= lastY; lastY = y;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    var s = y > 40;
    if (header && s !== scrolled) { scrolled = s; header.classList.toggle('is-scrolled', s); }
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (reduce || !('IntersectionObserver' in window)) return;
  var sel = '.section-head, .h2, .pcard, .acard, .tile, .stage, .fact, .qc__step, .qc__frame, .qc__certs li, .cert, .faq__item, .group, .mvv__item, .about-facts > div, .showcase, .quick-contact, .oem-band__grid > *, .spec__block, .post-item, .policy__main, .why__list > div, .lp-card, .lp-range, .lp-steps li, .lp-signs li, .lp-benefits li, .lp-flow li';
  var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
    return !el.closest('.hero, .lp-hero, .chatbot, .site-header, .site-footer') && !el.parentElement.closest('.rv');
  });
  els.forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) return; // already on screen: never hide it
    var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.setProperty('--rv-delay', Math.min(sibs % 6, 5) * 79 + 'ms');
    el.classList.add('rv');
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var el = e.target;
      if (e.isIntersecting) {
        el.classList.toggle('rv--from-top', !dirDown);
        requestAnimationFrame(function () { el.classList.add('is-in'); });
        if (touch) io.unobserve(el);
      } else {
        el.classList.remove('is-in');
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(function (el) { if (el.classList.contains('rv')) io.observe(el); });
})();

// Film posters: set only when the film nears the viewport, so pages never download them up front.
// Phones get the 9:16 poster to match the 9:16 cut chosen by <source media>.
(function () {
  var vids = document.querySelectorAll('video[data-poster]');
  if (!vids.length) return;
  var phone = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
  function set(v) {
    var p = (phone && v.getAttribute('data-poster-m')) || v.getAttribute('data-poster');
    if (p && !v.getAttribute('poster')) v.setAttribute('poster', p);
  }
  if (!('IntersectionObserver' in window)) { Array.prototype.forEach.call(vids, set); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { set(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '600px 0px' });
  Array.prototype.forEach.call(vids, function (v) { io.observe(v); });
})();

// Video lightbox (home "Video sản phẩm", /video): loads a film only when the visitor taps it.
(function () {
  var box = document.getElementById('vbox');
  var btns = document.querySelectorAll('[data-vplay]');
  if (!box || !btns.length || typeof box.showModal !== 'function') return;
  var video = box.querySelector('video');
  var cap = box.querySelector('.vbox__cap');
  var phone = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
  var last = null;
  function stop() { video.pause(); video.removeAttribute('src'); video.removeAttribute('poster'); video.load(); }
  Array.prototype.forEach.call(btns, function (btn) {
    btn.addEventListener('click', function () {
      last = btn;
      var tall = phone && btn.getAttribute('data-vertical');
      var webm = video.canPlayType('video/webm; codecs="vp9"');
      box.classList.toggle('is-tall', Boolean(tall));
      video.src = tall || (webm ? btn.getAttribute('data-webm') : btn.getAttribute('data-mp4'));
      var img = btn.querySelector('img');
      if (img && !tall) video.poster = img.currentSrc || img.src;
      cap.textContent = btn.getAttribute('data-title') || '';
      box.showModal();
      var p = video.play(); if (p && p.catch) p.catch(function () {});
    });
  });
  box.querySelector('[data-vbox-close]').addEventListener('click', function () { box.close(); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('close', function () { stop(); if (last) last.focus(); });
})();
