/**
 * language.js — i18n Engine for HEC
 *
 * Responsibilities:
 *  1. Decide the page language: pages published once per language
 *     (index-vn.html, courses/*.html and courses/*-vn.html) always show their
 *     own language; the other pages show the visitor's saved choice, falling
 *     back to navigator.language
 *  2. Apply translations to any element with a [data-i18n] attribute
 *  3. Handle placeholder translations for form inputs via [data-i18n-placeholder]
 *     and meta tags via [data-i18n-content]
 *  4. Point links at the same-language version of bilingual pages
 *  5. Provide toggleLanguage() for the navbar switcher: it opens the other
 *     language's URL where there is one, otherwise translates in place
 *
 * Nothing here redirects on page load. Every URL serves its own content, so
 * search engines index the Vietnamese pages as they are. index-vn.html is
 * generated from index.html by tools/build-vi.mjs.
 *
 * No page loads the words up front (2 Jan 2027). The HTML already holds its own
 * language, so the Vietnamese file (assets/translations.vi.js, made from
 * translations.js by tools/build-vi.mjs) is fetched only when a page written in
 * English has to be shown in Vietnamese. Going back to English puts back the
 * words the HTML came with. If the file does not arrive, the page stays as it was.
 * summer-camp.html also loads its own words (translations-camp27.js), which its
 * form reads, before this script.
 */

const HEC_I18N = (function () {

  // Site root, taken from this script's own URL (…/assets/language.js), so
  // paths resolve the same on hanoienglish.com and on a local server
  const ROOT = new URL('..', document.currentScript.src);

  /* ── Bilingual pages ─────────────────────────────────────── */
  // The homepage and the course pages exist once per language:
  // index.html / index-vn.html, courses/mars.html / courses/mars-vn.html.
  // Every other page is a single file translated in place.

  // Site-relative path of a URL ('index.html' for the root), null if off-site
  function sitePath(url) {
    const u = new URL(url, location.href);
    if (u.origin !== ROOT.origin || !u.pathname.startsWith(ROOT.pathname)) return null;
    return u.pathname.slice(ROOT.pathname.length) || 'index.html';
  }

  // Path of the `lang` version of a bilingual page, null for single-file pages
  function counterpart(path, lang) {
    const suffix = lang === 'vi' ? '-vn' : '';
    if (path === 'index.html' || path === 'index-vn.html') return 'index' + suffix + '.html';
    const m = path.match(/^courses\/([\w-]+?)(?:-vn)?\.html$/);
    return m ? 'courses/' + m[1] + suffix + '.html' : null;
  }

  function pathLang(path) {
    return path.endsWith('-vn.html') ? 'vi' : 'en';
  }

  // File name to link to. The English homepage is linked as the site root
  // ('' after the directory), never as index.html: both addresses show the
  // same page, and search engines should only ever be sent to one of them.
  function fileName(path) {
    const name = path.slice(path.lastIndexOf('/') + 1);
    return name === 'index.html' ? '' : name;
  }

  /* ── Determine language ──────────────────────────────────── */
  function storedLang() {
    try {
      const lang = localStorage.getItem('hec_lang');
      return lang === 'vi' || lang === 'en' ? lang : null;
    } catch (e) { return null; }
  }

  function remember(lang) {
    try {
      localStorage.setItem('hec_lang', lang);
      // Also set the old key for backward compat with course pages
      localStorage.setItem('language', lang === 'vi' ? 'vn' : 'en');
    } catch (e) { /* storage blocked: the choice is just not remembered */ }
  }

  function browserLang() {
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return nav.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  }

  // The language this URL is published in, or null if it follows the visitor.
  // index.html is the exception among bilingual pages: it is the site root,
  // where most visitors land, so Vietnamese visitors still see it in
  // Vietnamese. Crawlers have no saved choice and an English browser, so they
  // read English there and Vietnamese on index-vn.html.
  function pageLang() {
    const path = sitePath(location.href);
    if (!path || path === 'index.html' || !counterpart(path, 'en')) return null;
    return pathLang(path);
  }

  // The language on screen, as declared by <html lang>
  function currentLang() {
    return document.documentElement.lang.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  }

  /* ── Same-language links ─────────────────────────────────── */
  // Rewrites links to bilingual pages so they open the `lang` version: the
  // shared navbar on index-vn.html points to index-vn.html#programs, and
  // courses/mars-vn.html links home to ../index-vn.html.
  function localizeLinks(lang) {
    const here = sitePath(location.href);
    document.querySelectorAll('a[href]').forEach(a => {
      // The language switch already points at the other language's page
      if (a.classList.contains('lang-toggle')) return;
      const href = a.getAttribute('href');
      const path = sitePath(href);
      if (!path || path === here || pathLang(path) === lang) return;
      const target = counterpart(path, lang);
      if (!target) return;
      // Swap the file name only, keeping the link's directory, query and hash
      const [, dir = '', , rest] = href.match(/^([^?#]*\/)?([^/?#]*)(.*)$/);
      a.setAttribute('href', (dir || './') + fileName(target) + rest);
    });
  }

  /* ── Words ───────────────────────────────────────────────── */
  // The language the HTML was written in, and each translated element's words in it
  const SOURCE = document.documentElement.lang.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  const HOOKS = '[data-i18n], [data-i18n-placeholder], [data-i18n-content]';
  const original = new WeakMap();
  let wanted = SOURCE;
  let words = null;      // { key: Vietnamese } once the file is here
  let loading = null;

  function loadWords() {
    if (!loading) {
      loading = new Promise((done, fail) => {
        const s = document.createElement('script');
        s.src = new URL('assets/translations.vi.js', ROOT).href;
        s.onload = () => { words = window.HEC_VI || {}; done(); };
        s.onerror = () => { loading = null; s.remove(); fail(new Error('translations.vi.js did not load')); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  function wordFor(key, lang) {
    const own = typeof HEC_TRANSLATIONS !== 'undefined' && HEC_TRANSLATIONS[key];
    if (own && own[lang]) return own[lang];
    return lang === 'vi' && words ? words[key] : undefined;
  }

  // Keep the page's first words before anything replaces them
  function keep(el) {
    if (!original.has(el)) {
      original.set(el, { html: el.innerHTML, placeholder: el.getAttribute('placeholder'), content: el.getAttribute('content') });
    }
    return original.get(el);
  }

  function setWords(lang) {
    document.querySelectorAll(HOOKS).forEach(el => {
      const text = wordFor(el.getAttribute('data-i18n'), lang);
      const placeholder = wordFor(el.getAttribute('data-i18n-placeholder'), lang);
      const content = wordFor(el.getAttribute('data-i18n-content'), lang);
      const first = original.get(el);
      if (lang === SOURCE && first && !text && !placeholder && !content) {
        // Back to the page's own language. Elements never changed already say it.
        if (el.hasAttribute('data-i18n')) el.innerHTML = first.html;
        if (first.placeholder !== null) el.setAttribute('placeholder', first.placeholder);
        if (first.content !== null) el.setAttribute('content', first.content);
        return;
      }
      if (!text && !placeholder && !content) return;
      keep(el);
      if (text) {
        // Support newlines via \n → <br> only for specific elements
        if (el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'P') {
          el.innerHTML = text.replace(/\n/g, '<br>');
        } else {
          el.textContent = text;
        }
      }
      if (placeholder) el.placeholder = placeholder;
      if (content) el.setAttribute('content', content);
    });
  }

  /* ── Apply a language ────────────────────────────────────── */
  function applyTranslations(lang) {
    wanted = lang || currentLang();
    show(wanted);
    if (wanted === SOURCE || words || !document.querySelector(HOOKS)) return;
    loadWords().then(
      () => { if (wanted !== SOURCE) setWords(wanted); },
      () => { if (wanted !== SOURCE) { wanted = SOURCE; show(SOURCE); } }
    );
  }

  function show(lang) {
    localizeLinks(lang);
    setWords(lang);

    // Update <html lang> for SEO / screen readers
    document.documentElement.lang = lang === 'vi' ? 'vi' : 'en';

    // Update the toggle button to show the OTHER language
    const toggleBtns = document.querySelectorAll('.lang-toggle');
    toggleBtns.forEach(btn => {
      if (lang === 'en') {
        btn.innerHTML = '<span class="fi fi-vn"></span> VN';
      } else {
        btn.innerHTML = '<span class="fi fi-us"></span> EN';
      }
    });
  }

  /* ── Toggle ──────────────────────────────────────────────── */
  function toggleLanguage() {
    const next = currentLang() === 'en' ? 'vi' : 'en';
    remember(next);

    // On a bilingual page, open the other language's URL at the same section
    const path = sitePath(location.href);
    const target = path && pathLang(path) !== next && counterpart(path, next);
    if (target) {
      const dir = target.slice(0, target.lastIndexOf('/') + 1);
      window.location.href = new URL(dir + fileName(target), ROOT).href + window.location.hash;
    } else {
      applyTranslations(next);
    }
  }

  /* ── Init ─────────────────────────────────────────────────── */
  const firstLang = () => pageLang() || storedLang() || browserLang();

  // Ask for the words while the rest of the page is still being read
  if (firstLang() !== SOURCE && document.querySelector(HOOKS)) loadWords().catch(() => {});

  function init() {
    const lang = firstLang();
    remember(lang);
    applyTranslations(lang);
  }

  /* ── Public API ──────────────────────────────────────────── */
  return {
    init: init,
    toggle: toggleLanguage,
    getLang: currentLang,
    apply: applyTranslations
  };

})();

// Auto-init when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', HEC_I18N.init);
} else {
  HEC_I18N.init();
}
