/* ============================================================
   main.js — Site scripting (nav toggle, brand swap, year).
   Tubes cursor logic lives in tubes.js.
   ============================================================ */
(function () {
  'use strict';

  function attachNavToggle() {
    var toggle = document.getElementById('nav-toggle');
    var links  = document.getElementById('nav-links');
    if (!toggle || !links) return;

    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      toggle.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('is-open');
        toggle.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* On any page that isn't a section's Index, slide the brand icon out
     and slide "Kavimugil Rajasekar" into the same slot. The element stays
     the same <a class="brand-logo"> — we just toggle .is-name and inject
     a .brand-name span. */
  function setupBrandSwap() {
    var brand = document.querySelector('.brand-logo');
    if (!brand) return;

    var path = window.location.pathname.toLowerCase();
    var isIndex = /(^|\/)index\.html?$/.test(path) || path === '/' || path === '';

    if (isIndex) return;

    var name = document.createElement('span');
    name.className = 'brand-name';
    name.textContent = 'Kavimugil Rajasekar';
    brand.appendChild(name);
    // Force a reflow so the transition runs after the .brand-name is in the DOM.
    // eslint-disable-next-line no-unused-expressions
    name.offsetWidth;
    brand.classList.add('is-name');
  }

  function setYear() {
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  }

  /* Bottle Art section is still in development. The bottle-icon-btn links
     to bottle-art/index.html; intercept clicks, drop the native title,
     and surface a styled "Dev in Process" tooltip on hover/focus.
     Scoped to outgoing links (those whose href points INTO bottle-art/),
     not the back-link on bottle-art pages. */
  function setupBottleArtLock() {
    var btns = document.querySelectorAll(
      '.bottle-icon-btn[href$="bottle-art/index.html"],' +
      '.bottle-icon-btn[href$="bottle-art/"]'
    );
    btns.forEach(function (btn) {
      btn.removeAttribute('title');

      var tip = document.createElement('span');
      tip.className = 'dev-tooltip';
      tip.setAttribute('role', 'status');
      tip.innerHTML = '<strong>Dev in Process</strong>Come Back Later!!';
      btn.appendChild(tip);

      var open = function () { tip.classList.add('is-open'); };
      var close = function () { tip.classList.remove('is-open'); };

      btn.addEventListener('mouseenter', open);
      btn.addEventListener('mouseleave', close);
      btn.addEventListener('focus', open);
      btn.addEventListener('blur', close);

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        open();
        setTimeout(close, 1800);
      });
    });
  }

  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Exit transition: a forest curtain sweeps up, then we navigate. The next
     page's CSS entry curtain starts fully covering and lifts away, so the
     two halves read as one continuous wipe. */
  // Transitions are desktop-only; keep in sync with the 768px rule in blueprint.css.
  var MOBILE_MQ = window.matchMedia ? window.matchMedia('(max-width: 768px)') : null;
  function transitionsOff() {
    return REDUCED || (MOBILE_MQ && MOBILE_MQ.matches) ||
      document.documentElement.classList.contains('pt-off');
  }

  /* Header button (left of the Bottle Art icon) that pauses / resumes the
     page transitions. Choice persists in localStorage; an inline <head>
     script applies html.pt-off before first paint so the entry curtain
     never flashes. */
  function setupTransitionToggle() {
    var bottle = document.querySelector('.nav-actions .bottle-icon-btn');
    if (!bottle) return;
    var root = document.documentElement;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pt-toggle-btn';
    btn.innerHTML =
      '<svg class="pt-icon-pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>' +
      '<svg class="pt-icon-play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<path d="M7 5l12 7-12 7z"/></svg>';
    function sync() {
      var off = root.classList.contains('pt-off');
      btn.setAttribute('aria-pressed', off ? 'true' : 'false');
      var t = off ? 'Resume page transitions' : 'Pause page transitions';
      btn.setAttribute('aria-label', t);
      btn.title = t;
    }
    btn.addEventListener('click', function () {
      var off = root.classList.toggle('pt-off');
      try { localStorage.setItem('pt-off', off ? '1' : '0'); } catch (e) {}
      if (off) {
        // Reveal anything still waiting to build in.
        document.querySelectorAll('.pt-pending, .pt-in').forEach(function (el) {
          el.classList.remove('pt-pending', 'pt-in');
        });
      }
      sync();
    });
    sync();
    bottle.parentNode.insertBefore(btn, bottle);
  }

  var leaving = false;
  function navigateTo(url) {
    if (transitionsOff()) { window.location.href = url; return; }
    if (leaving) return;
    leaving = true;
    document.documentElement.classList.add('pt-leaving');
    var curtain = document.createElement('div');
    curtain.className = 'pt-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);
    var go = function () { window.location.href = url; };
    curtain.addEventListener('animationend', go, { once: true });
    setTimeout(go, 700); // safety net if animationend never fires
  }

  function setupPageTransitions() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 ||
          e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target && a.target !== '_self' || a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, window.location.href); } catch (err) { return; }
      if (url.origin !== window.location.origin) return;
      if (!/(\.html?|\/)$/i.test(url.pathname)) return;          // pages only, not PDFs etc.
      if (url.pathname === window.location.pathname && url.search === window.location.search) return; // same-page anchors
      e.preventDefault();
      navigateTo(url.href);
    });

    // Coming back via bfcache: drop the curtain we left behind.
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      leaving = false;
      document.documentElement.classList.remove('pt-leaving');
      document.querySelectorAll('.pt-curtain').forEach(function (c) { c.remove(); });
    });
  }

  /* "Building up": content blocks rise into place in sequence. Blocks in view
     on load follow the lifting curtain; the rest build as they scroll in. */
  function setupBuildUp() {
    if (transitionsOff() || !('IntersectionObserver' in window)) return;
    var main = document.querySelector('.page-shell > main');
    if (!main) return;

    var sel = [
      '.page-title-block > *', '.hero-content > *', '.hero > .wireframe',
      '.section-head', '.cell', '.grid-2 > *', '.grid-3 > *', '.grid-4 > *',
      '.section > .container > *'
    ].join(',');
    var all = Array.prototype.slice.call(main.querySelectorAll(sel));
    // Keep the innermost blocks only, so nothing animates twice.
    var blocks = all.filter(function (el) {
      return !all.some(function (o) { return o !== el && el.contains(o); });
    });
    var pager = document.querySelector('.page-pager');
    if (pager) blocks.push(pager);
    if (!blocks.length) return;

    blocks.forEach(function (el) { el.classList.add('pt-pending'); });

    var firstBatch = true;
    var io = new IntersectionObserver(function (entries) {
      var shown = entries.filter(function (en) { return en.isIntersecting; })
        .map(function (en) { return en.target; })
        .sort(function (a, b) {
          var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          return (ra.top - rb.top) || (ra.left - rb.left);
        });
      var base = firstBatch ? 380 : 0, step = firstBatch ? 90 : 70;
      firstBatch = false;
      shown.forEach(function (el, i) {
        io.unobserve(el);
        if (!el.classList.contains('pt-pending')) return; // paused mid-way
        el.style.setProperty('--pt-delay', (base + Math.min(i, 8) * step) + 'ms');
        el.classList.remove('pt-pending');
        el.classList.add('pt-in');
        el.addEventListener('animationend', function done(ev) {
          if (ev.target !== el) return;
          el.removeEventListener('animationend', done);
          el.classList.remove('pt-in');
          el.style.removeProperty('--pt-delay');
        });
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    blocks.forEach(function (el) { io.observe(el); });
  }

  /* Prev / Next pager — injected above the footer on top-level pages.
     Order comes from the primary nav, so commented-out links (e.g. Resume)
     are skipped automatically. Once the visitor scrolls to the very bottom,
     the Next button's ring fills over AUTO_MS and then navigates; scrolling
     back up, pressing "Stay", or moving focus into the pager cancels it. */
  var pagerApi = null; // set by setupPagePager, used by setupAutoScroll

  function setupPagePager() {
    var AUTO_MS = 5000;
    var nav = document.getElementById('nav-links');
    var footer = document.querySelector('.site-footer');
    if (!nav || !footer) return;

    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href]'));
    var file = function (href) {
      return (href.split('#')[0].split('?')[0].split('/').pop() || 'index.html').toLowerCase();
    };
    var here = file(window.location.pathname);
    var idx = -1;
    links.forEach(function (a, i) {
      if (a.classList.contains('active') && file(a.getAttribute('href')) === here &&
          a.getAttribute('href').indexOf('../') !== 0) idx = i;
    });
    if (idx < 0 || links.length < 2) return; // sub-pages (hibari/, rouint/) opt out

    var prev = links[(idx - 1 + links.length) % links.length];
    var next = links[(idx + 1) % links.length];
    var label = function (a) { return a.textContent.replace(/^\s*\d+\.\s*/, '').trim(); };
    var R = 18, C = 2 * Math.PI * R;

    var el = document.createElement('nav');
    el.className = 'page-pager';
    el.setAttribute('aria-label', 'Page navigation');
    el.innerHTML =
      '<div class="container page-pager__inner">' +
        '<a class="page-pager__link page-pager__link--prev" href="' + prev.getAttribute('href') + '">' +
          '<span class="page-pager__arrow" aria-hidden="true">&larr;</span>' +
          '<span class="page-pager__text"><span class="page-pager__kicker">Prev</span>' +
          '<span class="page-pager__title">' + label(prev) + '</span></span>' +
        '</a>' +
        '<div class="page-pager__status" aria-live="polite">' +
          '<span class="page-pager__msg"></span>' +
          '<button type="button" class="page-pager__stay" hidden>Stay</button>' +
        '</div>' +
        '<a class="page-pager__link page-pager__link--next" href="' + next.getAttribute('href') + '">' +
          '<span class="page-pager__text"><span class="page-pager__kicker">Next</span>' +
          '<span class="page-pager__title">' + label(next) + '</span></span>' +
          '<span class="page-pager__ring" aria-hidden="true">' +
            '<svg viewBox="0 0 44 44"><circle class="page-pager__track" cx="22" cy="22" r="' + R + '"/>' +
            '<circle class="page-pager__fill" cx="22" cy="22" r="' + R + '" ' +
              'stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/></svg>' +
            '<span class="page-pager__arrow">&rarr;</span>' +
          '</span>' +
        '</a>' +
      '</div>';
    footer.parentNode.insertBefore(el, footer);

    var nextLink = el.querySelector('.page-pager__link--next');
    var fill = el.querySelector('.page-pager__fill');
    var msg = el.querySelector('.page-pager__msg');
    var stay = el.querySelector('.page-pager__stay');
    var reduced = REDUCED;

    var raf = 0, start = 0, lastSec = -1, armed = false, cancelled = false;

    function atBottom() {
      var doc = document.documentElement;
      return window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
    }
    function setProgress(p) {
      fill.style.strokeDashoffset = (C * (1 - p)).toFixed(2);
    }
    function reset() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; start = 0; lastSec = -1;
      setProgress(0);
      el.classList.remove('is-counting');
      stay.hidden = true;
      msg.textContent = '';
    }
    function tick(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / AUTO_MS, 1);
      setProgress(p);
      var sec = Math.ceil((AUTO_MS - (t - start)) / 1000);
      if (sec !== lastSec) {
        lastSec = sec;
        msg.textContent = p < 1 ? 'Next in ' + sec + 's' : 'Opening…';
      }
      if (p < 1) { raf = requestAnimationFrame(tick); }
      else { raf = 0; navigateTo(nextLink.href); }
    }
    function begin() {
      if (raf || cancelled || reduced) return;
      el.classList.add('is-counting');
      stay.hidden = false;
      raf = requestAnimationFrame(tick);
    }
    // Only arm after real user intent, so short pages don't auto-jump on load.
    function onIntent() {
      armed = true;
      if (atBottom()) begin(); else { reset(); cancelled = false; }
    }

    // Plain scroll events only count once armed: browsers restore scroll
    // position on Back, which shouldn't bounce the visitor forward again.
    window.addEventListener('scroll', function () { if (armed) onIntent(); }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (/^(ArrowDown|PageDown|End| )$/.test(e.key)) setTimeout(onIntent, 50);
    });
    window.addEventListener('wheel', function (e) { if (e.deltaY > 0) onIntent(); }, { passive: true });
    window.addEventListener('touchmove', onIntent, { passive: true });
    window.addEventListener('resize', function () { if (armed && !atBottom()) reset(); });

    stay.addEventListener('click', function () {
      cancelled = true; reset();
      msg.textContent = 'Auto-advance paused';
      document.dispatchEvent(new CustomEvent('pager:stay'));
    });

    pagerApi = {
      // Treat as user intent; clears an earlier "Stay" so the advance can run.
      arm: function () { cancelled = false; onIntent(); }
    };
    el.addEventListener('focusin', function (e) {
      if (raf && e.target !== stay) { cancelled = true; reset(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && raf) reset();
      else if (!document.hidden && armed && atBottom()) begin();
    });
  }


  /* Reading-progress line along the bottom edge of the fixed header.
     Fills left to right as the page scrolls (desktop and mobile). */
  function setupScrollProgress() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var track = document.createElement('div');
    track.className = 'scroll-progress';
    track.setAttribute('aria-hidden', 'true');
    track.innerHTML = '<span class="scroll-progress__bar"></span>';
    header.appendChild(track);
    var bar = track.firstChild;
    var root = document.documentElement;
    var queued = false;

    function update() {
      queued = false;
      var max = root.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      track.classList.toggle('is-scrollable', max > 0);
    }
    function queue() {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);  // images/fonts change page height
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
    update();
  }

  /* Floating auto-scroll button (desktop only, bottom-right). Off by default.
     When switched on it glides down the page at reading pace; on reaching the
     bottom the pager's existing countdown takes over and opens the next page.
     The "on" state lasts for this browser tab (sessionStorage), so the tour
     carries on across pages; a new visit starts with it off again. Wheel,
     touch, scroll keys or the pager's "Stay" button switch it off. */
  function setupAutoScroll() {
    if (!pagerApi) return; // only on pages that have a Next page
    var SPEED = 90;        // px per second
    var KEY = 'auto-scroll';
    var root = document.documentElement;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'auto-scroll-btn';
    btn.innerHTML =
      '<svg class="auto-scroll-btn__go" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M6 6l6 6 6-6"/><path d="M6 12l6 6 6-6"/></svg>' +
      '<svg class="auto-scroll-btn__stop" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
    document.body.appendChild(btn);

    var on = false, raf = 0, last = 0, pos = 0;

    var TOUCH_MQ = window.matchMedia ? window.matchMedia('(hover: none)') : null;
    // Hidden by CSS on these too (keep in sync with blueprint.css).
    function isMobile() {
      return (MOBILE_MQ && MOBILE_MQ.matches) || (TOUCH_MQ && TOUCH_MQ.matches);
    }
    function atBottom() {
      return window.innerHeight + window.scrollY >= root.scrollHeight - 4;
    }
    function sync() {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var t = on ? 'Stop auto-scroll' : 'Auto-scroll to the next page';
      btn.setAttribute('aria-label', t);
      btn.title = t;
    }
    function frame(t) {
      if (!on) { raf = 0; return; }
      var dt = last ? Math.min(t - last, 50) : 16;
      last = t;
      if (atBottom()) { raf = 0; pagerApi.arm(); return; }
      pos += SPEED * dt / 1000;
      window.scrollTo({ top: Math.round(pos), left: 0, behavior: 'instant' });
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (isMobile()) return;
      on = true; sync();
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      pagerApi.arm();
      pos = window.scrollY; last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (!on) return;
      on = false; sync();
      try { sessionStorage.removeItem(KEY); } catch (e) {}
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    btn.addEventListener('click', function () { on ? stop() : start(); });

    // The visitor taking over the scroll switches it off.
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key) &&
          e.target === document.body) stop();
    });
    document.addEventListener('pager:stay', stop);
    if (MOBILE_MQ && MOBILE_MQ.addEventListener) {
      MOBILE_MQ.addEventListener('change', function () { if (isMobile()) stop(); });
    }

    sync();
    var resume = false;
    try { resume = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    // Let the entry curtain lift before gliding on the next page.
    if (resume) setTimeout(start, transitionsOff() ? 400 : 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      attachNavToggle();
      setupBrandSwap();
      setupBottleArtLock();
      setYear();
      setupScrollProgress();
      setupPagePager();
      setupAutoScroll();
      setupTransitionToggle();
      setupPageTransitions();
      setupBuildUp();
    });
  } else {
    attachNavToggle();
    setupBrandSwap();
    setupBottleArtLock();
    setYear();
    setupScrollProgress();
    setupPagePager();
    setupAutoScroll();
    setupTransitionToggle();
    setupPageTransitions();
    setupBuildUp();
  }
})();