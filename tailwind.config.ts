import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0b0e',
        surface: '#111318',
        surface2: '#171a21',
        line: '#22262f',
        ink: '#eceef3',
        muted: '#8b93a3',
        accent: '#f5a524',
        'accent-dim': '#3a2c12',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      fontWeight: { normal: '400', semibold: '600' },
      maxWidth: { shell: '1440px' },
      screens: { xs: '360px', sm: '520px', md: '760px', lg: '1000px', xl: '1280px', '2xl': '1440px' },
    },
  },
  plugins: [],
} satisfies Config
