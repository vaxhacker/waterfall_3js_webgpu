import { partKey, type Player, type Sankyoku } from './sankyoku-design'

// Equal-tempered approximations. The first bridge carries the same pitch
// as the fifth. Strings 2–13 then climb through the selected five-note scale.
const scales = [
  [0, 2, 3, 7, 8],
  [0, 2, 3, 7, 9],
  [0, 2, 5, 7, 9],
  [0, 3, 5, 7, 10],
] as const
const labels = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']

export function kotoSemitones(tuning: number, string: number) {
  const scale = scales[Math.round(tuning)] ?? scales[0]
  const degree = string === 0 ? 3 : string - 1
  return (scale[degree % 5] ?? 0) + Math.floor(degree / 5) * 12
}
export function kotoPitch(root: number, tuning: number, string: number) {
  return 2 * root * 2 ** (kotoSemitones(tuning, string) / 12)
}
export function pitchName(hz: number) {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440))
  return (labels[midi % 12] ?? '') + (Math.floor(midi / 12) - 1)
}

// Independent deterministic draws. Muting a player or changing one rhythm
// never advances the other players' streams.
function draw(seed: number, round: number, channel: number) {
  let x = Math.imul(seed, 0x9e3779b1) ^ Math.imul(round + 1, 0x85ebca6b) ^ Math.imul(channel, 0x632be5ab)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
const stream = { Koto: 37, Shamisen: 71, Flute: 107, Drum: 157 }
const drift = { Koto: 0, Shamisen: 1, Flute: -1, Drum: 2 }

function melody(s: Sankyoku, id: Player, cycle: number, index: number, count: number) {
  // All voices follow the same arch at different resolutions. The plucks
  // ornament it, the flute sustains it, and the final quarter descends.
  const seed = Math.round(s.audioSankyokuSeed)
  const cell = index + stream[id]
  const v = s.audioSankyokuEvolve / 100
  const vary = (key: number) => draw(seed, 0, key) * (1 - v) + draw(seed, cycle, key) * v
  const peak = 0.26 + 0.46 * vary(1)
  const t = index / count
  const arch = t < peak ? t / peak : (1 - t) / (1 - peak)
  const step = Math.round(s.audioSankyokuRange)
  const turn = (vary(cell) - 0.5) * (id === 'Flute' ? 0.21 : 0.46)
  const reply = v > 0 && cycle % 4 !== 0 && draw(seed, cycle, 3) < v
  const opening = reply ? Math.min(step, vary(2) < 0.5 ? 3 : 5) : 0
  const height = step * (0.62 + 0.38 * vary(2))
  const pitch = index === 0 ? opening : Math.max(0, Math.min(step, Math.round(height * arch + step * turn)))
  return pitch === 3 && vary(cell + 180) < 0.5 ? 0 : pitch + 1
}

export interface Pulse {
  /** Exact sixteenth and fraction within it, before swing. */
  step: number
  fraction: number
  /** Normalized position across this cycle, for the engraving. */
  position: number
  mark: 'rest' | 'ma' | 'note' | 'accent'
  string: number
  velocity: number
  delay: number
}

export const cycleSteps = (s: Sankyoku) => 4 * Math.round(s.audioSankyokuCycle)
const struck = (slot: number, hits: number, count: number) =>
  Math.floor(slot * hits / count) !== Math.floor((slot - 1) * hits / count)

/** Both the instrument and the display call this stateless generator.
 * Keep integer hundredths through the division, including after negative
 * offsets and many repeats. No rounding to the closest sixteenth. */
export function sankyokuPattern(s: Sankyoku, id: Player, cycle: number) {
  const pulses: Pulse[] = []
  const count = Math.round(s[partKey(id, 'Pulses')])
  const notes = Math.max(0, count - Math.round(s[partKey(id, 'Rests')]))
  const accents = Math.min(notes, Math.round(s[partKey(id, 'Accents')]))
  const offset = Math.round(s[partKey(id, 'Offset')] * 100) + cycle * drift[id] * Math.round(s.audioSankyokuTurn)
  const period = 100 * count
  const steps = cycleSteps(s)
  const human = s.audioSankyokuHuman / 100
  const seed = Math.round(s.audioSankyokuSeed) + stream[id]
  for (let i = 0; i < count; i++) {
    const unit = ((100 * i + offset) % period + period) % period
    const beat = unit * steps
    const hit = struck(i, notes, count)
    const accent = hit && struck(Math.floor(i * notes / count), accents, notes)
    const mark = unit >= count * (100 - s.audioSankyokuMa) ? 'ma' : !hit ? 'rest' : accent ? 'accent' : 'note'
    pulses.push({
      step: Math.floor(beat / period),
      fraction: (beat % period) / period,
      position: unit / period,
      mark,
      string: melody(s, id, cycle, i, count),
      velocity: (accent ? 0.93 : 0.61) + human * 0.14 * (draw(seed, cycle, i + 1) - 0.5),
      delay: human * draw(seed, cycle, i + 31),
    })
  }
  return pulses.sort((a, b) => a.position - b.position)
}

export const sounds = ({ mark }: Pulse) => mark === 'note' || mark === 'accent'

// The deck passes the already-swung start time. Interpolate to the *next*
// swung start, stretching and compressing alternate sixteenths in pairs.
export function pulseTime(p: Pulse, at: number, span: number, distance: number) {
  const remaining = span * (1 - p.fraction)
  return at + span * p.fraction + p.delay * Math.min(0.025, 0.7 * remaining, 0.19 * distance)
}
export function swungSpan(step: number, tick: number, swing: number) {
  return tick * (1 + (step % 2 ? -1 : 1) * swing / 100)
}
