(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var header = document.getElementById('header');
  var progress = document.getElementById('scroll-progress');
  var nav = document.getElementById('nav');
  var hamburger = document.getElementById('hamburger');

  /* ── Header state and reading progress ───────────────────── */
  var pending = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 40);
    if (progress) {
      var max = Math.max(1, root.scrollHeight - root.clientHeight);
      progress.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';
    }
    pending = false;
  }
  window.addEventListener('scroll', function () {
    if (!pending) { pending = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ── Menu ────────────────────────────────────────────────── */
  var groups = [];

  function setGroup(group, open) {
    group.el.classList.toggle('open', open);
    group.toggle.setAttribute('aria-expanded', String(open));
  }
  function closeGroups(except) {
    groups.forEach(function (g) { if (g !== except) setGroup(g, false); });
  }
  function setMenu(open) {
    if (!nav || !hamburger) return;
    nav.classList.toggle('show', open);
    body.classList.toggle('nav-open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open) closeGroups();
  }

  if (nav && hamburger) {
    nav.querySelectorAll('.dropdown').forEach(function (el) {
      var group = { el: el, toggle: el.querySelector('.dropdown-toggle') };
      groups.push(group);
      group.toggle.addEventListener('click', function () {
        var open = !el.classList.contains('open');
        closeGroups(group);
        setGroup(group, open);
      });
      el.addEventListener('focusout', function (e) {
        if (!nav.classList.contains('show') && !el.contains(e.relatedTarget)) setGroup(group, false);
      });
    });

    hamburger.addEventListener('click', function () { setMenu(!nav.classList.contains('show')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = groups.filter(function (g) { return g.el.classList.contains('open'); })[0];
      if (open) { setGroup(open, false); open.toggle.focus(); }
      else if (nav.classList.contains('show')) { setMenu(false); hamburger.focus(); }
    });
    window.matchMedia('(min-width: 981px)').addEventListener('change', function (e) {
      if (e.matches) setMenu(false);
    });

    var path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    nav.querySelectorAll('a').forEach(function (a) {
      if (a.getAttribute('href') === path) a.setAttribute('aria-current', 'page');
    });
  }

  /* ── Tickers: a second copy makes the loop seamless ──────── */
  document.querySelectorAll('.announce-track, .marquee-track').forEach(function (track) {
    var copy = track.cloneNode(true);
    copy.removeAttribute('id');
    copy.setAttribute('aria-hidden', 'true');
    track.parentElement.appendChild(copy);
  });

  /* ── Contact form: opens WhatsApp with the enquiry filled in.
        Without JavaScript the form still sends the message field
        to the same WhatsApp chat. ─────────────────────────────── */
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var field = function (name) { return form.elements[name].value.trim(); };
      var lines = ['Hi Scent Bazaar, I have an enquiry from your website.', '',
        'Name: ' + field('name'), 'Email: ' + field('email')];
      if (field('phone')) lines.push('Phone: ' + field('phone'));
      lines.push('Subject: ' + field('subject'), '', field('text'));
      var url = form.action + '?text=' + encodeURIComponent(lines.join('\n'));
      var status = document.getElementById('form-status');
      var win = window.open(url, '_blank');
      if (win) {
        win.opener = null;
        status.textContent = 'WhatsApp has opened with your message. Press send there to finish.';
      } else {
        location.href = url;
      }
    });
  }

  /* ── Tracking, once the page has settled ─────────────────── */
  function loadExternalTracking() {
    if (document.querySelector('script[data-tracking-id]')) return;
    var s = document.createElement('script');
    s.src = 'https://link.gohayde.com/js/external-tracking.js';
    s.async = true;
    s.dataset.trackingId = 'tk_8a2f3af5f9a141eaa24515664c828e74';
    s.dataset.debug = 'true';
    body.appendChild(s);
  }
  window.addEventListener('load', function () {
    var schedule = window.requestIdleCallback || function (cb) { return setTimeout(cb, 2500); };
    schedule(loadExternalTracking, { timeout: 5000 });
  }, { once: true });
}());
