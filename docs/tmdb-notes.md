# TMDB notes for Reel

## Discover params

| param | applies | values |
| --- | --- | --- |
| `page` | both | 1–500 |
| `sort_by` | both | movie: `popularity.desc`, `vote_average.desc`, `revenue.desc`, `primary_release_date.desc`, `title.asc` · tv: `popularity.desc`, `vote_average.desc`, `first_air_date.desc`, `name.asc` |
| `with_genres` | both | ids; comma = AND, pipe = OR |
| `without_genres` | both | ids, comma = exclude |
| `primary_release_date.gte` / `.lte` | movie | `YYYY-MM-DD` |
| `first_air_date.gte` / `.lte` | tv | `YYYY-MM-DD` |
| `vote_count.gte` | both | integer — use `20`+ or you get unrated junk |
| `vote_average.gte` / `.lte` | both | 0–10 |
| `with_original_language` | both | ISO 639-1 |
| `watch_region` | both | ISO 3166-1, required alongside provider filters |
| `with_watch_providers` | both | provider ids, pipe-separated |
| `with_watch_monetization_types` | both | `flatrate`, `free`, `ads`, `rent`, `buy` |
| `region` + `with_release_type` | movie | `2|3` for theatrical/limited, used for unreleased |
| `include_adult` | both | `false` |
| `year` | movie | exact release year shortcut |

## Detail / search endpoints

- `GET /movie/{id}?append_to_response=videos,watch/providers,credits,similar`
- `GET /tv/{id}?append_to_response=videos,watch/providers,credits,similar`
- `GET /tv/{id}/season/{n}`
- `GET /search/multi?query=&include_adult=false`

## Gotchas

- Images aren't in the payload. You get `poster_path: "/abc.jpg"`, then prefix
  `https://image.tmdb.org/t/p/w500`. `null` means no artwork — render a
  placeholder, not a broken img.
- `vote_count.gte: 0` returns everything including camcorder uploads. Fine for
  a dump, bad for a browse page.
- Provider filters silently return nothing without `watch_region`. Region isn't
  optional there.
- `append_to_response` is capped at 20 sub-resources and doesn't nest —
  `watch/providers` comes back under the literal key `watch/providers`, so read
  it as `data['watch/providers']`.
- Adult titles need `include_adult=true` and still show up inconsistently.

## Full dump (`scripts/tmdb-dump.ts`)

- Yearly sharding keeps every bucket under the 10k ceiling; a year that comes
  back at exactly 10,000 gets re-fetched month by month.
- Auth is `Bearer` — needs a v4 read access token, not the v3 key.
- Run: `TMDB_KEY=<v4 token> npx tsx scripts/tmdb-dump.ts` (writes `movies.json`;
  add a `dumpAll('tv')` call for `tvs.json`).
