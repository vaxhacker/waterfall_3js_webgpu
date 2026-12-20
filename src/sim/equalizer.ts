import { audioNodes } from './audio-nodes'

export type EQBus = 'audio' | 'chain'
export const bands = [
  { id: 'A', name: 'Bass', type: 'lowshelf', hz: 110 },
  { id: 'B', name: 'Warmth', type: 'peaking', hz: 260 },
  { id: 'C', name: 'Body', type: 'peaking', hz: 740 },
  { id: 'D', name: 'Presence', type: 'peaking', hz: 2350 },
  { id: 'E', name: 'Clarity', type: 'peaking', hz: 5100 },
  { id: 'F', name: 'Air', type: 'highshelf', hz: 10500 },
] as const

type Band = (typeof bands)[number]
type Bell = Extract<Band, { type: 'peaking' }>['id']
type Field = 'Mix' | 'Trim' | 'LowCut' | 'HighCut' | `${Band['id']}${'Hz' | 'Gain'}` | `${Bell}Q`
type Key<B extends EQBus> = `${B}Eq${Field}`
type Tuning<B extends EQBus> = Record<Key<B>, number>
type Dial = readonly [string, number, number, number, string]

export const eqKey = <B extends EQBus>(bus: B, field: Field): Key<B> => `${bus}Eq${field}`
function schema<B extends EQBus>(bus: B) {
  const label = bus === 'chain' ? 'Input EQ' : 'Output EQ'
  const defaults = {} as Tuning<B>
  const controls = {} as Record<Key<B>, Dial>
  const advice = {} as Record<Key<B>, string>
  function add(field: Field, value: number, [name, min, max, step, unit]: Dial, hint: string) {
    const key = eqKey(bus, field)
    defaults[key] = value
    controls[key] = [`${label} · ${name}`, min, max, step, unit]
    advice[key] = bus === 'chain' ? hint + ' Only the detector changes.' : hint + ' Affects playback and recording.'
  }
  add(
    'Mix',
    100,
    ['Mix', 0, 100, 1, '%'],
    'Blend the filtered signal with the original. Zero bypasses EQ.',
  )
  add(
    'Trim',
    0,
    ['Trim', -24, 6, 0.1, 'dB'],
    'Set the filtered level. Lower it to leave room for boosted frequencies.',
  )
  add(
    'LowCut',
    0,
    ['Low cut', 0, 1200, 1, 'Hz'],
    'Roll off rumble below this frequency. Zero opens the low end.',
  )
  add(
    'HighCut',
    20000,
    ['High cut', 1200, 20000, 10, 'Hz'],
    'Soften hiss above this frequency. The highest setting opens the top end.',
  )
  for (const { id, name, type, hz } of bands) {
    const range = type === 'peaking' ? 'around' : type === 'lowshelf' ? 'below' : 'above'
    add(
      `${id}Hz`,
      hz,
      [name + ' frequency', 20, 20000, 1, 'Hz'],
      `Set where band ${id} acts. Gain affects sound ${range} this frequency.`,
    )
    add(
      `${id}Gain`,
      0,
      [name + ' gain', -18, 18, 0.1, 'dB'],
      `Boost or cut frequencies ${range} the selected point. Zero leaves this band flat.`,
    )
    if (type === 'peaking')
      add(
        `${id}Q`,
        1,
        [name + ' Q', 0.15, 16, 0.05, ''],
        'Raise Q to target a narrow range. Lower it for broader tone changes.',
      )
  }
  return { defaults, controls, advice }
}
export const { defaults: inputEQDefaults, controls: inputEQControls, advice: inputEQAdvice } = schema('chain')
export const {
  defaults: outputEQDefaults,
  controls: outputEQControls,
  advice: outputEQAdvice,
} = schema('audio')

export function eqRecipes<B extends EQBus>(bus: B) {
  const { defaults } = schema(bus)
  function shape(patch: Partial<Record<Field, number>>) {
    const values = { ...defaults }
    for (const name of Object.keys(patch) as Field[]) values[eqKey(bus, name)] = patch[name]!
    return values
  }
  return bus === 'chain'
    ? {
        Flat: defaults,
        Speech: shape({ LowCut: 94, BGain: -3, DGain: 4.5, EGain: 1.5, Trim: -3 }),
        'Kick focus': shape({
          LowCut: 36,
          AHz: 87,
          AGain: 4,
          BHz: 148,
          BGain: -6,
          HighCut: 1250,
          FHz: 480,
          FGain: -14,
        }),
        Consonants: shape({ LowCut: 620, CGain: -4, EHz: 5870, EGain: 6, Trim: -4 }),
        '50 Hz hum': shape({ BHz: 50, BGain: -18, BQ: 12, CHz: 100, CGain: -12, CQ: 10 }),
        '60 Hz hum': shape({ BHz: 60, BGain: -18, BQ: 12, CHz: 120, CGain: -12, CQ: 10 }),
      }
    : {
        Flat: defaults,
        'Warm tape': shape({ LowCut: 31, BGain: 2.8, DGain: -1.2, FGain: -4.8, HighCut: 13200, Trim: -2 }),
        'Clear spray': shape({ LowCut: 48, BGain: -2.5, DGain: 1.7, FGain: 3, Trim: -3 }),
        'Deep pool': shape({ AHz: 96, AGain: 4.5, CGain: -3, HighCut: 4100, Trim: -4 }),
        'Pocket radio': shape({ LowCut: 490, CHz: 1180, CGain: 5, CQ: 1.4, HighCut: 3650, Trim: -5 }),
        'Night listen': shape({ AGain: -5, BGain: -2, EGain: -3, FGain: -2.5, Trim: -3 }),
      }
}

// The shared graph has no destination of its own. In particular, the input
// instance can only reach the analyser that the sidechain connects to it.
export function createEqualizer<B extends EQBus>(ctx: BaseAudioContext, bus: B) {
  const { gain, filter, set } = audioNodes(ctx)
  const input = gain(1)
  const output = gain(1)
  const direct = gain(0)
  const wet = gain(1)
  const lowCut = filter('highpass', 0)
  const highCut = filter('lowpass', ctx.sampleRate / 2)
  lowCut.Q.value = highCut.Q.value = -3
  const filters = bands.map(({ type, hz, id }) => ({
    node: filter(type, hz),
    frequency: eqKey(bus, `${id}Hz`),
    gain: eqKey(bus, `${id}Gain`),
    q: type === 'peaking' ? eqKey(bus, `${id}Q`) : undefined,
  }))
  input.connect(direct).connect(output)
  let last = input.connect(lowCut).connect(highCut)
  for (const { node } of filters) last = last.connect(node)
  last.connect(wet).connect(output)
  let first = true
  function adjust(param: AudioParam, value: number) {
    if (first) param.value = value
    else set(param, value, 0.018)
  }
  function update(s: Tuning<B>) {
    const mix = s[eqKey(bus, 'Mix')] / 100
    const top = s[eqKey(bus, 'HighCut')]
    adjust(direct.gain, 1 - mix)
    adjust(wet.gain, mix * 10 ** (s[eqKey(bus, 'Trim')] / 20))
    adjust(lowCut.frequency, s[eqKey(bus, 'LowCut')])
    adjust(highCut.frequency, top >= 20000 ? ctx.sampleRate / 2 : Math.min(top, ctx.sampleRate * 0.49))
    for (const band of filters) {
      adjust(band.node.frequency, Math.min(s[band.frequency], ctx.sampleRate * 0.49))
      adjust(band.node.gain, s[band.gain])
      if (band.q) adjust(band.node.Q, s[band.q])
    }
    first = false
  }
  function disconnect() {
    for (const node of [input, direct, lowCut, highCut, ...filters.map((band) => band.node), wet, output])
      node.disconnect()
  }
  return { input, output, update, disconnect }
}

// Preview the biquads without constructing an AudioContext or opening the
// microphone. Use unit-slope shelves and the Web Audio dB convention for Q
// on the two cut filters. Include phase when mixing filtered and dry sound.
export type TonePoint = {
  type: Band['type']
  hz: number
  gain: number
  q: number
  label: string
}
type Filter = Band['type'] | 'highpass' | 'lowpass'
function coefficients(type: Filter, omega: number, gain: number, q: number) {
  const c = Math.cos(omega),
    s = Math.sin(omega)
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
  if (type === 'peaking')
    return [1 + alpha * a, -2 * c, 1 - alpha * a, 1 + alpha / a, -2 * c, 1 - alpha / a] as const
  const sign = type === 'highpass' ? -1 : 1
  const b = (1 - sign * c) * 0.5
  return [b, sign * 2 * b, b, 1 + alpha, -2 * c, 1 - alpha] as const
}

export function eqCurve<B extends EQBus>(bus: B, s: Tuning<B>, frequencies: readonly number[], rate = 48000) {
  const value = (name: Field) => s[eqKey(bus, name)]
  const angle = (hz: number) => Math.min(0.49, hz / rate) * 2 * Math.PI
  const sections: ReturnType<typeof coefficients>[] = []
  if (value('LowCut') > 0) sections.push(coefficients('highpass', angle(value('LowCut')), 0, 10 ** (-3 / 20)))
  if (value('HighCut') < 20000)
    sections.push(coefficients('lowpass', angle(value('HighCut')), 0, 10 ** (-3 / 20)))
  for (const { type, id } of bands) {
    const db = value(`${id}Gain`)
    if (!db) continue
    sections.push(coefficients(type, angle(value(`${id}Hz`)), db, type === 'peaking' ? value(`${id}Q`) : 1))
  }
  const mix = value('Mix') / 100
  const trim = mix * 10 ** (value('Trim') / 20)
  return plotSections(sections, frequencies, angle, trim, 1 - mix)
}

export function toneCurve(
  points: readonly TonePoint[],
  frequencies: readonly number[],
  rate = 48000,
  bypass = false,
) {
  const angle = (hz: number) => Math.min(0.49, hz / rate) * 2 * Math.PI
  const sections = bypass ? [] : points.map(({ hz, gain, type, q }) => coefficients(type, angle(hz), gain, q))
  return plotSections(sections, frequencies, angle, 1, 0)
}

function plotSections(
  sections: ReturnType<typeof coefficients>[],
  frequencies: readonly number[],
  angle: (hz: number) => number,
  trim: number,
  dry: number,
) {
  return frequencies.map((hz) => {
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
      const power = a * a + b * b
      const x = (u * a + v * b) / power,
        y = (v * a - u * b) / power
      const next = re * x - im * y
      im = re * y + im * x
      re = next
    }
    return 20 * Math.log10(Math.max(1e-6, Math.hypot(dry + re, im)))
  })
}
