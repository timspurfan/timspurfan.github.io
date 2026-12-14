# timspurfan.github.io

Personal website source for `theandysmith.com` (GitHub Pages / Jekyll).

## What Is In This Repo

- Jekyll source content (`_posts`, `_layouts`, `_includes`, pages, assets)
- Generated build output is intentionally ignored (`_site/`, caches)

## Local Setup

Prerequisites:

- Ruby + Bundler
- Git

From repo root:

```bash
bundle install
bundle exec jekyll serve --livereload
```

Then open:

- <http://127.0.0.1:4000>

## Build (No Local Server)

```bash
bundle exec jekyll build
```

This writes static output to `_site/`.

## Typical Content Edits

- New post: add markdown file under `_posts/` with date-prefixed filename.
- Edit homepage: `index.html`.
- Edit navigation/sidebar: `_includes/sidebar.html`.
- Edit styling: `stylesheets/styles.css`.

## Notes

- `_site/` and caches are ignored so only source is versioned.
- If Bundler reports missing gems, run `bundle install` again.

## Evening availability

The browser reads Cal.com public slots live. Use `/availability/?days=sat,sun`,
`?month=YYYY-MM` or `?dates=YYYY-MM-DD,YYYY-MM-DD`. Dates are suggestions,
never reservations. Opening a link checks its selections against current slots.

GET `/availability.json` returns an anonymous, read-only snapshot of public
New York evenings. The inclusive range runs through the anniversary, capped
by the actual booking window. An absent day is not an offer. Check the live
page again before making plans. No calendar event data or visitor selections
are used to produce the snapshot.

The refresh workflow checks hourly and on manual dispatch on master. It only
commits when dates or bounds change. generated_at is the last **change**,
not the last check. Changes remain in public Git history. Failed requests
leave the previous snapshot intact. Review the Actions run if the start date
falls behind New York's current date. Disable the refresh if the public page
is retired. Test with Node 22.12+ via `node --test .github/availability/test.mjs`
and generate with `node .github/availability/update.mjs`.

### Who is joining

The default view and /availability.json stay Andy-only. Use
`/availability/?who=tiff` for suggested nights with Tiff or
`/availability/?who=both` for the intersection with Andy’s live public slots.
Solo views ignore the other person's conflicts. Tiff's date-only suggestions
are provisional, require confirmation and expire after 48 hours. There is no
booking link for these views. The hourly job only updates Andy's JSON.

### Mobile planning

Use the month arrows, month menu or swipe. Mon–Thu is the weeknight preset.
More includes the original Monday–Friday filter and arbitrary day combinations.
A view link contains the month, participant and filter. A plan link includes
selected dates, the participant and optionally a curated restaurant ID from
`availability/plan.js`. Free-text edits are shared as message text only.
On open, the recipient can pick a date for a reply. Only one Andy-only date
can go to Cal.com, with optional restaurant notes. No reservation is submitted.
