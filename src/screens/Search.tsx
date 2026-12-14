import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTmdb } from '../api/client'
import { search } from '../api/queries'
import type { Paged, Title } from '../api/types'
import AuthGate from '../components/AuthGate'
import Card from '../components/Card'
import Empty from '../components/Empty'
import Grid from '../components/Grid'
import RateBanner from '../components/RateBanner'
import Skeleton from '../components/Skeleton'
import { useSettings } from '../lib/settings'

export default function Search() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { credential } = useSettings()
  const committed = params.get('q') ?? ''
  const [term, setTerm] = useState(committed)

  useEffect(() => setTerm(committed), [committed])

  useEffect(() => {
    if (term === committed) return
    const id = setTimeout(() => {
      navigate(term ? `/search?q=${encodeURIComponent(term)}` : '/search', { replace: true })
    }, 350)
    return () => clearTimeout(id)
  }, [term, committed, navigate])

  const request = search(committed)
  const query = useTmdb<Paged<Title>>(request.path, request.params, {
    credential,
    enabled: committed.trim().length > 0,
  })

  const rows = (query.data?.results ?? []).filter(
    (r) => r.media_type === 'movie' || r.media_type === 'tv',
  )

  return (
    <div>
      <div className="py-3">
        <h2 className="text-[15px]">{committed ? `Results for “${committed}”` : 'Search'}</h2>
      </div>
      <RateBanner />
      <AuthGate error={query.error}>
        {!committed.trim() ? <Empty text="Start typing to search movies and shows." /> : null}
        {query.isLoading ? <Skeleton /> : null}
        {query.data && rows.length === 0 ? <Empty text="No titles found." /> : null}
        {rows.length > 0 ? (
          <Grid>
            {rows.map((item) => (
              <Card
                key={`${item.media_type}-${item.id}`}
                item={item}
                type={item.media_type === 'tv' ? 'tv' : 'movie'}
              />
            ))}
          </Grid>
        ) : null}
      </AuthGate>
    </div>
  )
}
