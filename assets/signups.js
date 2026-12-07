/**
 * signups.js — sends a form from this site to the HEC app's sign-up list.
 *
 * The site is static (GitHub Pages), so it writes straight to the app's database through Supabase's REST API with
 * the project's PUBLIC (anon) key. That key can do one thing with this table: add a new row. It cannot read any
 * row back, change one or see staff fields (the rules are in the app repo,
 * supabase/migrations/20261207180000_website_signups.sql). Staff read sign-ups in the app under
 * Admin > People > Website sign-ups.
 *
 *   HEC_SIGNUPS.send({ kind: 'camp' | 'enquiry', phone, ... })  -> Promise, rejects with err.busy for the rate limit
 */
window.HEC_SIGNUPS = (function () {
  var ENDPOINT = 'https://aswgmbefikhsnhogtryv.supabase.co/rest/v1/website_signups';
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

  async function send(row) {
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
