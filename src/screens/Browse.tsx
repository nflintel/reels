import { useEffect, useMemo, useRef, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { tmdb, useTmdb } from '../api/client'
import { FILTER_PROVIDERS } from '../api/providers'
import { browse, genreList } from '../api/queries'
import type { Genre, MediaType, Paged, SortKey, Title } from '../api/types'
import AuthGate from '../components/AuthGate'
import Card from '../components/Card'
import Empty from '../components/Empty'
import Grid from '../components/Grid'
import RateBanner from '../components/RateBanner'
import Skeleton from '../components/Skeleton'
import { useSettings } from '../lib/settings'

const SORTS: Record<MediaType, readonly [SortKey, string][]> = {
  movie: [
    ['popularity.desc', 'Most popular'],
    ['vote_average.desc', 'Highest rated'],
    ['revenue.desc', 'Biggest gross'],
    ['primary_release_date.desc', 'Newest'],
    ['title.asc', 'A–Z'],
  ],
  tv: [
    ['popularity.desc', 'Most popular'],
    ['vote_average.desc', 'Highest rated'],
    ['first_air_date.desc', 'Newest'],
    ['name.asc', 'A–Z'],
  ],
}

export default function Browse({ type }: { type: MediaType }) {
  const { region, credential } = useSettings()
  const [genre, setGenre] = useState('')
  const [sort, setSort] = useState<SortKey>('popularity.desc')
  const [providers, setProviders] = useState<number[]>([])
  const sentinel = useRef<HTMLDivElement>(null)

  const { data: genreData } = useTmdb<{ genres: Genre[] }>(genreList(type).path, {}, {
    credential,
    staleTime: 86_400_000,
  })

  useEffect(() => setGenre(''), [type])

  const request = useMemo(
    () => browse(type, { sort, page: 1, region, genre, providers }),
    [type, sort, region, genre, providers],
  )

  const query = useInfiniteQuery({
    queryKey: ['discover', type, request.params, credential],
    queryFn: ({ pageParam, signal }) =>
      tmdb<Paged<Title>>(
        request.path,
        { ...request.params, page: pageParam },
        { credential, signal },
      ),
    initialPageParam: 1,
    getNextPageParam: (last, all) =>
      last.page < Math.min(last.total_pages, all.length + 3) ? last.page + 1 : undefined,
  })

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query

  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasNextPage) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !isFetchingNextPage) void fetchNextPage()
      },
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const rows = useMemo(() => query.data?.pages.flatMap((p) => p.results) ?? [], [query.data])

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 py-3">
        <select
          className="sel"
          value={genre}
          aria-label="Genre"
          onChange={(e) => setGenre(e.target.value)}
        >
          <option value="">All genres</option>
          {(genreData?.genres ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          className="sel"
          value={sort}
          aria-label="Sort"
          onChange={(e) => setSort(e.target.value as SortKey)}
        >
          {SORTS[type].map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="sel"
          onClick={() => setProviders([])}
          style={{ opacity: providers.length ? 1 : 0.4 }}
        >
          Reset
        </button>
      </div>

      <div className="row-scroll flex gap-[7px] overflow-x-auto pb-3">
        {FILTER_PROVIDERS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={providers.includes(p.id)}
            className={`chip ${providers.includes(p.id) ? 'chip-on' : ''}`}
            onClick={() =>
              setProviders((cur) =>
                cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id],
              )
            }
          >
            {p.name}
          </button>
        ))}
      </div>

      <RateBanner />

      <AuthGate error={query.error}>
        {query.isLoading ? <Skeleton /> : null}
        {query.error && !query.isLoading ? (
          <div className="note-err my-3.5">{query.error.message}</div>
        ) : null}
        {query.data && rows.length === 0 ? (
          <Empty text="Nothing matches those filters in this region." />
        ) : null}
        {rows.length > 0 ? (
          <Grid>
            {rows.map((item, i) => (
              <Card key={`${item.id}-${i}`} item={item} type={type} />
            ))}
          </Grid>
        ) : null}
        <div ref={sentinel} className="h-px" />
        {isFetchingNextPage ? (
          <div className="pb-8 text-center text-xs text-muted">Loading more…</div>
        ) : null}
      </AuthGate>
    </div>
  )
}
