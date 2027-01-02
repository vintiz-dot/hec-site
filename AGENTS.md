# hanoienglish.com: rules for agents

Plain HTML, CSS and JS on GitHub Pages. A merge to `main` publishes the site at once.

- Facts about HEC live in `kb/` (`kb/README.md` says which file holds what). Blog posts: the `hec-blog-post` skill.
- Generated files are never edited by hand. Edit the source, run the tool, commit both:
  - `pages-src/*.part` → `node tools/build-pages.mjs`
  - `assets/partials/*.html` → `node tools/build-partials.mjs`
  - `index.html`, `assets/translations.js` → `node tools/build-vi.mjs`
  - then `node tools/build-sitemap.mjs` and `node tools/build-kb-structure.mjs`
  - last, `node tools/build-markdown.mjs` (first time: `npm ci --prefix tools`), which writes the `.md` copy of every sitemap page
- `llms.txt` is written by hand. A new page needs a line in it, and the two `<link>` tags for its copy in its `<head>`; the check says which are missing.
- Before a pull request run every step of `.github/workflows/site-checks.yml`.
- The forms and the class list talk to the HEC app at `https://user.hanoienglish.com/sb` (`assets/signups.js`, `assets/home.js`).

## Google's Modern Web Guidance

- For new or changed HTML, CSS or browser JavaScript, use the `modern-web-guidance` skill (`.claude/skills/`, copied unchanged from GoogleChrome/modern-web-guidance, Apache 2.0). Search first, then read only the guides that fit. Agents without skills run the same commands:
  `npx -y modern-web-guidance@1.0.5 search "<2-5 words>"`, then `retrieve "<id>"`.
- Use the pinned version above, also where the skill says `@latest`. Raise it on purpose, in its own pull request.
- **Browser support:** Baseline Widely available works without a fallback. Anything newer is allowed only as an extra: a browser without it shows the same content and works the same way. No polyfills.
- A script or stylesheet from another site has an exact version and `integrity`, `crossorigin="anonymous"` and `referrerpolicy="no-referrer"`.
- `legacy-scan` findings judged and left alone (2 Jan 2027): `sibling-index()` for the staggered entrances (too new), `Promise.withResolvers` in `clothes-story/` (works today, newer than our target), `error-cause` in `tools/build-pages.mjs` (a build message for people).
