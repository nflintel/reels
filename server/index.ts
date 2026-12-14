/**
 * Read-only API over data/reel.db. Returns TMDB-shaped JSON so the client
 * needs no changes beyond its base URL.
 *
 *   TMDB_KEY=<optional, for providers/videos/credits> npm run dev:api
 */
import express from 'express'
import Database from 'better-sqlite3'
import { existsSync } from 'node:fs'

const PORT = Number(process.env.PORT ?? 8787)
const DB_PATH = process.env.DB_PATH ?? 'data/reel.db'
const KEY = process.env.TMDB_KEY ?? ''

if (!existsSync(DB_PATH)) {
  console.error(`no database at ${DB_PATH} — run npm run import:all first`)
  process.exit(1)
}

const db = new Database(DB_PATH, { readonly: true })
db.pragma('cache_size = -64000')

const app = express()
app.disable('x-powered-by')

app.use((_req, res, next) => {
  res.set('access-control-allow-origin', '*')
  res.set('cache-control', 'public, max-age=30')
  next()
})

const PAGE_SIZE = 20

const ORDER: Record<string, string> = {
  'popularity.desc': 'popularity DESC',
  'vote_average.desc': 'score DESC',
  'revenue.desc': 'popularity DESC',
  'primary_release_date.desc': 'released_on DESC',
  'first_air_date.desc': 'released_on DESC',
  'title.asc': 'title ASC',
  'name.asc': 'title ASC',
}

const COLS =
  'id, title, overview, poster_path, backdrop_path, score AS vote_average, votes AS vote_count, ' +
  'popularity, released_on, original_language'

function shape(row: any, type: string) {
  return {
    id: row.id,
    media_type: type,
    title: type === 'movie' ? row.title : undefined,
    name: type === 'tv' ? row.title : undefined,
    overview: row.overview ?? '',
    poster_path: row.poster_path,
    backdrop_path: row.backdrop_path,
    vote_average: row.vote_average ?? 0,
    vote_count: row.vote_count ?? 0,
    popularity: row.popularity ?? 0,
    original_language: row.original_language ?? '',
    genre_ids: [],
    ...(type === 'movie'
      ? { release_date: row.released_on }
      : { first_air_date: row.released_on }),
  }
}

app.get('/api/health', (_req, res) => {
  const n = db.prepare('SELECT COUNT(*) n FROM titles').get() as { n: number }
  res.json({ ok: true, titles: n.n })
})

app.get('/api/discover/:type', (req, res) => {
  const type = req.params.type === 'tv' ? 'tv' : 'movie'
  const page = Math.min(Math.max(Number(req.query.page ?? 1) || 1, 1), 500)
  const sort = ORDER[String(req.query.sort_by ?? 'popularity.desc')] ?? 'popularity DESC'
  const minVotes = Number(req.query['vote_count.gte'] ?? 20) || 0
  const genre = Number(req.query.with_genres) || null
  const gte = req.query['release_date.gte'] ?? req.query['first_air_date.gte'] ?? null
  const region = req.query.region ?? null

  const where = ['media_type = @type', 'votes >= @minVotes']
  const args: Record<string, unknown> = {
    type,
    minVotes,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  }

  if (gte) {
    where.push('released_on >= @gte')
    args.gte = gte
  }
  if (genre) {
    where.push(
      'EXISTS (SELECT 1 FROM title_genres g WHERE g.media_type = titles.media_type AND g.id = titles.id AND g.genre_id = @genre)',
    )
    args.genre = genre
  }

  const clause = where.join(' AND ')
  const total = (
    db.prepare(`SELECT COUNT(*) n FROM titles WHERE ${clause}`).get(args) as { n: number }
  ).n
  const rows = db
    .prepare(
      `SELECT ${COLS} FROM titles WHERE ${clause} ORDER BY ${sort} LIMIT @limit OFFSET @offset`,
    )
    .all(args) as any[]

  res.json({
    page,
    total_pages: Math.min(Math.ceil(total / PAGE_SIZE), 500),
    total_results: total,
    results: rows.map((r) => shape(r, type)),
    _source: 'sqlite',
    _ignored: region ? ['watch_region', 'with_watch_providers'] : [],
  })
})

function searchHandler(req: express.Request, res: express.Response) {
  const q = String(req.query.query ?? '').trim()
  const page = Math.min(Math.max(Number(req.query.page ?? 1) || 1, 1), 500)
  if (!q) return res.json({ page: 1, total_pages: 0, total_results: 0, results: [] })

  const rows = db
    .prepare(
      `SELECT t.id, t.media_type, t.title, t.overview, t.poster_path, t.backdrop_path,
              t.score AS vote_average, t.votes AS vote_count, t.popularity, t.released_on, t.original_language
       FROM titles_fts f JOIN titles t ON t.rowid = f.rowid
       WHERE titles_fts MATCH @q ORDER BY rank LIMIT @limit OFFSET @offset`,
    )
    .all({
      q: `${q.replace(/["]/g, '')}*`,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }) as any[]

  res.json({
    page,
    total_pages: 1,
    total_results: rows.length,
    results: rows.map((r) => shape(r, r.media_type)),
  })
}

app.get('/api/search', searchHandler)
// Alias: the client calls /search/multi, same as TMDB.
app.get('/api/search/multi', searchHandler)

/* ---------- enrichment (TMDB, cached) ---------- */

const cache = new Map<string, { at: number; body: unknown }>()

async function enrich(type: string, id: string) {
  if (!KEY)
    return { videos: { results: [] }, credits: { cast: [] }, 'watch/providers': { results: {} } }
  const hit = cache.get(`${type}/${id}`)
  if (hit && Date.now() - hit.at < 600_000) return hit.body as any

  const url = new URL(`https://api.themoviedb.org/3/${type}/${id}`)
  url.searchParams.set('append_to_response', 'videos,watch/providers,credits')
  const headers: Record<string, string> = { accept: 'application/json' }
  if (/^ey[\w-]+\.[\w-]+\.[\w-]+$/.test(KEY)) headers.Authorization = `Bearer ${KEY}`
  else url.searchParams.set('api_key', KEY)

  try {
    const res = await fetch(url, { headers })
    if (!res.ok) throw new Error(String(res.status))
    const body = await res.json()
    cache.set(`${type}/${id}`, { at: Date.now(), body })
    return body as any
  } catch {
    return { videos: { results: [] }, credits: { cast: [] }, 'watch/providers': { results: {} } }
  }
}

async function titleHandler(req: express.Request, res: express.Response) {
  const type = req.params.type === 'tv' ? 'tv' : 'movie'
  const row = db
    .prepare(`SELECT ${COLS} FROM titles WHERE media_type = ? AND id = ?`)
    .get(type, Number(req.params.id)) as any
  if (!row) return res.status(404).json({ message: 'not found' })

  const genres = db
    .prepare(
      'SELECT g.id, g.name FROM title_genres tg JOIN genres g ON g.id = tg.genre_id WHERE tg.media_type = ? AND tg.id = ?',
    )
    .all(type, row.id) as { id: number; name: string }[]

  const similar = db
    .prepare(
      `SELECT ${COLS} FROM titles
       WHERE media_type = @type AND id != @id
         AND EXISTS (SELECT 1 FROM title_genres g WHERE g.media_type = titles.media_type AND g.id = titles.id
                     AND g.genre_id IN (SELECT genre_id FROM title_genres WHERE media_type = @type AND id = @id))
       ORDER BY popularity DESC LIMIT 14`,
    )
    .all({ type, id: row.id }) as any[]

  const extra = await enrich(type, String(row.id))

  res.json({
    ...shape(row, type),
    runtime: undefined,
    status: undefined,
    genres,
    videos: extra.videos,
    credits: extra.credits,
    'watch/providers': extra['watch/providers'],
    similar: { results: similar.map((r) => shape(r, type)) },
  })
}

app.get('/api/title/:type/:id', titleHandler)
// Alias: the client calls /{movie|tv}/{id}, same as TMDB.
app.get('/api/:type(movie|tv)/:id', titleHandler)

// Seasons aren't in the dump: proxy TMDB when a key is set, else empty list.
app.get('/api/tv/:id/season/:n', async (req, res) => {
  const { id, n } = req.params
  if (!KEY) {
    return res.json({ id: Number(id), season_number: Number(n), episodes: [] })
  }
  const url = new URL(`https://api.themoviedb.org/3/tv/${id}/season/${n}`)
  const headers: Record<string, string> = { accept: 'application/json' }
  if (/^ey[\w-]+\.[\w-]+\.[\w-]+$/.test(KEY)) headers.Authorization = `Bearer ${KEY}`
  else url.searchParams.set('api_key', KEY)
  try {
    const r = await fetch(url, { headers })
    if (!r.ok) return res.status(r.status).json({ message: 'not found' })
    res.json(await r.json())
  } catch {
    res.json({ id: Number(id), season_number: Number(n), episodes: [] })
  }
})

app.get('/api/genre/:type/list', (req, res) => {
  const type = req.params.type === 'tv' ? 'tv' : 'movie'
  const rows = db
    .prepare(
      'SELECT DISTINCT g.id, g.name FROM genres g JOIN title_genres tg ON tg.genre_id = g.id WHERE tg.media_type = ? ORDER BY g.name',
    )
    .all(type)
  res.json({ genres: rows })
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(
    `reel api on http://127.0.0.1:${PORT} · ${DB_PATH}${KEY ? ' · enriched' : ' · no TMDB_KEY'}`,
  )
})
