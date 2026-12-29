import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const accentTargets = ['FM depth', 'Pitch bend', 'Decay', 'Pitch'] as const
export const returnLimit = 82

export const tekher = defineDials({
  audioTekher: [0, 'BAD MATH level', 0, 100, 1, '%',
    'Raise the generative percussion before the Tekher strip. Zero fades the voice and clears its echoes.'],
  audioTekherA: [5, 'Clock A period', 1, 16, 1, 'steps',
    'Drag the square to space the bass impacts in shared sixteenths. A and B together produce a heavier hit.'],
  audioTekherB: [7, 'Clock B period', 1, 16, 1, 'steps',
    'Drag the square to space metallic accents in shared sixteenths. Route B shapes their tone.'],
  audioTekherShift: [0, 'Clock B offset', 0, 15, 1, 'steps',
    'Shift B later without moving A. The offset wraps at B’s period. Some offsets prevent the clocks meeting.'],
  audioTekherFills: [58, 'Fill density', 0, 100, 1, '%',
    'Add shifting high ticks in the gaps. They gather near a clock pulse. Zero leaves the two counters alone.'],
  audioTekherRoute: [0, 'Clock B destination', 0, accentTargets.length - 1, 1, '',
    'Send B to FM depth, pitch bend, decay or pitch. Amount sets the direction and strength on B hits.'],
  audioTekherDepth: [42, 'B accent amount', -100, 100, 1, '%',
    'Push B’s destination up or down on each accent, including joint hits. Pitch spans two octaves each way.'],
  audioTekherSeed: [11, 'Tekher rhythm seed', 0, 999, 1, '',
    'Change fills, gate choices, bursts, stereo placement and tone. Keep this number and the same clocks to repeat a run.'],
  audioTekherGate: [89, 'Gate probability', 0, 100, 1, '%',
    'Chance of firing each candidate. Zero blocks new hits. Echoes can still ring out.'],
  audioTekherRoll: [46, 'Burst probability', 0, 100, 1, '%',
    'Split hits into two to four shorter strikes inside their swung sixteenth. Raise for fast rattling rolls.'],
  audioTekherSnap: [74, 'Transient snap', 0, 100, 1, '%',
    'Shorten the attack and add a sharper noise transient. Lower for rounded, hollow impacts.'],
  audioTekherBend: [63, 'Impact pitch bend', 0, 100, 1, '%',
    'Increase the initial pitch drop. Bass impacts sweep farther than high ticks.'],
  audioTekherFM: [36, 'FM depth', 0, 100, 1, '%',
    'Turn the modulator up for a brighter, rougher attack. The square in the voice plot moves this and Decay together.'],
  audioTekherDecay: [312, 'Body decay', 40, 640, 1, 'ms',
    'Length of a bass impact. Accents ring for less time. Fast repeats shorten the earlier strikes.'],
  audioTekherLength: [16, 'Memory length', 1, 32, 1, 'steps',
    'How many sixteenths to look back. Freeze keeps the length it captured until released.'],
  audioTekherMemory: [0, 'Pattern memory', 0, 100, 1, '%',
    'Chance of reusing the previous pass at each step, including rests, bursts and pitch choices. Zero lets every step change.'],
  audioTekherFeedback: [38, 'Delay feedback', 0, returnLimit, 1, '%',
    'Cross the delayed sound between ears every three ticks. Eight ticks make one beat. Each pass loses bass and treble. Cut feedback sets this to zero.'],
})

export type TekherDesign = typeof tekher.defaults & { audioTekherLoop?: string }
// Snapshots change only the patch. Preserve even a deliberately silent level.
const { audioTekher: _level, ...initial } = tekher.defaults
export const tekherPresets = [
  {
    name: 'Split axle',
    description: 'Five against seven with bright FM collisions.',
    patch: initial,
  },
  {
    name: 'Iron teeth',
    description: 'Hard pitch dives and dense, broken rolls.',
    patch: {
      ...initial, audioTekherA: 4, audioTekherB: 3, audioTekherShift: 1, audioTekherFills: 92,
      audioTekherSeed: 218, audioTekherGate: 94, audioTekherRoll: 72, audioTekherSnap: 92,
      audioTekherBend: 96, audioTekherFM: 69, audioTekherDecay: 426, audioTekherFeedback: 24,
      audioTekherRoute: 3, audioTekherDepth: -37,
    },
  },
  {
    name: 'Glass shaft',
    description: 'Long, high accents and dark stereo echoes.',
    patch: {
      ...initial, audioTekherA: 13, audioTekherB: 9, audioTekherShift: 5, audioTekherFills: 18,
      audioTekherSeed: 83, audioTekherGate: 100, audioTekherRoll: 17, audioTekherSnap: 19,
      audioTekherBend: 12, audioTekherFM: 28, audioTekherDecay: 562, audioTekherFeedback: 74,
      audioTekherRoute: 3, audioTekherDepth: 52,
    },
  },
  {
    name: 'Fault line',
    description: 'Interlocking dry cracks. The clocks never meet.',
    patch: {
      ...initial, audioTekherA: 6, audioTekherB: 8, audioTekherShift: 3, audioTekherFills: 0,
      audioTekherSeed: 311, audioTekherGate: 100, audioTekherRoll: 0, audioTekherSnap: 97,
      audioTekherBend: 40, audioTekherFM: 74, audioTekherDecay: 174, audioTekherFeedback: 0,
      audioTekherRoute: 2, audioTekherDepth: -55,
    },
  },
  {
    name: 'Undertow',
    description: 'Slow sub pulses with soft, detuned flurries.',
    patch: {
      ...initial, audioTekherA: 8, audioTekherB: 11, audioTekherShift: 2, audioTekherFills: 34,
      audioTekherSeed: 607, audioTekherGate: 86, audioTekherRoll: 53, audioTekherSnap: 12,
      audioTekherBend: 17, audioTekherFM: 21, audioTekherDecay: 607, audioTekherFeedback: 55,
      audioTekherRoute: 1, audioTekherDepth: 51,
    },
  },
] satisfies { name: string; description: string; patch: typeof initial }[]
