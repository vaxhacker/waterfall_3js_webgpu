import type { Settings } from '@waterfallsim/studio/scene/settings'

export const memoryNumbers = [1,2,3,4,5,6,7,8] as const
type Bank = readonly (Partial<Settings> | null)[]
const empty: Bank = memoryNumbers.map(() => null)
let last = '', parsed = empty

/** A scene holds a bounded bank of video patches, never image data. The
 * settings reader validates each occupied position like an app preset. */
export function readBank(text: unknown): Bank {
  if (text === last) return parsed
  if (typeof text !== 'string' || text.length > 32768) throw Error('Invalid switcher memory')
  const slots = text ? JSON.parse(text) : empty
  if (!Array.isArray(slots) || slots.length !== 8 ||
      slots.some(value => value !== null && (typeof value !== 'object' || Array.isArray(value))))
    throw Error('Invalid switcher memory')
  last = text
  parsed = slots
  return parsed
}
