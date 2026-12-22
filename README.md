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

The browser reads Cal.com public slots live. The page is
`/hang`; `/availability/` redirects there with its query and hash. Use `/hang/?days=sat,sun`,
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

New visits show nights that work for both. `?who=andy` and `?who=tiff` show one
person. Links with dates or filters but no `who` predate that default and mean
Andy. Tiff's dates are provisional and expire after 48 hours; the page then says
so and offers Andy's nights. `/availability.json` stays Andy-only.

### Texting

Picking nights writes a message. Phones and Macs open it in Messages; other
computers copy it. `/hang/#2015550123` addresses it to that number, which stays
out of this repo and out of copied links. `textTo` in `availability/plan.js`
would address every text, publicly.

### Restaurant map

`availability/map.js` draws `places.js` at the coordinates in `spots.js` with
MapLibre (vendored) and OpenFreeMap tiles. Add both entries for a new place.
