import { defineDials } from './dials'

// Four groups per bar. X is an accent, x a full hit, g a ghost,
// d and r a double and triple. A question mark is a seeded fill.
// Preset numbers are stored in scenes. Keep the original groove at zero.
function pattern(name: string, kick: string, snare: string, hat: string) {
  const lines = [kick, snare, hat].map((row) => row.replaceAll(' ', ''))
  if (lines.some((line) => line.length !== 32 || /[^.Xxgdr?]/.test(line)))
    throw Error('Invalid two-bar pattern ' + name)
  return { name, lines }
}
export const drumScores = [
  pattern(
    'Classic',
    'X... ...? ..X. ..?. X... ...? ..X. ..?.',
    '.... X... .... X... .... X... .... X...',
    'x?x? .?x? x?x? .?x? x?x? .?x? x?x? .?x?',
  ),
  pattern(
    'Side street',
    'X... ..x. ..X. .g.. X..g ...x ..X. ..?.',
    '.... X..g .g.. X... .... X.g. .g.. X..g',
    'Xgx. x.xg X.xg xgxg X.xg xgxd X.x. xgx?',
  ),
  pattern(
    'The scissors',
    'X... .x.. ..X. ..x. X.x. ..gX .x.. ..g.',
    '...g X.g. .g.. X..g .... X..x ..g. X.d.',
    'X.xg ..xd X.xg .x.x X.x. gxr. Xgx. x.x?',
  ),
  pattern(
    'Ghost net',
    'X... .... .x.. ...g X... ..x. ...x .g..',
    '.... X..g .... X..g ...g X... g.g. X.?.',
    'xgx. xgx. x.x. g.xg x.xg x.x. r..g xgx.',
  ),
  pattern(
    'Half light',
    'X... ..g. ..X. .g.. X... ...x ...x ...?',
    '.... ..g. X... ..g. .... .g.. X... .g..',
    'x.x. x..g X.g. x.x. x..g x.xg X... x.r.',
  ),
  pattern(
    'Backspin',
    'X..x ..g. .... X... ..X. x..g ..x. .x..',
    '..g. X..x ..X. ..d. .... X..g ...g X.g.',
    'x.xg Xgxr ..x. x.xd xgxg ..xr Xgxd x.x?',
  ),
  pattern(
    'Soft clock',
    'X... .... x... .... X... .... ..x. ...?',
    '.... ..g. .... x... .... x... ...g ....',
    '..x. ..g. ..x. .g.. ..x. .g.. ..x. ..g.',
  ),
  pattern(
    'Folding map',
    'X..g .... .x.. X.g. ...x ..x. .X.. ..x.',
    '.... X..g ..d. ..X. .g.. X..g ...g X..d',
    'X.x. g.X. xg.x X.x. g.x. X.x. g.Xr x.x?',
  ),
]

export const drumDials = defineDials({
  audioBreakPattern: [
    0,
    'Drum pattern',
    0,
    drumScores.length - 1,
    1,
    '',
    'Choose a two-bar kick, snare and hat pattern. Classic is the original groove. All patterns follow Audio tempo.',
  ],
  audioBreakShift: [
    0,
    'Rotate rhythm',
    -16,
    16,
    1,
    'steps',
    'Rotate the entire pattern by sixteenth notes. Positive values move the first kick later.',
  ],
  audioBreakSeed: [
    17,
    'Fill seed',
    0,
    255,
    1,
    '',
    'Choose another repeating sequence of optional notes and rolls without changing the written accents.',
  ],
  audioBreakGhost: [
    60,
    'Ghost notes',
    0,
    100,
    1,
    '%',
    'Set the strength of the quiet notes between accents. Zero mutes them.',
  ],
  audioBreakRate: [
    1,
    'Drum tuning',
    0.5,
    2,
    0.01,
    '×',
    'Tune the kick, snare and cymbal filters together. Higher values move the drums up without moving the beat.',
  ],
  audioBreakDecay: [
    1,
    'Drum decay',
    0.3,
    2.2,
    0.01,
    '×',
    'Shape each percussion tail independently of the visual release and room return.',
  ],
  audioBreakKick: [
    100,
    'Kick trim',
    0,
    120,
    1,
    '%',
    'Balance the bass drum within the Drums strip. Zero silences the kick and closes its pattern lane.',
  ],
  audioBreakSnare: [
    100,
    'Snare trim',
    0,
    120,
    1,
    '%',
    'Control the snare noise and body together. Its pink lane follows this trim.',
  ],
  audioBreakHats: [
    100,
    'Hat trim',
    0,
    120,
    1,
    '%',
    'Lower the metallic highs without losing the kick or snare. Applies to rolls as well.',
  ],
  audioBreakFall: [
    154,
    'Accent release',
    25,
    880,
    1,
    'ms',
    'Time for the three drum modulation signals to return to zero. This does not extend the drum sounds.',
  ],
})
type Drums = typeof drumDials.defaults & { audioBreaks: number; audioSwing: number; audioTempo: number }
export const drumLanes = [
  {
    id: 30,
    name: 'Kick',
    tip: 'Follow kick accents from the two-bar pattern in Mixer → Rhythm. Sound may stay muted.',
  },
  {
    id: 31,
    name: 'Snare',
    tip: 'Read the snare rhythm including low ghost strokes, doubles and delayed notes.',
  },
  {
    id: 32,
    name: 'Hi-hat',
    tip: 'Follow the written hats and seeded fills. Accent release smooths closely spaced rolls.',
  },
] as const
export type DrumLane = (typeof drumLanes)[number]['id']
export const drumVoices = [0, 1, 2] as const
export type DrumVoice = (typeof drumVoices)[number]
const trims = ['audioBreakKick', 'audioBreakSnare', 'audioBreakHats'] as const
const first = drumLanes[0].id
export const drumScore = (s: Drums) => drumScores[Math.round(s.audioBreakPattern)]!
const position = (s: Drums, step: number) => (step - Math.round(s.audioBreakShift) + 32) % 32

// The sounding clock can be sampled more than once per frame. A pure
// eight-bar variation keeps every visual destination in time with the kit.
function chance(s: Drums, step: number, layer: number) {
  let i = (step & 127) + 1 + 131 * (Math.round(s.audioBreakSeed) + 257 * layer)
  i = Math.imul(i ^ (i >>> 16), 0x7feb352d)
  i = Math.imul(i ^ (i >>> 15), 0x846ca68b)
  return ((i ^ (i >>> 16)) >>> 0) / 4294967296
}
function mark(s: Drums, step: number, voice: DrumVoice) {
  const i = position(s, step)
  const score = drumScore(s)
  const symbol = score.lines[voice]![i]!
  if (score === drumScores[0] && voice === 2 && i % 4 === 3 && chance(s, step, 3) < s.audioBreaks / 100)
    return 'r'
  if (symbol !== '?') return symbol
  if (chance(s, step, voice) >= (s.audioBreaks / 100) * (voice === 2 ? 0.42 : 1)) return '.'
  return voice === 0 ? 'X' : voice === 2 ? 'x' : 'g'
}
function strength(s: Drums, voice: DrumVoice, symbol: string) {
  const scale = s[trims[voice]] / 100
  return (
    scale *
    (symbol === '.'
      ? 0
      : symbol === 'X'
        ? 1
        : symbol === 'g'
          ? s.audioBreakGhost * 0.005
          : symbol === 'r'
            ? 0.96
            : 0.77)
  )
}
const pulses = (symbol: string) => (symbol === 'r' ? 3 : symbol === 'd' ? 2 : 1)
const spacing = (symbol: string) => (symbol === 'r' ? 1 / 7 : 0.31)
const attenuation = (repeat: number) => 1 - repeat * 0.174

/** Call once per sounding sixteenth. Fractions are relative to that tick
 * after swing and before the next tick, including at maximum swing. */
export function playBreak(
  s: Drums,
  step: number,
  play: (voice: DrumVoice, fraction: number, level: number) => void,
) {
  for (const voice of drumVoices) {
    const hit = mark(s, step, voice)
    const level = strength(s, voice, hit)
    if (level <= 0) continue
    for (let i = 0; i < pulses(hit); i++) play(voice, i * spacing(hit), level * attenuation(i))
  }
}

export function drumSignal(s: Drums, tick: number, id: number) {
  if (!Number.isFinite(tick) || tick < 0 || !Number.isInteger(id) || id < first || id > 32) return 0
  const voice = (id - first) as DrumVoice
  const release = (s.audioBreakFall * s.audioTempo) / 15000
  let peak = 0
  for (let step = Math.floor(tick); step >= 0 && step > tick - release - 1; step--) {
    const delay = tick - step - (step % 2 ? s.audioSwing / 100 : 0)
    if (delay < 0) continue
    const hit = mark(s, step, voice)
    const level = strength(s, voice, hit)
    if (level <= 0) continue
    for (let i = 0; i < pulses(hit); i++) {
      const t = (delay - i * spacing(hit)) / release
      if (t >= 0 && t < 1) peak = Math.max(peak, level * attenuation(i) * (1 - t) ** 2)
    }
  }
  return Math.min(1, peak)
}

export const drumLooks = [
  {
    name: 'Air brake',
    description:
      'A fast syncopated rhythm with a low kick and restrained hats. Leaves the synth and rings in place.',
    patch: {
      audioBeat: 48,
      audioTempo: 166,
      audioBreakPattern: 1,
      audioSwing: 7,
      audioBreaks: 36,
      audioBreakGhost: 64,
      audioBreakHats: 63,
      audioBreakRate: 0.91,
    },
  },
  {
    name: 'Cut paper',
    description: 'Two-bar snare edits over tight kick doubles at 174 beats per minute.',
    patch: {
      audioBeat: 44,
      audioTempo: 174,
      audioBreakPattern: 2,
      audioSwing: 4,
      audioBreaks: 71,
      audioBreakDecay: 0.75,
      audioBreakHats: 74,
      audioBreakFall: 94,
    },
  },
  {
    name: 'In half',
    description: 'Stretch the low end over a slower backbeat. Let the accents stay up between drum strikes.',
    patch: {
      audioBeat: 41,
      audioTempo: 146,
      audioBreakPattern: 4,
      audioSwing: 11,
      audioBreaks: 17,
      audioBreakRate: 0.85,
      audioBreakDecay: 1.3,
      audioBreakFall: 350,
    },
  },
  {
    name: 'Small hours',
    description: 'Leave long spaces between the kicks and play just the faintest cymbal ticks.',
    patch: {
      audioBeat: 23,
      audioTempo: 84,
      audioBreakPattern: 6,
      audioSwing: 21,
      audioBreaks: 28,
      audioBreakGhost: 42,
      audioBreakHats: 31,
      audioBreakFall: 424,
    },
  },
] as const
