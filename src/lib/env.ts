/** Demo key so a fresh clone runs with zero setup. Replace via VITE_TMDB_KEY. */
export const BUNDLED_KEY = 'a3a090a94b3c4a8fce9764e3697bc98f'

export const DEFAULT_CREDENTIAL = import.meta.env.VITE_TMDB_KEY?.trim() || BUNDLED_KEY
