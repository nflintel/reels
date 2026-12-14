import type { MediaType, OffersRaw, Provider } from './types'

const SEARCH: Record<number, (t: string) => string> = {
  8: (t) => `https://www.netflix.com/search?q=${encodeURIComponent(t)}`,
  9: (t) => `https://www.amazon.com/s?k=${encodeURIComponent(t)}&i=instant-video`,
  337: (t) => `https://www.disneyplus.com/search?q=${encodeURIComponent(t)}`,
  1899: (t) => `https://play.max.com/search?q=${encodeURIComponent(t)}`,
  15: (t) => `https://www.hulu.com/search?q=${encodeURIComponent(t)}`,
  350: (t) => `https://tv.apple.com/search?term=${encodeURIComponent(t)}`,
  531: (t) => `https://www.paramountplus.com/search/?q=${encodeURIComponent(t)}`,
  386: (t) => `https://www.peacocktv.com/search?q=${encodeURIComponent(t)}`,
}

export const FILTER_PROVIDERS: readonly { id: number; name: string }[] = [
  { id: 8, name: 'Netflix' },
  { id: 9, name: 'Prime Video' },
  { id: 337, name: 'Disney+' },
  { id: 1899, name: 'Max' },
  { id: 15, name: 'Hulu' },
  { id: 350, name: 'Apple TV+' },
  { id: 531, name: 'Paramount+' },
  { id: 386, name: 'Peacock' },
]

export const watchLink = (
  providerId: number,
  title: string,
  type: MediaType,
  id: number,
): string => SEARCH[providerId]?.(title) ?? `https://www.themoviedb.org/${type}/${id}/watch`

export interface Offers {
  flatrate: Provider[]
  free: Provider[]
  ads: Provider[]
}

export function splitOffers(
  results: Record<string, OffersRaw> | undefined,
  region: string,
): Offers {
  const r = results?.[region]
  return { flatrate: r?.flatrate ?? [], free: r?.free ?? [], ads: r?.ads ?? [] }
}

export const hasOffers = (o: Offers): boolean =>
  o.flatrate.length + o.free.length + o.ads.length > 0
