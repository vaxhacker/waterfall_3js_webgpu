import { device as print } from '@waterfallmusic/sdk/devices/riffle'
import {
  lanes,
  laneNames,
  readLane,
  editLane,
  laneRange,
  riffleDials,
  type Lane,
} from '@waterfallmusic/sdk/devices/riffle-state'
import type { Dial, Patch } from '@waterfallmusic/sdk/constellation/types'

const field = (key: string, label: string, min: number, max: number, value: number, hidden = true): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  hidden,
})
const main = riffleDials.filter(d => !/^(s\d+w|slot$|copyFrom$|lane$|dice$|wet$|division$)/.test(d.key))
const scales: Record<string, number[]> = {
  stutter: [2, 32, 8],
  gate: [2, 21, 9],
  pitch: [2, 25, 25],
  shift: [2, 21, 21],
  pan: [2, 21, 9],
  amp: [2, 21, 9],
}
const laneSettings = lanes.flatMap((id, i) => {
  const name = laneNames[id],
    size = scales[id]
  return [
    field('mode' + i, name + ' dice', 0, 8, i < 2 ? 2 : 4),
    field('auto' + i, name + ' auto', 0, 1, 0),
    ...(size ? [field('rows' + i, name + ' rows', size[0]!, size[1]!, size[2]!)] : []),
  ]
})
const settings = [
  ...main.map(d => ({ ...d, hidden: !['gain', 'smooth', 'steps'].includes(d.key) })),
  field('beats', 'Length in beats', 1, 24, 4),
  field('gateMin', 'Gate minimum', 0, 100, 0),
  field('gateMax', 'Gate maximum', 0, 100, 100),
  field('pitchMin', 'Low pitch', -24, 24, -12),
  field('pitchMax', 'High pitch', -24, 24, 12),
  field('shiftMin', 'Low shift', -10000, 10000, 0),
  field('shiftMax', 'High shift', -10000, 10000, 1000),
  field('curve', 'Amp curve', -100, 100, 0),
  field('panMin', 'Pan left', -50, 50, -50),
  field('panMax', 'Pan right', -50, 50, 50),
  field('ampFade', 'Amp glide', 0, 100, 0),
  field('pitchVar', 'Pitch variation', 0, 100, 0),
  field('pitchFade', 'Pitch glide', 0, 100, 0),
  field('shiftFade', 'Shift glide', 0, 100, 0),
  field('ampVar', 'Level variation', 0, 100, 0),
  field('gateFade', 'Gate fade', 0, 100, 10),
  field('panFade', 'Pan glide', 0, 100, 0),
  field('rollFade', 'Stutter fade', 0, 100, 10),
  ...laneSettings,
]
const defaults = (a: Dial[]) => Object.fromEntries(a.map(d => [d.key, d.value])) as Patch
const shiftOff = editLane({ steps: 32 }, 'shift', Array(32).fill(-1000))
const factory = { ...defaults(settings), ...shiftOff, pitchOn: 0, shiftOn: 0, smooth: 10 } as Patch
const keep = (p: Patch) =>
  Object.fromEntries(settings.map(d => [d.key, p[d.key] ?? factory[d.key]!])) as Patch
const initial = keep({
  ...defaults(print.dials),
  ...shiftOff,
  pitchOn: 0,
  shiftOn: 0,
  smooth: 10,
  ...editLane({ link: 1, steps: 8 }, 'left', [1, 1, 6, 4, 3, 3, 8, 2]),
  ...editLane({ link: 1, steps: 8 }, 'stutter', [1, 2, 1, 1, 1, 4, 1, 3]),
})
const key = (slot: number, index: number) => 'bank' + slot + 'x' + index
const banks = Array.from({ length: 10 }, (_, i) =>
  settings.map((d, j) =>
    field(key(i + 1, j), 'Pattern ' + (i + 1) + ' ' + d.label, d.min, d.max, factory[d.key]!),
  ),
)

// Exclusions are a performance constraint shared by all ten variations.
// A word is the exact unsigned mask of the 32 possible rows in a column.
export const maskKey = (lane: number, column: number) => 'rule' + lane + 'x' + column
// Preserve the saved Scope values 0 and 1. The next bit enables the grid overlay.
export const stereoScope = 1
export const gridWaveform = 2
const shared = [
  field('lock', 'Hold buffer', 0, 1, 0),
  field('recall', 'Pattern recall', 0, 10, 0, false),
  ...lanes.flatMap((id, i) =>
    Array.from({ length: 32 }, (_, j) =>
      field(maskKey(i, j), laneNames[id] + ' rules ' + (j + 1), 0, 4294967295, 0),
    ),
  ),
]
export const dials: Dial[] = [
  field('slot', 'Pattern', 1, 10, 1),
  ...settings.map(d => ({ ...d, value: initial[d.key]! })),
  field('lane', 'Lane', 0, 9, 0),
  field('copyFrom', 'Copy address', 0, 10, 0),
  field('rules', 'Rules view', 0, 1, 0),
  field('scope', 'Waveform views', 0, stereoScope | gridWaveform, stereoScope),
  field('palette', 'Theme', 0, 2, 0),
  ...shared,
  ...banks.flat(),
]

// Only the audible pattern and shared controls can change the playback plan.
// Recall can keep sounding a saved slot while the editor stays elsewhere.
export function samePlayback(a: Patch, b: Patch) {
  if (a === b) return true
  if (a.slot !== b.slot || a.recall !== b.recall) return false
  const pattern = a.recall && a.recall !== a.slot ? banks[a.recall - 1] : settings
  const unchanged = (d: Dial) => a[d.key] === b[d.key]
  return !!pattern && pattern.every(unchanged) && shared.every(unchanged)
}

export const presets = [
  ...print.presets.map(({ name, patch }) => {
    // Store the musical values on the live grid, whose vertical scale and
    // pan law differ from the track effect. All four use whole semitones
    // and multiples of 40 Hz. Pan goes from right at the bottom to left at the top.
    const live = {
      ...keep(patch),
      beats: 4 >> patch.division!,
      rows5: 21,
      rows9: 21,
      rows6: 25,
      pitchMin: -12,
      pitchMax: 12,
      rows7: 13,
      shiftMin: -240,
      shiftMax: 240,
      rows8: 21,
      panMin: -32,
      panMax: 32,
    }
    return {
      name,
      patch: {
        ...live,
        ...writeRows(
          live,
          6,
          readLane(patch, 'pitch').map(v => v + 12),
        ),
        ...writeRows(
          live,
          7,
          readLane(patch, 'shift').map(v => v / 40 + 6),
        ),
        ...writeRows(
          live,
          8,
          readLane(patch, 'pan').map(v => 10 - Math.round((Math.asin(v / 100) * 100) / Math.PI / 3.2)),
        ),
      },
    }
  }),
  {
    name: 'Backspin',
    patch: {
      ...factory,
      beats: 2,
      ...editLane({ link: 1, steps: 8 }, 'left', [8, 7, 6, 5, 4, 3, 2, 1]),
      ...editLane({ link: 1, steps: 8 }, 'leftDir', Array(8).fill(1)),
    },
  },
  { name: 'Tidal drift', patch: { ...initial, auto0: 1, mode0: 3, auto8: 1, mode8: 4, link: 0, smooth: 22 } },
  { name: 'Straight through', patch: { ...factory, smooth: 0 } },
]
export function resetLive() {
  return { ...factory }
}
function store(p: Patch, n: number) {
  return Object.fromEntries(settings.map((d, i) => [key(n, i), p[d.key]!] as const))
}
function recall(p: Patch, n: number) {
  return Object.fromEntries(settings.map((d, i) => [d.key, p[key(n, i)] ?? d.value] as const))
}
export function selectPattern(p: Patch, n: number): Patch {
  if (n === p.slot || !Number.isInteger(n) || n < 1 || n > 10) return {}
  return { ...store(p, p.slot!), ...recall(p, n), slot: n }
}
export function copyPattern(p: Patch): Patch {
  // Copy remembers the source address. Leaving it stores the final edit.
  return { copyFrom: p.slot! }
}
export function pastePattern(p: Patch): Patch {
  if (!p.copyFrom || p.copyFrom === p.slot) return {}
  const copy = recall(p, p.copyFrom)
  return { ...copy, ...store(copy, p.slot!) }
}
export function laneIndex(p: Patch, i: number) {
  return p.link && (i === 1 || i === 3) ? i - 1 : i
}
export function rowCount(p: Patch, i: number) {
  return i < 2 ? p.steps! : i < 4 ? 3 : p['rows' + i]!
}
export function rowsFor(p: Patch, i: number) {
  const id = lanes[i]!,
    count = rowCount(p, i)
  const { min, max } = laneRange(id, p.steps!)
  return readLane(p, id).map(x =>
    i === 4 ? Math.min(count - 1, x - 1) : Math.round(((x - min) * (count - 1)) / (max - min)),
  )
}
export function writeRows(p: Patch, i: number, values: number[]) {
  const id = lanes[i]!,
    count = rowCount(p, i)
  const { min, max } = laneRange(id, p.steps!)
  return editLane(
    p,
    id,
    values.map(x => (i === 4 ? x + 1 : min + (x * (max - min)) / (count - 1))),
  )
}
export function rangeFor(p: Patch, id: Lane): [number, number] {
  if (id === 'stutter') return [1, p.rows4!]
  if (id === 'pitch' || id === 'gate' || id === 'shift' || id === 'pan')
    return [p[id + 'Min']!, p[id + 'Max']!]
  const { min, max } = laneRange(id, p.steps!)
  return [min, max]
}
/** Keep both end stops and give the nearest interior row to zero.
 * Pan reads its scale in reverse, so its audible zero is stored at lo + hi. */
export function laneScale(p: Patch, i: number) {
  const [lo, hi] = rangeFor(p, lanes[i]!)
  const last = rowCount(p, i) - 1
  const values = Array.from({ length: last + 1 }, (_, r) => lo + ((hi - lo) * r) / last)
  if ((i === 6 || i === 7 || i === 8) && lo * hi < 0 && last >= 2) {
    const zero = i === 8 ? lo + hi : 0
    const row = Math.round(((zero - lo) * last) / (hi - lo))
    values[Math.max(1, Math.min(last - 1, row))] = zero
  }
  return values
}
export function nearestRow(scale: number[], value: number) {
  return scale.reduce(
    (best, next, r) => (Math.abs(next - value) < Math.abs(scale[best]! - value) ? r : best),
    0,
  )
}
/** Preserve pitch, shift and pan, including the hidden steps, when resizing a lane. */
export function resizeLane(p: Patch, i: number, key: string, value: number) {
  const edit = { [key]: value }
  if (i !== 6 && i !== 7 && i !== 8) return edit
  const old: Patch = { ...p, steps: 32 }
  const next: Patch = { ...old, ...edit }
  const id = lanes[i]!
  const [oldLo, oldHi] = rangeFor(old, id)
  const [lo, hi] = rangeFor(next, id)
  if (lo * hi < 0 && rowCount(next, i) === 2) {
    next['rows' + i] = edit['rows' + i] = 3
  }
  const before = laneScale(old, i)
  const after = laneScale(next, i)
  const offset = i === 8 ? lo + hi - oldLo - oldHi : 0
  const row = rowsFor(old, i).map(r => nearestRow(after, before[r]! + offset))
  return { ...edit, ...writeRows(next, i, row) }
}
export function masks(p: Patch, i: number) {
  const all = 2 ** rowCount(p, i) - 1
  return Array.from({ length: p.steps! }, (_, j) => {
    const bits = p[maskKey(laneIndex(p, i), j)] ?? 0
    // A shorter grid can hide the only allowed row. Keep its bottom
    // choice available and retain the hidden rules when growing again.
    return (bits & all) >>> 0 === all ? (bits & ~1) >>> 0 : bits
  })
}
// Self-contained so the worklet and manual edits have identical dice behaviour.
export function roll(row: number[], limit: number, mode: number, blocked: number[], seed: number) {
  let state = Math.imul(seed + 1, 0x9e3779b1)
  function pick(n: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state * n) / 4294967296)
  }
  const out = row.slice()
  if (mode === 2)
    for (let i = out.length - 1; i > 0; i--) {
      const j = pick(i + 1),
        a = out[i]!
      out[i] = out[j]!
      out[j] = a
    }
  for (let i = 0; i < row.length; i++) {
    const v = row[i]!,
      size = row.length
    let z =
      mode === 0
        ? row[size - 1 - i]!
        : mode === 1
          ? limit - 1 - v
          : mode === 2
            ? out[i]!
            : mode === 3 && i
              ? Math.max(0, Math.min(limit - 1, out[i - 1]! + pick(5) - 2))
              : mode === 5
                ? row[(i + 1) % size]!
                : mode === 6
                  ? (v + 1) % limit
                  : mode === 7
                    ? (v + limit - 1) % limit
                    : mode === 8
                      ? row[(i + size - 1) % size]!
                      : pick(limit)
    const mask = blocked[i]!
    if (mask & (1 << z)) {
      let n = 0
      z = v
      for (let j = 0; j < limit; j++) if (!(mask & (1 << j)) && pick(++n) === 0) z = j
    }
    out[i] = z
  }
  return out
}
export function rollEdit(p: Patch, i: number, mode = p['mode' + laneIndex(p, i)]!, row = rowsFor(p, i)) {
  const seed = (p.seed! + 1) % 1024
  return { ...writeRows(p, i, roll(row, rowCount(p, i), mode, masks(p, i), seed)), seed }
}
// A modulation target can audition another memory without overwriting
// the working edit or saving any generated steps into the project.
export function livePlan(input: Patch) {
  const shape = (smooth: number) => (smooth ? 100 - 99 * (smooth / 100) ** 0.125 : 0)
  const index = input.recall || input.slot!
  const p = index === input.slot ? input : { ...input, ...recall(input, index) }
  return {
    lines: lanes.map((id, i) => ({
      row: rowsFor(p, i),
      limit: rowCount(p, i),
      bounds: rangeFor(p, id),
      scale: laneScale(p, i),
      mask: masks(p, i),
      auto: !!p['auto' + i],
      mode: p['mode' + i]!,
      on: i < 4 || !!p[id + 'On'],
    })),
    pattern: index,
    editedLane: laneIndex(p, input.lane ?? 0),
    steps: p.steps!,
    beats: p.beats!,
    link: !!p.link,
    lock: !!p.lock,
    hold: Math.min(p.steps!, p.freeze!) - 1,
    holdFX: !!p.freezeFx,
    gain: 10 ** (p.gain! / 20),
    smooth: p.smooth!,
    tail: !!p.tail,
    seed: p.seed!,
    curve: p.curve! <= 0 ? 1 - 0.03 * p.curve! : 1 / (1 + 0.03 * p.curve!),
    variation: p.ampVar! / 100,
    reuse: p.pitchVar! / 100,
    rollFade: p.rollFade! / 200,
    pitchFade: shape(p.pitchFade!),
    shiftFade: shape(p.shiftFade!),
    ampFade: shape(p.ampFade!),
    panFade: shape(p.panFade!),
    gateFade: p.gateFade!,
  }
}
export type Plan = ReturnType<typeof livePlan>
