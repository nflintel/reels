export default function Footer() {
  return (
    <div className="shell">
      <footer className="flex flex-wrap justify-between gap-3.5 border-t border-line py-5 text-[11.5px] text-[#6b7280]">
        <span>Reel · live data from TMDB</span>
        <span>{new Date().getFullYear()}</span>
      </footer>
    </div>
  )
}
