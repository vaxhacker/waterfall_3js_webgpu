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
  act(
    'The River Practices Its Loops',
    'White pool · One line of ink',
    'One line of black ink, one long row of loops. Nobody has taught it the rest of the alphabet.',
    'Rain glass',
    {
      theme: 'Polar',
      liquid: 'Honey',
      audioField: 10,
      audioRoar: 8,
      audioSpray: 6,
      audioDrops: 18,
      audioSankyoku: 92,
      audioSankyokuCycle: 8,
      audioSankyokuKotoPulses: 9,
      audioSankyokuKotoRests: 3,
      audioSankyokuKotoMix: 84,
      audioSankyokuShamisenPulses: 0,
      audioSankyokuFlutePulses: 0,
      audioSankyokuSeed: 144,
      audioSankyokuRange: 6,
      audioSankyokuEvolve: 30,
      audioTempo: 76,
      tempo: 76,
    },
    dissolve(15, 4),
    ['ink', 'handwriting', 'paper', 'white'],
  ),
  act(
    'The Leopard Is Asleep',
    'Cavern · Lamp behind torn water',
    'A lamp behind the fall finds every hole in it. The spots run down the back of something very large that breathes and does not wake.',
    'Drones',
    {
      theme: 'Amber',
      audioField: 8,
      audioRoar: 18,
      audioSpray: 10,
      audioDrops: 6,
      audioCrickets: 34,
      audioDidgeridoo: 58,
      audioDidgeridooVowel: 14,
      audioDidgeridooBreath: 72,
      audioDidgeridooLips: 30,
      audioDidgeridooPulses: 3,
      audioDidgeridooAccents: 18,
      audioTempo: 72,
      tempo: 72,
    },
    dissolve(13, 4),
    ['cave', 'lamplight', 'spots', 'surges'],
  ),
]

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit }))
