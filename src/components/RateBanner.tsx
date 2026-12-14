import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { rateLimit } from '../api/client'

export default function RateBanner() {
  const [until, setUntil] = useState(rateLimit.until)
  const [left, setLeft] = useState(0)
  const client = useQueryClient()

  useEffect(() => rateLimit.subscribe(setUntil), [])

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [until])

  if (left <= 0) return null

  return (
    <div className="note-warn my-3.5 flex flex-wrap items-center justify-between gap-2.5">
      <span>TMDB is rate limiting requests. Backing off — retry in {left}s.</span>
      <button className="btn" onClick={() => void client.invalidateQueries()}>
        Retry now
      </button>
    </div>
  )
}
