/**
 * camp-register.js — the Summer Camp 2027 page: pre-registration form, sticky phone button, reveal on scroll.
 *
 * The form sends through HEC_SIGNUPS (assets/signups.js) to the app's sign-up list. Answers are kept in
 * sessionStorage while the parent types, so a reload or a trip back from Zalo loses nothing; they are cleared
 * once sent. If sending fails, the answers stay and the parent can copy them into Zalo instead.
 */
(function () {
  'use strict';
  var body = document.body;
  body.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MAX_CHILDREN = 4;
  var DRAFT_KEY = 'hec_camp27_draft';
  var ZALO = 'https://zalo.me/0975679889';

  function lang() { return document.documentElement.lang.toLowerCase().indexOf('vi') === 0 ? 'vi' : 'en'; }
  function t(key) {
    var e = (typeof HEC_TRANSLATIONS !== 'undefined') && HEC_TRANSLATIONS[key];
    return e ? (e[lang()] || e.en) : key;
  }
  function retranslate() { if (typeof HEC_I18N !== 'undefined') HEC_I18N.apply(lang()); }

  /* ── Reveal on scroll and counting stats ─────────────────── */
  var reveals = document.querySelectorAll('.c27-reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        en.target.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 60 + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }
  function countUp(el) {
    var to = +el.getAttribute('data-count');
    var suffix = el.getAttribute('data-suffix') || '';
    var start = performance.now(), dur = 1100;
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * eased).toLocaleString('en-US') + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ── Sticky phone bar: on after the hero, off while the form is on screen ── */
  var bar = document.getElementById('c27-bar');
  var hero = document.querySelector('.c27-hero');
  var reg = document.getElementById('register');
  var end = document.querySelector('.c27-end');
  if (bar && hero && reg && 'IntersectionObserver' in window) {
    var heroGone = false, formSeen = false, endSeen = false;
    var setBar = function () {
      var on = heroGone && !formSeen && !endSeen;
      bar.classList.toggle('is-on', on);
      bar.setAttribute('aria-hidden', on ? 'false' : 'true');
      bar.querySelector('a').tabIndex = on ? 0 : -1;
    };
    new IntersectionObserver(function (e) { heroGone = !e[0].isIntersecting; setBar(); }).observe(hero);
    new IntersectionObserver(function (e) { formSeen = e[0].isIntersecting; setBar(); }, { threshold: 0.05 }).observe(reg);
    if (end) new IntersectionObserver(function (e) { endSeen = e[0].isIntersecting; setBar(); }).observe(end);
  }

  /* ── The form ─────────────────────────────────────────────── */
  var form = document.getElementById('camp-form');
  if (!form) return;
  var list = document.getElementById('cf-children');
  var tpl = document.getElementById('cf-child-tpl');
  var addBtn = document.getElementById('cf-add');
  var alertBox = document.getElementById('cf-errors');
  var submit = document.getElementById('cf-submit');
  var done = document.getElementById('cf-done');
  var childSeq = 0;
  var tried = false;

  function addChild(values, animate) {
    if (list.children.length >= MAX_CHILDREN) return null;
    var n = ++childSeq;
    var node = tpl.content.firstElementChild.cloneNode(true);
    node.querySelectorAll('[data-k]').forEach(function (input) {
      var k = input.getAttribute('data-k');
      if (input.type === 'radio') {
        input.name = 'english-' + n;
        input.id = 'cf-' + k + '-' + n + '-' + input.value;
        if (values && values[k] === input.value) input.checked = true;
      } else {
        input.id = 'cf-' + k + '-' + n;
        if (values && values[k]) input.value = values[k];
        var err = node.querySelector('[data-err="' + k + '"]');
        if (err) { err.id = input.id + '-err'; input.setAttribute('aria-describedby', err.id); }
      }
    });
    node.querySelectorAll('label[data-for]').forEach(function (l) { l.htmlFor = 'cf-' + l.getAttribute('data-for') + '-' + n; });
    node.querySelector('.c27-remove').addEventListener('click', function () {
      node.remove();
      renumber();
      saveDraft();
      addBtn.focus();
    });
    if (animate && !reduce) node.classList.add('is-new');
    list.appendChild(node);
    renumber();
    retranslate();
    return node;
  }
  function renumber() {
    var kids = list.querySelectorAll('.c27-child');
    kids.forEach(function (k, i) {
      k.querySelector('.c27-child-n').textContent = kids.length > 1 ? String(i + 1) : '';
      k.querySelector('.c27-remove').hidden = kids.length === 1;
    });
    addBtn.hidden = kids.length >= MAX_CHILDREN;
  }
  addBtn.addEventListener('click', function () {
    var node = addChild(null, true);
    if (node) node.querySelector('[data-k="name"]').focus();
    saveDraft();
  });

  function readChildren() {
    return Array.prototype.map.call(list.querySelectorAll('.c27-child'), function (k) {
      var eng = k.querySelector('[data-k="english"]:checked');
      return {
        name: k.querySelector('[data-k="name"]').value.trim(),
        grade: k.querySelector('[data-k="grade"]').value,
        english: eng ? eng.value : ''
      };
    });
  }
  function read() {
    var contact = form.querySelector('input[name="contact_by"]:checked');
    return {
      parent_name: form.parent_name.value.trim(),
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      contact_by: contact ? contact.value : 'zalo',
      children: readChildren(),
      returning_family: form.returning_family.checked,
      message: form.message.value.trim()
    };
  }

  /* Draft kept for this tab only */
  function saveDraft() {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(read())); } catch (e) { /* storage blocked */ }
  }
  function loadDraft() {
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { d = null; }
    if (!d) { addChild(null, false); return; }
    form.parent_name.value = d.parent_name || '';
    form.phone.value = d.phone || '';
    form.email.value = d.email || '';
    var c = form.querySelector('input[name="contact_by"][value="' + (d.contact_by || 'zalo') + '"]');
    if (c) c.checked = true;
    form.returning_family.checked = !!d.returning_family;
    form.message.value = d.message || '';
    (d.children && d.children.length ? d.children : [null]).slice(0, MAX_CHILDREN).forEach(function (k) { addChild(k, false); });
  }
  loadDraft();
  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);

  /* Checks: shown on leaving a field once the parent has typed in it, and all at once on Send */
  function digits(s) { return (s.match(/\d/g) || []).length; }
  function problems() {
    var v = read(), out = [];
    if (!v.phone) out.push({ el: form.phone, key: 'sc.err.phone' });
    else if (digits(v.phone) < 8 || !/^[0-9+() .-]{7,24}$/.test(v.phone)) out.push({ el: form.phone, key: 'sc.err.phoneBad' });
    if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) out.push({ el: form.email, key: 'sc.err.email' });
    list.querySelectorAll('.c27-child').forEach(function (k) {
      var name = k.querySelector('[data-k="name"]');
      var grade = k.querySelector('[data-k="grade"]');
      if (!name.value.trim()) out.push({ el: name, key: 'sc.err.childName' });
      if (!grade.value) out.push({ el: grade, key: 'sc.err.grade' });
    });
    return out;
  }
  function errEl(input) { var id = input.id + '-err'; return document.getElementById(id); }
  function markField(input, key) {
    var e = errEl(input);
    input.setAttribute('aria-invalid', key ? 'true' : 'false');
    if (!key) input.removeAttribute('aria-invalid');
    if (e) { e.hidden = !key; e.textContent = key ? t(key) : ''; }
  }
  function refreshMarks(onlyEl) {
    var probs = problems();
    var fields = [form.phone, form.email].concat(Array.prototype.slice.call(list.querySelectorAll('[data-k="name"], [data-k="grade"]')));
    fields.forEach(function (f) {
      if (onlyEl && f !== onlyEl && !tried) return;
      var p = probs.filter(function (x) { return x.el === f; })[0];
      markField(f, p ? p.key : null);
    });
    return probs;
  }
  form.addEventListener('focusout', function (e) {
    var el = e.target;
    if (!(el instanceof HTMLElement) || !el.matches('input, select')) return;
    if (el.value || tried) refreshMarks(el);
  });
  form.addEventListener('input', function (e) {
    if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') refreshMarks(e.target);
  });

  function showAlert(html) {
    alertBox.innerHTML = html;
    alertBox.hidden = false;
    alertBox.focus({ preventScroll: true });
    alertBox.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function summary(v) {
    var lines = ['HEC Summer Camp 2027'];
    if (v.parent_name) lines.push((lang() === 'vi' ? 'Phụ huynh: ' : 'Parent: ') + v.parent_name);
    lines.push((lang() === 'vi' ? 'SĐT: ' : 'Phone: ') + v.phone);
    if (v.email) lines.push('Email: ' + v.email);
    v.children.forEach(function (c) {
      var g = c.grade === 'K' ? t('sc.g.k') : c.grade === '9+' ? t('sc.g.9') : c.grade ? t('sc.g.' + c.grade) : '';
      lines.push('- ' + c.name + (g ? ', ' + g : ''));
    });
    if (v.returning_family) lines.push(t('sc.l.returning'));
    if (v.message) lines.push(v.message);
    return lines.join('\n');
  }

  var sending = false;
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (sending) return;
    tried = true;
    var probs = refreshMarks();
    if (probs.length) {
      var seen = {};
      var items = probs.filter(function (p) { if (seen[p.key]) return false; seen[p.key] = 1; return true; })
        .map(function (p) { return '<li>' + esc(t(p.key)) + '</li>'; }).join('');
      showAlert(esc(t('sc.err.title')) + '<ul>' + items + '</ul>');
      return;
    }
    alertBox.hidden = true;
    if (form.website.value) { finish(read()); return; } // a bot: pretend, keep nothing

    var v = read();
    sending = true;
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.innerHTML = '<span class="c27-spin" aria-hidden="true"></span><span>' + esc(t('sc.sending')) + '</span>';
    try {
      await window.HEC_SIGNUPS.send({
        kind: 'camp', camp_year: 2027,
        parent_name: v.parent_name, phone: v.phone, email: v.email, contact_by: v.contact_by,
        children: v.children.map(function (c) { var o = { name: c.name, grade: c.grade }; if (c.english) o.english = c.english; return o; }),
        returning_family: v.returning_family, message: v.message, lang: lang()
      });
      finish(v);
    } catch (err) {
      var text = err && err.busy ? t('sc.err.busy') : t('sc.err.failed');
      showAlert(esc(text) + (err && err.busy ? '' :
        '<br><button type="button" class="c27-btn c27-btn-quiet" id="cf-to-zalo"><i class="bi bi-chat-dots-fill" aria-hidden="true"></i> ' + esc(t('sc.err.zalo')) + '</button>'));
      var z = document.getElementById('cf-to-zalo');
      if (z) z.addEventListener('click', function () {
        var text2 = summary(v);
        var open = function () { window.open(ZALO, '_blank', 'noopener'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text2).then(function () { z.insertAdjacentHTML('afterend', '<p class="mt-2 mb-0">' + esc(t('sc.err.copied')) + '</p>'); open(); }, open);
        } else { open(); }
      });
    } finally {
      sending = false;
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.innerHTML = '<span data-i18n="sc.submit">' + esc(t('sc.submit')) + '</span>';
    }
  });

  function finish(v) {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
    var names = v.children.map(function (c) { return c.name; }).filter(Boolean);
    document.getElementById('cf-done-names').textContent = names.length
      ? (lang() === 'vi' ? 'Đã ghi tên ' + names.join(', ') + ' vào danh sách 2027.' : names.join(' and ') + (names.length > 1 ? ' are' : ' is') + ' on the 2027 list.')
      : '';
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }

  document.getElementById('cf-again').addEventListener('click', function () {
    form.reset();
    list.replaceChildren();
    tried = false;
    addChild(null, false);
    done.hidden = true;
    form.hidden = false;
    form.parent_name.focus();
  });
})();
