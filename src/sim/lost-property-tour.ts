import type { ReelCue, ReelScene } from './reels'
import type { Settings } from './settings'
import { dissolve, shoot } from './shoot'
import type { ShotMove } from './shot'
import type { SlideOptions } from './slides'

// Each of these has turned up where it does not belong: a hotel pool in the
// snow, a stag in an upside-down meadow. The pictures are set in bank14. The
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
/** Stay for whole bars and leave over one more. The world turns upside down
 * after the snow, and that takes two. */
const stay = (bpm: number, bars: number, out = 1) =>
  dissolve((bars * 240) / bpm, (out * 240) / bpm)
/** Hide the cut between the pool, the inverted frame and the close views. */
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
    'Nobody Told the Poppies',
    'Open highlands · Red poppies by a frozen fall',
    'The river stopped in the night. The poppies opened anyway.',
    'Falls',
    {
      audioTempo: 60,
      tempo: 60,
      audioRoom: 2,
      audioField: 12,
      audioRoar: 4,
      audioSpray: 4,
      audioDrops: 16,
      audioBrin: 100,
      audioMixBrinDry: 3,
      audioBrinBows: 76,
      audioBrinFelt: 100,
      audioBrinGlass: 20,
      audioBrinFeltCycle: 29,
      audioBrinTail: 26,
      audioBrinLight: 44,
    },
    stay(60, 5, 2),
    ['poppies', 'snow', 'ice', 'icicles', 'red', 'white', 'felt piano'],
  ),
  lost(
    'The Ceiling Needs Watering',
    'Upside down · Blue poppies and one stag',
    'The meadow went up the wrong way round, stag and all. The river climbs, the poppies hang and the falls run backwards.',
    'Falls',
    {
      audioTempo: 72,
      tempo: 72,
      audioGrains: 64,
      audioGrainLive: 100,
      audioReverse: 100,
      audioGrainSize: 460,
      audioGrainRise: 86,
      audioDensity: 9,
      audioPitch: 0,
      audioWf2080: 60,
      audioWf2080Sound: 1,
      audioWf2080Bright: 4,
      audioWf2080Bloom: 180,
    },
    dark(72, 6),
    ['poppies', 'blue', 'deer', 'upside down', 'sunset', 'reversed sound', 'strings'],
  ),
  lost(
    'The Five-Second Rule',
    'Basalt needles · Seven colored boulders under the falls',
    'Somebody dropped seven sweets, each the size of an armchair. The river has rinsed them, so they still count.',
    'Falls',
    {
      audioTempo: 84,
      tempo: 84,
      audioField: 30,
      audioRoar: 30,
      audioSpray: 22,
      audioDrops: 26,
      audioEuclid: 78,
      audioSwing: 14,
      audioRing1Voice: 9,
      audioRing1Steps: 16,
      audioRing1Pulses: 5,
      audioRing1Pitch: 0,
      audioRing1Level: 84,
      audioRing2Voice: 9,
      audioRing2Steps: 12,
      audioRing2Pulses: 4,
      audioRing2Pitch: 7,
      audioRing2Level: 62,
      audioRing3Voice: 5,
      audioRing3Steps: 16,
      audioRing3Pulses: 7,
      audioRing3Level: 40,
    },
    stay(84, 6),
    ['boulders', 'sweets', 'red', 'rock spray', 'foam', 'shaker'],
  ),
  lost(
    'Someone Is Keeping Count',
    'Open highlands · Marked poppy pods by lamplight',
    'Four lines on every pod. Four ticks, then a rest. Whatever they are waiting for, it is not today.',
    'Falls',
    {
      audioTempo: 60,
      tempo: 60,
      audioSwing: 0,
      audioEuclid: 76,
      audioRing1Voice: 3,
      audioRing1Steps: 5,
      audioRing1Pulses: 4,
      audioRing1Level: 92,
      audioRing2Level: 0,
      audioRing3Level: 0,
      audioCrickets: 40,
      audioWf2080: 74,
      audioWf2080Sound: 0,
      audioWf2080Bright: -12,
    },
    stay(60, 5),
    ['poppies', 'seed pods', 'dusk', 'lamplight', 'close-up', 'ticking', 'crickets'],
  ),
]

/** Three scenes start away from their picture, and the camera takes the whole hold to arrive in it. */
const arrive = (patch: Partial<Settings>, move: Partial<ShotMove>): Partial<ReelCue> => ({
  patch,
  shot: { target: 'View', strength: 0, across: 0, push: 0, yaw: 0, tilt: 0, ease: 100, start: 0, finish: 100, ...move },
})
const moves: Record<string, Partial<ReelCue>> = {
  // Back away from the pool until the striped parasol fills the top of the frame.
  'Open All Winter': arrive({ frameRadius: 6 }, { push: -50 }),
  // Descend from above the boulders to their reflections at the waterline.
  'The Five-Second Rule': arrive({ framePitch: 8, frameRadius: 2 }, { push: 25, tilt: -16 }),
  // Let the nearer poppy heads cross the fall.
  'Someone Is Keeping Count': arrive({ frameYaw: -22.8 }, { yaw: -10 }),
}

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit, ...moves[name] }))
