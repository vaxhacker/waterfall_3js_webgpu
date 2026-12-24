import type { ReelCue, ReelScene } from './reels'
import { shoot } from './shoot'
import type { SlideOptions } from './slides'

// Each of these has turned up where it does not belong: a hotel pool in the
// snow, a rowing boat on a burning lake. The pictures are set in bank14. The
// river stays low under the instruments, which share one G.
const lost = shoot(
  {
    audioRoot: 98,
    audioResponse: 20,
    audioField: 14,
    audioRoar: 12,
    audioSpray: 8,
    audioDrops: 4,
    audioLowCut: 180,
    audioDamping: 5000,
    audioPredelay: 24,
    audioPanFordRoot: 0,
  },
  ['Opus 5.6', 'Lost Property'],
)
/** The same bars, then down to black and up again. In a morph from or to
 * faster water the lava would speed up and flash. */
const dark = (bpm: number, bars: number): SlideOptions => ({
  mode: 'Fade',
  hold: (bars * 240) / bpm,
  out: 120 / bpm,
  in: 120 / bpm,
})

export const scenes: ReelScene[] = [
  lost(
    'Open All Winter',
    'Hotel pool · Lit water in falling snow',
    'The season ended in October. The lamps are on, the parasols are up, and the snow swims for free.',
    'Falls',
    {
      audioTempo: 72,
      tempo: 72,
      audioRoom: 2,
      audioSteel: 56,
      audioSteelMallet: 34,
      audioSteelRing: 1.9,
      audioSteelHits: 3,
      audioSteelReach: 6,
      audioPanFord: 34,
      audioPanFordInterval: 4,
      audioPanFordBars: 4,
      audioPanFordNotes: 2,
    },
    dark(72, 6),
    ['swimming pool', 'hotel', 'snow', 'night', 'parasols', 'steel pan'],
  ),
  lost(
    'Boat Hire Closes at Six',
    'Burning lava · Rowing skiff',
    'The skiff is wood and the lake is on fire. Please bring it back the way you found it.',
    'Falls',
    {
      liquid: 'Magma',
      audioTempo: 72,
      tempo: 72,
      audioFlame: 50,
      audioTimber: 46,
      audioEmbers: 34,
      audioPanFord: 38,
      audioPanFordInterval: 0,
      audioPanFordBars: 4,
      audioPanFordNotes: 2,
      audioWf2080: 28,
      audioWf2080Sound: 0,
      audioWf2080Bright: -18,
    },
    dark(72, 6),
    ['lava', 'fire', 'rowing boat', 'night', 'sine bass'],
  ),
]

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit }))
