import { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'

export default function Player({ src, name }: { src: string; name: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    setError('')

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src
      return
    }

    if (!Hls.isSupported()) {
      setError('HLS playback is not supported in this browser.')
      return
    }

    const hls = new Hls({ lowLatencyMode: true, backBufferLength: 60 })
    hls.loadSource(src)
    hls.attachMedia(video)
    hls.on(Hls.Events.ERROR, (_evt, data) => {
      if (data.fatal) setError('Stream unavailable — try another channel.')
    })

    return () => hls.destroy()
  }, [src])

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-[10px] border border-line bg-black">
        <video
          ref={videoRef}
          controls
          autoPlay
          muted
          playsInline
          className="absolute inset-0 h-full w-full"
        />
        {error ? (
          <div className="absolute inset-0 grid place-items-center bg-bg/85 p-4 text-center text-xs text-[#f09aa0]">
            {error}
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-2.5 py-2.5">
        <div>
          <div className="text-[13px] font-semibold">{name}</div>
          <div className="text-[11.5px] text-[#6b7280]">HLS · adaptive bitrate</div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent">
          <span className="block h-1.5 w-1.5 rounded-full bg-accent" />
          Live
        </span>
      </div>
    </div>
  )
}
