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

  /* ── WhatsApp clicks: counted in the dashboard ───────────── */
  // Sent in the background, so a failed count never stops WhatsApp opening.
  function countWhatsApp(button, place) {
    fetch('/api/whatsapp-click', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ button: button, place: place,
        page: location.pathname.replace(/(\/index)?\.html$/, '').replace(/\/$/, '') || '/' })
    }).catch(function () {});
  }
  function onWhatsAppLink(e) {
    var link = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    // A click event is the main button or a key press. An auxclick with button 1 is the middle button.
    if (!link || (e.type === 'auxclick' && e.button !== 1)) return;
    var place = link.classList.contains('wa-float') ? 'floating'
      : link.closest('#header') ? 'header' : link.closest('footer') ? 'footer' : 'page';
    countWhatsApp(link.textContent.trim().replace(/\s+/g, ' ') || link.getAttribute('aria-label') || '', place);
  }
  document.addEventListener('click', onWhatsAppLink);
  document.addEventListener('auxclick', onWhatsAppLink);

  /* ── Contact form: saves the enquiry to the dashboard and opens
        WhatsApp with it filled in.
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
      // Saved in the background, so a failed save never stops WhatsApp opening.
      fetch('/api/enquiry', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: field('name'), email: field('email'), phone: field('phone'),
          subject: field('subject'), message: field('text') })
      }).catch(function () {});
      countWhatsApp('Contact form', 'form');
      var win = window.open(url, '_blank');
      if (win) {
        win.opener = null;
        status.textContent = 'WhatsApp has opened with your message. Press send there to finish.';
      } else {
        location.href = url;
      }
    });
  }
}());
