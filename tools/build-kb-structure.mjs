/**
 * build-kb-structure.mjs — writes kb/site-structure.md from the pages themselves
 *
 * kb/site-structure.md lists every page in the sitemap with its address, title
 * and meta description, so a writer (or the hec-blog-post skill) can choose
 * internal links without guessing addresses. It is generated so it cannot go
 * stale: run this after build-sitemap.mjs whenever a page is added or retitled.
 *
 *     node tools/build-kb-structure.mjs           write kb/site-structure.md
 *     node tools/build-kb-structure.mjs --check   exit 1 if it is out of date
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fileOf } from './check-render.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = 'kb/site-structure.md';

const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const GROUPS = [
  ['Home', u => /hanoienglish\.com\/(index-vn\.html)?$/.test(u)],
  ['About HEC, fees and joining', u => /\/(about|teachers|reviews|faq|fees|how-to-join|compare)(-vn)?\.html$|\/teachers\//.test(u)],
  ['Classes', u => /\/courses\/|\/programs(-vn)?\.html$/.test(u)],
  ['Classes by goal', u => /\/(english-for|ela-for|grade-6|ielts-for|summer-camp-for)[\w-]*\.html$/.test(u)],
  ['Camp and STEAM', u => /\/(summer-camp|robotics)\.html$/.test(u)],
  ['Blog', u => /\/blog\//.test(u)],
  ['Other', () => true],
];

export function build(read) {
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const rows = urls.map(url => {
    const html = read(fileOf(url));
    const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const desc = decode((html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]*)"/i) || [])[1] || '');
    const lang = ((html.match(/<html[^>]*lang="([^"]+)"/i) || [])[1] || '').slice(0, 2);
    return { url, title, desc, lang };
  });
  const lines = ['# Site structure (generated)', '',
    'GENERATED FILE, do not edit: `node tools/build-kb-structure.mjs` writes it from sitemap.xml and the pages.',
    'Every indexed page, with its title and purpose (its meta description). Use it to choose internal links: link to the page in the same language as the piece you are writing (Vietnamese pages end in `-vn.html`; the Vietnamese blog posts have their own names).', ''];
  const used = new Set();
  for (const [name, test] of GROUPS) {
    const group = rows.filter(r => !used.has(r.url) && test(r.url));
    if (!group.length) continue;
    lines.push(`## ${name}`, '');
    for (const r of group) {
      used.add(r.url);
      lines.push(`- [${r.title}](${r.url}) (${r.lang}): ${r.desc}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function main() {
  const read = p => readFileSync(resolve(ROOT, p), 'utf8').replace(/^\uFEFF/, '');
  const md = build(read);
  if (process.argv.includes('--check')) {
    const current = existsSync(resolve(ROOT, OUT)) ? read(OUT) : '';
    if (current !== md) { console.error(`✗ ${OUT} is out of date: run node tools/build-kb-structure.mjs`); process.exit(1); }
    console.log(`${OUT} is up to date.`);
    return;
  }
  writeFileSync(resolve(ROOT, OUT), md);
  console.log(`Wrote ${OUT}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
