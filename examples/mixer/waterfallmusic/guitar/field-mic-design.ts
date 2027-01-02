// First-order tonal profiles. They do not claim to match particular commercial equipment.
import { voicings } from '@waterfallmusic/sdk/guitar/voicing'
import { defineDials } from '@waterfallmusic/sdk/constellation/dials'

export const capsules = [
  { name: 'Off', group: 'Empty', pattern: 'off', body: 0, air: 0, cut: 0, top: 0, focus: 0, width: 0 },
  {
    name: 'Broad ribbon',
    group: 'Vintage',
    pattern: 'eight',
    body: 2.1,
    air: -4,
    cut: 44,
    top: 12300,
    focus: 0.75,
    width: 0.84,
  },
  {
    name: 'Studio valve',
    group: 'Vintage',
    pattern: 'heart',
    body: 1.9,
    air: 1.4,
    cut: 63,
    top: 15100,
    focus: 0.56,
    width: 1.04,
  },
  {
    name: 'Radio desk',
    group: 'Vintage',
    pattern: 'dynamic',
    body: -0.3,
    air: -2,
    cut: 133,
    top: 7450,
    focus: 0.78,
    width: 0.62,
  },
  {
    name: 'Silver pencil',
    group: 'Vintage',
    pattern: 'heart',
    body: -1.4,
    air: 2.9,
    cut: 79,
    top: 15900,
    focus: 0.67,
    width: 0.92,
  },
  {
    name: 'Studio condenser',
    group: 'Modern',
    pattern: 'heart',
    body: 0.4,
    air: 0.8,
    cut: 36,
    top: 19100,
    focus: 0.6,
    width: 1,
  },
  {
    name: 'Long shotgun',
    group: 'Modern',
    pattern: 'beam',
    body: -1,
    air: 2.1,
    cut: 85,
    top: 16600,
    focus: 0.95,
    width: 0.52,
  },
  {
    name: 'Quiet omni',
    group: 'Modern',
    pattern: 'omni',
    body: 0,
    air: 0,
    cut: 25,
    top: 19100,
    focus: 0,
    width: 1,
  },
  {
    name: 'Wide pair',
    group: 'Modern',
    pattern: 'pair',
    body: -0.5,
    air: 1.3,
    cut: 46,
    top: 18300,
    focus: 0.42,
    width: 1.27,
  },
  {
    name: '360° array',
    group: 'Spatial',
    pattern: 'sphere',
    body: 0,
    air: 0,
    cut: 26,
    top: 19000,
    focus: 0,
    width: 1.08,
  },
  {
    name: 'Hydrophone',
    group: 'Special',
    pattern: 'water',
    body: 3.4,
    air: -6,
    cut: 39,
    top: 2840,
    focus: 0,
    width: 0.75,
  },
  {
    name: 'Rock contact',
    group: 'Special',
    pattern: 'rock',
    body: 4.4,
    air: -7,
    cut: 92,
    top: 1870,
    focus: 0,
    width: 0.37,
  },
  {
    name: 'Headphone pair',
    group: 'Spatial',
    pattern: 'pair',
    body: 0.7,
    air: 1.7,
    cut: 45,
    top: 17400,
    focus: 0.25,
    width: 1.3,
  },
  {
    name: 'Parabolic dish',
    group: 'Special',
    pattern: 'dish',
    body: -3,
    air: 3.6,
    cut: 320,
    top: 12000,
    focus: 0.985,
    width: 0.32,
  },
] as const

export const stands = [1, 2, 3, 4, 5, 6, 7, 8] as const
export type Stand = (typeof stands)[number]
export const tracks = ['Room', 'Middle', 'Close'] as const
export const parts = [
  'Model',
  'Rail',
  'Across',
  'Depth',
  'Height',
  'Aim',
  'Tilt',
  'Pan',
  'Width',
  'Level',
  'Send',
  'Mute',
] as const
export type Part = (typeof parts)[number]
export const micKey = <N extends Stand, K extends Part>(n: N, part: K) => `audioFieldMic${n}${part}` as const
type Dial = readonly [number, string, number, number, number, string, string]
const perMic = {
  Model: [0, 'model', 0, capsules.length - 1, 1, '', 'Swap the capsule without moving the stand.'],
  Rail: [1, 'rail', 0, 2, 1, '', 'Room, middle or close to the speaker.'],
  Across: [50, 'side', 0, 100, 1, '%', 'Move across the cabinet.'],
  Depth: [0, 'reach', -100, 100, 1, '%', 'Lean towards the next rail, or pull back.'],
  Height: [95, 'height', 0, 450, 1, 'cm', 'Raise the mic on its stand.'],
  Aim: [0, 'aim', -180, 180, 1, '°', 'Pan the pickup cone. Zero faces the speaker.'],
  Tilt: [0, 'tilt', -85, 85, 1, '°', 'Tip the capsule up or down.'],
  Pan: [0, 'pan', -100, 100, 1, '%', 'Position this channel in the stereo mix.'],
  Width: [100, 'width', 0, 150, 1, '%', 'Control the stereo spread of this mic.'],
  Level: [0, 'trim', -60, 6, 1, 'dB', 'Adjust this channel. The lowest position is silent.'],
  Send: [75, 'room send', 0, 100, 1, '%', 'How much of this channel feeds the room reflections.'],
  Mute: [0, 'mute', 0, 1, 1, '', 'Silence this channel in the mix.'],
} as const satisfies Record<Part, Dial>
const channels = {} as Record<`audioFieldMic${Stand}${Part}`, Dial>
for (const n of stands)
  for (const part of parts) {
    const [value, name, low, high, step, unit, help] = perMic[part]
    channels[micKey(n, part)] = [
      n === 1 && part === 'Model' ? 5 : value,
      `Mic ${n} ${name}`,
      low,
      high,
      step,
      unit,
      help,
    ]
  }

export const studioResponse = [
  0,
  'Studio response',
  0,
  1,
  1,
  '',
  'Aim a directional mic away for softer treble. Moving closer can boost bass. Loud peaks can add warmth.',
] as const

export const fieldMics = defineDials({
  audioFieldRigListen: [0, 'Listen to mic', 0, 8, 1, '', 'Hear one mic, or choose zero to hear the mix.'],
  ...channels,
  audioFieldRigResponse: studioResponse,
})
export type FieldMix = typeof fieldMics.defaults

const unit = (n: number) => Math.max(0, Math.min(n, 1))
export const centre = (rail: number, x: number) =>
  rail === 2
    ? 0.84 + 0.045 * Math.sin(2 * Math.PI * x)
    : rail === 1
      ? 0.5 - 0.052 * Math.cos(2 * Math.PI * x)
      : 0.13 + 0.068 * Math.sin(Math.PI * x)
export function placement(s: FieldMix, n: Stand) {
  const x = unit(s[micKey(n, 'Across')] / 100)
  const rail = Math.round(s[micKey(n, 'Rail')])
  const depth = unit(centre(rail, x) + (0.145 * s[micKey(n, 'Depth')]) / 100)
  return { x, depth, height: s[micKey(n, 'Height')] / 100, rail }
}
export function moveMic(n: Stand, side: number, distance: number, was: number) {
  const x = unit(side)
  const d = unit(distance)
  let best = was
  for (let r = 0; r < tracks.length; r++) {
    // Moving ε past the midpoint shortens one distance by ε and lengthens the
    // other by ε. A .04 advantage requires .02 travel either way. At x = .5 the
    // midpoint is .375. The pointer must pass .395 going out and .355 coming back.
    if (Math.abs(d - centre(r, x)) + 0.04 < Math.abs(d - centre(best, x))) best = r
  }
  return {
    [micKey(n, 'Rail')]: best,
    [micKey(n, 'Across')]: Math.round(100 * x),
    [micKey(n, 'Depth')]: Math.round(100 * Math.max(-1, Math.min(1, (d - centre(best, x)) / 0.145))),
  }
}

/** Pointer motion can cross a gap between bands in a single gesture.
 * Small keyboard steps start from the clamped position on every press. */
export function nudgeMic(s: FieldMix, n: Stand, dx: number, dy: number) {
  const p = placement(s, n)
  const direction = Math.sign(dy)
  const neighbour = p.rail + direction
  const depth = p.depth + dy / 80
  if (direction * s[micKey(n, 'Depth')] >= 100 && neighbour >= 0 && neighbour < tracks.length) {
    const edge = centre(neighbour, p.x) - direction * 0.145
    return moveMic(n, p.x, direction > 0 ? Math.max(depth, edge) : Math.min(depth, edge), neighbour)
  }
  return moveMic(n, p.x + dx / 100, depth, p.rail)
}

/** Geometry and capsule before mute, solo and the room mix. */
export function standMic(s: FieldMix, n: Stand) {
  const index = Math.round(s[micKey(n, 'Model')])
  const model = capsules[index]
  if (!model || model.pattern === 'off') return null
  return {
    voice: voicings[index]!,
    // Solo and mute must leave the calibration of an installed array alone.
    single: !stands.some(other => other !== n && Math.round(s[micKey(other, 'Model')])),
    model,
    studio: s.audioFieldRigResponse >= 0.5,
    ...placement(s, n),
    level: s[micKey(n, 'Level')],
    aim: s[micKey(n, 'Aim')],
    tilt: s[micKey(n, 'Tilt')],
    width: s[micKey(n, 'Width')] / 100,
    pan: s[micKey(n, 'Pan')] / 100,
    send: s[micKey(n, 'Send')] / 100,
  }
}

/** Solo an installed stand even when muted. An empty solo falls back to the mix. */
export function fieldFrame(s: FieldMix) {
  const listen = Math.round(s.audioFieldRigListen)
  const exists = stands.some(n => n === listen && Math.round(s[micKey(n, 'Model')]) !== 0)
  const mics = stands.map(n => {
    if (exists ? n !== listen : s[micKey(n, 'Mute')] >= 0.5) return null
    if (s[micKey(n, 'Level')] <= -60) return null
    return standMic(s, n)
  })
  return { mics }
}

/** A new mic gets a clear seat where possible. A swap changes just the
 * capsule, so there is no level jump from resetting the fader or the send. */
export function fitMic(s: FieldMix, n: Stand, model: number): Partial<FieldMix> {
  const key = micKey(n, 'Model')
  if (!model) {
    return { [key]: 0, ...(s.audioFieldRigListen === n ? { audioFieldRigListen: 0 } : {}) }
  }
  if (Math.round(s[key])) return { [key]: model }
  const taken = stands.filter(k => Math.round(s[micKey(k, 'Model')])).map(k => placement(s, k))
  const point = placement(s, n)
  const free = (rail: number, x: number) =>
    taken.every(p => Math.hypot(p.x - x, p.depth - centre(rail, x)) > 0.19)
  const patch: Partial<FieldMix> = { [key]: model, [micKey(n, 'Mute')]: 0 }
  if (!taken.some(p => Math.hypot(p.x - point.x, p.depth - point.depth) < 0.2)) return patch
  for (const rail of [1, 2, 0])
    for (const x of [0.22, 0.78, 0.5, 0.09, 0.91]) {
      if (free(rail, x))
        return {
          ...patch,
          [micKey(n, 'Rail')]: rail,
          [micKey(n, 'Across')]: Math.round(x * 100),
          [micKey(n, 'Depth')]: 0,
        }
    }
  return patch
}

export const layouts = [
  'Close ribbon',
  'Across the gorge',
  'Stereo pair',
  'Full circle',
  'Under stone',
  'Eight stands',
  'Warsaw garden',
] as const
// The Field Recorder layouts share stand settings only. Cabinet owns the room mix.
export function arrange(index: number): FieldMix {
  const s = { ...fieldMics.defaults }
  function add(n: Stand, model: number, rail: number, side: number, aim: number, pan = 0, level = 0) {
    s[micKey(n, 'Model')] = model
    s[micKey(n, 'Rail')] = rail
    s[micKey(n, 'Across')] = side
    s[micKey(n, 'Aim')] = aim
    s[micKey(n, 'Pan')] = pan
    s[micKey(n, 'Level')] = level
  }
  if (index === 0) {
    add(1, 1, 2, 43, 8, 0, 5)
  } else if (index === 1) {
    add(1, 5, 0, 63, -20, 0, 5)
  } else if (index === 2) {
    add(1, 4, 1, 43, -45, -82, 2)
    add(2, 4, 1, 57, 45, 82, 2)
  } else if (index === 3) {
    add(1, 9, 1, 50, 0, 0, 3)
  } else if (index === 4) {
    add(1, 10, 1, 33, 0, -28)
    add(2, 11, 1, 74, 0, 28, -4)
  } else if (index === 6) {
    // Model the angles of the two stereo pairs on Freesound 790889.
    // Rear bearings are 60° either side of the backward axis.
    add(1, 5, 1, 39, -45, -75, -4)
    add(2, 5, 1, 61, 45, 75, -4)
    add(3, 4, 0, 39, -120, -80, -6)
    add(4, 4, 0, 61, 120, 80, -6)
  } else {
    add(1, 1, 2, 30, 18, -38, -11)
    add(2, 2, 2, 70, -18, 38, -11)
    add(3, 4, 1, 20, 45, -65, -12)
    add(4, 4, 1, 80, -45, 65, -12)
    add(5, 6, 0, 50, 0, 0, -9)
    add(6, 8, 0, 18, 35, -20, -16)
    add(7, 9, 0, 81, 0, 22, -17)
    add(8, 10, 1, 48, 0, 0, -15)
  }
  return s
}
