import { target, valueAt } from '@waterfallsim/studio/scene/px24'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { destinations, devices, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import { basicModel, midiControls, midiDevices, type MidiControl } from '@waterfallmusic/sdk/midi-effects'

export const modes = ['Forward', 'Reverse', 'Ping-pong', 'Ping-pong ×2', 'Random', 'One shot']
export const steps = 16
export const channels = 'ABCDEFGH'
export interface MaqRow {
  values: number[]
  muted: boolean
  mutes: number
  scan: number
  first: number
  last: number
  divider: number
  mode: number
  glide: number
  target: string
  low: number
  high: number
}
export interface Maq16 {
  enabled: boolean
  rows: MaqRow[]
  presets: Record<number, MaqRow[]>
}
export function emptyRow(): MaqRow {
  return {
    values: Array<number>(steps).fill(64),
    muted: false,
    mutes: 0,
    scan: 0,
    first: 1,
    last: 16,
    divider: 6,
    mode: 0,
    glide: 0,
    target: '',
    low: 0,
    high: 127,
  }
}
export function defaultMaq(): Maq16 {
  return { enabled: false, rows: [emptyRow(), emptyRow()], presets: {} }
}

export function maqTarget(key: unknown): key is Parameter {
  if (typeof key !== 'string' || !Object.hasOwn(controls, key)) return false
  if (!target(key) && !/^audioWf33(?:X|Y|Size|Bright|Attack|Release|Chorus|Width)$/.test(key)) return false
  if (!key.startsWith('audio') || /(?:Tempo|Swing|Root|Clock|Mute|Solo|Bypass)$/.test(key)) return false
  const [, min, max, step] = controls[key as Parameter]
  return max > min && step > 0 && max - min > step
}

export function maqRange(key: string) {
  if (typeof key !== 'string') return
  if (key.startsWith('rack/')) {
    const dial = destinations.get(key.slice(5))?.dial
    return dial && dial.step > 0 ? dial : undefined
  }
  if (maqTarget(key)) {
    const [, min, max, step, unit] = controls[key]
    return { min, max, step, unit }
  }
  const midi = /^midi\/(?:[1-9]|1[0-6])\/([a-z]+(?:~[1-9][0-9]{0,14})?)\/([a-zA-Z]+)$/.exec(key)
  if (!midi) return
  const model = basicModel(midi[1]!)
  const field = midi[2]! as MidiControl
  if (!model || model === 'range' || !(midiDevices[model].fields as readonly string[]).includes(field)) return
  return { ...midiControls[field], step: 1 }
}

export function assignMaq(row: MaqRow, target: string): MaqRow {
  const range = maqRange(target)
  return { ...row, target, low: range?.min ?? 0, high: range?.max ?? 127 }
}

function number(value: number, min: number, max: number) {
  if (!Number.isFinite(value) || value < min || value > max) throw RangeError('Invalid MAQ16 value')
  return value
}
function integer(value: number, min: number, max: number) {
  if (!Number.isInteger(value)) throw RangeError('Expected a whole MAQ16 value')
  return number(value, min, max)
}
function readRow(row: MaqRow): MaqRow {
  if (!row || typeof row.muted !== 'boolean' || !Array.isArray(row.values) || row.values.length !== steps)
    throw TypeError('Invalid MAQ16 row')
  const range = maqRange(row.target)
  if (row.target !== '' && !range) throw RangeError('Invalid MAQ16 destination')
  return {
    values: Array.from(row.values, v => integer(v, 0, 127)),
    muted: row.muted,
    mutes: integer(row.mutes, 0, 65535),
    scan: integer(row.scan, 0, steps),
    first: integer(row.first, 1, steps),
    last: integer(row.last, row.first, steps),
    divider: integer(row.divider, 1, 96),
    mode: integer(row.mode, 0, modes.length - 1),
    glide: integer(row.glide, 0, 100),
    target: row.target,
    low: number(row.low, range?.min ?? 0, range?.max ?? 127),
    high: number(row.high, range?.min ?? 0, range?.max ?? 127),
  }
}
export function assignedElsewhere(rows: MaqRow[], index: number, target: string) {
  return !!target && rows.some((row, i) => i !== index && row.target === target)
}

function readRows(rows: Maq16['rows']): Maq16['rows'] {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > channels.length)
    throw TypeError('Expected one to eight MAQ16 channels')
  const result = Array.from(rows, readRow)
  if (result.some((row, i) => assignedElsewhere(result, i, row.target)))
    throw RangeError('Choose a different parameter for each row')
  return result
}
export function readMaq(value: unknown): Maq16 {
  const p = value as Maq16
  if (!p || typeof p !== 'object' || Array.isArray(p) || typeof p.enabled !== 'boolean')
    throw TypeError('Invalid MAQ16 pattern')
  // The first preview saved a single row. Restore the parameter and its
  // timing, dropping the old controller output on import.
  if ('values' in p && 'count' in p && 'grid' in p && 'direction' in p && 'target' in p && !('rows' in p)) {
    const legacy = value as {
      enabled: boolean
      values: number[]
      count: number
      grid: number
      direction: number
      target: string
    }
    const result = defaultMaq()
    result.enabled = legacy.enabled
    result.rows[0] = readRow({
      ...assignMaq(result.rows[0]!, legacy.target),
      values: legacy.values,
      last: legacy.count,
      mode: integer(legacy.direction, 0, 2),
      divider: [3, 6, 12, 24, 48][integer(legacy.grid, 0, 4)]!,
    })
    return result
  }
  const presets: Maq16['presets'] = {}
  if (!p.presets || typeof p.presets !== 'object' || Array.isArray(p.presets))
    throw TypeError('Invalid MAQ16 memories')
  for (const [key, rows] of Object.entries(p.presets)) {
    const slot = integer(Number(key), 1, 30)
    if (String(slot) !== key) throw RangeError('Invalid MAQ16 memory')
    presets[slot] = readRows(rows)
  }
  return { enabled: p.enabled, rows: readRows(p.rows), presets }
}

/** Clock divisions use 24 pulses per quarter. The random walk is repeatable
 * on a seek, when a window opens, and on the offline export clock. */
export function maqStep(row: MaqRow, tick: number) {
  if (row.scan) return row.scan - 1
  const pulse = Math.floor((Math.max(0, tick) * 6) / row.divider)
  const count = row.last - row.first + 1
  let index = pulse % count
  if (row.mode === 1) index = count - 1 - index
  if (row.mode === 2 && count > 1) {
    const end = count - 1
    index = end - Math.abs((pulse % (2 * end)) - end)
  }
  if (row.mode === 3 && pulse % (2 * count) >= count) index = count - 1 - index
  if (row.mode === 4) {
    const hash = Math.imul(pulse ^ 0x45d9f3b, 0x45d9f3b)
    index = (Math.imul(hash ^ (hash >>> 16), 0x45d9f3b) >>> 0) % count
  }
  if (row.mode === 5) index = Math.min(pulse, count - 1)
  return row.first - 1 + index
}
/** MIDI processors and rack instruments latch their values on attack. A ramp
 * sampled only at its start would play the previous step on every beat. */
export function maqGlides(key: string) {
  if (key.startsWith('midi/')) return false
  if (!key.startsWith('rack/')) return true
  const target = destinations.get(key.slice(5))
  return !!target && devices[target.id]?.kind !== 'instrument'
}
export function maqValue(row: MaqRow, tick: number): number | undefined {
  if (row.scan) return row.mutes & (1 << (row.scan - 1)) ? undefined : row.values[row.scan - 1]
  const phase = (Math.max(0, tick) * 6) / row.divider
  const elapsed = Math.floor(phase)
  if (!Number.isSafeInteger(elapsed)) return
  const active = ((1 << (row.last - row.first + 1)) - 1) << (row.first - 1)
  if ((row.mutes & active) === active) return
  // One shot stays at its endpoint however long the song runs.
  let pulse = row.mode === 5 ? Math.min(elapsed, row.last - row.first) : elapsed
  let step = maqStep(row, tick)
  // A muted step holds the last value. Before the first unmuted step,
  // leave the destination at its own setting.
  while (row.mutes & (1 << step)) {
    if (--pulse < 0) return
    step = maqStep(row, ((pulse + 0.5) * row.divider) / 6)
  }
  const value = row.values[step]!
  if (!row.glide || pulse === 0 || pulse < elapsed || !maqGlides(row.target)) return value
  const mix = Math.min(1, ((phase - pulse) * 100) / row.glide)
  const previous = maqValue({ ...row, glide: 0 }, ((pulse - 0.5) * row.divider) / 6) ?? value
  return previous + (value - previous) * mix
}
export function mappedValue(row: MaqRow, tick: number) {
  const value = maqValue(row, tick)
  const range = maqRange(row.target)
  if (value === undefined || !range) return
  if (maqTarget(row.target)) {
    return valueAt(
      {
        key: row.target,
        low: row.low,
        high: row.high,
        glide: 0,
        length: 1,
        muted: false,
        values: [(value * 100) / 127],
      },
      0,
    )
  }
  const raw = row.low + ((row.high - row.low) * value) / 127
  return Math.max(
    range.min,
    Math.min(range.max, range.min + Math.round((raw - range.min) / range.step) * range.step),
  )
}
export function applyMaq(p: Maq16, tick: number, out: Settings, missing?: (key: Parameter) => boolean) {
  if (!p.enabled) return
  for (const row of p.rows) {
    if (row.muted || !maqTarget(row.target) || missing?.(row.target)) continue
    const value = mappedValue(row, tick)
    if (value !== undefined) out[row.target] = value
  }
}

export function maqMidi(p: Maq16, n: number, id: string, tick: number): Patch {
  if (!p.enabled) return {}
  const prefix = 'midi/' + n + '/' + id + '/'
  const patch: Patch = {}
  for (const row of p.rows) {
    if (row.muted || !row.target.startsWith(prefix)) continue
    const value = mappedValue(row, tick)
    if (value !== undefined) patch[row.target.slice(prefix.length)] = value
  }
  return patch
}

export function maqRack(rack: Rack, p: Maq16, tick: number) {
  const patches: Record<string, Patch> = {}
  if (!p.enabled) return patches
  for (const row of p.rows) {
    if (row.muted || !row.target.startsWith('rack/')) continue
    const target = destinations.get(row.target.slice(5))
    if (!target || !rack[target.id]?.on) continue
    const value = mappedValue(row, tick)
    if (value === undefined) continue
    patches[target.id] ??= { ...rack[target.id]!.patch }
    patches[target.id]![target.dial.key] = value
  }
  return patches
}
