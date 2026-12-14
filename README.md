# Reel

TMDB movie/TV browser — React + Vite + TypeScript + Tailwind frontend, with an
optional local SQLite layer (better-sqlite3 + Express) so browsing/search run
against a local catalog and TMDB only enriches trailers, providers, and cast.

## Run it

Requires Node 20+.

```bash
npm install
npm run dev:api   # local API on :8787 (reads data/reel.db)
npm run dev       # frontend (Vite)
```

The TMDB key lives in `.env` — keep this folder private, don't post it publicly.

## Local catalog

- `data/reel.db` — SQLite catalog (FTS5 search), ~28k movies imported Dec 1, 2026.
- Rebuild/extend it:
  - `npm run dump:movies -- --since 2000` — resumable TMDB dump to `data/movies.ndjson`
  - `npm run dump:shows` — same for TV
  - `npm run import:all` — import NDJSON dumps into `data/reel.db` (idempotent)

See `docs/sqlite.md` and `docs/tmdb-notes.md` for details and known limits
(provider chips don't filter in local mode; revenue sort falls back to popularity).

## Layout

- `src/` — app code (all fetching goes through `src/api/client.ts`)
- `server/index.ts` — read-only Express API, TMDB-shaped responses
- `scripts/` — dump + import tooling
- `docs/` — TMDB and SQLite notes
