import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTmdb } from '../api/client'
import { hasOffers, splitOffers, watchLink } from '../api/providers'
import { detail, season } from '../api/queries'
import type { Detail as DetailType, MediaType, Provider, SeasonDetail } from '../api/types'
import AuthGate from '../components/AuthGate'
import Card from '../components/Card'
import { BackIcon, ExternalIcon, PlayIcon } from '../components/Icons'
import RateBanner from '../components/RateBanner'
import { fmtDate, img, score, titleOf, yearOf } from '../lib/format'
import { useList } from '../lib/list'
import { useSettings } from '../lib/settings'

export default function Detail() {
  const { type = 'movie', id = '' } = useParams()
  const mediaType: MediaType = type === 'tv' ? 'tv' : 'movie'
  const { region, credential } = useSettings()
  const navigate = useNavigate()
  const { has, toggle } = useList()
  const [seasonNo, setSeasonNo] = useState(1)

  const request = detail(mediaType, id)
  const query = useTmdb<DetailType>(request.path, request.params, {
    credential,
    staleTime: 120_000,
  })

  const seasonReq = season(id, seasonNo)
  const seasonQuery = useTmdb<SeasonDetail>(seasonReq.path, seasonReq.params, {
    credential,
    enabled: mediaType === 'tv',
  })

  const data = query.data

  const trailer = useMemo(() => {
    const list = (data?.videos.results ?? []).filter((v) => v.site === 'YouTube')
    return list.find((v) => v.type === 'Trailer') ?? list[0]
  }, [data])

  useEffect(() => {
    if (!data || mediaType !== 'tv') return
    const first = data.seasons?.find((s) => s.season_number > 0)
    if (first) setSeasonNo(first.season_number)
  }, [data, mediaType])

  if (!data) {
    return (
      <div>
        <RateBanner />
        <AuthGate error={query.error}>
          <div className="my-4 h-[46vw] max-h-[520px] animate-pulse bg-surface2" />
        </AuthGate>
      </div>
    )
  }

  const title = titleOf(data)
  const offers = splitOffers(data['watch/providers'].results, region)
  const saved = has(data.id, mediaType)

  const offerButton = (p: Provider, kind: 'flatrate' | 'free' | 'ads') => (
    <a
      key={`${kind}-${p.provider_id}`}
      href={watchLink(p.provider_id, title, mediaType, data.id)}
      target="_blank"
      rel="noreferrer"
      className={`btn ${kind === 'flatrate' ? 'btn-primary' : ''}`}
    >
      <img
        src={img(p.logo_path, 'w500') ?? ''}
        alt=""
        className="h-4 w-4 rounded-sm object-cover"
      />
      {p.provider_name}
      {kind !== 'flatrate' ? ` · ${kind}` : ''}
      <ExternalIcon size={12} />
    </a>
  )

  return (
    <div>
      <RateBanner />
      <AuthGate error={query.error}>
        <div className="relative -mx-3.5 overflow-hidden bg-surface2 sm:-mx-5 lg:-mx-8">
          {data.backdrop_path ? (
            <img
              src={img(data.backdrop_path, 'w1280') ?? ''}
              alt=""
              className="max-h-[520px] w-full object-cover max-md:aspect-video md:aspect-[21/9]"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/45 to-bg/15" />
        </div>

        <div className="relative -mt-6 sm:-mt-[120px] sm:flex sm:items-end sm:gap-5">
          <button
            type="button"
            className="icon-btn mb-3"
            aria-label="Back"
            onClick={() => navigate(-1)}
          >
            <BackIcon />
          </button>

          {data.poster_path ? (
            <div className="hidden w-[150px] shrink-0 overflow-hidden rounded-lg border border-line sm:block">
              <img src={img(data.poster_path, 'w500') ?? ''} alt={title} className="w-full" />
            </div>
          ) : null}

          <div className="min-w-0">
            <h1 className="mb-2 text-2xl leading-tight sm:text-[34px]">{title}</h1>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
              {yearOf(data) ? <span>{yearOf(data)}</span> : null}
              {score(data.vote_average) ? (
                <span className="pill border-accent-dim bg-accent-dim text-accent">
                  {score(data.vote_average)} / 10
                </span>
              ) : null}
              {data.runtime ? <span>{data.runtime} min</span> : null}
              {data.number_of_seasons ? (
                <span>
                  {data.number_of_seasons} season{data.number_of_seasons > 1 ? 's' : ''}
                </span>
              ) : null}
              {data.status ? <span>{data.status}</span> : null}
              <button
                type="button"
                className={`pill ${saved ? 'border-accent text-accent' : ''}`}
                aria-pressed={saved}
                onClick={() =>
                  toggle({
                    id: data.id,
                    type: mediaType,
                    title,
                    poster: data.poster_path,
                    year: yearOf(data),
                  })
                }
              >
                {saved ? 'Saved' : 'Save'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {data.genres.map((g) => (
                <span key={g.id} className="pill">
                  {g.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 py-3.5">
          {trailer ? (
            <a className="btn btn-primary" href="#trailer">
              <PlayIcon size={12} /> Trailer
            </a>
          ) : null}
          <a
            className="btn"
            href={`https://www.themoviedb.org/${mediaType}/${data.id}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalIcon size={12} /> TMDB
          </a>
        </div>

        <section className="pt-5">
          <h3 className="sec-h">Synopsis</h3>
          <p className="max-w-[760px] text-[13.5px] leading-relaxed text-[#c3c8d2]">
            {data.overview || 'No synopsis available.'}
          </p>
        </section>

        <section className="pt-5">
          <h3 className="sec-h">Watch in {region}</h3>
          {hasOffers(offers) ? (
            <div className="flex flex-wrap gap-2">
              {offers.flatrate.map((p) => offerButton(p, 'flatrate'))}
              {offers.free.map((p) => offerButton(p, 'free'))}
              {offers.ads.map((p) => offerButton(p, 'ads'))}
            </div>
          ) : (
            <>
              <p className="mb-2 text-[11.5px] text-[#6b7280]">
                No {region} offers tracked. Open TMDB to check other services.
              </p>
              <a
                className="btn"
                href={`https://www.themoviedb.org/${mediaType}/${data.id}/watch`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalIcon size={12} /> Where to watch
              </a>
            </>
          )}
        </section>

        {trailer ? (
          <section className="pt-5" id="trailer">
            <h3 className="sec-h">Trailer</h3>
            <div className="relative aspect-video overflow-hidden rounded-[10px] border border-line bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${trailer.key}?rel=0`}
                title={`${title} trailer`}
                allow="accelerometer;autoplay;encrypted-media;picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </section>
        ) : null}

        {mediaType === 'tv' && data.seasons?.length ? (
          <section className="pt-5">
            <h3 className="sec-h">Episodes</h3>
            <select
              className="sel mb-2.5"
              value={seasonNo}
              aria-label="Season"
              onChange={(e) => setSeasonNo(Number(e.target.value))}
            >
              {data.seasons
                .filter((s) => s.season_number > 0)
                .map((s) => (
                  <option key={s.season_number} value={s.season_number}>
                    Season {s.season_number} · {s.episode_count} episodes
                  </option>
                ))}
            </select>
            {seasonQuery.isLoading ? (
              <div className="h-20 animate-pulse rounded-lg bg-surface2" />
            ) : null}
            {(seasonQuery.data?.episodes ?? []).map((ep) => (
              <div key={ep.id} className="flex gap-3 border-b border-line py-2.5">
                <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-surface2">
                  {ep.still_path ? (
                    <img
                      src={img(ep.still_path, 'w500') ?? ''}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="mb-1 text-[12.5px] font-semibold">
                    {ep.episode_number}. {ep.name}
                  </div>
                  <div className="line-clamp-3 text-xs leading-relaxed text-muted">
                    {ep.overview || 'No description.'}
                  </div>
                  <div className="mt-1 text-[11px] text-[#6b7280]">
                    {fmtDate(ep.air_date)}
                    {ep.runtime ? ` · ${ep.runtime} min` : ''}
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {data.credits.cast.length > 0 ? (
          <section className="pt-5">
            <h3 className="sec-h">Cast</h3>
            <div className="row-scroll flex gap-3 overflow-x-auto pb-1.5">
              {data.credits.cast.slice(0, 14).map((c) => (
                <div key={c.credit_id} className="w-[78px] shrink-0 text-center">
                  <div className="h-[78px] w-[78px] overflow-hidden rounded-full border border-line bg-surface2">
                    {c.profile_path ? (
                      <img
                        src={img(c.profile_path, 'w500') ?? ''}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="mt-1.5 text-[11px] leading-tight">{c.name}</div>
                  <div className="text-[10.5px] leading-tight text-muted">{c.character}</div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {data.similar.results.length > 0 ? (
          <section className="pt-5">
            <h3 className="sec-h">More like this</h3>
            <div className="rail">
              {data.similar.results.slice(0, 14).map((s) => (
                <div key={s.id} className="w-[118px] shrink-0 sm:w-[140px]">
                  <Card item={s} type={mediaType} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <div className="pb-6">
          <Link className="btn" to="/">
            Browse more
          </Link>
        </div>
      </AuthGate>
    </div>
  )
}
