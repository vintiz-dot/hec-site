/**
 * build-sitemap.mjs — writes sitemap.xml from the pages themselves
 *
 * The sitemap used to be edited by hand and went stale: pages were rebuilt in
 * December while every <lastmod> still said 26 October, and Google stops
 * trusting dates that do not move. This script reads every .html file and
 * lists the ones a search engine should index, so the sitemap cannot disagree
 * with the pages.
 *
 *     node tools/build-sitemap.mjs             write sitemap.xml
 *     node tools/build-sitemap.mjs --check     exit 1 if it is out of date, or a page breaks a rule below
 *     node tools/build-sitemap.mjs --from-git  write it, taking every date from git history again
 *
 * Run it after adding, removing or rewording a page (after build-vi.mjs if the
 * homepage changed).
 *
 * Which pages are listed: a page is indexable when it has no "noindex", no
 * meta refresh, and a <link rel="canonical"> naming its own address. Every
 * page must say which it is: noindex, or a self canonical.
 *
 * <lastmod> is the day the page's WORDS last changed: title, description,
 * visible text and structured data. Markup, links and styling do not count.
 * tools/sitemap-state.json remembers a fingerprint of those words per page;
 * when a fingerprint changes the page gets today's date (Hanoi time).
 *
 * Language pairs (<xhtml:link>) are copied from each page's own hreflang
 * tags, so the two places Google reads them always agree.
 *
 * Rules checked on every run:
 *   - hreflang: each page lists itself, and its partner lists it back
 *   - no link goes to …/index.html: the homepage is linked as "/" (or "../"),
 *     because /index.html is a second address for the same page
 *   - no link points at a page that does not exist
 */

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const SITE = 'https://hanoienglish.com/';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const STATE_FILE = 'tools/sitemap-state.json';

// Not pages: fragments loaded into pages, and tooling
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tools', 'assets']);
// Built elsewhere and copied in (the 2026 camp showcase and its short links):
// their internal links are not checked here, they would be overwritten anyway
const BUILT = /^(camp\/|c\/|\d\d\/)/;

/* ── Reading pages ───────────────────────────────────────────── */

function htmlFiles(dir = '') {
  const out = [];
  for (const entry of readdirSync(resolve(ROOT, dir), { withFileTypes: true })) {
    const path = dir + entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) out.push(...htmlFiles(path + '/'));
    } else if (entry.name.endsWith('.html')) {
      out.push(path);
    }
  }
  return out.sort();
}

// 'courses/mars.html' → 'https://hanoienglish.com/courses/mars.html'; index.html is its folder
export const urlOf = file => SITE + file.replace(/(^|\/)index\.html$/, '$1');

const attr = (tag, name) =>
  (tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i')) || tag.match(new RegExp(`\\s${name}\\s*=\\s*'([^']*)'`, 'i')) || [])[1];

const tags = (html, name) => html.match(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi')) || [];

const withoutComments = html => html.replace(/<!--[\s\S]*?-->/g, '');

export function readPage(file, source) {
  const html = withoutComments(source);
  const metas = tags(html, 'meta');
  const links = tags(html, 'link');
  const robots = metas.filter(t => /^robots$/i.test(attr(t, 'name') || '')).map(t => attr(t, 'content') || '').join(',');
  const canonical = links.filter(t => /^canonical$/i.test(attr(t, 'rel') || '')).map(t => attr(t, 'href'))[0] || null;
  const alternates = links
    .filter(t => /^alternate$/i.test(attr(t, 'rel') || '') && attr(t, 'hreflang'))
    .map(t => ({ lang: attr(t, 'hreflang'), href: attr(t, 'href') }));
  const url = urlOf(file);
  return {
    file, url, canonical, alternates,
    lang: (attr(tags(html, 'html')[0] || '', 'lang') || '').toLowerCase(),
    noindex: /noindex/i.test(robots),
    redirects: metas.some(t => /^refresh$/i.test(attr(t, 'http-equiv') || '')),
    anchors: tags(html.replace(/<script\b[\s\S]*?<\/script>/gi, ''), 'a').map(t => attr(t, 'href')).filter(Boolean),
    fingerprint: fingerprint(html),
  };
}

// A short hash of the words on the page: what a reader or a search engine
// would call "the content". Markup, classes, link targets and scripts are left out.
export function fingerprint(source) {
  const html = withoutComments(source);
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const description = tags(html, 'meta').filter(t => /^description$/i.test(attr(t, 'name') || '')).map(t => attr(t, 'content')).join(' ');
  const structured = (html.match(/<script\b[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || [])
    .map(s => s.replace(/<[^>]*>/g, '')).join(' ');
  const body = (html.match(/<body\b[\s\S]*$/i) || [''])[0]
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
  const words = [title, description, structured, body].join(' ').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update(words).digest('hex').slice(0, 16);
}

/* ── Rules ───────────────────────────────────────────────────── */

export function problems(pages, fileExists) {
  const out = [];
  const byUrl = new Map(pages.map(p => [p.url, p]));
  const indexable = p => !p.noindex && !p.redirects && p.canonical === p.url;

  for (const p of pages) {
    if (!p.noindex && !p.redirects && p.canonical !== p.url) {
      out.push(`${p.file}: needs either <meta name="robots" content="noindex"> or ` +
               `<link rel="canonical" href="${p.url}">` + (p.canonical ? ` (it says ${p.canonical})` : ''));
    }
    if (indexable(p) && p.alternates.length) {
      const own = p.alternates.find(a => a.href === p.url);
      if (!own) out.push(`${p.file}: its hreflang tags do not list the page itself (${p.url})`);
      else if (own.lang !== 'x-default' && p.lang && !p.lang.startsWith(own.lang.toLowerCase())) {
        out.push(`${p.file}: <html lang="${p.lang}"> but its own hreflang says "${own.lang}"`);
      }
      for (const a of p.alternates) {
        const partner = byUrl.get(a.href);
        if (!partner || !indexable(partner)) {
          out.push(`${p.file}: hreflang "${a.lang}" points at ${a.href}, which is not an indexable page`);
        } else if (a.lang !== 'x-default' && !partner.alternates.some(b => b.href === p.url)) {
          out.push(`${p.file}: hreflang "${a.lang}" points at ${partner.file}, which does not point back`);
        }
      }
    }
    if (BUILT.test(p.file)) continue;
    for (const href of p.anchors) {
      if (/^(#|mailto:|tel:|javascript:)/i.test(href)) continue;
      const target = new URL(href, p.url);
      if (target.origin + '/' !== SITE) continue;
      const path = decodeURIComponent(target.pathname.slice(1));
      if (/(^|\/)index\.html$/.test(path)) {
        const better = href.replace(/index\.html/, '').replace(/^(?=[#?]|$)/, './');
        out.push(`${p.file}: links to "${href}". Link to the folder instead ("${better}"), ` +
                 'index.html is a duplicate address');
      } else if (!fileExists(path === '' || path.endsWith('/') ? path + 'index.html' : path)) {
        out.push(`${p.file}: links to "${href}", which does not exist`);
      }
    }
  }
  return out;
}

/* ── Dates ───────────────────────────────────────────────────── */

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

// The day the page's words last changed, according to git history
function dateFromGit(file, current) {
  const git = (...args) => execFileSync('git', args, {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, TZ: 'Asia/Ho_Chi_Minh' },
  });
  let log;
  try {
    log = git('log', '--follow', '--format=%H %ad', '--date=format-local:%Y-%m-%d', '--', file).trim();
  } catch (e) { return null; }
  if (!log) return null;
  const commits = log.split('\n').map(line => line.split(' '));   // newest first
  const prints = commits.map(([hash]) => {
    try { return fingerprint(git('show', `${hash}:${file}`)); } catch (e) { return null; }   // renamed or absent
  });
  if (prints[0] !== current) return null;   // reworded since the last commit: today
  // Walk back from the newest commit while the words stay the same
  let i = 0;
  while (i + 1 < commits.length && prints[i + 1] === current) i++;
  return commits[i][1];
}

/* ── Output ──────────────────────────────────────────────────── */

const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Homepage pair first, then by folder depth, then by name
const order = (a, b) => {
  const rank = p => (p.url === SITE ? 0 : p.url === SITE + 'index-vn.html' ? 1 : 2);
  const depth = p => p.url.slice(SITE.length).split('/').length;
  return rank(a) - rank(b) || depth(a) - depth(b) || a.url.localeCompare(b.url);
};

export function render(pages, state) {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- GENERATED FILE, do not edit: written by tools/build-sitemap.mjs from the pages themselves -->',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  for (const p of pages) {
    lines.push('  <url>', `    <loc>${xml(p.url)}</loc>`, `    <lastmod>${state[p.url].lastmod}</lastmod>`);
    for (const a of p.alternates) {
      lines.push(`    <xhtml:link rel="alternate" hreflang="${xml(a.lang)}" href="${xml(a.href)}" />`);
    }
    lines.push('  </url>');
  }
  lines.push('</urlset>', '');
  return lines.join('\n');
}

function main() {
  const check = process.argv.includes('--check');
  const fromGit = process.argv.includes('--from-git');
  const read = path => readFileSync(resolve(ROOT, path), 'utf8').replace(/^﻿/, '');

  const pages = htmlFiles().map(file => readPage(file, read(file)));
  const broken = problems(pages, path => existsSync(resolve(ROOT, path)) && statSync(resolve(ROOT, path)).isFile());
  for (const line of broken) console.error('✗ ' + line);

  const listed = pages.filter(p => !p.noindex && !p.redirects && p.canonical === p.url).sort(order);
  const old = existsSync(resolve(ROOT, STATE_FILE)) ? JSON.parse(read(STATE_FILE)) : {};
  const state = {};
  const changed = [];
  for (const p of listed) {
    const before = old[p.url];
    if (before && before.words === p.fingerprint && !fromGit) {
      state[p.url] = before;
    } else {
      const lastmod = (fromGit || !before) && !check ? dateFromGit(p.file, p.fingerprint) || today() : today();
      state[p.url] = { lastmod, words: p.fingerprint };
      changed.push(p.file);
    }
  }
  const removed = Object.keys(old).filter(url => !state[url]);
  const sitemap = render(listed, state);

  if (check) {
    const current = existsSync(resolve(ROOT, 'sitemap.xml')) ? read('sitemap.xml').replace(/\r\n/g, '\n') : '';
    const stale = changed.length || removed.length || current !== sitemap;
    if (changed.length) console.error('✗ Changed or new since the sitemap was written: ' + changed.join(', '));
    if (removed.length) console.error('✗ In the sitemap but no longer an indexable page: ' + removed.join(', '));
    if (stale) console.error('sitemap.xml is out of date: run node tools/build-sitemap.mjs');
    if (stale || broken.length) process.exit(1);
    console.log(`sitemap.xml is up to date (${listed.length} pages), and every page passes the link and language checks.`);
    return;
  }

  writeFileSync(resolve(ROOT, 'sitemap.xml'), sitemap);
  writeFileSync(resolve(ROOT, STATE_FILE), JSON.stringify(state, null, 2) + '\n');
  console.log(`Wrote sitemap.xml (${listed.length} pages` +
              (changed.length ? `; new date for ${changed.join(', ')}` : '') + ').');
  if (broken.length) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
