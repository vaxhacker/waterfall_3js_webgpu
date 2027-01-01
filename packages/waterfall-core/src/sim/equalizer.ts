import { dbAmplitude, eqResponseDb } from '@waterfallsim/sdk/audio/decibels'
import { canOversample, masterDelay, masterResponse, type Analog } from '@waterfallsim/sdk/audio/mastering'
import { spectralDelay } from '@waterfallsim/sdk/audio/spectral-eq'
export { createEqualizer, type EQScope } from '@waterfallsim/sdk/audio/eq/graph'
export { eqRecipes, eqPresets } from '@waterfallsim/sdk/audio/eq/presets'

export type EQBus = 'audio' | 'chain'
export type EQLane = 0 | 1
export type EQSolo = { lane: EQLane; band?: number; hunt?: boolean; filters?: readonly number[] }
export const eqModes = ['Stereo', 'Mid/Side', 'Left/Right'] as const
// Stable numeric codes are also available to pins, automation and scene links.
export const filterChoices = [
  ['Bell', 'peaking', 1],
  ['Low shelf', 'lowshelf', 1],
  ['High shelf', 'highshelf', 1],
  ['Notch', 'notch', 1],
  ['Band-pass', 'bandpass', 1],
  ['Low cut · 12 dB/oct', 'highpass', 1],
  ['High cut · 12 dB/oct', 'lowpass', 1],
  ['Low cut · 48 dB/oct', 'highpass', 4],
  ['High cut · 48 dB/oct', 'lowpass', 4],
  ['Low cut · 24 dB/oct', 'highpass', 2],
  ['High cut · 24 dB/oct', 'lowpass', 2],
  // The last column counts 12 dB per octave. Append only: songs save the index.
  ['Low cut · 6 dB/oct', 'highpass', .5],
  ['High cut · 6 dB/oct', 'lowpass', .5],
  ['Low cut · 18 dB/oct', 'highpass', 1.5],
  ['High cut · 18 dB/oct', 'lowpass', 1.5],
  ['Low cut · 36 dB/oct', 'highpass', 3],
  ['High cut · 36 dB/oct', 'lowpass', 3],
  ['Low cut · 72 dB/oct', 'highpass', 6],
  ['High cut · 72 dB/oct', 'lowpass', 6],
  ['Low cut · 96 dB/oct', 'highpass', 8],
  ['High cut · 96 dB/oct', 'lowpass', 8],
  ['Bell · 24 dB/oct', 'peaking', 2],
  ['Bell · 48 dB/oct', 'peaking', 4],
  ['Bell · 96 dB/oct', 'peaking', 8],
  ['Low shelf · 6 dB/oct', 'lowshelf', .5],
  ['High shelf · 6 dB/oct', 'highshelf', .5],
  ['Low shelf · 24 dB/oct', 'lowshelf', 2],
  ['High shelf · 24 dB/oct', 'highshelf', 2],
  ['Low shelf · 48 dB/oct', 'lowshelf', 4],
  ['High shelf · 48 dB/oct', 'highshelf', 4],
] as const
// The first 11 shapes predate the slopes. They keep their Classic filters.
const firstSlope = 11

export const bands = [
  { id: 'A', name: 'Bass', type: 'lowshelf', hz: 110 },
  { id: 'B', name: 'Warmth', type: 'peaking', hz: 260 },
  { id: 'C', name: 'Body', type: 'peaking', hz: 740 },
  { id: 'D', name: 'Presence', type: 'peaking', hz: 2350 },
  { id: 'E', name: 'Clarity', type: 'peaking', hz: 5100 },
  { id: 'F', name: 'Air', type: 'highshelf', hz: 10500 },
  { id: 'G', name: 'Sub', type: 'peaking', hz: 50 },
  { id: 'H', name: 'Detail', type: 'peaking', hz: 16500 },
] as const

type Band = (typeof bands)[number]
type Filter = (typeof filterChoices)[number][1]
export const bandFields = ['Hz', 'Gain', 'Q', 'Type', 'On'] as const
// Stored values and explicit mappings share this range, including old strip
// aliases. Hundredths represent both Classic tenths and Tideglass 0.04 dB steps.
// Relative routes keep their original travel in route-value.ts.
export const eqBandGain = [-24, 24, 0.01, 'dB'] as const
/** A moving band. Range is how far it goes past its threshold, and 0 keeps
 * it still. Spectral moves single frequencies in place of the whole band. */
export const movingFields = ['Range', 'Threshold', 'Attack', 'Release', 'Spectral', 'Firm'] as const
/** The top step of the Threshold dial follows the level by itself. */
export const autoThreshold = 0.1
type BandField = `${'' | 'Side'}${Band['id']}${(typeof bandFields)[number]}`
export type MovingField = `${'' | 'Side'}${Band['id']}${(typeof movingFields)[number]}`
export type EQField =
  'Mix' | 'Trim' | 'LowCut' | 'HighCut' | 'Scale' | 'Width' | 'Mode' | 'Bypass' | 'Adaptive' | 'Engine' | 'Oversample' | BandField | MovingField
type Key<B extends EQBus> = Exclude<`${B}Eq${EQField}`, `chainEq${'Engine' | 'Oversample' | MovingField}`>
export type Tuning<B extends EQBus> = Record<Key<B>, number>
type Dial = readonly [string, number, number, number, string]
export const eqKey = <B extends EQBus>(bus: B, field: EQField): Key<B> => `${bus}Eq${field}` as Key<B>
export const bandID = (lane: EQLane, id: Band['id']) => `${lane ? 'Side' : ''}${id}` as const
export const hasGain = (type: Filter) => type === 'peaking' || type.endsWith('shelf')
export const hasQ = (type: Filter) => !type.endsWith('shelf')
/** How a shape uses its Q dial: not at all, around the flat corner, or freely. */
export function slopeQ(shape: number, mastering: boolean): 'fixed' | 'limited' | 'full' {
  const [, type, passes] = filterChoices[shape]!
  if (hasGain(type)) return type === 'peaking' ? 'full' : passes === 1 && mastering ? 'limited' : 'fixed'
  if (type === 'notch' || type === 'bandpass' || passes === 4) return 'full'
  if (passes === 1) return mastering ? 'fixed' : 'full'
  return passes < 1 ? 'fixed' : 'limited'
}

function schema<B extends EQBus>(bus: B) {
  const label = bus === 'chain' ? 'Input EQ' : 'Output EQ'
  const defaults = {} as Tuning<B>
  const controls = {} as Record<Key<B>, Dial>
  const advice = {} as Record<Key<B>, string>
  function add(field: EQField, value: number, [name, min, max, step, unit]: Dial, hint: string) {
    const key = eqKey(bus, field)
    defaults[key] = value
    controls[key] = [`${label} · ${name}`, min, max, step, unit]
    advice[key] =
      hint + (bus === 'chain' ? ' Only the detector changes.' : ' Affects playback and recording.')
  }
  add('Mix', 100, ['Mix', 0, 100, 1, '%'], 'Blend the filtered signal with the original. Zero bypasses EQ.')
  add('Trim', 0, ['Trim', -24, bus === 'audio' ? 12 : 6, 0.1, 'dB'], 'Lower the filtered level to leave room for boosts.')
  add('LowCut', 0, ['Low cut', 0, 1200, 1, 'Hz'], 'Roll off rumble in both channels. Zero opens the low end.')
  add(
    'HighCut',
    20000,
    ['High cut', 1200, 20000, 10, 'Hz'],
    'Soften hiss in both channels. The highest value opens the top end.',
  )
  add(
    'Mode',
    0,
    ['Mode', 0, 2, 1, ''],
    'Use 0 for linked Stereo, 1 for Mid/Side or 2 for Left/Right. The second curve stays saved in Stereo.',
  )
  add(
    'Bypass',
    0,
    ['Bypass', 0, 1, 1, ''],
    'Compare the untouched signal at 1 with the whole EQ at 0. Keep the blend and both curves.',
  )
  add(
    'Scale',
    100,
    ['Gain scale', -100, 100, 1, '%'],
    'Scale all bells and shelves together. Negative values reverse boosts and cuts.',
  )
  add(
    'Adaptive',
    0,
    ['Adaptive Q', 0, 1, 1, ''],
    'Set to 1 to narrow the bells with stronger boosts and cuts. At 18 dB their Q doubles.',
  )
  add(
    'Width',
    100,
    ['Mid/Side width', 0, 160, 1, '%'],
    'Adjust Side on the wet path in Mid/Side mode. Zero folds that path to mono. Dry sound retains its original width.',
  )
  for (const lane of [0, 1] as const) {
    for (const { id, name, type, hz } of bands) {
      const key = bandID(lane, id)
      const title = (lane ? 'Side / Right · ' : '') + name
      add(
        `${key}Hz`,
        hz,
        [title + ' frequency', 20, 20000, 1, 'Hz'],
        `Set the center or cutoff frequency of band ${id}.`,
      )
      add(
        `${key}Gain`,
        0,
        [title + ' gain', ...eqBandGain],
        'Boost or cut a bell or shelf. Other shapes keep this value for later.',
      )
      add(
        `${key}Q`,
        1,
        [title + ' Q', 0.05, 20, 0.01, ''],
        'Raise Q to narrow a bell. TIDEGLASS shelves and 24 dB cuts use Q from 0.35 to 1.41.',
      )
      add(
        `${key}Type`,
        filterChoices.findIndex(([, t]) => t === type),
        [title + ' shape', 0, filterChoices.length - 1, 1, ''],
        'Select the filter shape. ' + filterChoices.map(([title], i) => i + ' ' + title).join(', ') + '.',
      )
      add(
        `${key}On`,
        id === 'G' || id === 'H' ? 0 : 1,
        [title + ' enabled', 0, 1, 1, ''],
        `Set band ${id} to 0 to skip it or 1 to apply it. Your edits are kept.`,
      )
    }
  }
  if (bus === 'audio') {
    add('Engine', 0, ['EQ engine', 0, 9, 1, ''],
      '0 Classic, 1 TIDEGLASS minimum phase, 2–4 linear phase at standard, high or maximum resolution, 5 minimum phase matched to analog curves near the top, 6–8 the same curves in linear phase, 9 natural phase. Longer filters delay live notes.')
    add('Oversample', 0, ['Oversampling', 0, 1, 1, ''],
      'Design TIDEGLASS filters at twice the mix rate. The output device and recording rate stay the same.')
    for (const lane of [0, 1] as const) for (const { id, name } of bands) {
      const key = bandID(lane, id), title = (lane ? 'Side / Right · ' : '') + name
      add(`${key}Range`, 0, [title + ' range', -30, 30, .1, 'dB'],
        `Move band ${id} by up to this much while its own sound is over the threshold. Zero keeps the band still.`)
      add(`${key}Threshold`, autoThreshold, [title + ' threshold', -90, autoThreshold, .1, 'dB'],
        'Set the level where the band starts to move. The top step follows the level by itself.')
      add(`${key}Attack`, 50, [title + ' attack', 0, 100, 1, '%'],
        'Set how fast the band moves. 50 suits the band’s frequency, lower is faster.')
      add(`${key}Release`, 50, [title + ' release', 0, 100, 1, '%'],
        'Set how fast the band returns. 50 suits the band’s frequency, lower is faster.')
      add(`${key}Spectral`, 0, [title + ' spectral', 0, 1, 1, ''],
        'Set to 1 to move only the frequencies that stick out, not the whole band. Delays live notes.')
    }
    // Keep old strip addresses in order. A saved knob number must steer the same dial.
    for (const lane of [0, 1] as const) for (const { id, name } of bands) {
      const key = bandID(lane, id), title = (lane ? 'Side / Right · ' : '') + name
      add(`${key}Firm`, 0, [title + ' firm knee', 0, 1, 1, ''],
        'At a manual threshold, move one dB per dB above the knee and stop at Range. Attack follows pitch and Release spans 111–618 ms. Auto and Spectral keep their own response.')
    }
  }
  return { defaults, controls, advice }
}
export const { defaults: inputEQDefaults, controls: inputEQControls, advice: inputEQAdvice } = schema('chain')
export const {
  defaults: outputEQDefaults,
  controls: outputEQControls,
  advice: outputEQAdvice,
} = schema('audio')

type Section = { type: Filter; hz: number; gain: number; q: number; analog?: Analog; around?: number }
export type TonePoint = Section & { label: string; active?: boolean; passes?: number; shape?: number }

// Bind the band addresses once. A live frame may change in place, so every
// plan still reads its own values and owns its own points.
function bandKeys<B extends EQBus>(bus: B, lane: EQLane) {
  return bands.map(({ id, name }) => {
    const key = bandID(lane, id)
    return {
      id: key, label: name, type: eqKey(bus, `${key}Type`), on: eqKey(bus, `${key}On`),
      hz: eqKey(bus, `${key}Hz`), gain: eqKey(bus, `${key}Gain`), q: eqKey(bus, `${key}Q`),
      range: eqKey(bus, `${key}Range`), threshold: eqKey(bus, `${key}Threshold`),
      spectral: eqKey(bus, `${key}Spectral`), firm: eqKey(bus, `${key}Firm`),
      attack: eqKey(bus, `${key}Attack`), release: eqKey(bus, `${key}Release`),
    }
  })
}
const addresses = {
  audio: [bandKeys('audio', 0), bandKeys('audio', 1)],
  chain: [bandKeys('chain', 0), bandKeys('chain', 1)],
} as const
type BandKeys<B extends EQBus> = ReturnType<typeof bandKeys<B>>
const keysFor = <B extends EQBus>(bus: B, lane: EQLane) => addresses[bus][lane] as BandKeys<B>

export function eqPoints<B extends EQBus>(bus: B, s: Tuning<B>, lane: EQLane): TonePoint[] {
  return keysFor(bus, lane).map(key => {
    const shape = Math.round(s[key.type])
    const [, type, passes] = filterChoices[shape]!
    return {
      label: key.label,
      shape,
      type,
      passes,
      hz: s[key.hz],
      gain: s[key.gain],
      q: s[key.q],
      active: s[key.on] >= 0.5,
    }
  })
}

// Cascade the four pole pairs of an eighth-order Butterworth cut. Move the
// last pair with Q so the corner gain matches the 12 dB/oct version.
const poles = [1, 3, 5, 7].map((k) => 0.5 / Math.cos((k * Math.PI) / 16))
const flatCorner = (order: number, k: number) => 2 * Math.sin(Math.PI * (2 * k + 1) / (2 * order))

/** Split a slope into first and second-order analog sections. Shelves and
 * bells share one power curve, (G² + G W²ᴺ) / (1 + G W²ᴺ), which passes half
 * the gain at the corner for every order N. */
function slope(type: Filter, passes: number, hz: number, gain: number, q: number): Section[] {
  // The polynomials hold the whole curve. A Q that shapes nothing must not
  // look like an edit.
  const section = (analog: Analog, at = hz): Section => ({
    type, hz: at, gain, q: 1, analog, ...(at !== hz && { around: hz }),
  })
  if (type === 'highpass' || type === 'lowpass') {
    const order = 2 * passes, pairs = Math.floor(order / 2)
    const width = Math.min(1.41, Math.max(.35, q))
    const result: Section[] = Array.from({ length: pairs }, (_, k) =>
      // The first pair is the sharpest. Q moves it around the flat corner.
      ({ type, hz, gain: 0, q: (k ? 1 : width) / flatCorner(order, k) }))
    if (order % 2) result.push(section(type === 'highpass' ? [0, 1, 0, 0, 1, 1] : [0, 0, 1, 0, 1, 1]))
    return result
  }
  const amplitude = 10 ** (gain / 20)
  if (type !== 'peaking') {
    const order = 2 * passes, up = amplitude ** (1 / (2 * order)), down = 1 / up
    const low = type === 'lowshelf'
    if (order === 1) return [section(low ? [0, 1, up, 0, 1, down] : [0, up, 1, 0, down, 1])]
    return Array.from({ length: order / 2 }, (_, k) => {
      const t = flatCorner(order, k)
      return section(low ? [1, t * up, up * up, 1, t * down, down * down]
        : [up * up, t * up, 1, down * down, t * down, 1])
    })
  }
  // A bell is the low shelf with W = Q (s + 1/s). Each root pair becomes two,
  // one on either side of the center.
  const order = passes, up = amplitude ** (1 / (2 * order))
  function roots(size: number, t: number) {
    const x = -size * t / 2, y = size * Math.sqrt(1 - t * t / 4)
    // s = (r ± √(r² - 4Q²)) / 2Q for the complex root r = x + iy.
    const re = x * x - y * y - 4 * q * q, im = 2 * x * y, radius = Math.hypot(re, im)
    const u = Math.sqrt((radius + re) / 2), v = Math.sign(im) * Math.sqrt((radius - re) / 2)
    return { x, y, u, v }
  }
  const result: Section[] = []
  for (let k = 0; k < order / 2; k++) {
    const t = flatCorner(order, k)
    const zero = roots(up, t), pole = roots(1 / up, t)
    // x and u have opposite signs, as do y and v. The + root therefore
    // always has the lower power. No sort per pair and per gain-table row.
    for (let sign = 1; sign >= -1; sign -= 2) {
      const a = (pole.x + sign * pole.u) / (2 * q), b = (pole.y + sign * pole.v) / (2 * q)
      const c = (zero.x + sign * zero.u) / (2 * q), d = (zero.y + sign * zero.v) / (2 * q)
      // Place each section at its own pole, where the filters are fitted.
      const power = a * a + b * b, w = Math.sqrt(power)
      result.push(section([1, -2 * c / w, (c * c + d * d) / power, 1, -2 * a / w, 1], hz * w))
    }
  }
  return result
}

function stages(points: readonly TonePoint[], scale: number, adaptive: boolean, mastering: boolean, sloped: boolean) {
  const result: Section[] = []
  for (const { active, type, hz, gain, q, passes, shape = 0 } of points) {
    const db = gain * scale
    if (active === false || (hasGain(type) && !db)) continue
    if (shape >= firstSlope) {
      result.push(...slope(type, passes!, hz, db, adaptive && type === 'peaking' ? q * 2 ** (Math.abs(db) / 18) : q))
      continue
    }
    if (passes === 2) {
      // Two second-order sections give a fourth-order Butterworth cut at
      // Q = 1. Scale the second pole pair to vary resonance at the corner.
      result.push({ type, hz, gain: 0, q: 0.5 / Math.cos(Math.PI / 8) },
        { type, hz, gain: 0, q: Math.min(1.41, Math.max(.35, q)) * 0.5 / Math.cos(3 * Math.PI / 8) })
    } else if (passes === 4) {
      for (const [i, pole] of poles.entries())
        result.push({ type, hz, gain: 0, q: i === 3 ? pole * q * Math.SQRT2 : pole })
    } else {
      const width = mastering && type.endsWith('shelf') ? Math.min(1.41, Math.max(.35, q))
        : mastering && (type === 'highpass' || type === 'lowpass') ? Math.SQRT1_2
        // Classic shelves have one width. Say so when they share a sloped path.
        : sloped && type.endsWith('shelf') ? Math.SQRT1_2
        : adaptive && type === 'peaking' ? q * 2 ** (Math.abs(db) / 18) : q
      result.push({ type, hz, gain: hasGain(type) ? db : 0, q: width })
    }
  }
  return result
}

// Listen to the source region, including frequencies a notch removes. Never
// boost the audition. Shelves and cuts isolate the low or high end.
function audition({ type, hz, q }: TonePoint): Section {
  if (type === 'lowshelf' || type === 'highpass') return { type: 'lowpass', hz, gain: 0, q: Math.SQRT1_2 }
  if (type === 'highshelf' || type === 'lowpass') return { type: 'highpass', hz, gain: 0, q: Math.SQRT1_2 }
  return { type: 'bandpass', hz, gain: 0, q }
}

// The graph and the preview consume the very same sections. The lane gains
// are applied before decoding. The parallel dry signal always stays stereo.
/** A band whose gain follows the sound. Its rest is what it does in silence. */
export interface MovingBand {
  id: ReturnType<typeof bandID>
  shape: number
  type: Filter
  hz: number
  q: number
  gain: number
  range: number
  scale: number
  adaptive: boolean
  mastering: boolean
  /** Undefined follows the level. */
  threshold: number | undefined
  firm?: boolean
  attack: number
  release: number
}

/** What a spectral band moves, and by how much at most. It has the width of
 * the still band, and stops at the same 30 dB as a band that moves as a whole. */
export function spectralShape({ shape, type, hz, q, adaptive, mastering, gain, range, scale }: MovingBand) {
  const pairs = shape >= firstSlope ? filterChoices[shape]![2] : 1
  const most = Math.max(-30 - gain, Math.min(30 - gain, range)) * scale
  const width = type !== 'peaking' ? mastering ? q : Math.SQRT1_2 : adaptive ? q * 2 ** (Math.abs(most) / 18) : q
  return { hz, q: width, pairs, shape: type as 'peaking' | 'lowshelf' | 'highshelf', range: Math.max(-30, Math.min(30, most)) }
}
/** The sections of a moving band while its scaled gain is `db`. */
export function movingSections({ shape, type, hz, q, adaptive, mastering }: MovingBand, db: number) {
  const point = { label: '', shape, type, passes: filterChoices[shape]![2], hz, q, gain: db }
  return stages([point], 1, adaptive, mastering, true)
}

// Firm keeps the release time independent of pitch. Between measured dial
// positions interpolate in milliseconds so a slow drag never jumps.
const releaseStops = [[0, 111], [10, 114], [25, 148], [40, 200], [50, 243],
  [60, 286], [75, 371], [90, 520], [100, 618]] as const
function firmRelease(percent: number) {
  for (let i = 1; i < releaseStops.length; i++) {
    const [end, right] = releaseStops[i]!
    if (percent > end) continue
    const [start, left] = releaseStops[i - 1]!
    return (left + (right - left) * (percent - start) / (end - start)) / 1000
  }
  return .618
}

function firmAttack(hz: number, percent: number) {
  // Keep half a cycle in the bass, even at the quickest setting.
  const seconds = .00294 * (percent / 50) ** 3.68 * (.54 + .46 * Math.sqrt(1000 / hz))
  return Math.max(.49 / hz, .0008, seconds)
}

export function eqPlan<B extends EQBus>(bus: B, s: Tuning<B>, solo?: EQSolo) {
  const value = (key: EQField) => s[eqKey(bus, key)]
  const chosen = bus === 'audio' ? Math.round(value('Engine') || 0) : 0
  const oversample = canOversample(chosen) && value('Oversample') >= .5
  const mode = Math.round(value('Mode'))
  const mix = value('Bypass') >= 0.5 ? 0 : value('Mix') / 100
  const scale = value('Scale') / 100, adaptive = value('Adaptive') >= .5
  const first = !chosen || mix ? eqPoints(bus, s, 0) : []
  const second = mode && (!chosen || mix) ? eqPoints(bus, s, 1) : []
  // Web Audio's own filters have no odd or steep slopes. Classic borrows the
  // minimum-phase path for them, with every other band's curve unchanged.
  const steep = (point: TonePoint) => point.active && point.shape! >= firstSlope && (point.gain * scale || !hasGain(point.type))
  const sloped = !chosen && (first.some(steep) || second.some(steep))
  const engine = sloped ? 1 : chosen
  const trim = dbAmplitude(value('Trim'))
  const common: Section[] = []
  const width = mode === 1 ? value('Width') / 100 : 1
  const monitor = mix && (mode || !solo?.lane) ? solo : undefined
  const isolate = monitor?.band
  const selected = monitor?.filters
  if (mix && isolate === undefined && !selected) {
    const q = 10 ** (-3 / 20)
    if (value('LowCut') > 0) common.push({ type: 'highpass', hz: value('LowCut'), q, gain: 0 })
    if (value('HighCut') < 20000) common.push({ type: 'lowpass', hz: value('HighCut'), q, gain: 0 })
  }
  function movement(point: TonePoint, key: BandKeys<B>[number], moving: MovingBand[], spectral: MovingBand[]) {
    if (bus === 'chain' || !scale || !point.active || !hasGain(point.type)) return
    const range = s[key.range]
    if (!range) return
    // Low bands need longer. At the middle of a dial, attack takes one and a
    // half cycles and release ten.
    const speed = (percent: number) => 2 ** ((percent - 50) / 25)
    const threshold = s[key.threshold], split = s[key.spectral] >= .5
    const firm = !split && threshold <= 0 && s[key.firm] >= .5
    const target = split ? spectral : moving
    target.push({
      id: key.id, shape: point.shape!, type: point.type, hz: point.hz, q: point.q, gain: point.gain,
      range, scale, adaptive, mastering: chosen > 0,
      threshold: threshold > 0 ? undefined : threshold, firm,
      attack: firm ? firmAttack(point.hz, s[key.attack]) : Math.max(.001, 1.5 / point.hz) * speed(s[key.attack]),
      release: firm ? firmRelease(s[key.release]) : Math.max(.04, 10 / point.hz) * speed(s[key.release]),
    })
  }
  function lane(i: EQLane, points: TonePoint[]) {
    const active = mix && (!i || mode) && (!monitor || monitor.lane === i)
    const moving: MovingBand[] = [], spectral: MovingBand[] = []
    if (!active) return { filters: [] as Section[], level: 0, moving, spectral }
    // Filter solo keeps the selected transfer functions in series.
    // Region audition and Hunt instead replace them with listening filters.
    const keys = keysFor(bus, i)
    if (isolate === undefined) for (let j = 0; j < points.length; j++) {
      if (!selected || selected.includes(j)) movement(points[j]!, keys[j]!, moving, spectral)
    }
    const subset = selected ? points.filter((_, index) => selected.includes(index)) : points
    const filters =
      isolate !== undefined
        ? [monitor?.hunt
          ? { type: 'bandpass' as const, hz: points[isolate]!.hz, q: 14, gain: 0 }
          : audition(points[isolate]!)]
        : stages(subset, scale, adaptive, chosen > 0, sloped)
    const level = i && isolate === undefined ? width : 1
    return { filters, level, moving, spectral }
  }
  const lanes = [lane(0, first), lane(1, second)] as const
  return {
    engine, oversample, common,
    // Soloing a band must not change the delay the mixer compensates for.
    spectral: monitor ? bus === 'audio' && hasSpectral(value) : !!(lanes[0].spectral.length || lanes[1].spectral.length),
    mode: mix ? mode : 0,
    lanes,
    dry: monitor ? 0 : 1 - mix,
    wet: monitor ? Math.min(1, trim) : mix * trim,
  }
}
/** Spectral bands work on blocks of sound, so the whole EQ waits for them. */
export function hasSpectral(value: (key: EQField) => number | undefined) {
  const sides = (value('Mode') ?? 0) >= .5 ? [0, 1] as const : [0] as const
  return value('Scale') !== 0 && sides.some(lane => bands.some(({ id }) => {
    const band = bandID(lane, id)
    return (value(`${band}Spectral`) ?? 0) >= .5 && !!value(`${band}Range`) &&
      (value(`${band}On`) ?? (id === 'G' || id === 'H' ? 0 : 1)) >= .5 &&
      hasGain(filterChoices[Math.round(value(`${band}Type`) ?? outputEQDefaults[eqKey('audio', `${band}Type`)])]![1])
  }))
}
/** Frames between the input and the whole output, dry sound included. */
export function eqDelay(plan: Pick<ReturnType<typeof eqPlan>, 'engine' | 'oversample' | 'spectral' | 'wet'>, rate: number) {
  return plan.wet ? masterDelay(rate, plan.engine, plan.oversample) + (plan.spectral ? spectralDelay(rate) : 0) : 0
}

function coefficients(type: Filter, omega: number, gain: number, q: number) {
  const c = Math.cos(omega),
    s = Math.sin(omega)
  // The graph in eq-graph.ts takes gain in dB. These biquad coefficients use its
  // square-root amplitude ratio because the peak response contains a in the numerator
  // and 1/a in the denominator. Each row is b0, b1, b2, a0, a1, a2.
  const a = 10 ** (gain / 40)
  if (type === 'lowshelf' || type === 'highshelf') {
    const sign = type === 'lowshelf' ? 1 : -1
    const beta = Math.sqrt(2 * a) * s
    const p = a + 1,
      m = a - 1
    const b = p - sign * m * c,
      d = p + sign * m * c
    return [
      a * (b + beta),
      2 * a * (sign * m - p * c),
      a * (b - beta),
      d + beta,
      -2 * (sign * m + p * c),
      d - beta,
    ] as const
  }
  const alpha = s / (2 * q)
  if (type === 'notch') return [1, -2 * c, 1, 1 + alpha, -2 * c, 1 - alpha] as const
  if (type === 'bandpass') return [alpha, 0, -alpha, 1 + alpha, -2 * c, 1 - alpha] as const
  if (type === 'peaking')
    return [1 + alpha * a, -2 * c, 1 - alpha * a, 1 + alpha / a, -2 * c, 1 - alpha / a] as const
  const sign = type === 'highpass' ? -1 : 1
  const b = (1 - sign * c) * 0.5
  return [b, sign * 2 * b, b, 1 + alpha, -2 * c, 1 - alpha] as const
}

export function eqCurve<B extends EQBus>(
  bus: B,
  s: Tuning<B>,
  frequencies: readonly number[],
  rate = 48000,
  lane: EQLane = 0,
  solo?: EQSolo,
) {
  return frequencies.map(eqResponse(bus, s, rate, lane, solo))
}

// Prepare once per preview. Both the drawing and the cursor evaluate the
// same coefficients, even where a narrow notch falls between grid points.
export function eqResponse<B extends EQBus>(
  bus: B,
  s: Tuning<B>,
  rate: number,
  lane: EQLane,
  solo?: EQSolo,
) {
  const plan = eqPlan(bus, s, solo)
  const channel = plan.lanes[plan.mode ? lane : 0]
  if (plan.engine) {
    const wet = plan.wet * channel.level
    return masterResponse([...plan.common, ...channel.filters], rate, plan.engine, plan.oversample, wet, plan.dry)
  }
  const angle = (hz: number) => Math.min(0.49, hz / rate) * 2 * Math.PI
  const sections = [...plan.common, ...channel.filters].map(({ hz, gain, type, q }) =>
    coefficients(type, angle(hz), gain, q),
  )
  return responseAt(sections, angle, plan.wet * channel.level, plan.dry)
}

export function toneCurve(
  points: readonly TonePoint[],
  frequencies: readonly number[],
  rate = 48000,
  bypass = false,
) {
  const angle = (hz: number) => Math.min(0.49, hz / rate) * 2 * Math.PI
  const sections = bypass ? [] : points.map(({ hz, gain, type, q }) => coefficients(type, angle(hz), gain, q))
  return frequencies.map(responseAt(sections, angle, 1, 0))
}

function responseAt(
  sections: ReturnType<typeof coefficients>[],
  angle: (hz: number) => number,
  trim: number,
  dry: number,
) {
  return (hz: number) => {
    const w = angle(hz)
    const c = Math.cos(w),
      t = Math.sin(w),
      cc = Math.cos(2 * w),
      tt = Math.sin(2 * w)
    let re = trim,
      im = 0
    for (const [b0, b1, b2, a0, a1, a2] of sections) {
      const a = a0 + a1 * c + a2 * cc,
        b = a1 * t + a2 * tt
      const u = b0 + b1 * c + b2 * cc,
        v = b1 * t + b2 * tt
      // Multiply by the denominator's conjugate to divide by a real number, a² +
      // b². Carry the phase through the cascade because the dry and wet signals
      // add as waves.
      const power = a * a + b * b
      const x = (u * a + v * b) / power,
        y = (v * a - u * b) / power
      const next = re * x - im * y
      im = re * y + im * x
      re = next
    }
    // At cutoff, each 12 dB/oct low-pass with Q = 1 has unit gain and shifts the
    // phase by 90°. At 50% Mix and zero trim, one gave -3.01 dB at 1.2 kHz. Two
    // put the wet signal 180° from dry, cancelling it down to the graph's -120 dB
    // floor.
    return eqResponseDb(Math.hypot(dry + re, im))
  }
}
