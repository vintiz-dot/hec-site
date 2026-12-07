/**
 * check-camp27.mjs — summer-camp.html and assets/translations-camp27.js say the same English.
 *
 *     node tools/check-camp27.mjs     exit 1 on a key the page uses that the file lacks, a key with no
 *                                     Vietnamese, or English on the page that differs from the file's `en`
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url);
const ctx = { HEC_TRANSLATIONS: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('assets/translations-camp27.js', root), 'utf8'), ctx);
const T = ctx.HEC_TRANSLATIONS;
const html = readFileSync(new URL('summer-camp.html', root), 'utf8');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

let bad = 0;
const fail = (m) => { console.log('FAIL ' + m); bad++; };
const used = new Set();
for (const m of html.matchAll(/data-i18n(?:-content)?="(sc\.[^"]+)"/g)) used.add(m[1]);
for (const k of used) if (!T[k]) fail(`${k} is used on the page but missing from translations-camp27.js`);
for (const [k, v] of Object.entries(T)) {
  if (!v.en || !v.vi) fail(`${k} needs both en and vi`);
}
// Elements whose whole text is one key: <tag ... data-i18n="k">text</tag>
for (const m of html.matchAll(/<(\w+)[^>]*\sdata-i18n="(sc\.[^"]+)"[^>]*>([^<]*)<\/\1>/g)) {
  const [, , k, text] = m;
  if (T[k] && decode(text) !== decode(T[k].en)) fail(`${k}: page says "${decode(text)}", file says "${T[k].en}"`);
}
const desc = html.match(/data-i18n-content="sc\.metaDesc"\s+content="([^"]+)"/);
if (desc && T['sc.metaDesc'] && decode(desc[1]) !== T['sc.metaDesc'].en) fail('sc.metaDesc differs from the page');
const drafts = Object.values(T).filter((v) => v.draft).length;
console.log(`${used.size} keys on the page, ${Object.keys(T).length} in the file, ${drafts} Vietnamese lines still marked draft`);
process.exit(bad ? 1 : 0);
