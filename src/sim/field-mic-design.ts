// First-order tonal profiles. They do not claim to match particular commercial equipment.
import { voicings } from '@waterfallsim/studio/audio/field/voicing'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const capsules = [
  { name: 'Off', group: 'Empty', pattern: 'off', body: 0, air: 0, cut: 0, top: 0, focus: 0, width: 0 },
  { name: 'Broad ribbon', group: 'Vintage', pattern: 'eight', body: 2.1, air: -4, cut: 44, top: 12300, focus: 0.75, width: 0.84 },
  { name: 'Studio valve', group: 'Vintage', pattern: 'heart', body: 1.9, air: 1.4, cut: 63, top: 15100, focus: 0.56, width: 1.04 },
  { name: 'Radio desk', group: 'Vintage', pattern: 'dynamic', body: -0.3, air: -2, cut: 133, top: 7450, focus: 0.78, width: 0.62 },
  { name: 'Silver pencil', group: 'Vintage', pattern: 'heart', body: -1.4, air: 2.9, cut: 79, top: 15900, focus: 0.67, width: 0.92 },
  { name: 'Studio condenser', group: 'Modern', pattern: 'heart', body: 0.4, air: 0.8, cut: 36, top: 19100, focus: 0.6, width: 1 },
  { name: 'Long shotgun', group: 'Modern', pattern: 'beam', body: -1, air: 2.1, cut: 85, top: 16600, focus: 0.95, width: 0.52 },
  { name: 'Quiet omni', group: 'Modern', pattern: 'omni', body: 0, air: 0, cut: 25, top: 19100, focus: 0, width: 1 },
  { name: 'Wide pair', group: 'Modern', pattern: 'pair', body: -0.5, air: 1.3, cut: 46, top: 18300, focus: 0.42, width: 1.27 },
  { name: '360° array', group: 'Spatial', pattern: 'sphere', body: 0, air: 0, cut: 26, top: 19000, focus: 0, width: 1.08 },
  { name: 'Hydrophone', group: 'Special', pattern: 'water', body: 3.4, air: -6, cut: 39, top: 2840, focus: 0, width: 0.75 },
  { name: 'Rock contact', group: 'Special', pattern: 'rock', body: 4.4, air: -7, cut: 92, top: 1870, focus: 0, width: 0.37 },
  { name: 'Headphone pair', group: 'Spatial', pattern: 'pair', body: 0.7, air: 1.7, cut: 45, top: 17400, focus: 0.25, width: 1.3 },
  { name: 'Parabolic dish', group: 'Special', pattern: 'dish', body: -3, air: 3.6, cut: 320, top: 12000, focus: 0.985, width: 0.32 },
] as const

export const stands = [1, 2, 3, 4, 5, 6, 7, 8] as const
export type Stand = (typeof stands)[number]
export const tracks = ['Bank', 'Pool', 'Crest'] as const
export const rooms = ['Scene', 'Open river', 'Gorge', 'Under stone', 'Scene IR'] as const
export const sceneIR = rooms.indexOf('Scene IR')
export const followsScene = (space: number) => Math.round(space) === 0 || Math.round(space) === sceneIR
export const parts = ['Model', 'Rail', 'Across', 'Depth', 'Height', 'Aim', 'Tilt', 'Pan', 'Width', 'Level', 'Send', 'Mute'] as const
export type Part = (typeof parts)[number]
export const micKey = <N extends Stand, K extends Part>(n: N, part: K) => `audioFieldMic${n}${part}` as const
type Dial = readonly [number, string, number, number, number, string, string]
const perMic = {
  Model: [0, 'model', 0, capsules.length - 1, 1, '', 'Swap the capsule without moving the stand.'],
  Rail: [1, 'rail', 0, 2, 1, '', 'Bank, pool or crest.'],
  Across: [50, 'side', 0, 100, 1, '%', 'Move across the waterfall.'],
  Depth: [0, 'reach', -100, 100, 1, '%', 'Lean towards the next rail, or pull back.'],
  Height: [95, 'height', 0, 450, 1, 'cm', 'Raise the mic on its stand.'],
  Aim: [0, 'aim', -180, 180, 1, '°', 'Pan the pickup cone. Zero faces the waterfall.'],
  Tilt: [0, 'tilt', -85, 85, 1, '°', 'Tip the capsule up or down.'],
  Pan: [0, 'pan', -100, 100, 1, '%', 'Position this channel in the stereo mix.'],
  Width: [100, 'width', 0, 150, 1, '%', 'Control the stereo spread of this mic.'],
  Level: [0, 'trim', -60, 6, 1, 'dB', 'Adjust this channel. The lowest position is silent.'],
  Send: [75, 'room send', 0, 100, 1, '%', 'How much of this channel feeds the reverb.'],
  Mute: [0, 'mute', 0, 1, 1, '', 'Silence this channel in the mix.'],
} as const satisfies Record<Part, Dial>
const channels = {} as Record<`audioFieldMic${Stand}${Part}`, Dial>
for (const n of stands) for (const part of parts) {
  const [value, name, low, high, step, unit, help] = perMic[part]
  channels[micKey(n, part)] = [n === 1 && part === 'Model' ? 5 : value, `Mic ${n} ${name}`, low, high, step, unit, help]
}

export const fieldMics = defineDials({
  audioFieldRigEnable: [0, 'Mic rack enabled', 0, 1, 1, '', 'Switch Field Recorder between the original loop and the microphones.'],
  audioFieldRigListen: [0, 'Listen to mic', 0, 8, 1, '', 'Hear one mic, or choose zero to hear the mix.'],
  audioFieldRigMix: [100, 'Mic blend', 0, 100, 1, '%', 'Blend the processed perspective with the original take.'],
  audioFieldRigSpace: [0, 'Recording space', 0, rooms.length - 1, 1, '', 'Scene IR reflects the recording from the banks, water and roof at your mic position. Scene follows the room decay alone.'],
  audioFieldRigWet: [34, 'Room mix', 0, 100, 1, '%', 'Control the balance of direct and reflected sound.'],
  ...channels,
  audioFieldRigResponse: [0, 'Studio response', 0, 1, 1, '', 'Turning a directional mic away softens the treble. Moving closer can boost the bass. Higher input levels can round off peaks.'],
})
export type FieldMix = typeof fieldMics.defaults
export const micKeys = Object.keys(fieldMics.defaults) as (keyof FieldMix)[]

const unit = (n: number) => Math.max(0, Math.min(n, 1))
export const centre = (rail: number, x: number) =>
  rail === 2 ? .84 + .045 * Math.sin(2 * Math.PI * x)
    : rail === 1 ? .5 - .052 * Math.cos(2 * Math.PI * x)
      : .13 + .068 * Math.sin(Math.PI * x)
export function placement(s: FieldMix, n: Stand) {
  const x = unit(s[micKey(n, 'Across')] / 100)
  const rail = Math.round(s[micKey(n, 'Rail')])
  const depth = unit(centre(rail, x) + .145 * s[micKey(n, 'Depth')] / 100)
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
    if (Math.abs(d - centre(r, x)) + .04 < Math.abs(d - centre(best, x))) best = r
  }
  return {
    [micKey(n, 'Rail')]: best,
    [micKey(n, 'Across')]: Math.round(100 * x),
    [micKey(n, 'Depth')]: Math.round(100 * Math.max(-1, Math.min(1, (d - centre(best, x)) / .145))),
  }
}
// JS remainder follows the dividend. The second remainder after adding 360 keeps
// −540° and +180° on the same −180° seam.
export const wrapAim = (angle: number) => ((Math.round(angle) + 180) % 360 + 360) % 360 - 180

/** Pointer motion can cross a gap between bands in a single gesture.
 * Small keyboard steps start from the clamped position on every press. */
export function nudgeMic(s: FieldMix, n: Stand, dx: number, dy: number) {
  const p = placement(s, n)
  const direction = Math.sign(dy)
  const neighbour = p.rail + direction
  const depth = p.depth + dy / 80
  if (direction * s[micKey(n, 'Depth')] >= 100 && neighbour >= 0 && neighbour < tracks.length) {
    const edge = centre(neighbour, p.x) - direction * .145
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
    model, ...placement(s, n), level: s[micKey(n, 'Level')], studio: s.audioFieldRigResponse >= .5,
    aim: s[micKey(n, 'Aim')], tilt: s[micKey(n, 'Tilt')],
    width: s[micKey(n, 'Width')] / 100, pan: s[micKey(n, 'Pan')] / 100, send: s[micKey(n, 'Send')] / 100,
  }
}

/** The four pickup directions of a quad take are horizontal. Tilt and height
 * are modelled from the illustration, never inferred from the recording. */
export function fieldFrame(s: FieldMix, area?: FieldArea) {
  const listen = Math.round(s.audioFieldRigListen)
  const exists = stands.some(n => n === listen && Math.round(s[micKey(n, 'Model')]) !== 0)
  const mics = stands.map(n => {
    if (exists ? n !== listen : s[micKey(n, 'Mute')] >= .5) return null
    if (s[micKey(n, 'Level')] <= -60) return null
    return standMic(s, n)
  })
  // A single early return for the array. Only sounding stands with a room
  // send can pull its acoustic centre away from a soloed microphone.
  let paths: readonly FieldTap[] | undefined
  if (Math.round(s.audioFieldRigSpace) === sceneIR && area?.atMic && s.audioFieldRigWet) {
    let total = 0, x = 0, depth = 0, height = 0
    for (const mic of mics) if (mic) {
      // The room uses the centroid of the signals sent to it. Level is in
      // amplitude dB. With equal sends at x = 0 and 1, levels 0 and −6 dB put the
      // virtual mic at .501/(1+.501) ≈ .334.
      const weight = mic.send * 10 ** (mic.level / 20)
      total += weight
      x += weight * mic.x
      depth += weight * mic.depth
      height += weight * mic.height
    }
    if (total) paths = area.atMic(x / total, depth / total, height / total)
  }
  return { mics, space: { ...fieldSpace(s, area), wet: s.audioFieldRigWet / 100, paths } }
}

export function fieldSpace(s: FieldMix, area?: FieldArea) {
  const choice = Math.round(s.audioFieldRigSpace)
  return followsScene(choice) && area
    ? { decay: area.decay, cutoff: area.cutoff, diffuse: area.scatter, pre: area.predelay + .007 }
    : choice === 1 ? { decay: .43, cutoff: 11500, diffuse: .42, pre: .009 }
      : choice === 2 ? { decay: 3.55, cutoff: 6700, diffuse: .85, pre: .093 }
        : choice === 3 ? { decay: 1.93, cutoff: 3200, diffuse: .64, pre: .027 }
          : { decay: 1.35, cutoff: 15000 * .055 ** .38, diffuse: .73, pre: .018 }
}

type FieldTap = { delay: number; gain: number; pan: number }
export type FieldArea = {
  decay: number; cutoff: number; scatter: number; predelay: number
  atMic?: (x: number, depth: number, height: number) => readonly FieldTap[]
}

/** A new mic gets a clear seat where possible. A swap changes just the
 * capsule, so there is no level jump from resetting the fader or the send. */
export function fitMic(s: FieldMix, n: Stand, model: number): Partial<FieldMix> {
  const key = micKey(n, 'Model')
  if (!model) {
    const last = !stands.some(k => k !== n && Math.round(s[micKey(k, 'Model')]))
    return { [key]: 0, ...(Math.round(s.audioFieldRigListen) === n ? { audioFieldRigListen: 0 } : {}),
      ...(last ? { audioFieldRigEnable: 0 } : {}) }
  }
  if (Math.round(s[key])) return { [key]: model }
  const taken = stands.filter(k => Math.round(s[micKey(k, 'Model')])).map(k => placement(s, k))
  const point = placement(s, n)
  const free = (rail: number, x: number) => taken.every(p => Math.hypot(p.x - x, p.depth - centre(rail, x)) > .19)
  const patch: Partial<FieldMix> = { [key]: model, [micKey(n, 'Mute')]: 0 }
  if (!taken.some(p => Math.hypot(p.x - point.x, p.depth - point.depth) < .2)) return patch
  for (const rail of [1, 2, 0]) for (const x of [.22, .78, .5, .09, .91]) {
    if (free(rail, x)) return { ...patch, [micKey(n, 'Rail')]: rail, [micKey(n, 'Across')]: x * 100, [micKey(n, 'Depth')]: 0 }
  }
  return patch
}

export const layouts = ['Close ribbon', 'Across the gorge', 'Stereo pair', 'Full circle', 'Under stone', 'Eight stands', 'Warsaw garden'] as const
// Fixed trims measured against the bundled stereo takes. Keep about
// 1.5 dB of headroom on average. No compressor pumping when a bird calls.
export function arrange(index: number): FieldMix {
  const s = { ...fieldMics.defaults, audioFieldRigEnable: 1 }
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
    s.audioFieldRigSpace = 1
    s.audioFieldRigWet = 16
  } else if (index === 1) {
    add(1, 5, 0, 63, -20, 0, 5)
    s.audioFieldRigSpace = 2
    s.audioFieldRigWet = 69
  } else if (index === 2) {
    add(1, 4, 1, 43, -45, -82, 2)
    add(2, 4, 1, 57, 45, 82, 2)
  } else if (index === 3) {
    add(1, 9, 1, 50, 0, 0, 3)
    s.audioFieldRigWet = 20
  } else if (index === 4) {
    add(1, 10, 1, 33, 0, -28)
    add(2, 11, 1, 74, 0, 28, -4)
    s.audioFieldRigSpace = 3
  } else if (index === 6) {
    // Model the angles of the two stereo pairs on Freesound 790889.
    // Rear bearings are 60° either side of the backward axis.
    add(1, 5, 1, 39, -45, -75, -4)
    add(2, 5, 1, 61, 45, 75, -4)
    add(3, 4, 0, 39, -120, -80, -6)
    add(4, 4, 0, 61, 120, 80, -6)
    s.audioFieldRigSpace = 1
    s.audioFieldRigWet = 10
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

// The quick setups use ordinary stand and room controls. Only these six
// values follow a rail crossing. Side, reach and aim stay in the player's hands.
export const railSounds = [
  { label: 'Bank echo', model: 5, height: 95, space: 2, wet: 78 },
  { label: 'Underwater', model: 10, height: 0, space: 3, wet: 18 },
  { label: 'Crest spray', model: 4, height: 95, space: 1, wet: 9 },
] as const

export function railSound(rail: number, trims: readonly number[]) {
  const sound = railSounds[rail]
  if (!sound) throw new RangeError('Unknown microphone rail')
  return {
    audioFieldMic1Rail: rail, audioFieldMic1Model: sound.model, audioFieldMic1Height: sound.height,
    audioFieldMic1Level: trims[rail] ?? 0, audioFieldRigSpace: sound.space, audioFieldRigWet: sound.wet,
  }
}

export function playRail(rail: number, trims: readonly number[]): FieldMix {
  return { ...fieldMics.defaults, audioFieldRigEnable: 1, ...railSound(rail, trims) }
}

// In recorded channel order. Stereo has the front pair only. Aiming a
// single narrow capsule loses the contribution of the other directions.
export function focusInput(input: number, channels: 2 | 4): FieldMix {
  const aim = [-45, 45, -135, 135][input]
  if (aim === undefined || input >= channels) throw new RangeError('Unknown recording direction')
  return {
    ...fieldMics.defaults, audioFieldRigEnable: 1, audioFieldMic1Model: 6,
    audioFieldMic1Aim: aim, audioFieldMic1Level: channels === 4 ? 6 : 5,
    audioFieldRigSpace: 1, audioFieldRigWet: 10,
  }
}
