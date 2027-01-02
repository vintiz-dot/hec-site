/**
 * build-pages.mjs — writes the site's information pages (FAQ, fees, about…)
 *
 * Each page is written once per language in pages-src/, as the page's own
 * content with a small header of facts about it:
 *
 *     pages-src/faq.en.part   →  faq.html
 *     pages-src/faq.vi.part   →  faq-vn.html
 *
 *     <!--page {
 *       "out": "faq.html",                    output file, from the site root
 *       "title": "…", "description": "…",     <title> and meta description
 *       "h1": "…", "kicker": "…", "dek": "…", heading, label above it, line under it
 *       "crumb": "FAQ",                       last step of the breadcrumb
 *       "parent": ["About HEC", "about.html"],optional middle step
 *       "faq": true,                          build FAQPage JSON-LD from the .qa blocks
 *       "schema": [ {…} ]                     any other JSON-LD nodes for the page
 *     } -->
 *     <h2>…</h2> … the page's HTML …
 *
 * The script wraps that content in the site's shared layout (the blog's look:
 * assets/blog.css), with the menu, breadcrumb, footer, language switch,
 * hreflang pair, canonical, Open Graph tags and the organisation's JSON-LD, so
 * every page has its words, links and structured data in the HTML the server
 * sends. Links in a .part file are written from the site root
 * ("courses/mars.html"); the script adjusts them for pages in folders.
 *
 * A question block is <div class="qa" id="…"><h3>Question?</h3> answer HTML</div>.
 * With "faq": true the FAQPage JSON-LD is made from those blocks, so the visible
 * answer and the structured data cannot disagree.
 *
 * Menu and footer links are listed below (NAV, FOOTER) and only appear when
 * their page exists; a link in a page's text to a page that does not exist yet
 * keeps its words and loses the link. So a link is never broken while pages
 * are added one by one, and it appears by itself once the page is built.
 *
 *     node tools/build-pages.mjs           write the pages
 *     node tools/build-pages.mjs --check   exit 1 if any page is out of date
 *
 * Edit the .part files, never the generated .html files. Run build-sitemap.mjs after.
 */

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { relink, block } from './build-partials.mjs';

const SITE = 'https://hanoienglish.com/';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = 'pages-src';

const read = path => readFileSync(resolve(ROOT, path), 'utf8').replace(/^\uFEFF/, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = html => html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

// Menu and footer, per language. [label, path from the root]
const NAV = {
  en: [['Home', './'], ['Classes', 'programs.html'], ['Fees', 'fees.html'], ['FAQ', 'faq.html'], ['About', 'about.html'], ['Blog', 'blog/'], ['Contact', './#contact']],
  vi: [['Trang chủ', 'index-vn.html'], ['Lớp học', 'programs-vn.html'], ['Học phí', 'fees-vn.html'], ['Hỏi đáp', 'faq-vn.html'], ['Về HEC', 'about-vn.html'], ['Blog', 'blog/'], ['Liên hệ', 'index-vn.html#contact']],
};
const FOOTER = {
  en: [['About HEC', 'about.html'], ['Teachers', 'teachers.html'], ['Classes', 'programs.html'], ['Fees', 'fees.html'], ['How to join', 'how-to-join.html'],
       ['FAQ', 'faq.html'], ['Reviews', 'reviews.html'], ['Choosing a centre', 'compare.html'], ['Summer Camp 2027', 'summer-camp.html'], ['STEAM & Robotics', 'robotics.html'], ['Blog', 'blog/']],
  vi: [['Về HEC', 'about-vn.html'], ['Giáo viên', 'teachers-vn.html'], ['Lớp học', 'programs-vn.html'], ['Học phí', 'fees-vn.html'], ['Cách đăng ký', 'how-to-join-vn.html'],
       ['Hỏi đáp', 'faq-vn.html'], ['Đánh giá', 'reviews-vn.html'], ['Chọn trung tâm', 'compare-vn.html'], ['Trại hè 2027', 'summer-camp.html'], ['STEAM & Robotics', 'robotics.html'], ['Blog', 'blog/']],
};
const WORDS = {
  en: { home: 'Home', skip: 'Skip to main content', menu: 'Open menu', main: 'Main navigation', crumbs: 'Breadcrumb', trial: 'Free trial class',
        pages: 'Pages', connect: 'Connect', address: 'Address', addr: 'No. 25, Alley 242 Láng Street, Đống Đa Ward, Hanoi', tagline: 'Small classes. Big confidence.',
        updated: 'Updated', ctaTitle: 'Start with a free trial class', ctaBody: 'The placement check and the trial class are both free, and you decide afterwards. A teacher replies on Zalo within 2 hours.',
        ctaForm: 'Book a free trial class', ctaZalo: 'Ask us on Zalo', locale: 'en_US', other: 'vi', otherLabel: 'VI' },
  vi: { home: 'Trang chủ', skip: 'Chuyển đến nội dung chính', menu: 'Mở menu', main: 'Điều hướng chính', crumbs: 'Đường dẫn', trial: 'Học thử miễn phí',
        pages: 'Các trang', connect: 'Kết nối', address: 'Địa chỉ', addr: 'Số 25, ngõ 242 Láng, phường Đống Đa, Hà Nội', tagline: 'Lớp nhỏ — Tự tin lớn.',
        updated: 'Cập nhật', ctaTitle: 'Bắt đầu bằng một buổi học thử miễn phí', ctaBody: 'Kiểm tra xếp lớp và buổi học thử đều miễn phí, học xong ba mẹ mới quyết định. Giáo viên trả lời Zalo trong vòng 2 giờ.',
        ctaForm: 'Đăng ký học thử miễn phí', ctaZalo: 'Nhắn Zalo cho HEC', locale: 'vi_VN', other: 'en', otherLabel: 'EN' },
};

export function parsePart(source, file) {
  const m = source.match(/^\s*<!--page\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${file}: must start with <!--page { … } -->`);
  let meta;
  try { meta = JSON.parse(m[1]); } catch (e) { throw new Error(`${file}: the page header is not valid JSON (${e.message})`); }
  for (const key of ['out', 'title', 'description', 'h1', 'crumb']) {
    if (!meta[key]) throw new Error(`${file}: the page header needs "${key}"`);
  }
  return { meta, body: source.slice(m[0].length).trim() };
}

// Question blocks: <div class="qa" …><h3>Q</h3> answer</div>
export function questions(body) {
  const out = [];
  const re = /<div class="qa"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)<\/div>\s*(?=<div class="qa"|<h2|<\/section|<div class="box|$)/g;
  let m;
  while ((m = re.exec(body))) out.push({ q: text(m[1]), a: text(m[2].replace(/<!--[\s\S]*?-->/g, '')) });
  return out;
}

const organisation = lang => ({
  '@type': ['EducationalOrganization', 'LocalBusiness'],
  '@id': SITE + '#organization',
  name: 'Happy English Club (HEC)',
  alternateName: ['HEC', 'Hanoi Happy English', 'Trung tâm Ngoại ngữ Hanoi Happy English', 'Hanoi Happy English Center'],
  url: SITE,
  foundingDate: '2023',
  founder: { '@id': SITE + '#victor-moronu' },
  logo: SITE + 'assets/img/logo.png',
  image: SITE + 'assets/og-image.jpg',
  telephone: '+84975679889',
  priceRange: lang === 'vi' ? '210.000₫–260.000₫ / buổi' : '210,000–260,000 VND per lesson',
  address: { '@type': 'PostalAddress', streetAddress: 'Số 25, ngõ 242 Láng', addressLocality: 'Phường Đống Đa', addressRegion: 'Hà Nội', addressCountry: 'VN' },
  sameAs: ['https://www.facebook.com/happyenglishclubhanoi', 'https://www.youtube.com/@victormoronu', 'https://kiddihub.com/hanoihappyenglish'],
});

// The shared <head> lines, as build-partials.mjs writes them. render() relinks the whole page, so link from the root here.
const partialBlock = name => block(name, read(`assets/partials/${name}.html`), 'index.html');

const exists = (path, planned) => {
  const file = path.replace(/#.*$/, '');
  const f = file === './' || file === '' ? 'index.html' : file.endsWith('/') ? file + 'index.html' : file;
  return planned.has(f) || existsSync(resolve(ROOT, f));
};

export function render({ meta, body: source }, lang, twin, planned) {
  let body = source;
  const w = WORDS[lang];
  const url = SITE + meta.out;
  const twinUrl = SITE + twin;
  const vi = lang === 'vi' ? url : twinUrl;
  const en = lang === 'en' ? url : twinUrl;
  const homeHref = lang === 'vi' ? 'index-vn.html' : './';
  const crumbs = [[w.home, homeHref], ...(meta.parent ? [meta.parent] : []), [meta.crumb, null]];

  const graph = [organisation(lang), {
    '@type': 'WebPage', '@id': url + '#webpage', url, name: meta.title, description: meta.description,
    inLanguage: lang, about: { '@id': SITE + '#organization' },
    ...(meta.updated ? { dateModified: meta.updated } : {}),
  }, {
    '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, href], i) => ({
      '@type': 'ListItem', position: i + 1, name, ...(href ? { item: new URL(href === './' ? '' : href, SITE).href } : {}),
    })),
  }];
  if (meta.faq) {
    const qs = questions(body);
    if (!qs.length) throw new Error(`${meta.out}: "faq" is set but no <div class="qa"><h3> blocks were found`);
    graph.push({ '@type': 'FAQPage', '@id': url + '#faq', inLanguage: lang, mainEntity: qs.map(({ q, a }) => ({
      '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  for (const node of meta.schema || []) graph.push(node);
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/<\//g, '<\\/');

  const navItems = NAV[lang].filter(([, href]) => exists(href, planned)).map(([label, href]) =>
    `        <li class="nav-item"><a class="nav-link${href === meta.out ? ' active" aria-current="page' : ''}" href="${href}">${esc(label)}</a></li>`).join('\n');
  const footItems = FOOTER[lang].filter(([, href]) => exists(href, planned)).map(([label, href]) =>
    `          <li class="mb-1"><a href="${href}">${esc(label)}</a></li>`).join('\n');
  const crumbHtml = crumbs.map(([name, href]) => href ? `<a href="${href}">${esc(name)}</a>` : `<span>${esc(name)}</span>`).join('<span aria-hidden="true">›</span>');
  const contact = lang === 'vi' ? 'index-vn.html#contact' : './#contact';
  // A link to a page that is not built yet keeps its words and loses the link
  body = body.replace(/<a\s+href="([^"#:]+)(#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g, (all, href, hash, inner) =>
    href.startsWith('/') || exists(href, planned) ? all : inner);

  const page = `<!doctype html>
<!-- GENERATED FILE, do not edit: written by tools/build-pages.mjs from ${SRC}/${meta.source}. Edit that file, then run node tools/build-pages.mjs -->
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="vi" href="${vi}">
  <link rel="alternate" hreflang="en" href="${en}">
  <link rel="alternate" hreflang="x-default" href="${vi}">
  <link rel="alternate" type="text/markdown" href="${url.replace(/\.html$/, '.md')}">
  <link rel="describedby" href="${SITE}llms.txt">
  <meta property="og:type" content="${meta.ogType || 'website'}">
  <meta property="og:locale" content="${w.locale}">
  <meta property="og:site_name" content="Happy English Club (HEC)">
  <meta property="og:title" content="${esc(meta.ogTitle || meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}${meta.image || 'assets/og-image.jpg'}">
  <meta name="twitter:card" content="summary_large_image">
${partialBlock("fonts")}
${partialBlock("head")}
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" integrity="sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH" crossorigin="anonymous" referrerpolicy="no-referrer" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" integrity="sha384-tViUnnbYAV00FLIhhi3v/dWt3Jxw4gZQcNoSCxCIFNJVCx7/D55/wXsrNIRANwdD" crossorigin="anonymous" referrerpolicy="no-referrer" rel="stylesheet">
  <link href="assets/styles.css" rel="stylesheet">
  <link href="assets/blog.css" rel="stylesheet">
  <link href="assets/theme.css" rel="stylesheet">
  <link rel="icon" type="image/png" href="assets/img/logo.png">
  <script type="application/ld+json">
${jsonld}
  </script>
</head>
<body class="blog-page info-page">

<a href="#content" class="skip-link">${w.skip}</a>

<nav class="navbar navbar-expand-lg sticky-top blog-nav" aria-label="${w.main}">
  <div class="container">
    <a class="navbar-brand d-flex align-items-center gap-2" href="${homeHref}">
      <img src="assets/img/logo.png" alt="Happy English Club logo" width="50" height="50" style="height:50px;width:auto;object-fit:contain">
      <span class="fw-bold d-none d-sm-inline">Happy English Club</span>
    </a>
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#siteNav" aria-controls="siteNav" aria-expanded="false" aria-label="${w.menu}">
      <span class="navbar-toggler-icon"></span>
    </button>
    <div id="siteNav" class="collapse navbar-collapse">
      <ul class="navbar-nav mx-auto">
${navItems}
      </ul>
      <div class="d-flex gap-2 align-items-center">
        <a class="btn btn-primary" href="${contact}">${w.trial}</a>
        <a class="blog-lang" href="${twin}" hreflang="${w.other}" lang="${w.other}">${w.otherLabel}</a>
      </div>
    </div>
  </div>
</nav>

<main id="content">
<article class="blog-article">

  <nav class="blog-crumbs" aria-label="${w.crumbs}">
    ${crumbHtml}
  </nav>

${meta.kicker ? `  <span class="blog-kicker">${esc(meta.kicker)}</span>\n` : ''}  <h1>${esc(meta.h1)}</h1>
${meta.dek ? `  <p class="blog-dek">${esc(meta.dek)}</p>\n` : ''}${meta.updated ? `  <div class="blog-meta"><span>${w.updated} <time datetime="${meta.updated}">${meta.updatedLabel || meta.updated}</time></span></div>\n` : ''}
${body}

${meta.noCta ? '' : `  <div class="box box-tldr">
    <div class="box-title">${esc(w.ctaTitle)}</div>
    <p>${esc(w.ctaBody)}</p>
    <p class="mb-0"><a class="btn btn-primary me-2" href="${contact}">${esc(w.ctaForm)}</a> <a class="btn btn-outline-primary" href="https://zalo.me/0975679889" target="_blank" rel="noopener">${esc(w.ctaZalo)} · 0975 679 889</a></p>
  </div>
`}
</article>
</main>

<footer class="footer blog-footer">
  <div class="container">
    <div class="row g-4">
      <div class="col-lg-4 footer-brand">
        <div class="d-flex align-items-center gap-2 mb-3">
          <img src="assets/img/logo.png" alt="Happy English Club logo" width="50" height="50" style="height:50px;width:auto;object-fit:contain">
          <span class="text-white fw-bold">Happy English Club</span>
        </div>
        <p class="small mb-0">${esc(w.tagline)}</p>
      </div>
      <div class="col-6 col-lg-3">
        <h6>${w.pages}</h6>
        <ul class="list-unstyled mb-0">
${footItems}
        </ul>
      </div>
      <div class="col-6 col-lg-2">
        <h6>${w.connect}</h6>
        <ul class="list-unstyled mb-0">
          <li class="mb-1"><a href="https://zalo.me/0975679889" target="_blank" rel="noopener"><i class="bi bi-chat-dots me-1" aria-hidden="true"></i> Zalo</a></li>
          <li class="mb-1"><a href="tel:0975679889"><i class="bi bi-telephone me-1" aria-hidden="true"></i> 0975 679 889</a></li>
          <li class="mb-1"><a href="https://www.facebook.com/happyenglishclubhanoi" target="_blank" rel="noopener"><i class="bi bi-facebook me-1" aria-hidden="true"></i> Facebook</a></li>
          <li class="mb-1"><a href="https://www.youtube.com/@victormoronu" target="_blank" rel="noopener"><i class="bi bi-youtube me-1" aria-hidden="true"></i> YouTube</a></li>
        </ul>
      </div>
      <div class="col-lg-3">
        <h6>${w.address}</h6>
        <p class="small mb-1"><i class="bi bi-geo-alt me-1" aria-hidden="true"></i> ${esc(w.addr)}</p>
        <p class="small mb-0"><a href="https://maps.app.goo.gl/SWCepNXPpitaHGkh9" target="_blank" rel="noopener">Google Maps</a></p>
      </div>
    </div>
    <div class="footer-bottom text-center">© <span class="js-year">2027</span> HEC — Happy English Club Hanoi.</div>
  </div>
</footer>

<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" integrity="sha384-YvpcrYf0tY3lHB60NNkmXc5s9fDVZLESaAA55NDzOxhy9GkcIdslK1eN7N6jIeHz" crossorigin="anonymous" referrerpolicy="no-referrer" defer></script>
<script src="assets/blog.js" defer></script>
</body>
</html>
`;
  return relink(page, meta.out);
}

export function loadAll() {
  const files = existsSync(resolve(ROOT, SRC)) ? readdirSync(resolve(ROOT, SRC)).filter(f => /\.(en|vi)\.part$/.test(f)).sort() : [];
  const parts = files.map(f => {
    const p = parsePart(read(`${SRC}/${f}`), f);
    p.meta.source = f;
    p.lang = f.match(/\.(en|vi)\.part$/)[1];
    p.name = f.replace(/\.(en|vi)\.part$/, '');
    return p;
  });
  const byName = new Map();
  for (const p of parts) {
    if (!byName.has(p.name)) byName.set(p.name, {});
    byName.get(p.name)[p.lang] = p;
  }
  for (const [name, pair] of byName) {
    if (!pair.en || !pair.vi) throw new Error(`${SRC}/${name}: needs both ${name}.en.part and ${name}.vi.part (every page has a Vietnamese twin)`);
  }
  return { parts, byName };
}

function main() {
  const check = process.argv.includes('--check');
  const { parts, byName } = loadAll();
  const planned = new Set(parts.map(p => p.meta.out));
  const stale = [];
  for (const p of parts) {
    const pair = byName.get(p.name);
    const twin = pair[p.lang === 'en' ? 'vi' : 'en'].meta.out;
    const html = render(p, p.lang, twin, planned);
    const target = resolve(ROOT, p.meta.out);
    const current = existsSync(target) ? read(p.meta.out) : null;
    if (current !== html) {
      stale.push(p.meta.out);
      if (!check) { mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, html); }
    }
  }
  if (check) {
    if (stale.length) {
      console.error('✗ Out of date (run node tools/build-pages.mjs): ' + stale.join(', '));
      process.exit(1);
    }
    console.log(`The ${parts.length} information pages match ${SRC}/.`);
    return;
  }
  console.log(stale.length ? `Wrote ${stale.join(', ')}.` : `Nothing to change (${parts.length} pages).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
