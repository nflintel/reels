import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { tmdb } from '../api/client'
import { BUNDLED_KEY, DEFAULT_CREDENTIAL } from './env'

const KEY = 'reel:settings'

export const REGIONS: readonly { code: string; name: string }[] = [
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'SE', name: 'Sweden' },
  { code: 'NO', name: 'Norway' },
  { code: 'DK', name: 'Denmark' },
  { code: 'FI', name: 'Finland' },
  { code: 'IE', name: 'Ireland' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'PT', name: 'Portugal' },
  { code: 'PL', name: 'Poland' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'AR', name: 'Argentina' },
  { code: 'JP', name: 'Japan' },
  { code: 'KR', name: 'South Korea' },
  { code: 'IN', name: 'India' },
  { code: 'ZA', name: 'South Africa' },
]

interface Stored {
  credential: string
  region: string
}

function load(): Stored {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Stored>
    return {
      credential: raw.credential ?? DEFAULT_CREDENTIAL,
      region: raw.region ?? 'US',
    }
  } catch {
    return { credential: DEFAULT_CREDENTIAL, region: 'US' }
  }
}

function persist(next: Stored) {
  localStorage.setItem(KEY, JSON.stringify(next))
}

export async function verifyCredential(credential: string): Promise<void> {
  await tmdb('/configuration', {}, { credential })
}

interface SettingsValue extends Stored {
  setCredential: (c: string) => void
  setRegion: (r: string) => void
  resetToBundled: () => void
}

const Ctx = createContext<SettingsValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Stored>(load)

  const setCredential = useCallback((credential: string) => {
    setState((prev) => {
      const next = { ...prev, credential }
      persist(next)
      return next
    })
  }, [])

  const setRegion = useCallback((region: string) => {
    setState((prev) => {
      const next = { ...prev, region }
      persist(next)
      return next
    })
  }, [])

  const resetToBundled = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, credential: BUNDLED_KEY }
      persist(next)
      return next
    })
  }, [])

  const value = useMemo(
    () => ({ ...state, setCredential, setRegion, resetToBundled }),
    [state, setCredential, setRegion, resetToBundled],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSettings(): SettingsValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useSettings outside SettingsProvider')
  return v
}
