import type {
  Pulse,
  DeviceDial as Dial,
  PulsePattern as Module,
  DevicePatch as Patch,
} from '@waterfallmusic/sdk/constellation/parameters'

export const lanes = ['pitch', 'duration', 'velocity', 'mute'] as const
export type Lane = (typeof lanes)[number]
export const slots = Array.from({ length: 16 }, (_, i) => i)

const divisions = [1, 2, 3, 4, 8]
const resets = [Infinity, 16, 8, 4]
const ranges: Record<Lane, [string, number, number]> = {
  pitch: ['Pitch', -24, 24],
  duration: ['Duration', 0, 16],
  velocity: ['Velocity', -64, 64],
  mute: ['Mute', 0, 1],
}

interface Program {
  advance: number
  division: number
  reset: number
  transpose: number
  pitch: Row
  duration: Row
  velocity: Row
  mute: Row
}
type Row = [length: number, shape: (step: number) => number]

// Expand the starting shapes once. Every cell, including those beyond each
// row's current loop point, lives in the patch and can be recalled or edited.
function program(name: string, settings: Program) {
  const { advance, division, reset, transpose } = settings
  const patch: Patch = { advance, division, reset, transpose }
  for (const lane of lanes) {
    const [length, shape] = settings[lane]
    patch[lane + 'Length'] = length
    for (const i of slots) patch[lane + i] = shape(i % length)
  }
  return { name, patch }
}

const presets = [
  program('Pool lights', {
    advance: 0,
    division: 1,
    reset: 0,
    transpose: 0,
    pitch: [5, i => (i * 7) % 12],
    duration: [3, i => (i === 1 ? 1 : 0)],
    velocity: [4, i => 18 - 10 * i],
    mute: [7, i => Number(i === 3)],
  }),
  program('Freight elevator', {
    advance: 1,
    division: 0,
    reset: 2,
    transpose: -12,
    pitch: [8, i => (i % 2) * 12 - Math.floor(i / 2) * 2],
    duration: [4, i => (i === 0 ? 2 : 0)],
    velocity: [5, i => (i % 2 ? -36 : 24 - i * 4)],
    mute: [9, i => Number(i % 3 === 1 || i === 8)],
  }),
  program('Daybreak', {
    advance: 0,
    division: 2,
    reset: 1,
    transpose: 7,
    pitch: [6, i => Math.min(i, 6 - i) * 5],
    duration: [5, i => (i % 2 ? 0 : 4 - i / 2)],
    velocity: [7, i => 14 - 12 * Math.abs(3 - i)],
    mute: [4, i => Number(i === 2)],
  }),
]

const initial = presets[0]!.patch
function dial(key: string, label: string, min: number, max: number, hidden = false): Dial {
  return { key, label, min, max, step: 1, value: initial[key]!, hidden }
}

export const device: Module = {
  id: 'notemotelbox',
  title: 'Note Water Motel Mini',
  kind: 'instrument',
  patterns: false,
  inputOnly: ['advance'],
  accent: '#ffbe78',
  help: 'Four independent cycles shift pitch, set duration, accent and mute incoming notes. An empty track supplies a regular pulse. Zero duration keeps the original gate.',
  presets,
  dials: [
    { ...dial('advance', 'Track advance', 0, 1), choices: ['Note count', 'Grid position'] },
    { ...dial('division', 'Division', 0, 4), choices: ['1/16', '1/8', 'Dotted 1/8', '1/4', '1/2'] },
    { ...dial('reset', 'Reset', 0, 3), choices: ['Loop', 'Every bar', 'Every 8 steps', 'Every 4 steps'] },
    { ...dial('transpose', 'Transpose', -24, 24), unit: ' st' },
    ...lanes.flatMap(lane => {
      const [label, min, max] = ranges[lane]
      return [
        dial(lane + 'Length', label + ' cycle', 1, slots.length, true),
        ...slots.map(i => dial(lane + i, label + ' ' + (i + 1), min, max, true)),
      ]
    }),
  ],
}

function attack(hit: Pulse) {
  return (
    Number.isFinite(hit.at) &&
    hit.at >= 0 &&
    Number.isFinite(hit.note) &&
    Number.isFinite(hit.velocity) &&
    hit.velocity > 0 &&
    Number.isFinite(hit.length) &&
    hit.length > 0
  )
}

/** The face follows the raw attacks, including any muted by this device.
 * Grid advance continues through gaps. Time is relative to the host loop. */
export function position(p: Patch, tick: number, input?: readonly Pulse[], barSteps = 16) {
  if (!Number.isFinite(tick) || tick < 0) return -1
  const elapsed = tick % (p.reset === 1 ? barSteps : resets[p.reset!]!)
  if (p.advance || !input?.length) return Math.floor(elapsed / divisions[p.division!]!)
  const start = tick - elapsed
  let index = -1
  for (const hit of input) if (attack(hit) && hit.at >= start && hit.at <= tick) index++
  return index
}

function cell(p: Patch, lane: Lane, index: number) {
  return p[lane + (index % p[lane + 'Length']!)]!
}

export function generate(
  p: Patch,
  length: number,
  input?: readonly Pulse[],
  barSteps = 16,
  until = length,
): Pulse[] {
  const result: Pulse[] = []
  if (!Number.isFinite(length) || length <= 0) return result
  const stride = divisions[p.division!]!
  const period = p.reset === 1 && barSteps > 0 ? barSteps : resets[p.reset!]!

  function play(hit: Pulse, index: number) {
    if (cell(p, 'mute', index)) return
    const note = hit.note + p.transpose! + cell(p, 'pitch', index)
    const velocity = hit.velocity + cell(p, 'velocity', index)
    const gate = cell(p, 'duration', index) || hit.length
    result.push({
      ...hit,
      note: Math.min(127, Math.max(0, Math.round(note))),
      velocity: Math.min(127, Math.max(1, Math.round(velocity))),
      length: Math.min(until - hit.at, gate),
    })
  }

  if (!input?.length) {
    // Restart the pulse too, so dotted subdivisions land on the reset downbeat.
    for (let start = 0; start < length; start += period) {
      const end = Math.min(start + period, length)
      for (let at = start; at < end; at += stride)
        play({ at, note: 60, velocity: 88, length: stride * 0.75 }, (at - start) / stride)
    }
  } else {
    // Stable order gives simultaneous notes distinct offsets in count mode.
    // A mute consumes its position. Each retrigger keeps its own release.
    const hits = input.filter(hit => attack(hit) && hit.at < length).sort((a, b) => a.at - b.at)
    let index = 0,
      block = 0
    for (const hit of hits) {
      const current = Math.floor(hit.at / period)
      if (current !== block) {
        block = current
        index = 0
      }
      play(hit, p.advance ? Math.floor((hit.at % period) / stride) : index)
      index++
    }
  }
  return result
}
