import { Link } from 'react-router-dom'
import { useTmdb } from '../api/client'
import { unreleased } from '../api/queries'
import type { Paged, Title } from '../api/types'
import AuthGate from '../components/AuthGate'
import Card from '../components/Card'
import Empty from '../components/Empty'
import Grid from '../components/Grid'
import { ClapIcon } from '../components/Icons'
import RateBanner from '../components/RateBanner'
import Skeleton from '../components/Skeleton'
import { fmtDate, img, score, titleOf } from '../lib/format'
import { useSettings } from '../lib/settings'

export default function Unreleased() {
  const { region, credential } = useSettings()
  const request = unreleased(region)
  const query = useTmdb<Paged<Title>>(request.path, request.params, {
    credential,
    staleTime: 300_000,
  })

  const [hero, ...rest] = query.data?.results ?? []

  return (
    <div>
      <div className="py-3 text-[11.5px] text-[#6b7280]">
        Upcoming theatrical and limited releases in {region}, ranked by popularity.
      </div>

      <RateBanner />

      <AuthGate error={query.error}>
        {query.isLoading ? <Skeleton /> : null}

        {hero ? (
          <Link
            to={`/title/movie/${hero.id}`}
            className="relative mt-4 block overflow-hidden rounded-xl border border-line bg-surface2"
          >
            {hero.backdrop_path ? (
              <img
                src={img(hero.backdrop_path, 'w1280') ?? ''}
                alt=""
                className="aspect-video w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-bg/5" />
            <div className="absolute inset-x-0 bottom-0 p-3.5 sm:max-w-[620px] sm:p-6">
              <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-[5px] bg-accent px-2 py-1 text-[11px] font-semibold text-[#101010]">
                <ClapIcon size={11} /> {fmtDate(hero.release_date)}
              </div>
              <h2 className="mb-1.5 text-xl leading-tight sm:text-[28px]">{titleOf(hero)}</h2>
              <div className="mb-2.5 text-xs text-muted">
                {score(hero.vote_average) ? `${score(hero.vote_average)} score · ` : ''}
                {hero.original_language.toUpperCase()}
              </div>
              <p className="line-clamp-2 max-w-[760px] text-[13.5px] leading-relaxed text-[#c3c8d2]">
                {hero.overview || 'No synopsis yet.'}
              </p>
            </div>
          </Link>
        ) : null}

        {query.data && !hero ? <Empty text="No upcoming releases for this region." /> : null}

        {rest.length > 0 ? (
          <div className="pt-5">
            <Grid>
              {rest.map((item) => (
                <Card key={item.id} item={item} type="movie" badge={fmtDate(item.release_date)} />
              ))}
            </Grid>
          </div>
        ) : null}
      </AuthGate>
    </div>
  )
}
