import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { REGIONS, useSettings } from '../lib/settings'
import { GearIcon, SearchIcon } from './Icons'

const TABS: readonly { to: string; label: string }[] = [
  { to: '/', label: 'Movies' },
  { to: '/shows', label: 'Shows' },
  { to: '/unreleased', label: 'Unreleased' },
  { to: '/live', label: 'Live TV' },
  { to: '/list', label: 'My List' },
]

export default function Header() {
  const { region, setRegion } = useSettings()
  const [term, setTerm] = useState('')
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg pt-3">
      <div className="shell">
        <div className="flex items-center justify-between gap-2.5 pb-3">
          <NavLink
            to="/"
            className="flex items-center gap-2 text-xl font-semibold uppercase tracking-[0.14em]"
          >
            <span className="block h-2.5 w-2.5 rounded-sm bg-accent" />
            Reel
          </NavLink>

          <div className="relative max-w-[420px] flex-1">
            <SearchIcon
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
            />
            <input
              value={term}
              placeholder="Search titles…"
              aria-label="Search titles"
              onChange={(e) => {
                const v = e.target.value
                setTerm(v)
                navigate(v ? `/search?q=${encodeURIComponent(v)}` : '/')
              }}
              className="w-full rounded-full border border-line bg-surface py-2.5 pl-9 pr-3.5 text-[13px] outline-none focus:border-[#3a3f4b]"
            />
          </div>

          <select
            className="sel hidden shrink-0 xs:block"
            value={region}
            aria-label="Region"
            onChange={(e) => setRegion(e.target.value)}
          >
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.code}
              </option>
            ))}
          </select>

          <NavLink to="/settings" className="icon-btn" aria-label="Settings">
            <GearIcon />
          </NavLink>
        </div>

        <nav className="row-scroll flex gap-0.5 overflow-x-auto">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) => `tab ${isActive ? 'tab-on' : ''}`}
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
