# HEC knowledge base (kb/)

Public facts and writing rules for anyone, human or AI, writing for hanoienglish.com: blog posts, new pages, profiles.
This repository is public, so **only public facts go here**: nothing about individual children, staff pay, keys or internal notes.

| File | What it holds | Who edits it |
|---|---|---|
| `organisation.md` | The single home for HEC's facts: what we teach, prices, offers, proof, contact | Change it when a fact changes, then update the pages that state it |
| `tone-of-voice.md` | How HEC sounds, with samples from the site | Rarely |
| `content-guidelines.md` | Rules learnt from Victor's revisions, newest first | Add a line every time Victor asks for a change to a post or page |
| `site-structure.md` | Every indexed page, its address and purpose (generated) | Nobody by hand: `node tools/build-kb-structure.mjs` |
| `image-guidelines.md` | Photos, infographics, sizes, children's privacy | Rarely |
| `chatgpt-business-profile.md` | A ready-to-paste sheet for ChatGPT's business profile | Victor does the sign-up; keep it in step with `organisation.md` |

The blog process that uses these files is the `hec-blog-post` skill in `.claude/skills/hec-blog-post/`. Skills in this repo follow the HEC app repo's `skill-writing` skill (`.claude/skills/skill-writing/SKILL.md` in vintiz-dot/happy-english-club-team-ef716384).

`kb/` is kept out of search results (`Disallow: /kb/` in robots.txt; it has no .html pages, so it is never in the sitemap).
