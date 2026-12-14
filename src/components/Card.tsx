import { Link } from 'react-router-dom'
import type { MediaType, Title } from '../api/types'
import { img, score, titleOf, yearOf } from '../lib/format'
import { useList } from '../lib/list'
import { BookmarkIcon } from './Icons'

interface Props {
  item: Title
  type: MediaType
  badge?: string
}

export default function Card({ item, type, badge }: Props) {
  const { has, toggle } = useList()
  const title = titleOf(item)
  const year = yearOf(item)
  const rating = score(item.vote_average)
  const saved = has(item.id, type)
  const poster = img(item.poster_path, 'w500')

  return (
    <Link to={`/title/${type}/${item.id}`} className="group block text-left">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-line bg-surface2 group-hover:border-[#3a3f4b]">
        {poster ? (
          <img src={poster} alt={title} loading="lazy" className="h-full w-full object-cover" />
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-bg/95 to-transparent" />
        {badge ? (
          <div className="absolute left-1.5 top-1.5 rounded-[5px] border border-line bg-bg/85 px-1.5 py-0.5 text-[10px] font-semibold text-accent backdrop-blur">
            {badge}
          </div>
        ) : null}
        {rating ? (
          <div className="absolute right-1.5 top-1.5 rounded-[5px] bg-bg/85 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
            {rating}
          </div>
        ) : null}
        <button
          type="button"
          aria-label={saved ? 'Remove from My List' : 'Save to My List'}
          aria-pressed={saved}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggle({ id: item.id, type, title, poster: item.poster_path, year })
          }}
          className={`absolute bottom-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full border border-line bg-bg/80 text-muted transition-opacity ${
            saved ? 'border-accent text-accent opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <BookmarkIcon size={13} />
        </button>
      </div>
      <div className="px-0.5 pt-2">
        <div className="line-clamp-2 text-[12.5px] font-semibold leading-snug">{title}</div>
        <div className="mt-0.5 text-[11px] text-muted">{year || '—'}</div>
      </div>
    </Link>
  )
}
