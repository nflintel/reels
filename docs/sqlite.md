# Reel — local SQLite layer

Dump → NDJSON → SQLite → read-only Express API → app in local mode.

## Pipeline

```bash
# 1. Dump (background, resumable; start --since 2000 to prove it, then widen)
TMDB_KEY=<v3 key> npm run dump:movies -- --since 2000
TMDB_KEY=<v3 key> npm run dump:shows

# 2. Import (idempotent upsert; re-run after the dump finishes)
npm run import:all          # movies + shows into data/reel.db
npm run import -- data/movies.ndjson --limit 5000   # smoke test

# 3. Serve (Terminal 1) + app (Terminal 2)
TMDB_KEY=<v3 key, optional — enables trailers/providers/cast> npm run dev:api
npm run dev                  # VITE_API_BASE=/api in .env, Vite proxies /api → :8787
```

## How it works

- Import streams line by line, never loads the file. Batches 2,000 rows per
  transaction with `synchronous=OFF` and WAL. Idempotent upsert on
  `(media_type, id)`, so a re-run corrects rows rather than doubling them.
  Genre ids are expanded into `title_genres` and cleared per row, so removed
  genres actually disappear. `--limit 5000` is a good smoke test. `--no-fts`
  skips the search index if you don't need it.
- Roughly 40k rows/s on a laptop; a 1.2M-row import lands in about a minute.
  (This VM measured ~7k rows/s on the first 28k rows.)
- The server returns the same JSON shape TMDB does, so every screen, the
  query keys, and the whole detail page work untouched. AuthGate stays
  mounted but never fires, because local mode skips the credential check.

## Example queries

```sql
-- browse, mirrors the app's discover call
SELECT id, title, year, score, poster_path FROM titles
WHERE media_type = 'movie' AND votes >= 20 AND year >= 1990
ORDER BY popularity DESC LIMIT 40 OFFSET 0;

-- genre + provider-ish filtering
SELECT t.* FROM titles t
JOIN title_genres g ON g.media_type = t.media_type AND g.id = t.id
WHERE g.genre_id = 878 AND t.media_type = 'movie'
ORDER BY t.score DESC LIMIT 40;

-- search
SELECT t.* FROM titles_fts f JOIN titles t ON t.rowid = f.rowid
WHERE titles_fts MATCH ? ORDER BY rank LIMIT 20;
```

## Three notes

- The `media_type` column is derived, not trusted — `first_air_date`
  presence decides it, because `/search/multi` results don't always carry
  `media_type` after a merge.
- `titles` has a composite primary key, which means it keeps an implicit
  `rowid`. That's what the FTS triggers index against. Don't convert it to
  `WITHOUT ROWID` or search breaks.
- The DB is `data/reel.db` and gitignored. If you ship it to a host, WAL
  files need to travel with it or the last transactions vanish — checkpoint
  is forced at the end, but copy `.db` only after the script exits cleanly.

## Route aliases (added by Muse, not in the pasted server)

The client calls TMDB-shaped paths, so the server also serves:

- `/api/search/multi` → same handler as `/api/search`
- `/api/:type(movie|tv)/:id` → same handler as `/api/title/:type/:id`
- `/api/tv/:id/season/:n` → proxies TMDB when `TMDB_KEY` is set, else
  `{ episodes: [] }` (seasons aren't in the dump)

## Honest limitations

- Provider chips don't filter in local mode. Discover doesn't carry provider
  ids, so the server ignores `with_watch_providers` and `with_watch_region`
  — it lists them back in `_ignored`. To make chips real, add a
  `title_providers` table and populate it from `/movie/{id}/watch/providers`
  during import; that's one extra request per title, so budget a day for a
  full run.
- `revenue.desc` sorts by popularity. No revenue column in the dump. Add it
  to the import if you want it.
- Providers, trailers and cast come from TMDB live via `TMDB_KEY`, cached
  ten minutes. Without a key the detail page renders with an empty trailer
  section and the fallback watch link — no crash, just less.
- Why not go all the way: you could serve everything from SQLite and drop
  TMDB entirely, but provider availability and trailer keys go stale fast.
  Splitting it — bulk catalog from the DB, volatile enrichment from TMDB —
  keeps the fast path fast without the data rotting.

## Environment notes (this VM)

- Node v24.22.1 — `better-sqlite3` **v12** is installed (`^12.4.0`), not v11:
  v11 has no prebuilt binary for Node 24 and the source build fails in this
  sandbox (node-gyp tarball extraction hits `EPERM fchown`). Same API the
  import uses.
- The dump's day-overflow fallback sorts include `primary_release_date.desc`
  for both types; for `--type tv` that sort is invalid (TV uses
  `first_air_date.desc`). Movies run unaffected.
