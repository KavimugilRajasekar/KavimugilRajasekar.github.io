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

  /* Prev / Next pager — injected above the footer on top-level pages.
     Order comes from the primary nav, so commented-out links (e.g. Resume)
     are skipped automatically. Once the visitor scrolls to the very bottom,
     the Next button's ring fills over AUTO_MS and then navigates; scrolling
     back up, pressing "Stay", or moving focus into the pager cancels it. */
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
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      else { raf = 0; window.location.href = nextLink.href; }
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
    });
    el.addEventListener('focusin', function (e) {
      if (raf && e.target !== stay) { cancelled = true; reset(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && raf) reset();
      else if (!document.hidden && armed && atBottom()) begin();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      attachNavToggle();
      setupBrandSwap();
      setupBottleArtLock();
      setYear();
      setupPagePager();
    });
  } else {
    attachNavToggle();
    setupBrandSwap();
    setupBottleArtLock();
    setYear();
    setupPagePager();
  }
})();