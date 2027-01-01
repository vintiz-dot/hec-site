/**
 * check-render.mjs — every indexed page must make sense without JavaScript
 *
 * Search engines and AI assistants often read the HTML the server sends and
 * never run scripts. A page whose menu, footer or text is added by JavaScript
 * looks empty or unlinked to them (one business lost every lead this way when
 * only its homepage rendered). This script reads each page listed in
 * sitemap.xml as a plain file, without running any script, and fails when:
 *
 *   - it has no <title>, no meta description, or not exactly one <h1>
 *   - it has fewer than MIN_WORDS words of visible body text
 *   - it has no link back to the homepage in its HTML
 *   - it still holds an empty placeholder that JavaScript fills in later
 *     (#nav-placeholder, #footer-placeholder, data-include)
 *
 *     node tools/check-render.mjs
 *
 * Run it after adding or editing a page; CI runs it on every pull request.
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = 'https://hanoienglish.com/';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const MIN_WORDS = 150;

const withoutComments = html => html.replace(/<!--[\s\S]*?-->/g, '');

// 'https://hanoienglish.com/blog/' → 'blog/index.html'
export const fileOf = url => {
  const path = decodeURIComponent(url.slice(SITE.length));
  return path === '' || path.endsWith('/') ? path + 'index.html' : path;
};

export function visibleText(html) {
  const body = (html.match(/<body\b[\s\S]*$/i) || [''])[0];
  return body
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function pageProblems(file, source) {
  const html = withoutComments(source);
  const out = [];
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  if (!title || !title.trim()) out.push('no <title>');
  const description = (html.match(/<meta\b[^>]*name\s*=\s*["']description["'][^>]*>/i) || [])[0];
  if (!description || !/content\s*=\s*["'][^"']+["']/i.test(description)) out.push('no meta description');
  const h1s = (html.match(/<h1\b/gi) || []).length;
  if (h1s !== 1) out.push(`${h1s} <h1> headings (needs exactly one)`);
  const words = visibleText(html).split(' ').filter(w => /\p{L}/u.test(w)).length;
  if (words < MIN_WORDS) out.push(`only ${words} words of visible text (needs ${MIN_WORDS})`);
  const noScripts = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  const depth = file.split('/').length - 1;
  const home = depth === 0 ? ['./', '/', SITE, 'index-vn.html', './#', '/#'] : ['../'.repeat(depth), '/', SITE, '../'.repeat(depth) + 'index-vn.html'];
  const hrefs = [...noScripts.matchAll(/<a\b[^>]*\shref\s*=\s*["']([^"']*)["']/gi)].map(m => m[1]);
  if (!hrefs.some(h => home.some(p => h === p || h.startsWith(p + '#') || (p.endsWith('#') && h.startsWith(p)) || h === p.replace(/\/$/, '')))) {
    out.push('no link to the homepage in its HTML (is the menu added by JavaScript?)');
  }
  for (const id of ['nav-placeholder', 'footer-placeholder']) {
    if (new RegExp(`id=["']${id}["'][^>]*>\\s*</`, 'i').test(html)) out.push(`empty #${id}: its content is only added by JavaScript`);
  }
  if (/\sdata-include\s*=/i.test(html)) out.push('data-include placeholder: its content is only added by JavaScript');
  return out;
}

function main() {
  const sitemap = readFileSync(resolve(ROOT, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  let failed = 0;
  for (const url of urls) {
    const file = fileOf(url);
    if (!existsSync(resolve(ROOT, file))) { console.error(`✗ ${url}: no file ${file}`); failed++; continue; }
    const problems = pageProblems(file, readFileSync(resolve(ROOT, file), 'utf8'));
    for (const p of problems) console.error(`✗ ${file}: ${p}`);
    if (problems.length) failed++;
  }
  if (failed) {
    console.error(`${failed} of ${urls.length} pages fail without JavaScript.`);
    process.exit(1);
  }
  console.log(`All ${urls.length} sitemap pages have their title, description, one <h1>, text and links in the HTML.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
