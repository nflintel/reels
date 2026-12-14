import type { Channel } from '../api/types'

export const CHANNEL_GROUPS: readonly { group: string; channels: Channel[] }[] = [
  {
    group: 'News',
    channels: [
      {
        name: 'Akamai Live',
        src: 'https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8',
        description: 'Rolling 24h news loop',
      },
      {
        name: 'Mux Newsroom',
        src: 'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8',
        description: 'Live desk coverage',
      },
    ],
  },
  {
    group: 'Movies',
    channels: [
      {
        name: 'Sintel',
        src: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
        description: 'Blender feature presentation',
      },
      {
        name: 'Tears of Steel',
        src: 'https://test-streams.mux.dev/test_001/stream.m3u8',
        description: 'Sci-fi short, uncut',
      },
    ],
  },
  {
    group: 'Nature',
    channels: [
      {
        name: 'Big Buck',
        src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        description: 'Woodland documentary loop',
      },
      {
        name: 'Bipbop HD',
        src: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
        description: 'Multi-bitrate nature reel',
      },
    ],
  },
  {
    group: 'Sports',
    channels: [
      {
        name: 'Arena Cam',
        src: 'https://test-streams.mux.dev/pts_shift/master.m3u8',
        description: 'Live arena angles',
      },
    ],
  },
]
