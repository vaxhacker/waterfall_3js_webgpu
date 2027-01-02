import type { Settings } from '@waterfallsim/studio/scene/settings'
import { type Vintage, vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import type { Boards } from '@waterfallsim/studio/scene/vintage-effects'

// Large mixes repeat the same set of knob names hundreds of times. Store
// one header per model in a scene link. Include every value, even defaults,
// so a new knob order or a new factory sound cannot change an old mix.
export function compactBoards(patch: Partial<Settings>) {
  if (!patch.vintageEQ && !patch.vintageFX) return patch
  const columns = new Map<string, string[]>()
  function row(v: Vintage) {
    const names = columns.get(v.id) ?? Object.keys(v.values)
    columns.set(v.id, names)
    return [v.id, v.on, ...names.map((key) => v.values[key])]
  }
  const out: Record<string, unknown> = { ...patch }
  if (patch.vintageEQ) out.vintageEQ = mapValues(patch.vintageEQ, row)
  if (patch.vintageFX) out.vintageFX = mapValues<Boards>(patch.vintageFX, (rack) => mapValues(rack, row))
  out.$boardDials = Object.fromEntries(columns)
  return out
}

function mapValues<T>(record: Record<string, T>, f: (value: T) => unknown) {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, f(value)]))
}

const object = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === 'object' && !Array.isArray(x)

// Expand only link rows. Scene files, A/B slots and old links stay in the
// normal named format. The normal scene reader still checks each setting,
// effect assignment, switch position and continuous range.
export function expandBoards(patch: unknown, invalid: () => Error) {
  if (!object(patch) || !Object.hasOwn(patch, '$boardDials')) return patch
  const { $boardDials: header, ...out } = patch
  if (!object(header) || (!out.vintageEQ && !out.vintageFX)) throw invalid()
  const columns = new Map<string, string[]>()
  for (const [id, names] of Object.entries(header)) {
    const model = vintageUnits.find((u) => u.id === id)
    if (!model || !Array.isArray(names)) throw invalid()
    const unique = new Set(names)
    const required = model.dials.filter((d) => d.key !== 'calibration' || unique.has(d.key))
    if (names.length !== required.length || !required.every((d) => unique.has(d.key))) throw invalid()
    columns.set(id, names)
  }
  function read(raw: unknown) {
    if (!Array.isArray(raw)) throw invalid()
    const [id, on] = raw
    const names = columns.get(id)
    if (!names || typeof on !== 'boolean' || raw.length !== names.length + 2) throw invalid()
    return { id, on, values: Object.fromEntries(names.map((key, i) => [key, raw[i + 2]])) }
  }
  function rack(value: unknown) {
    if (!object(value)) throw invalid()
    return mapValues(value, read)
  }
  if (out.vintageEQ != null) out.vintageEQ = rack(out.vintageEQ)
  if (out.vintageFX != null) {
    if (!object(out.vintageFX)) throw invalid()
    out.vintageFX = mapValues(out.vintageFX, rack)
  }
  return out
}
