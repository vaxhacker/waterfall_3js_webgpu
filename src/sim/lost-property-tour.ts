import type { ReelCue, ReelScene } from './reels'
import { dissolve, shoot } from './shoot'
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
/** Stay for whole bars and leave over one more. */
const stay = (bpm: number, bars: number) => dissolve((bars * 240) / bpm, 240 / bpm)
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
  lost(
    'From the Next Bird Up',
    'Basalt needles · Scarlet macaws from above',
    'Six metres below you a macaw crosses the river, and the next one is already on its way. None of them look up.',
    'Falls',
    {
      audioTempo: 84,
      tempo: 84,
      audioField: 34,
      audioRoar: 26,
      audioMacaw: 74,
      audioMacawChance: 60,
      audioEuclid: 64,
      audioRing1Voice: 6,
      audioRing1Steps: 16,
      audioRing1Pulses: 5,
      audioRing1Level: 84,
      audioRing2Voice: 5,
      audioRing2Steps: 16,
      audioRing2Pulses: 7,
      audioRing2Level: 44,
      audioRing3Level: 0,
    },
    stay(84, 7),
    ['macaws', 'birds', 'from above', 'green water', 'black rock', 'drums'],
  ),
  lost(
    'Do Not Shake the Lighthouse',
    'Snow globe · Lit tower',
    'There is a lighthouse in the globe, a river behind it and snow on both sides of the glass. The first fader is the one you were asked not to touch.',
    'Falls',
    {
      audioTempo: 60,
      tempo: 60,
      audioRoom: 2,
      audioField: 14,
      audioRoar: 11,
      audioSpray: 7,
      audioEuclid: 88,
      audioSwing: 4,
      audioRing1Voice: 7,
      audioRing1Steps: 16,
      audioRing1Pulses: 5,
      audioRing1Pitch: 0,
      audioRing1Level: 80,
      audioRing2Voice: 7,
      audioRing2Steps: 12,
      audioRing2Pulses: 3,
      audioRing2Pitch: 7,
      audioRing2Level: 66,
      audioRing3Voice: 7,
      audioRing3Steps: 14,
      audioRing3Pulses: 2,
      audioRing3Pitch: 12,
      audioRing3Level: 52,
      audioWf2080: 48,
      audioWf2080Sound: 1,
      audioWf2080Bright: -10,
    },
    stay(60, 5),
    ['lighthouse', 'snow globe', 'glass', 'night', 'music box'],
  ),
]

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit }))
