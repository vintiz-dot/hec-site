---
name: hec-blog-post
description: Use when writing, revising or planning a blog post for hanoienglish.com (Happy English Club), or when asked for an article, guide or "post" about English classes, ELA, IELTS, camp or choosing a centre. Produces an English post and its Vietnamese twin that rank, get cited by AI assistants, and hold only sourced facts.
---

# Writing a blog post for hanoienglish.com

Written 1 Jan 2027 at Victor's request (from a video on AI-written blog posts that work), under the HEC app repo's `skill-writing` skill. Review by **1 Jul 2027**.

## Goal

A post that (1) ranks for one search term parents actually use, (2) is dense enough with sourced facts that AI assistants cite it, and (3) Victor is proud to put HEC's name on. Bottom-of-funnel topics come first: how to choose, which class, what it costs, because those readers are deciding.

## Know before you start

- Facts about HEC: `kb/organisation.md` (the only home; if a fact isn't there or on the site, ask Victor and add it there first).
- Voice: `kb/tone-of-voice.md`. Past corrections: `kb/content-guidelines.md` (read every line; each one is a mistake not to repeat).
- Internal links: `kb/site-structure.md` (regenerate with `node tools/build-kb-structure.mjs` if pages changed).
- Images and infographics: `kb/image-guidelines.md`.
- Existing posts in `blog/` show the layout, JSON-LD and the EN/VI pairing; copy the structure of the closest one. `tools/build-vi.mjs` holds `BLOG_TWINS` (English post → Vietnamese post).
- Copy help from the app repo's skills if you have them: `copywriting`, `seo-audit`, `schema`, `humanizer` (English only; it does not replace a Vietnamese reader).

## The work

1. **Is the topic worth a post?** If Victor gives a Google Search Console export, pick a term with impressions where HEC ranks below the top 10, or a question parents ask that no HEC page answers. Without data, reason from what parents search (the Vietnamese terms in `kb/organisation.md` under Audience and the FAQ) and say in your report that it is a judgement, not data. Check `blog/` and `kb/site-structure.md` so you don't write a second page for the same term; improve the existing one instead.
2. **Brief.** Look at the pages that currently rank for the term (search in both languages). Note the sections they share and the questions they leave unanswered; that is the outline to beat, not a template to copy. If Victor sends a voice memo or notes, build around his points and examples: they are what no other page has.
3. **Fact sheet.** Before drafting, list about 20 facts the post needs (rules, dates, fees, research, test formats), each with a credible source: government or ministry pages, exam boards (Cambridge, IDP, British Council), newspapers of record, research papers, HEC's own published facts. Never cite or link another English centre. Keep the fact sheet with the draft (in the PR description or a comment block at the end of the source) so the check in step 5 can be repeated.
4. **Draft, English and Vietnamese.** Put the target term in the title and the first paragraph. Answer each heading's question in its first sentence. Keep sentences self-contained (no "as mentioned above") so any sentence can be quoted alone. Present HEC as an answer in the opening and at least once more, with facts, not hype. Link to at least three relevant HEC pages from `kb/site-structure.md`, in the post's language. Write the Vietnamese as a Vietnamese writer would, not as a translation, and keep both versions saying the same things.
5. **Revise, in passes.** (a) Search: title, description (≤160 characters), one h1, headings that are questions parents ask. (b) Voice and `content-guidelines.md`. (c) Facts: every number, date, rule and claim traced to the fact sheet; remove anything you can't source. (d) AI-sounding phrasing: cut filler, hedges and stock transitions (the `humanizer` skill lists them).
6. **Publish the files.** The simplest way: write the post as `pages-src/blog-<slug>.en.part` and `.vi.part` with `"out": "blog/<slug>.html"` and run `node tools/build-pages.mjs` (see `blog-ela-or-ielts.*.part`, the first post made this way: it puts the fact sheet in a comment at the top and builds the FAQPage from visible `.qa` blocks). Or hand-write the HTML following an existing post: canonical and hreflang pair (x-default is the Vietnamese version, as on other posts), `BlogPosting` and `FAQPage` JSON-LD with an `author` of Victor (`https://hanoienglish.com/#victor-moronu`), a disclosure box if HEC is compared with others, the date. Add the pair to `BLOG_TWINS` in `tools/build-vi.mjs`, add cards to `blog/index.html`, then run the checks below.
7. **Infographics, optional.** Two to five simple HTML/SVG graphics built only from fact-sheet figures, with the source under each (`kb/image-guidelines.md`).

## Done when

- `node tools/build-sitemap.mjs --check`, `node tools/check-render.mjs`, `node tools/build-pages.mjs --check`, `node tools/build-vi.mjs --check`, `node tools/build-kb-structure.mjs --check`, `node tools/check-camp27.mjs` and `node tools/build-markdown.mjs --check` all pass (run the builders first; `llms.txt` needs a line for each new post).
- Every fact in both versions has a source in the fact sheet; every HEC fact matches `kb/organisation.md`.
- No other centre is named or linked; no child is named beyond a first name the family agreed to.
- The PR description lists the target term, why it was chosen, the fact sheet, and any TODO(Victor) questions. Victor reads the wording before or after it goes live, as he has asked; each correction he makes becomes a line in `kb/content-guidelines.md`.
