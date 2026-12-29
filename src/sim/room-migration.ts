import { mixerBuses } from '@waterfallsim/studio/scene/strip-catalog'

type Saved = Record<string, unknown>
const record = (item: unknown): item is Saved => !!item && typeof item === 'object' && !Array.isArray(item)
const roomKeys = new Map(mixerBuses.map(({ id }) => [`audioMix${id}Room`, `audioMix${id}TapeB`] as const))
const destinations: ReadonlyMap<string, string> = new Map<string, string>([
  ...roomKeys,
  ['audioReverb', 'audioTapeBLevel'],
])
const obsolete = new Set(['audioTapeARoom', 'audioTapeBRoom'])

// Old room gain was sin(mix * pi / 2). B sends start at −6 dB to
// leave space for a louder instrument, so add 6 dB at the return.
function level(key: string, value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw Error('Invalid saved room gain')
  if (key === 'audioReverb') {
    if (value < 0 || value > 100) throw Error('Invalid reverb mix')
    return Math.max(-60, 6 + 20 * Math.log10(Math.sin((value * Math.PI) / 200)))
  }
  if (value < -60 || value > 6) throw Error('Invalid room send')
  return Math.max(-60, value - 6)
}

function routes(value: unknown, ranges: boolean) {
  if (!record(value)) return value
  const entries = Object.entries(value).flatMap(([key, data]): [string, unknown][] => {
    if (obsolete.has(key)) return []
    const dest = destinations.get(key)
    if (!dest) return [[key, data]]
    if (Object.hasOwn(value, dest)) return []
    if (!ranges || !record(data)) return [[dest, data]]
    const limits = Object.entries(data).map(([bit, mapping]) => [
      bit,
      record(mapping) ? { ...mapping, min: level(key, mapping.min), max: level(key, mapping.max) } : mapping,
    ])
    return [[dest, Object.fromEntries(limits)]]
  })
  return Object.fromEntries(entries)
}

function macros(value: unknown) {
  if (!Array.isArray(value)) return value
  const reserved = new Set<unknown>()
  for (const row of value)
    if (record(row) && Array.isArray(row.targets)) {
      for (const item of row.targets) if (record(item)) reserved.add(item.key)
    }
  return value.map((row: unknown) => {
    if (!record(row) || !Array.isArray(row.targets)) return row
    const targets = row.targets.flatMap((item: unknown) => {
      if (!record(item) || typeof item.key !== 'string') return [item]
      const key = item.key
      if (obsolete.has(key)) return []
      const dest = destinations.get(key)
      if (!dest) return [item]
      if (reserved.has(dest)) return []
      return [
        {
          ...item,
          key: dest,
          low: level(key, item.low),
          high: level(key, item.high),
          home: level(key, item.home),
        },
      ]
    })
    return { ...row, targets }
  })
}

const tables = ['routes', 'routeRanges', 'routeAmounts', 'chainLanes'] as const
const historical = (key: unknown) => typeof key === 'string' && (destinations.has(key) || obsolete.has(key))

/** Whether settings hold any name that migrateRoom would replace. Most don't,
 * and can be read as they are instead of copying thousands of fields. */
export function needsRoomMigration(source: Saved) {
  const { macroMap } = source
  return [...destinations.keys(), ...obsolete].some(key => Object.hasOwn(source, key)) ||
    tables.some(key => record(source[key]) && Object.keys(source[key]).some(historical)) ||
    (Array.isArray(macroMap) && macroMap.some((row: unknown) => record(row) && Array.isArray(row.targets) &&
      row.targets.some((item: unknown) => record(item) && historical(item.key))))
}

// Merge only known historical names. A saved parallel tape mix takes
// precedence where the old file deliberately used B for another effect.
// No return feeds itself. The new audio graph never reads a legacy field.
export function migrateRoom(source: Saved) {
  const values: Saved = { ...source }
  const full =
    source.audioReverb !== undefined && Array.from(roomKeys.keys()).some((k) => Object.hasOwn(source, k))
  const existing = Array.from(roomKeys.values()).some((k) => typeof source[k] === 'number' && source[k] > -60)
  const tapeOnly =
    existing &&
    (source.audioReturnReverbBypass === undefined ||
      (typeof source.audioReturnReverbBypass === 'number' && source.audioReturnReverbBypass >= 0.5))
  let migrated = false
  for (const [old, key] of destinations) {
    if (!Object.hasOwn(source, old)) continue
    const db = level(old, source[old])
    delete values[old]
    migrated = true
    if (tapeOnly) continue
    if (key === 'audioTapeBLevel' || !existing || source[key] === undefined || source[key] === -60)
      values[key] = db
  }
  for (const key of obsolete) delete values[key]
  if (migrated && !tapeOnly) {
    values.audioReturnReverbBypass = full && !existing ? 0 : (source.audioReturnReverbBypass ?? 0)
    if (!existing) values.audioTapeBHeadBypass = 1
  }
  for (const key of tables)
    if (Object.hasOwn(values, key)) values[key] = routes(values[key], key === 'routeRanges')
  if (Object.hasOwn(values, 'macroMap')) values.macroMap = macros(values.macroMap)
  return values
}
