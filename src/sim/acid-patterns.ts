import { defineDials } from './dials'
import type { Hit, Sequence } from './sequencer'

export const acid = defineDials({
  audioSynthSeed: [23, 'Acid seed', 1, 999, 1, '',
    'Choose a repeatable two-bar bass variation for an Acid pattern. The first root and upper keys stay put.'],
  audioSynthRests: [10, 'Acid rests', 0, 16, 1, '',
    'Leave this many sixteenth notes empty in the Acid bass line. Moving the slider keeps the remaining pitches.'],
  audioSynthSlides: [5, 'Acid slides', 0, 8, 1, '',
    'Connect this many pairs of Acid bass notes. Glide sets the bend time. A scene trigger plays each pitch separately.'],
  audioSynthAccents: [4, 'Acid accents', 0, 8, 1, '',
    'Give this many Acid bass attacks a louder, brighter sweep. Pitches, rests and upper keys stay put.'],
  audioSynthSpice: [50, 'Synth spice', 0, 100, 1, '%',
    'Turn left for a softer, sparser groove or right for more bounce. At 50% you hear the original bass line.'],
})
type Variation = typeof acid.defaults

type Family = {
  name: string
  scale: readonly [number, number, number, number, number]
  leap: number
  offset: number
}
export type AcidLine = { family: Family; slides: ReadonlySet<number> }

// Independent draws keep the controls orthogonal. Removing one note
// never consumes a random number intended for a later step or another deck.
function draw(seed: number, step: number, channel: number) {
  let x = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(step + 3, 0x85ebca6b) ^ Math.imul(channel, 0x1b873593)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
function pitch({ scale }: Family, degree: number) {
  return (scale[(degree + 5) % 5] ?? scale[0]) + 12 * Math.floor(degree / 5)
}

function reply(family: Family) {
  const keys: Hit[] = []
  for (let beat = 0; beat < 8; beat++) {
    if ((beat + family.offset) % 3 === 0) continue
    const at = beat * 4 + 1 + (beat + family.offset) % 3
    const degree = (beat * family.leap + family.offset) % 5
    const upper = pitch(family, degree) + 12
    const chord = beat % 2 ? [pitch(family, degree + 2) + 12] : []
    keys.push([at, upper, chord.length ? 0.86 : 0.59, 0.56, ...chord])
  }
  return keys
}

function generate(family: Family, s: Variation, upper: readonly Hit[]): Sequence {
  const seed = Math.round(s.audioSynthSeed) * 7 + family.leap
  const pairs: number[] = [], loose: number[] = []
  // A movable adjacent pair in each beat guarantees a downbeat, room
  // for eight slides and up to sixteen rests, even at the extremes.
  for (let beat = 0; beat < 8; beat++) {
    const shift = beat === 0 ? 0 : (beat * family.offset + Math.floor(draw(seed, beat, 0) * 3)) % 3
    pairs.push(beat * 4 + shift)
    for (let i = 0; i < 4; i++) if (i < shift || i > shift + 1) loose.push(beat * 4 + i)
  }
  function choose(pool: number[], count: number, lane: number) {
    const ranked = [...pool].sort((a, b) => draw(seed, a, lane) - draw(seed, b, lane))
    return new Set(ranked.slice(0, Math.round(count)))
  }
  // Move around the player's own settings. The ranked steps and the
  // pitches don't depend on SPICE, so backing off undoes each change.
  const heat = (s.audioSynthSpice - 50) / 50
  const blend = (value: number, low: number, high: number) =>
    value + Math.abs(heat) * ((heat < 0 ? low : high) - value)
  const rests = choose(loose, blend(s.audioSynthRests, 16, 0), 1)
  const slides = choose(pairs, blend(s.audioSynthSlides, 0, 8), 2)
  const accents = choose(pairs, blend(s.audioSynthAccents, 0, 8), 3)
  const bass: Hit[] = []
  for (const [beat, start] of pairs.entries()) {
    for (let at = beat * 4; at < (beat + 1) * 4; at++) {
      if (rests.has(at)) continue
      // Echo the opening cell, then answer it differently in the second bar.
      let degree = beat % 4 ? Math.floor(draw(seed, beat % 4, 4) * 5) - 3 : 0
      if (beat >= 4 && beat % 2) degree += 1
      if (at === start + 1) {
        degree += (degree < 0 || (!degree && draw(seed, beat, 5) > 0.5) ? 1 : -1) * family.leap
      } else if (at !== start) {
        degree += Math.floor(draw(seed, at, 6) * 4) - 1
      }
      const strength = accents.has(at) ? 1 : 0.57 + draw(seed, at, 7) * 0.13
      bass.push([at, pitch(family, degree), 0.52 + 0.2 * draw(seed, at, 8), strength])
    }
  }
  return { name: family.name, bass, upper, acid: { family, slides } }
}

// Each family has a five-note scale, a favourite leap in scale degrees
// and a rhythmic offset. No lists of events or recorded loops.
const family = (f: Family) => generate(f, acid.defaults, reply(f))
export const acidPatterns = [
  family({ name: 'Acid · Frog hop', scale: [0, 2, 4, 7, 9], leap: 5, offset: 1 }),
  family({ name: 'Acid · Jellyfish', scale: [0, 3, 5, 7, 10], leap: 2, offset: 2 }),
  family({ name: 'Acid · Pepper pip', scale: [0, 1, 3, 7, 10], leap: 1, offset: 0 }),
  family({ name: 'Acid · Starfruit', scale: [0, 2, 5, 7, 10], leap: 3, offset: 1 }),
] as const

// Keep the classic part's harmony and its first bass note in each bar.
// Below centre the lighter notes drop away first. Above it, tuck a
// quieter repeat into the longer gaps, shortening the original to fit.
function spiceClassic(pattern: Sequence, spice: number): Sequence {
  if (spice === 50) return pattern
  const heat = (spice - 50) / 50
  const bass: Hit[] = []
  for (const [i, [at, pitch, length, strength]] of pattern.bass.entries()) {
    const previous = pattern.bass[i - 1]
    if (heat < 0) {
      if (previous && (previous[0] < 16) === (at < 16) && strength < -heat * .9) continue
      bass.push([at, pitch, length, strength * (1 + heat * .25)])
      continue
    }
    const gap = (pattern.bass[i + 1]?.[0] ?? 32) - at
    const repeat = gap >= 2 && gap * heat >= 1.5
    const offset = Math.ceil(gap / 2)
    bass.push([at, pitch, repeat ? Math.min(length, offset * .85) : length, strength])
    if (repeat) bass.push([at + offset, pitch, Math.min(1.5, gap - offset - .2), strength * (.45 + .3 * heat)])
  }
  return { ...pattern, bass }
}

/** One cache per audio deck or editor. Level, tempo and tone can change
 * on every frame without rebuilding either part. */
export function acidReader() {
  let source: Sequence | undefined, phrase: Sequence | undefined
  let seed = 0, rests = 0, slides = 0, accents = 0, spice = 50
  return (pattern: Sequence, s: Variation) => {
    if (phrase && source === pattern && spice === s.audioSynthSpice &&
      (!pattern.acid || (seed === s.audioSynthSeed && rests === s.audioSynthRests &&
        slides === s.audioSynthSlides && accents === s.audioSynthAccents))) return phrase
    source = pattern
    spice = s.audioSynthSpice
    seed = s.audioSynthSeed
    rests = s.audioSynthRests
    slides = s.audioSynthSlides
    accents = s.audioSynthAccents
    phrase = pattern.acid ? generate(pattern.acid.family, s, pattern.upper) : spiceClassic(pattern, spice)
    return phrase
  }
}

// Preserve a little separation at the longest setting. A slide keeps its
// entire first step and applies the gate only to the destination.
export const acidGate = (steps: number, length: number) =>
  length <= 1 ? steps * length : steps + (0.96 - steps) * (length - 1)
