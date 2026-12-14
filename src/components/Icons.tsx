interface IconProps {
  size?: number
  className?: string
}

const svg = (size: number, className: string | undefined) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true,
})

export const SearchIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <circle cx="11" cy="11" r="8" />
    <path d="M21 21l-4.3-4.3" />
  </svg>
)

export const GearIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00-1.2-2.9H3a2 2 0 110-4h.1a1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 002.9-1.2V3a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 001.2 2.9H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
  </svg>
)

export const BookmarkIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
  </svg>
)

export const PlayIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)} fill="currentColor" stroke="none">
    <path d="M5 3l14 9-14 9z" />
  </svg>
)

export const BackIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
)

export const ExternalIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
  </svg>
)

export const DownloadIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
  </svg>
)

export const FilmIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <rect x="2" y="3" width="20" height="18" rx="1" />
    <path d="M7 3v18M17 3v18M2 9h20M2 15h20" />
  </svg>
)

export const TvIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <rect x="2" y="7" width="20" height="13" rx="1" />
    <path d="M8 2l4 5 4-5" />
  </svg>
)

export const ClapIcon = ({ size = 16, className }: IconProps) => (
  <svg {...svg(size, className)}>
    <path d="M4 11h16v10H4zM4 7l16-4M8 6l2 4M13 5l2 4" />
  </svg>
)
