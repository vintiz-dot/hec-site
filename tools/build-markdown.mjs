/**
 * build-markdown.mjs — writes a Markdown copy of every page in the sitemap
 *
 * AI assistants read plain Markdown more easily than a web page full of menus
 * and styling. Each page in sitemap.xml gets a copy beside it, named as
 * https://llmstxt.org (v2) asks: the same address ending in .md.
 *
 *     fees.html          →  fees.md
 *     index.html         →  index.md
 *     blog/index.html    →  blog/index.md
 *
 * The copy holds the page's own words, tables, questions and links, in the
 * same order. Left out: menu, footer, breadcrumb, forms, buttons, icons,
 * decorative pictures, and anything a visitor cannot see or that only works
 * with JavaScript. Nothing is added except the facts at the top (title,
 * description, address, language, translation).
 *
 *     npm ci --prefix tools                 once, to fetch the libraries
 *     node tools/build-markdown.mjs         write the copies
 *     node tools/build-markdown.mjs --check exit 1 if a copy is out of date, or a rule below is broken
 *
 * Run it last, after build-sitemap.mjs. Never edit a .md copy by hand.
 *
 * Rules checked on every run:
 *   - each page's <head> names its copy and llms.txt (<link rel="alternate" type="text/markdown"> and rel="describedby")
 *   - llms.txt links to every copy, and to no copy that does not exist
 *   - every word a visitor can read on the page is in its copy
 */

import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import domino from '@mixmark-io/domino';
import TurndownService from 'turndown';
import gfm from 'turndown-plugin-gfm';
import { fileOf } from './check-render.mjs';

const SITE = 'https://hanoienglish.com/';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MARK = 'generated: by tools/build-markdown.mjs, do not edit';

export const copyOf = file => file.replace(/\.html$/, '.md');

// Not the page's own content, or useless outside a browser
const DROP = [
  'script', 'style', 'template', 'svg', 'video', 'audio', 'iframe', 'form', 'button', 'input', 'select', 'textarea', 'hr',
  'nav', 'body > footer', 'body > header.nav', 'header.topbar', '.skip-link', '.skip', '.c27-skip', '.scroll-hint', '.draft', '.dock', '.float-zalo', '#main-nav', '.ela-crumbs', '.blog-crumbs',
  '[hidden]', '.d-none', '[style*="display:none"]', '[aria-hidden="true"]', 'img[alt=""]', 'img:not([alt])',
  '.login-btn', '.cd',                     // app log-in, camp countdown (numbers set by JavaScript)
  '.est .f', '.est .tog', '.eout',         // homepage fee calculator; its prices are in the text beside it
  '.reel', '.reelhead',                    // children's camp journals, which the site keeps out of search engines
  '.c27-form-card',                        // camp form with its "thank you" message
];
const BLOCKS = 'address,article,aside,blockquote,div,dl,figure,figcaption,h1,h2,h3,h4,h5,h6,li,ol,p,section,table,ul';
const clean = s => s.replace(/\s+/g, ' ').trim();

function rename(doc, el, name) {
  const next = doc.createElement(name);
  while (el.firstChild) next.appendChild(el.firstChild);
  el.parentNode.replaceChild(next, el);
  return next;
}

// The page with everything but its content removed, and its links made absolute
export function content(html, url) {
  const doc = domino.createDocument(html);
  const all = sel => Array.from(doc.querySelectorAll(sel));
  // A video is a button that loads a player: keep it as a link
  for (const b of all('button[data-yt]')) {
    const a = doc.createElement('a');
    a.setAttribute('href', 'https://www.youtube.com/watch?v=' + b.getAttribute('data-yt'));
    a.textContent = b.getAttribute('aria-label');
    const p = doc.createElement('p');
    p.appendChild(a);
    b.parentNode.replaceChild(p, b);
  }
  for (const el of all(DROP.join(','))) if (el.parentNode) el.parentNode.removeChild(el);
  for (const el of all('noscript')) {        // read as plain text by some parsers
    const div = doc.createElement('div');
    div.innerHTML = el.innerHTML.includes('&lt;') ? el.textContent : el.innerHTML;
    el.parentNode.replaceChild(div, el);
  }
  // Questions that open and close: the question becomes a heading
  for (const el of all('summary')) rename(doc, el, 'h3');
  // Facts ("Fee: …") become a list; the site writes each pair in its own <div>
  for (const dl of all('dl')) {
    for (const pair of Array.from(dl.children)) {
      const dt = pair.querySelector('dt'), dd = pair.querySelector('dd');
      if (!dt || !dd) throw new Error(`${url}: a <dl> needs its pairs in <div><dt>…</dt><dd>…</dd></div>`);
      rename(doc, pair, 'li').innerHTML = `<strong>${dt.innerHTML}:</strong> ${dd.innerHTML.replace(/<br>/g, ' ')}`;
    }
    rename(doc, dl, 'ul');
  }
  // A heading inside a list item is that item's label
  for (const el of all('li h2, li h3, li h4, li h5, li h6')) { const p = rename(doc, el, 'p'); p.innerHTML = `<strong>${p.innerHTML}</strong>`; }
  for (const el of all('caption')) {         // Markdown tables have no caption
    const p = doc.createElement('p');
    p.innerHTML = `<em>${el.innerHTML}</em>`;
    const table = el.parentNode;
    table.parentNode.insertBefore(p, table);
    table.removeChild(el);
  }
  for (const el of all('a[href]')) el.setAttribute('href', new URL(el.getAttribute('href'), url).href);
  for (const el of all('img')) el.setAttribute('src', new URL(el.getAttribute('src'), url).href);
  // A card that is one big link: link its heading, keep the rest as text
  for (const a of all('a[href]')) {
    if (!a.querySelector(BLOCKS)) continue;
    const head = a.querySelector('h1,h2,h3,h4,h5,h6') || a.querySelector('p') || a.querySelector('div');
    head.innerHTML = `<a href="${a.getAttribute('href').replace(/&/g, '&amp;')}">${head.innerHTML}</a>`;
    rename(doc, a, 'div');
  }
  // The small line above a heading, written inside it
  for (const el of all('h1 .eyebrow')) { const h1 = el.parentNode; h1.parentNode.insertBefore(rename(doc, el, 'p'), h1); }
  // A row of labels or buttons becomes a list
  for (const row of all('div')) {
    const kids = Array.from(row.children);
    if (kids.length < 2 || !kids.every(k => k.tagName === kids[0].tagName && clean(k.textContent)) || !/^(SPAN|A)$/.test(kids[0].tagName)) continue;
    if (Array.from(row.childNodes).some(n => n.nodeType === 3 && n.data.trim())) continue;
    for (const k of kids) { const li = doc.createElement('li'); row.insertBefore(li, k); li.appendChild(k); }
    rename(doc, row, 'ul');
  }
  // Labels set apart only by styling (<b>12</b><span>children</span>) need a space between them
  for (const el of all('b,strong,span,small,a,time,cite,i,em')) {
    const before = el.previousSibling;
    const loose = before && (before.nodeType === 1 || el.tagName === 'SMALL');
    if (loose && !/\s$/.test(before.textContent) && !/^[\s.,;:!?)]/.test(el.textContent)) el.parentNode.insertBefore(doc.createTextNode(' '), el);
  }
  return doc;
}

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced', emDelimiter: '*' });
turndown.use(gfm.gfm);
turndown.addRule('item', {                   // one space after the marker, lines kept inside the item
  filter: 'li',
  replacement(text, node) {
    const list = node.parentNode;
    const items = Array.from(list.childNodes).filter(n => n.nodeName === 'LI');
    const mark = list.nodeName === 'OL' ? `${Number(list.getAttribute('start') || 1) + items.indexOf(node)}. ` : '- ';
    return mark + text.trim().replace(/\n{2,}/g, '\n').replace(/\n/g, '\n' + ' '.repeat(mark.length)) + '\n';
  },
});

const words = s => s.normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [];

export function markdown(html, url) {
  const doc = content(html, url);
  const meta = name => (doc.querySelector(`meta[name="${name}"]`) || { getAttribute: () => '' }).getAttribute('content');
  const lang = (doc.documentElement.getAttribute('lang') || '').slice(0, 2);
  const twin = Array.from(doc.querySelectorAll('link[rel="alternate"][hreflang]'))
    .find(l => l.getAttribute('hreflang') !== 'x-default' && !l.getAttribute('hreflang').startsWith(lang));
  const head = ['---', `title: ${JSON.stringify(clean(doc.title))}`, `description: ${JSON.stringify(clean(meta('description')))}`,
    `url: ${url}`, `language: ${lang}`,
    ...(twin ? [`translation: ${SITE + copyOf(fileOf(twin.getAttribute('href')))}`] : []), MARK, '---', ''];
  const body = turndown.turndown(doc.body).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();

  // Nothing readable may get lost on the way
  const have = new Map();
  for (const w of words(body)) have.set(w, (have.get(w) || 0) + 1);
  const lost = [];
  for (const w of words(textOf(doc.body))) {
    if (have.get(w)) have.set(w, have.get(w) - 1); else lost.push(w);
  }
  return { text: head.join('\n') + '\n' + body + '\n', lost };
}

const textOf = node => {
  if (node.nodeType === 3) return node.data;
  const text = Array.from(node.childNodes).map(textOf).join('');
  return node.nodeType === 1 && node.matches(BLOCKS + ',td,th,br') ? ` ${text} ` : text;
};

function copies(dir = '') {
  const out = [];
  for (const e of readdirSync(resolve(ROOT, dir), { withFileTypes: true })) {
    if (e.isDirectory()) { if (!/^(\.|node_modules$|tools$|assets$)/.test(e.name)) out.push(...copies(dir + e.name + '/')); }
    else if (e.name.endsWith('.md') && readFileSync(resolve(ROOT, dir + e.name), 'utf8').includes(`\n${MARK}\n`)) out.push(dir + e.name);
  }
  return out;
}

function main() {
  const check = process.argv.includes('--check');
  const read = p => readFileSync(resolve(ROOT, p), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const llms = read('llms.txt');
  const linked = new Set([...llms.matchAll(/https:\/\/hanoienglish\.com\/[^\s)]*\.md\b/g)].map(m => m[0]));
  const bad = [], stale = [], wanted = new Set();

  for (const url of urls) {
    const file = fileOf(url), out = copyOf(file), address = SITE + out;
    wanted.add(out);
    const html = read(file);
    for (const tag of [`<link rel="alternate" type="text/markdown" href="${address}">`, `<link rel="describedby" href="${SITE}llms.txt">`]) {
      if (!html.includes(tag)) bad.push(`${file}: its <head> needs ${tag}`);
    }
    if (!linked.delete(address)) bad.push(`llms.txt: no link to ${address}`);
    const { text, lost } = markdown(html, url);
    if (lost.length) bad.push(`${out}: words of the page are missing: ${lost.slice(0, 12).join(' ')}`);
    if (!existsSync(resolve(ROOT, out)) || read(out) !== text) {
      stale.push(out);
      if (!check) writeFileSync(resolve(ROOT, out), text);
    }
  }
  for (const address of linked) bad.push(`llms.txt: links to ${address}, which is not the copy of a sitemap page`);
  for (const old of copies().filter(f => !wanted.has(f))) {
    stale.push(old + ' (its page is gone)');
    if (!check) rmSync(resolve(ROOT, old));
  }

  for (const line of bad) console.error('✗ ' + line);
  if (check && stale.length) console.error('✗ Out of date (run node tools/build-markdown.mjs): ' + stale.join(', '));
  if (bad.length || (check && stale.length)) process.exit(1);
  console.log(check ? `The ${urls.length} Markdown copies match their pages, and llms.txt links to all of them.`
    : stale.length ? `Wrote ${stale.join(', ')}.` : `Nothing to change (${urls.length} copies).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
