import { FilmIcon } from './Icons'

export default function Empty({ text }: { text: string }) {
  return (
    <div className="px-4 py-14 text-center text-[13px] text-muted">
      <FilmIcon size={30} className="mx-auto mb-3 opacity-35" />
      <div>{text}</div>
    </div>
  )
}
