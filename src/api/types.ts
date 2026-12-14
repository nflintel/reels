export type MediaType = 'movie' | 'tv'

export type SortKey =
  | 'popularity.desc'
  | 'vote_average.desc'
  | 'revenue.desc'
  | 'primary_release_date.desc'
  | 'first_air_date.desc'
  | 'title.asc'
  | 'name.asc'

export type ParamValue = string | number | boolean | undefined | null
export type Params = Record<string, ParamValue>

export interface Provider {
  provider_id: number
  provider_name: string
  logo_path: string
}

export interface OffersRaw {
  link?: string
  flatrate?: Provider[]
  free?: Provider[]
  ads?: Provider[]
}

export interface Title {
  id: number
  media_type?: MediaType
  title?: string
  name?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  release_date?: string
  first_air_date?: string
  original_language: string
  genre_ids: number[]
}

export interface CastMember {
  credit_id: string
  name: string
  character: string
  profile_path: string | null
}

export interface Video {
  key: string
  site: string
  type: string
}

export interface SeasonRef {
  season_number: number
  episode_count: number
}

export interface Detail extends Title {
  runtime?: number
  number_of_seasons?: number
  status?: string
  genres: { id: number; name: string }[]
  seasons?: SeasonRef[]
  videos: { results: Video[] }
  credits: { cast: CastMember[] }
  similar: { results: Title[] }
  'watch/providers': { results: Record<string, OffersRaw> }
}

export interface Episode {
  id: number
  episode_number: number
  name: string
  overview: string
  air_date: string | null
  runtime: number | null
  still_path: string | null
}

export interface SeasonDetail {
  season_number: number
  episodes: Episode[]
}

export interface Genre {
  id: number
  name: string
}

export interface Paged<T> {
  page: number
  total_pages: number
  results: T[]
}

export interface Channel {
  name: string
  src: string
  description: string
}
