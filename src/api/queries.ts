import type { MediaType, Params, SortKey } from './types'

export interface BrowseParams {
  sort: SortKey
  page: number
  region: string
  genre?: string
  providers?: number[]
}

export const browse = (
  type: MediaType,
  p: BrowseParams,
): { path: string; params: Params } => ({
  path: `/discover/${type}`,
  params: {
    sort_by: p.sort,
    page: p.page,
    watch_region: p.region,
    with_watch_providers: p.providers?.length ? p.providers.join('|') : undefined,
    with_genres: p.genre,
    'vote_count.gte': 20,
    ...(type === 'movie' ? { with_watch_monetization_types: 'flatrate' } : {}),
  },
})

export const unreleased = (region: string): { path: string; params: Params } => ({
  path: '/discover/movie',
  params: {
    sort_by: 'popularity.desc',
    page: 1,
    region,
    with_release_type: '2|3',
    'release_date.gte': new Date().toISOString().slice(0, 10),
  },
})

export const search = (query: string): { path: string; params: Params } => ({
  path: '/search/multi',
  params: { query, include_adult: 'false', page: 1 },
})

export const detail = (
  type: MediaType,
  id: string,
): { path: string; params: Params } => ({
  path: `/${type}/${id}`,
  params: { append_to_response: 'videos,watch/providers,credits,similar' },
})

export const season = (id: string, n: number): { path: string; params: Params } => ({
  path: `/tv/${id}/season/${n}`,
  params: {},
})

export const genreList = (type: MediaType): { path: string; params: Params } => ({
  path: `/genre/${type}/list`,
  params: {},
})
