import type { ReelCue } from './reels'
import { dissolve, shoot } from './shoot'

// The water does impressions. In every scene it looks like something else for
// as long as you watch: a leaking moon, a sleeping leopard, a folded wing.
// The settings live in bank13. This file has the words, the sound and the exits.
const act = shoot(
  {
    drift: 0.12,
    panArc: 1.4,
    tiltArc: 0.4,
    audioResponse: 18,
  },
  ['Opus 5.6', 'The Water Does Impressions'],
)

export const scenes = [
  act(
    'The Moon Has a Leak',
    'Full moon · Gold water',
    'The full moon sits on the cliff and pours out through a hole near the bottom. By morning it will be a crescent.',
    'Ambient drift',
    {
      theme: 'Amber',
      audioField: 12,
      audioRoar: 16,
      audioSpray: 12,
      audioDrops: 26,
      audioCrickets: 18,
      audioWf2080: 52,
      audioWf2080Sound: 2,
      audioWf2080Bright: -8,
      audioPanFord: 46,
      audioPanFordInterval: 0,
      audioPanFordBars: 4,
      audioPanFordNotes: 2,
    },
    dissolve(14, 4),
    ['full moon', 'night', 'gold', 'thread'],
  ),
]

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit }))
