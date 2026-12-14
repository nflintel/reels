/**
 * Full TMDB dump. Partitions the release timeline so no query hits the
 * 500-page ceiling, and splits any window that still does.
 *
 *   TMDB_KEY=<v3 key or v4 token> npm run dump -- --type movie
 *
 * Output is NDJSON, deduped by id, resumable after Ctrl-C.
 */
import { createWriteStream, existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const BASE = 'https://api.themoviedb.org/3'
const MAX_PAGES = 500
const TOKEN_RE = /^ey[\w-]+\.[\w-]+\.[\w-]+$/

type Kind = 'movie' | 'tv'
interface Window {
  gte: string
  lte: string
}

const argv = process.argv.slice(2)
const flag = (name: string) => argv.includes(`--${name}`)
const opt = (name: string, fallback: string) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 && argv[i + 1] ? argv[i + 1]! : fallback
}

const type = (opt('type', 'movie') === 'tv' ? 'tv' : 'movie') as Kind
const outPath = opt('out', `data/${type === 'movie' ? 'movies' : 'shows'}.ndjson`)
const statePath = `${outPath}.state.json`
const since = Number(opt('since', '1900'))
const until = Number(opt('until', String(new Date().getUTCFullYear() + 2)))
const minVotes = Number(opt('min-votes', '0'))
const concurrency = Math.max(1, Number(opt('concurrency', '4')))
const includeAdult = flag('include-adult')

const KEY = process.env.TMDB_KEY
if (!KEY) {
  console.error('TMDB_KEY is required (v3 key or v4 read token).')
  process.exit(1)
}
if (!Number.isFinite(since) || !Number.isFinite(until) || since > until) {
  console.error('Bad --since / --until range.')
  process.exit(1)
}

const dateField = type === 'movie' ? 'primary_release_date' : 'first_air_date'
const iso = (d: Date) => d.toISOString().slice(0, 10)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/* ---------- resume state ---------- */

const done = new Set<string>()
if (existsSync(statePath)) {
  try {
    const raw = JSON.parse(await readFile(statePath, 'utf8')) as { done?: string[] }
    for (const k of raw.done ?? []) done.add(k)
    console.error(`resuming — ${done.size} windows already complete`)
  } catch {
    console.error('state file unreadable, starting fresh')
  }
}

let stateDirty = false
const markDone = (key: string) => {
  done.add(key)
  stateDirty = true
}

let stopping = false
process.on('SIGINT', () => {
  if (stopping) process.exit(130)
  stopping = true
  console.error('\nfinishing current page, then saving state…')
})

async function saveState() {
  if (!stateDirty) return
  stateDirty = false
  await writeFile(statePath, JSON.stringify({ done: [...done] }))
}

/* ---------- http ---------- */

let requests = 0
let retries = 0

async function call(path: string, params: Record<string, string | number>) {
  const url = new URL(BASE + path)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))

  const headers: Record<string, string> = { accept: 'application/json' }
  if (TOKEN_RE.test(KEY!)) headers.Authorization = `Bearer ${KEY}`
  else url.searchParams.set('api_key', KEY!)

  for (let attempt = 0; attempt < 6; attempt++) {
    requests++
    const res = await fetch(url, { headers })

    if (res.status === 429) {
      const wait = Number(res.headers.get('retry-after')) || 5
      retries++
      console.error(`  429 — waiting ${wait}s`)
      await sleep(wait * 1000)
      continue
    }
    if (res.status >= 500) {
      retries++
      await sleep(1000 * 2 ** attempt)
      continue
    }
    if (res.status === 401) {
      console.error('401 — key rejected')
      process.exit(1)
    }
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    return res.json() as Promise<{
      page: number
      total_pages: number
      total_results: number
      results: any[]
    }>
  }
  throw new Error(`gave up on ${url}`)
}

/* ---------- collection ---------- */

await mkdir(dirname(outPath), { recursive: true })
const stream = createWriteStream(outPath, { flags: 'a' })
const seen = new Set<number>()
let written = 0

function emit(rows: any[]) {
  let chunk = ''
  for (const row of rows) {
    if (seen.has(row.id)) continue
    seen.add(row.id)
    chunk += JSON.stringify(row) + '\n'
    written++
  }
  if (chunk) stream.write(chunk)
}

const baseParams = () => ({
  sort_by: 'popularity.desc',
  include_adult: String(includeAdult),
  'vote_count.gte': minVotes,
})

function subWindows(start: Date, depth: number): Window[] {
  const y = start.getUTCFullYear()
  const m = start.getUTCMonth()
  if (depth === 0) {
    return Array.from({ length: 12 }, (_, i) => ({
      gte: iso(new Date(Date.UTC(y, i, 1))),
      lte: iso(new Date(Date.UTC(y, i + 1, 0))),
    }))
  }
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return Array.from({ length: days }, (_, i) => {
    const d = iso(new Date(Date.UTC(y, m, i + 1)))
    return { gte: d, lte: d }
  })
}

const SORTS = ['popularity.desc', 'vote_average.desc', 'revenue.desc', 'primary_release_date.desc']

async function collectWindow(w: Window, depth: number): Promise<void> {
  if (stopping) return
  const key = `${w.gte}..${w.lte}`
  if (done.has(key)) return

  const params = { ...baseParams(), [`${dateField}.gte`]: w.gte, [`${dateField}.lte`]: w.lte }
  const first = await call(`/discover/${type}`, { ...params, page: 1 })

  if (first.total_pages > MAX_PAGES && depth < 3) {
    const start = new Date(`${w.gte}T00:00:00Z`)
    for (const sub of subWindows(start, depth)) await collectWindow(sub, depth + 1)
    markDone(key)
    await saveState()
    return
  }

  if (first.total_pages > MAX_PAGES) {
    // A single day overflowing 10k titles — slice by sort order instead.
    for (const sort of SORTS) {
      if (stopping) return
      for (let p = 1; p <= MAX_PAGES; p++) {
        const page = await call(`/discover/${type}`, { ...params, sort_by: sort, page: p })
        emit(page.results)
        if (page.page >= page.total_pages) break
        if (p % concurrency === 0) await sleep(60)
      }
    }
    markDone(key)
    await saveState()
    return
  }

  emit(first.results)
  const last = Math.min(first.total_pages, MAX_PAGES)
  for (let start = 2; start <= last; start += concurrency) {
    if (stopping) return
    const batch = Array.from(
      { length: Math.min(concurrency, last - start + 1) },
      (_, i) => start + i,
    )
    const pages = await Promise.all(
      batch.map((p) => call(`/discover/${type}`, { ...params, page: p })),
    )
    for (const page of pages) emit(page.results)
    await sleep(60)
  }
  markDone(key)
  await saveState()
}

/* ---------- run ---------- */

const started = Date.now()
console.error(`dumping ${type} ${since}–${until} → ${outPath}`)

for (let y = since; y <= until; y++) {
  if (stopping) break
  const before = written
  await collectWindow({ gte: `${y}-01-01`, lte: `${y}-12-31` }, 0)
  const elapsed = (Date.now() - started) / 1000
  console.error(
    `${y}: +${written - before} · total ${written} · ${requests} req · ${retries} retries · ${elapsed.toFixed(0)}s`,
  )
}

stream.end()
await saveState()

console.error(`\ndone — ${written} unique titles in ${outPath}`)
console.error(`requests ${requests}, retries ${retries}`)
