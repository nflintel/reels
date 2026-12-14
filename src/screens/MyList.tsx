import Card from '../components/Card'
import Empty from '../components/Empty'
import Grid from '../components/Grid'
import { DownloadIcon } from '../components/Icons'
import { exportList, useList } from '../lib/list'

export default function MyList() {
  const { items, clear } = useList()

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 py-3">
        <h2 className="text-[15px]">
          My List <span className="font-normal text-muted">· {items.length}</span>
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn"
            onClick={exportList}
            disabled={!items.length}
            style={{ opacity: items.length ? 1 : 0.4 }}
          >
            <DownloadIcon size={12} /> Export JSON
          </button>
          {items.length > 0 ? (
            <button type="button" className="btn" onClick={clear}>
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <Empty text="Saved titles land here. Tap the bookmark on any poster." />
      ) : (
        <Grid>
          {items.map((i) => (
            <Card
              key={`${i.type}-${i.id}`}
              type={i.type}
              item={{
                id: i.id,
                title: i.title,
                poster_path: i.poster,
                release_date: i.year,
                overview: '',
                backdrop_path: null,
                vote_average: 0,
                vote_count: 0,
                original_language: '',
                genre_ids: [],
              }}
            />
          ))}
        </Grid>
      )}
    </div>
  )
}
