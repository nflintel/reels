/**
 * Streams the NDJSON dump into SQLite with the columns Reel actually reads.
 * Idempotent: re-running updates rows instead of duplicating them.
 *
 *   npm run import -- data/movies.ndjson data/shows.ndjson
 */
import Database from 'better-sqlite3'
import { createReadStream, existsSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const argv = process.argv.slice(2)
const flag = (n: string) => argv.includes(`--${n}`)
const opt = (n: string, d: string) => {
  const i = argv.indexOf(`--${n}`)
  return i >= 0 && argv[i + 1] ? argv[i + 1]! : d
}

const files = argv.filter((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'))
const dbPath = opt('db', 'data/reel.db')
const batchSize = Math.max(100, Number(opt('batch', '2000')))
const limit = Number(opt('limit', '0')) || Infinity
const withFts = !flag('no-fts')

if (!files.length) {
  console.error('usage: npm run import -- <file.ndjson> [...]')
  process.exit(1)
}

mkdirSync(dirname(dbPath), { recursive: true })
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('synchronous = OFF')
db.pragma('cache_size = -64000')
db.pragma('temp_store = MEMORY')

db.exec(`
CREATE TABLE IF NOT EXISTS titles (
  id INTEGER NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('movie','tv')),
  title TEXT NOT NULL,
  original_title TEXT,
  year INTEGER,
  released_on TEXT,
  score REAL,
  votes INTEGER,
  popularity REAL,
  overview TEXT,
  poster_path TEXT,
  backdrop_path TEXT,
  original_language TEXT,
  adult INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (media_type, id)
);
CREATE INDEX IF NOT EXISTS idx_titles_browse ON titles (media_type, popularity DESC);
CREATE INDEX IF NOT EXISTS idx_titles_year ON titles (media_type, year);
CREATE INDEX IF NOT EXISTS idx_titles_score ON titles (media_type, score DESC);

CREATE TABLE IF NOT EXISTS genres (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS title_genres (
  media_type TEXT NOT NULL,
  id INTEGER NOT NULL,
  genre_id INTEGER NOT NULL,
  PRIMARY KEY (media_type, id, genre_id)
);
CREATE INDEX IF NOT EXISTS idx_title_genres ON title_genres (genre_id, media_type);
`)

if (withFts) {
  db.exec(`
CREATE VIRTUAL TABLE IF NOT EXISTS titles_fts USING fts5(
  title, overview, content='titles', content_rowid='rowid'
);
CREATE TRIGGER IF NOT EXISTS titles_ai AFTER INSERT ON titles BEGIN
  INSERT INTO titles_fts(rowid, title, overview) VALUES (new.rowid, new.title, new.overview);
END;
CREATE TRIGGER IF NOT EXISTS titles_ad AFTER DELETE ON titles BEGIN
  INSERT INTO titles_fts(titles_fts, rowid, title, overview) VALUES ('delete', old.rowid, old.title, old.overview);
END;
CREATE TRIGGER IF NOT EXISTS titles_au AFTER UPDATE ON titles BEGIN
  INSERT INTO titles_fts(titles_fts, rowid, title, overview) VALUES ('delete', old.rowid, old.title, old.overview);
  INSERT INTO titles_fts(rowid, title, overview) VALUES (new.rowid, new.title, new.overview);
END;
`)
}

const GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
}
const seedGenre = db.prepare('INSERT OR IGNORE INTO genres (id, name) VALUES (?, ?)')
db.transaction(() => {
  for (const [id, name] of Object.entries(GENRES)) seedGenre.run(Number(id), name)
})()

const upsert = db.prepare(`
INSERT INTO titles (id, media_type, title, original_title, year, released_on, score, votes,
                    popularity, overview, poster_path, backdrop_path, original_language, adult)
VALUES (@id, @media_type, @title, @original_title, @year, @released_on, @score, @votes,
        @popularity, @overview, @poster_path, @backdrop_path, @original_language, @adult)
ON CONFLICT (media_type, id) DO UPDATE SET
  title = excluded.title,
  original_title = excluded.original_title,
  year = excluded.year,
  released_on = excluded.released_on,
  score = excluded.score,
  votes = excluded.votes,
  popularity = excluded.popularity,
  overview = excluded.overview,
  poster_path = excluded.poster_path,
  backdrop_path = excluded.backdrop_path,
  original_language = excluded.original_language,
  adult = excluded.adult
`)
const clearGenres = db.prepare('DELETE FROM title_genres WHERE media_type = ? AND id = ?')
const addGenre = db.prepare(
  'INSERT OR IGNORE INTO title_genres (media_type, id, genre_id) VALUES (?, ?, ?)',
)

function row(raw: any) {
  const type = raw.media_type === 'tv' || raw.first_air_date !== undefined ? 'tv' : 'movie'
  const date: string = raw.release_date || raw.first_air_date || ''
  const title = raw.title || raw.name
  if (typeof raw.id !== 'number' || !title) return null
  return {
    id: raw.id,
    media_type: type,
    title,
    original_title: raw.original_title ?? raw.original_name ?? null,
    year: date ? Number(date.slice(0, 4)) || null : null,
    released_on: date || null,
    score: typeof raw.vote_average === 'number' ? raw.vote_average : null,
    votes: raw.vote_count ?? 0,
    popularity: raw.popularity ?? 0,
    overview: raw.overview ?? '',
    poster_path: raw.poster_path ?? null,
    backdrop_path: raw.backdrop_path ?? null,
    original_language: raw.original_language ?? null,
    adult: raw.adult ? 1 : 0,
    genre_ids: Array.isArray(raw.genre_ids) ? (raw.genre_ids as number[]) : [],
  }
}

let inserted = 0
let skipped = 0
let lines = 0
const started = Date.now()
let pending: ReturnType<typeof row>[] = []

const flush = db.transaction((rows: NonNullable<ReturnType<typeof row>>[]) => {
  for (const r of rows) {
    const { genre_ids, ...cols } = r
    upsert.run(cols)
    clearGenres.run(r.media_type, r.id)
    for (const g of genre_ids) addGenre.run(r.media_type, r.id, g)
  }
})

function commit() {
  if (!pending.length) return
  flush(pending as NonNullable<ReturnType<typeof row>>[])
  pending = []
}

for (const file of files) {
  if (!existsSync(file)) {
    console.error(`missing ${file}`)
    continue
  }
  const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity })
  for await (const line of rl) {
    if (!line.trim()) continue
    lines++
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      skipped++
      continue
    }
    const r = row(parsed)
    if (!r) {
      skipped++
      continue
    }
    pending.push(r)
    inserted++
    if (pending.length >= batchSize) commit()
    if (inserted >= limit) break
    if (inserted % 25000 === 0) {
      const rate = inserted / ((Date.now() - started) / 1000)
      console.error(`${inserted.toLocaleString()} rows · ${rate.toFixed(0)}/s`)
    }
  }
  commit()
  if (inserted >= limit) break
}
commit()

console.error('analyzing…')
db.pragma('optimize')
db.exec('ANALYZE')
if (withFts) db.exec("INSERT INTO titles_fts(titles_fts) VALUES('optimize')")
db.pragma('wal_checkpoint(TRUNCATE)')

const counts = db
  .prepare('SELECT media_type, COUNT(*) n FROM titles GROUP BY media_type')
  .all() as { media_type: string; n: number }[]

console.error('')
for (const c of counts) console.error(`  ${c.media_type}: ${c.n.toLocaleString()}`)
console.error(
  `read ${lines.toLocaleString()} lines, skipped ${skipped.toLocaleString()}, ${((Date.now() - started) / 1000).toFixed(1)}s`,
)
db.close()
