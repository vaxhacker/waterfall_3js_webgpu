// A two-way difference of the same records, arrays and scalars as Save.
// Only added or removed subtrees are kept whole. A changed cell costs the
// same on a full pattern bank as it does on an empty track.
export type Direction = 'before' | 'after'
type Pair<T> = { before: T; after: T }
type Fields = { [key: string]: Change }
type Values = Record<string, unknown>
export type Change = Pair<unknown> | { fields: Fields; order?: Pair<string[]> }

function record(value: unknown): value is Values {
  return !!value && typeof value === 'object'
}

export function difference(a: unknown, b: unknown, recordName = ''): Change | undefined {
  if (a === b) return
  if (!record(a) || !record(b) || Array.isArray(a) !== Array.isArray(b)) return { before: a, after: b }
  let fields: Fields | undefined
  const left = Object.keys(a)
  const right = Object.keys(b)
  let reordered = false
  for (const [i, key] of left.entries()) {
    if (key !== right[i]) reordered = true
    const change = difference(a[key], b[key], key)
    if (change) {
      fields ??= {}
      fields[key] = change
    }
  }
  for (const key of right) {
    if (!Object.hasOwn(a, key)) {
      fields ??= {}
      fields[key] = { before: undefined, after: b[key] }
    }
  }
  // Key order matters for a byte-identical file, e.g. a removed patch
  // between two others. Arrays always follow their indices.
  // The file writer supplies the top level and the Studio catalog order.
  // Don't copy thousands of unrelated setting names on a fader reset.
  if (
    recordName &&
    recordName !== 'settings' &&
    !Array.isArray(a) &&
    (reordered || left.length !== right.length)
  )
    return { fields: fields ?? {}, order: { before: left, after: right } }
  return fields && { fields }
}

/** Apply by copying just the path. A jump that fails validation leaves even
 * the comparison baseline intact. Arrays in a file are dense. */
export function changed(value: unknown, change: Change, side: Direction): unknown {
  if (!('fields' in change)) return change[side]
  if (!record(value)) throw TypeError('Missing song field')
  const result: Values = Array.isArray(value) ? (value.slice() as unknown as Values) : { ...value }
  for (const [key, field] of Object.entries(change.fields)) {
    const next = changed(value[key], field, side)
    if (next !== undefined) result[key] = next
    else if (Array.isArray(result)) result.length = Math.min(result.length, Number(key))
    else delete result[key]
  }
  return change.order ? Object.fromEntries(change.order[side].map(key => [key, result[key]])) : result
}

/** Combine adjacent steps at the memory limit without replaying the song. */
export function together(first: Change, last: Change, name = ''): Change | undefined {
  if (!('fields' in first)) return difference(first.before, changed(first.after, last, 'after'), name)
  if (!('fields' in last)) return difference(changed(last.before, first, 'before'), last.after, name)
  const fields = { ...first.fields }
  for (const [key, edit] of Object.entries(last.fields)) {
    const before = fields[key]
    const both = before ? together(before, edit, key) : edit
    if (both) fields[key] = both
    else delete fields[key]
  }
  const before = first.order?.before ?? last.order?.before
  const after = last.order?.after ?? first.order?.after
  if (before && after && (before.length !== after.length || before.some((key, i) => key !== after[i])))
    return { fields, order: { before, after } }
  return Object.keys(fields).length ? { fields } : undefined
}

export interface SongField extends Pair<unknown> {
  readonly path: string[]
}
/** Flatten only on demand for a title or the selected step's details. */
export function* leaves(change: Change, path: string[] = []): Generator<SongField, void> {
  if (!('fields' in change)) yield { path, ...change }
  else for (const [key, field] of Object.entries(change.fields)) yield* leaves(field, [...path, key])
}
