export const number = (minimum: number, maximum: number, description = '') => ({
  type: 'number',
  minimum,
  maximum,
  description,
})
export const integer = (min: number, max: number, description = '') => ({
  ...number(min, max, description),
  type: 'integer',
})
export const text = { type: 'string', minLength: 1, maxLength: 160 }
export const flag = { type: 'boolean' }
export const pick = (values: readonly string[]) => ({ type: 'string', enum: values })
export const read = { readOnly: true }
export const track = integer(1, 16, 'One-based source index in the saved song.')
export const channel = integer(1, 16, 'MIDI channel, numbered from one.')
export const byte = integer(0, 127)
export const paging = { search: { type: 'string', maxLength: 100 }, offset: integer(0, 100000) }
export function pageOf<T>(all: readonly T[], offset: unknown, limit?: unknown) {
  const start = Number(offset ?? 0)
  const end = start + Number(limit ?? 24)
  return {
    count: all.length,
    offset: start,
    items: all.slice(start, end),
    ...(end < all.length && { nextOffset: end }),
  }
}
