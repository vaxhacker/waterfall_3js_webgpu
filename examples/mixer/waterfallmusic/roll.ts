import type { Hit } from '@waterfallmusic/sdk/devices/types'

/** An editor ID survives moves and unisons. Playback assigns its own voice IDs. */
export interface RollNote extends Hit {
  id: number
}

/** Straight sixteenths. The original take survives changes to the playing span. */
export interface RollTake {
  span: number
  notes: RollNote[]
}

const axes = ['bend', 'pressure', 'timbre'] as const
const noteKeys = ['id', 'at', 'length', 'note', 'velocity', 'lane', 'articulation', 'curves', ...axes]

function fields(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw TypeError('Expected a Piano Roll object')
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) throw TypeError('Invalid Piano Roll object')
  const data: Record<string, unknown> = Object.create(null)
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string' || !keys.includes(key)) throw TypeError('Unknown Piano Roll field')
    const field = Object.getOwnPropertyDescriptor(value, key)
    if (!field?.enumerable || !('value' in field)) throw TypeError('Invalid Piano Roll field')
    data[key] = field.value
  }
  return data
}

function list<T>(value: unknown, max: number, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max)
    throw RangeError('Expected a Piano Roll list of up to ' + max + ' entries')
  if (Reflect.ownKeys(value).length !== value.length + 1) throw TypeError('Invalid Piano Roll list')
  const result: T[] = []
  for (let i = 0; i < value.length; i++) {
    const item = Object.getOwnPropertyDescriptor(value, i)
    if (!item?.enumerable || !('value' in item)) throw TypeError('Expected a dense Piano Roll list')
    result.push(read(item.value))
  }
  return result
}

function bounded(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw RangeError('Expected a Piano Roll value from ' + min + ' to ' + max)
  return value
}

function integer(value: unknown, min: number, max: number) {
  if (!Number.isInteger(value)) throw RangeError('Expected an integer Piano Roll value')
  return bounded(value, min, max)
}

/** Validate and detach the entire take before an edit or song swap can publish it. */
export function readRoll(value: unknown): RollTake {
  const take = fields(value, ['span', 'notes'])
  const span = integer(take.span, 1, 384)
  const ids = new Set<number>()
  const notes = list(take.notes, 512, item => {
    const raw = fields(item, noteKeys)
    const id = integer(raw.id, 1, Number.MAX_SAFE_INTEGER)
    if (ids.has(id)) throw RangeError('Duplicate Piano Roll note ID')
    ids.add(id)
    const at = bounded(raw.at, 0, span)
    const length = bounded(raw.length, 0, span)
    if (at + length <= at || at + length > span) throw RangeError('Invalid Piano Roll note interval')
    const note: RollNote = {
      id,
      at,
      length,
      note: integer(raw.note, 0, 127),
      velocity: integer(raw.velocity, 1, 127),
    }
    if (Object.hasOwn(raw, 'lane')) note.lane = integer(raw.lane, 0, 127)
    if (Object.hasOwn(raw, 'articulation')) {
      const name = raw.articulation
      if (typeof name !== 'string' || !name.length || name.length > 128)
        throw TypeError('Invalid Piano Roll articulation')
      note.articulation = name
    }
    const curves = Object.hasOwn(raw, 'curves') ? fields(raw.curves, axes) : undefined
    for (const axis of axes) {
      const read = (v: unknown) => (axis === 'bend' ? bounded(v, -60, 60) : bounded(v, 0, 127))
      if (Object.hasOwn(raw, axis)) note[axis] = read(raw[axis])
      if (curves && Object.hasOwn(curves, axis)) {
        // Bay Light can emit 1,536 intervals plus their final endpoint.
        const samples = list(curves[axis], 1537, read)
        if (!samples.length) throw RangeError('Empty Piano Roll expression curve')
        note.curves ??= {}
        note.curves[axis] = samples
      }
    }
    if (curves && !note.curves) throw TypeError('Missing Piano Roll expression axis')
    return note
  })
  return { span, notes: notes.sort((a, b) => a.at - b.at || a.id - b.id) }
}

function clockStep(step: number, span: number, swing: number) {
  if (!Number.isFinite(step) || !Number.isFinite(swing) || Math.abs(swing) >= 100)
    throw RangeError('Invalid Piano Roll timing')
  return Math.max(0, Math.min(integer(span, 1, 384), step))
}

/** Only complete pairs swing. Keep an odd final step straight like Px24M.generatorOnset. */
export function rollTime(step: number, span: number, swing: number): number {
  const t = clockStep(step, span, swing)
  if (!swing || (span % 2 && t >= span - 1)) return t
  const phase = t % 2
  return t + (Math.min(phase, 2 - phase) * swing) / 100
}

/** Invert both edges of each performed note without quantizing off-grid timing. */
export function straightTime(step: number, span: number, swing: number): number {
  const t = clockStep(step, span, swing)
  if (!swing || (span % 2 && t >= span - 1)) return t
  const phase = t % 2
  const pair = t - phase
  const shift = swing / 100
  if (t === pair + 1 + shift) return pair + 1
  if (phase < 1 + shift) return pair + phase / (1 + shift)
  return pair + 2 - (2 - phase) / (1 - shift)
}
