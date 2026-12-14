import { useState } from 'react'
import type { Channel } from '../api/types'
import { TvIcon } from '../components/Icons'
import Player from '../components/Player'
import { CHANNEL_GROUPS } from '../lib/channels'

export default function Live() {
  const [active, setActive] = useState<Channel | null>(
    CHANNEL_GROUPS[0]?.channels[0] ?? null,
  )

  if (!active) return null

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 py-3">
        <h2 className="text-[15px]">Live TV</h2>
        <span className="text-[11.5px] text-[#6b7280]">Continuous public feeds</span>
      </div>

      <Player key={active.src} src={active.src} name={active.name} />

      {CHANNEL_GROUPS.map((group) => (
        <section key={group.group} className="pt-5">
          <h3 className="sec-h">{group.group}</h3>
          <div className="grid grid-cols-2 gap-3">
            {group.channels.map((ch) => (
              <button
                key={ch.name}
                type="button"
                className="block text-left"
                onClick={() => setActive(ch)}
              >
                <div
                  className={`grid aspect-video place-items-center rounded-lg border bg-surface2 ${
                    active.name === ch.name
                      ? 'border-accent text-accent'
                      : 'border-line text-muted'
                  }`}
                >
                  <TvIcon size={22} />
                </div>
                <div className="pt-2">
                  <div className="text-[12.5px] font-semibold">{ch.name}</div>
                  <div className="text-[11px] text-muted">{ch.description}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}

      <div className="h-8" />
    </div>
  )
}
