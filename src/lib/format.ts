import type { Title } from '../api/types'

export const IMG = 'https://image.tmdb.org/t/p/'

export type ImageWidth = 'w500' | 'w780' | 'w1280'

export const img = (path: string | null, width: ImageWidth): string | null =>
  path ? `${IMG}${width}${path}` : null

export const titleOf = (t: Title): string => t.title ?? t.name ?? 'Untitled'

export const dateOf = (t: Title): string => t.release_date ?? t.first_air_date ?? ''

export const yearOf = (t: Title): string => dateOf(t).slice(0, 4)

export const score = (v: number): string | null => (v > 0 ? v.toFixed(1) : null)

export const fmtDate = (d: string | null | undefined): string =>
  d
    ? new Date(`${d}T00:00:00`).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBA'
