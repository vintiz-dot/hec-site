/**
 * home.js — the homepage's live parts and motion (index.html, index-vn.html).
 *
 *  1. Classes and open seats: read live from the HEC app through public.website_classes()
 *     (app repo, supabase/migrations/20261207200000_website_classes.sql). It returns counts only,
 *     never names. SNAP is what it returned on 7 Dec 2026 and is shown when the call fails.
 *     To hide a class from the site, set classes.visibility_settings.website = false in the app.
 *  2. Fee estimator, from the same rows.
 *  3. Scroll reveals, count-ups, the sticky "How we teach" story, the camp clips, nav and dock.
 *
 * Content is readable without JavaScript; motion is skipped under prefers-reduced-motion.
 */
(function () {
  'use strict';
  var R = document.documentElement;
  R.classList.add('js');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var vi = function () { return R.lang.toLowerCase().indexOf('vi') === 0; };

  var API = 'https://aswgmbefikhsnhogtryv.supabase.co/rest/v1/rpc/website_classes';
  // Public by design (role "anon"), the same key as assets/signups.js.
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzd2dtYmVmaWtoc25ob2d0cnl2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc3MzQwNTYsImV4cCI6MjA5MzMxMDA1Nn0.ELWucKWBlB-SSW5XfewHiNeHWpIkzHe2W_gQYlJc2Gw';
  var SNAP = [
    { name: 'Stars', curriculum: 'Oxford phonics', age_range: '4-6', weekly_slots: [{ day: 2, start: '17:30', end: '19:00' }, { day: 4, start: '17:30', end: '19:00' }], session_rate_vnd: 210000, max_students: 12, enrolled: 10 },
    { name: 'Stars 2', curriculum: 'Oxford Phonics', age_range: '5-7', weekly_slots: [{ day: 3, start: '17:30', end: '19:00' }, { day: 5, start: '17:45', end: '19:15' }], session_rate_vnd: 210000, max_students: null, enrolled: 9 },
    { name: 'Mars', curriculum: 'Look 1', age_range: '5 - 6', weekly_slots: [{ day: 3, start: '19:30', end: '21:00' }, { day: 5, start: '19:30', end: '21:00' }], session_rate_vnd: 210000, max_students: 14, enrolled: 7 },
    { name: 'Venus', curriculum: 'Oxford Discover 2nd edition, Level 1', age_range: null, weekly_slots: [{ day: 1, start: '17:30', end: '19:00' }, { day: 4, start: '17:30', end: '19:00' }], session_rate_vnd: 210000, max_students: null, enrolled: 10 },
    { name: 'Jupiter', curriculum: 'Reach Higher, Level 3', age_range: null, weekly_slots: [{ day: 2, start: '19:30', end: '21:00' }, { day: 4, start: '19:30', end: '21:00' }], session_rate_vnd: 210000, max_students: 12, enrolled: 6 },
    { name: 'SKY 1', curriculum: 'Oxford Discover 2nd edition, Level 3', age_range: '9-12', weekly_slots: [{ day: 2, start: '17:30', end: '19:00' }, { day: 6, start: '16:15', end: '17:45' }], session_rate_vnd: 210000, max_students: 12, enrolled: 5 },
    { name: 'Sanrio Grade 6', curriculum: 'Oxford Discover 2nd edition, Level 2', age_range: '11-14', weekly_slots: [{ day: 1, start: '19:15', end: '21:00' }, { day: 4, start: '19:30', end: '21:00' }], session_rate_vnd: 210000, max_students: 12, enrolled: 6 },
    { name: 'Sun Class', curriculum: 'HEC IELTS Speaking & Listening, Year 1', age_range: null, weekly_slots: [{ day: 0, start: '19:00', end: '21:00' }], session_rate_vnd: 260000, max_students: 12, enrolled: 7 }
  ];
  // App class name -> course page (classes without a page link to the form)
  var PAGES = { 'mars': 'mars', 'venus': 'venus', 'neptune': 'neptune', 'jupiter': 'jupiter', 'sky 1': 'sky1', 'sanrio grade 6': 'sanrio', 'sanrio': 'sanrio', 'mercury': 'mercury', 'sun class': 'sun', 'sun': 'sun' };

  var T = {
    en: { days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], and: ' & ', ages: function (a) { return 'ages\u00a0' + a; }, min: ' min', onreq: 'Times on request',
      open: function (o, m) { return '<b>' + o + '</b> of ' + m + ' seats open'; }, enrolled: function (e) { return '<b>' + e + '</b> children enrolled'; },
      full: 'Full: join the waiting list', fast: 'Filling fast', lesson: 'per lesson', trial: 'Try a class', wait: 'Join the waiting list',
      per: function (n, k) { return n + ' lessons in a 4-week month (' + k + ' a week)'; },
      live: 'Live from the HEC class register.', snap: 'From the HEC class register on 7 Dec 2026.', group: 'Classes', vnd: function (n) { return n.toLocaleString('en') + '₫'; } },
    vi: { days: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], and: ' & ', ages: function (a) { return a + '\u00a0tuổi'; }, min: ' phút', onreq: 'Liên hệ để biết lịch',
      open: function (o, m) { return 'Còn <b>' + o + '</b>/' + m + ' chỗ'; }, enrolled: function (e) { return '<b>' + e + '</b> học sinh đang học'; },
      full: 'Đã đủ: đăng ký chờ', fast: 'Sắp đủ chỗ', lesson: 'mỗi buổi', trial: 'Học thử', wait: 'Đăng ký chờ',
      per: function (n, k) { return n + ' buổi trong 4 tuần (' + k + ' buổi/tuần)'; },
      live: 'Cập nhật trực tiếp từ sổ lớp của HEC.', snap: 'Theo sổ lớp của HEC ngày 7/12/2026.', group: 'Các lớp', vnd: function (n) { return n.toLocaleString('vi') + '₫'; } }
  };
  var t = function () { return T[vi() ? 'vi' : 'en']; };
  var esc = function (v) { return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var mins = function (s) { var p = String(s).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };

  function toClass(r) {
    var L = t(), sl = Array.isArray(r.weekly_slots) ? r.weekly_slots : [];
    var same = sl.length > 0 && sl.every(function (x) { return x.start === sl[0].start && x.end === sl[0].end; });
    var when = !sl.length ? L.onreq : same
      ? sl.map(function (x) { return L.days[x.day]; }).join(L.and) + ' ' + sl[0].start + '–' + sl[0].end
      : sl.map(function (x) { return L.days[x.day] + ' ' + x.start + '–' + x.end; }).join(' · ');
    var len = sl.length ? mins(sl[0].end) - mins(sl[0].start) : 0;
    if (same && len && len !== 90) when += ' · ' + len + L.min;
    var max = r.max_students ? +r.max_students : null, e = +r.enrolled || 0, open = max ? Math.max(0, max - e) : null;
    var page = PAGES[String(r.name).toLowerCase().trim()];
    return { n: String(r.name), page: page ? 'courses/' + page + (vi() ? '-vn' : '') + '.html' : null,
      b: [r.curriculum, r.age_range ? L.ages(String(r.age_range).replace(/\s/g, '').replace('-', '\u2060–\u2060')) : ''].filter(Boolean).join(' · '),
      w: when, e: e, max: max, open: open, p: +r.session_rate_vnd || 0, k: sl.length || 1 };
  }

  var rows = SNAP, C = SNAP.map(toClass);

  function renderTable() {
    var L = t(), el = $('ctable');
    if (!el) return;
    el.innerHTML = C.map(function (c) {
      var tag = c.max == null ? '' : c.open === 0 ? '<span class="tag full">' + L.full + '</span>' : c.open <= 2 ? '<span class="tag hot">' + L.fast + '</span>' : '';
      var seats = c.max
        ? '<div class="dots" aria-hidden="true" style="grid-template-columns:repeat(' + Math.min(c.max, 16) + ',10px)">' +
          Array.from({ length: c.max }, function (_, i) { return '<i class="' + (i < c.e ? 'f' : '') + '" style="transition-delay:' + (i * 40) + 'ms"></i>'; }).join('') +
          '</div><div class="s">' + L.open(c.open, c.max) + ' ' + tag + '</div>'
        : '<div class="s">' + L.enrolled(c.e) + '</div>';
      var name = c.page ? '<a href="' + c.page + '">' + esc(c.n) + '</a>' : esc(c.n);
      return '<div class="cr"><div><h3>' + name + '</h3><div class="b">' + esc(c.b) + '</div></div>' +
        '<div class="w">' + esc(c.w) + '</div><div class="se">' + seats + '</div>' +
        '<div class="act"><div class="pr">' + L.vnd(c.p) + ' <small>' + L.lesson + '</small></div>' +
        '<a class="btn out" href="#contact" data-program="' + esc(c.n) + '">' + (c.open === 0 ? L.wait : L.trial) + '</a></div></div>';
    }).join('');
    if (reduce) el.classList.add('on'); else seatsIO.observe(el);
  }
  var seatsIO = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('on'); seatsIO.unobserve(en.target); } });
  }, { threshold: 0.15 });

  function fillSelects() {
    var opts = C.map(function (c, i) { return '<option value="' + i + '">' + esc(c.n) + (c.b ? ': ' + esc(c.b) : '') + '</option>'; }).join('');
    var ecls = $('ecls'); if (ecls) { var keep = ecls.value; ecls.innerHTML = opts; if (keep && C[+keep]) ecls.value = keep; }
    var g = $('f-classes');
    if (g) { g.label = t().group; g.innerHTML = C.map(function (c) { return '<option value="' + esc(c.n) + '">' + esc(c.n) + '</option>'; }).join(''); }
  }

  // Fee estimator: lessons a month = slots a week x 4; the amount springs to its new value
  var shown = 0;
  function estimate() {
    var ecls = $('ecls'), sib = $('esib'), amt = $('eamt'), per = $('eper');
    if (!ecls || !C.length) return;
    var c = C[+ecls.value] || C[0], L = t(), n = c.k * 4, total = Math.round(n * c.p * (sib.checked ? 0.95 : 1));
    per.textContent = L.per(n, c.k);
    if (reduce || !shown) { amt.textContent = L.vnd(total); shown = total; return; }
    var from = shown, t0 = performance.now();
    var tick = function (now) {
      var p = Math.min(1, (now - t0) / 600), v = 1 - (1 + 9 * p) * Math.exp(-9 * p);
      amt.textContent = L.vnd(p >= 1 ? total : Math.round((from + (total - from) * v) / 1000) * 1000);
      if (p < 1) requestAnimationFrame(tick); else shown = total;
    };
    requestAnimationFrame(tick);
  }

  function paint() { C = rows.map(toClass); renderTable(); fillSelects(); estimate(); }

  function load() {
    var src = $('ctable-src');
    fetch(API, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (data) {
        if (!Array.isArray(data) || !data.length) throw new Error('empty');
        rows = data; paint();
        if (src) src.textContent = t().live;
      })
      .catch(function () { if (src) src.textContent = t().snap; });
  }

  // "Try a class" and "Reserve a free seat" pick that program in the form
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-program]');
    if (!a) return;
    var sel = $('f-program'), want = a.getAttribute('data-program');
    if (sel) Array.prototype.some.call(sel.options, function (o) { if (o.value === want) { sel.value = want; return true; } return false; });
  });

  // Count-ups for [data-n], with a critically damped spring curve
  function count(el) {
    if (reduce) return;
    var n = +el.dataset.n, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now(), d = 1100;
    var tick = function (now) {
      var p = Math.min(1, (now - t0) / d), v = 1 - (1 + 9 * p) * Math.exp(-9 * p);
      el.textContent = pre + Math.round(n * (p >= 1 ? 1 : v)).toLocaleString('en') + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function start() {
    paint(); load();
    var ecls = $('ecls'), sib = $('esib');
    if (ecls) ecls.addEventListener('change', estimate);
    if (sib) sib.addEventListener('change', estimate);

    // Reveal on scroll (content is already visible without JS; a 4 s fallback shows anything missed)
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('on');
        en.target.querySelectorAll('[data-n]').forEach(count);
        if (en.target.matches('[data-n]')) count(en.target);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
    setTimeout(function () { document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('on'); }); }, 4000);

    // Sticky lesson story: the pinned photo follows the step in the middle of the screen
    var pin = document.querySelectorAll('#pin img'), lab = $('lab'), steps = document.querySelectorAll('.st');
    var labels = Array.prototype.map.call(steps, function (s) { var h = s.querySelector('h3'); return h ? h.textContent : (lab ? lab.textContent : ''); });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var i = +en.target.dataset.i;
        steps.forEach(function (s) { s.classList.toggle('on', s === en.target); });
        pin.forEach(function (im, j) { im.classList.toggle('on', j === i); });
        if (lab && i > 0) lab.textContent = labels[i];
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { so.observe(s); });

    // Camp clips play only while on screen, and never under reduced motion
    if (!reduce) {
      var vo = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
        });
      }, { threshold: 0.6 });
      document.querySelectorAll('.hl video').forEach(function (v) { vo.observe(v); });
    }

    // Nav turns solid past the hero; the phone dock slides up once the hero's CTAs are gone
    var nav = $('topnav'), dock = $('dock'), hero = document.querySelector('.hero'), contact = $('contact');
    var pastHero = false, atForm = false;
    var sync = function () { if (dock) dock.classList.toggle('on', pastHero && !atForm); };
    new IntersectionObserver(function (es) {
      var e = es[0];
      nav.classList.toggle('solid', !e.isIntersecting || e.intersectionRatio < 0.85);
      pastHero = !e.isIntersecting; sync();
    }, { threshold: [0, 0.85] }).observe(hero);
    if (contact) new IntersectionObserver(function (es) { atForm = es[0].isIntersecting; sync(); }, { threshold: 0.2 }).observe(contact);

    // Close the phone menu after a tap
    var menu = document.querySelector('.menu');
    if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.removeAttribute('open'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
