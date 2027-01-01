/**
 * signups.js — sends a form from this site to the HEC app's sign-up list.
 *
 * The site is static (GitHub Pages), so it writes straight to the app's database through the app's own address
 * (user.hanoienglish.com/sb, HEC's server since 1 Jan 2027) with the PUBLIC (anon) key. That key can do one thing with this table: add a new row. It cannot read any
 * row back, change one or see staff fields (the rules are in the app repo,
 * supabase/migrations/20261207180000_website_signups.sql). Staff read sign-ups in the app under
 * Admin > People > Website sign-ups.
 *
 *   HEC_SIGNUPS.send({ kind: 'camp' | 'enquiry', phone, ... })  -> Promise, rejects with err.busy for the rate limit
 *
 * It also remembers, for 30 days, what first brought the parent here, and sends it as "source" (Admin shows it as
 * "Came from"). Ad and share links carry ?src=<channel>-<version>, e.g. ?src=fb-a, ?src=gg-search, ?src=ref-lan.
 * Without a tag: fbclid -> "facebook", gclid -> "google-ads", else the site they came from ("web:google.com").
 * A tagged visit replaces an older untagged one, so a paid click is never hidden behind an earlier Google visit.
 */
window.HEC_SIGNUPS = (function () {
  var SRC_KEY = 'hec_src', SRC_DAYS = 30;

  function readSource() {
    try {
      var v = JSON.parse(localStorage.getItem(SRC_KEY) || 'null');
      if (v && v.s && Date.now() - v.t < SRC_DAYS * 864e5) return v;
    } catch (e) { /* storage off or bad value */ }
    return null;
  }

  // Runs once per page view, as soon as this file loads.
  (function noteSource() {
    var q, tagged = null, untagged = null;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var tag = q.get('src') || q.get('utm_source');
    if (tag) tagged = (tag + (q.get('utm_content') ? '-' + q.get('utm_content') : '')).toLowerCase();
    else if (q.get('fbclid')) tagged = 'facebook';
    else if (q.get('gclid') || q.get('gbraid') || q.get('wbraid')) tagged = 'google-ads';
    else if (document.referrer) {
      try {
        var host = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (host && host !== location.hostname.replace(/^www\./, '')) untagged = 'web:' + host;
      } catch (e) { /* not a URL */ }
    }
    var next = tagged || untagged;
    if (!next) return;
    var old = readSource();
    if (old && !(tagged && !old.tagged)) return; // keep the first visit, unless a tagged one follows an untagged one
    try { localStorage.setItem(SRC_KEY, JSON.stringify({ s: next.replace(/[^a-z0-9.:_-]/g, '').slice(0, 80), t: Date.now(), tagged: !!tagged })); } catch (e) { /* storage off */ }
  })();

  var ENDPOINT = 'https://user.hanoienglish.com/sb/rest/v1/website_signups';
  // Public by design (role "anon"), the same key the app ships to every browser.
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzd2dtYmVmaWtoc25ob2d0cnl2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc3MzQwNTYsImV4cCI6MjA5MzMxMDA1Nn0.ELWucKWBlB-SSW5XfewHiNeHWpIkzHe2W_gQYlJc2Gw';

  function lang() {
    return document.documentElement.lang.toLowerCase().indexOf('vi') === 0 ? 'vi' : 'en';
  }

  function clean(v, max) {
    if (v === undefined || v === null) return null;
    var t = String(v).trim();
    return t ? t.slice(0, max) : null;
  }

  function send(row) {
    var body = {
      kind: row.kind,
      camp_year: row.camp_year || null,
      parent_name: clean(row.parent_name, 120),
      phone: clean(row.phone, 24),
      email: clean(row.email, 200),
      zalo: clean(row.zalo, 60),
      contact_by: row.contact_by || null,
      children: Array.isArray(row.children) ? row.children.slice(0, 4) : [],
      program: clean(row.program, 120),
      returning_family: !!row.returning_family,
      message: clean(row.message, 1500),
      lang: row.lang || lang(),
      page: location.pathname.slice(0, 200)
    };
    var src = readSource();
    if (src) body.source = src.s;
    return post(body).catch(function (err) {
      // Until the app has the "source" column, send the form without it rather than lose the parent.
      if (body.source !== undefined && /source/.test(err.message || '')) { delete body.source; return post(body); }
      throw err;
    });
  }

  async function post(body) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    var res;
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          apikey: KEY,
          Authorization: 'Bearer ' + KEY,
          'Content-Type': 'application/json',
          // The sender may add a row but not read it back, so ask for nothing back.
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (!res.ok) {
      var msg = '';
      try { msg = (await res.json()).message || ''; } catch (e) { /* not JSON */ }
      var err = new Error(msg || 'HTTP ' + res.status);
      err.busy = /Too many sign-ups/.test(msg);
      throw err;
    }
  }

  return { send: send };
})();
