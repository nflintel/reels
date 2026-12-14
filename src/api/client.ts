import { useQuery } from '@tanstack/react-query'
import type { Params } from './types'

const TMDB_BASE = 'https://api.themoviedb.org/3'
/** Set VITE_API_BASE to use the local SQLite API instead of TMDB. */
const LOCAL_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')
const TIMEOUT_MS = 12_000
const TOKEN_RE = /^ey[\w-]+\.[\w-]+\.[\w-]+$/

export const usingLocalApi = LOCAL_BASE.length > 0

export class AuthError extends Error {
  readonly status = 401
  constructor() {
    super('credential rejected')
    this.name = 'AuthError'
  }
}
export class NoCredentialError extends Error {
  readonly status = 0
  constructor() {
    super('no credential')
    this.name = 'NoCredentialError'
  }
}
export class RateLimitError extends Error {
  readonly status = 429
  constructor(readonly retryAfter: number) {
    super('rate limited')
    this.name = 'RateLimitError'
  }
}

const rateBus = (() => {
  let until = 0
  const subs = new Set<(until: number) => void>()
  return {
    get until() {
      return until
    },
    raise(secs: number) {
      until = Date.now() + secs * 1000
      subs.forEach((f) => f(until))
    },
    subscribe(f: (until: number) => void) {
      subs.add(f)
      return () => {
        subs.delete(f)
      }
    },
  }
})()

export const rateLimit = rateBus
export const isToken = (c: string) => TOKEN_RE.test(c)

interface CallOpts {
  credential?: string
  signal?: AbortSignal
}

export async function tmdb<T>(path: string, params: Params = {}, opts: CallOpts = {}): Promise<T> {
  const cred = opts.credential
  if (!usingLocalApi && !cred) throw new NoCredentialError()

  const url = new URL((usingLocalApi ? LOCAL_BASE : TMDB_BASE) + path)
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  }

  const headers: Record<string, string> = { accept: 'application/json' }
  if (!usingLocalApi) {
    if (isToken(cred!)) headers.Authorization = `Bearer ${cred}`
    else url.searchParams.set('api_key', cred!)
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  const relay = () => ctrl.abort()
  opts.signal?.addEventListener('abort', relay)

  try {
    const res = await fetch(url, { headers, signal: ctrl.signal })
    if (res.status === 401 || res.status === 403) throw new AuthError()
    if (res.status === 429) {
      const secs = Number(res.headers.get('retry-after')) || 10
      rateBus.raise(secs)
      throw new RateLimitError(secs)
    }
    if (!res.ok) throw new Error(`API responded ${res.status}`)
    return (await res.json()) as T
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError' && !opts.signal?.aborted) {
      throw new Error('Request timed out after 12s')
    }
    throw err
  } finally {
    clearTimeout(timer)
    opts.signal?.removeEventListener('abort', relay)
  }
}

interface QueryOpts {
  credential: string
  enabled?: boolean
  staleTime?: number
}

export function useTmdb<T>(path: string, params: Params, opts: QueryOpts) {
  const { credential, enabled = true, staleTime = 60_000 } = opts
  return useQuery<T, Error>({
    queryKey: ['tmdb', path, params, credential],
    queryFn: ({ signal }) => tmdb<T>(path, params, { credential, signal }),
    enabled: enabled && (usingLocalApi || Boolean(credential)),
    staleTime,
    retry: (n, e) => (e instanceof RateLimitError ? n < 3 : n < 2),
    retryDelay: (n, e) =>
      e instanceof RateLimitError ? e.retryAfter * 1000 : Math.min(1000 * 2 ** n, 8000),
  })
}
