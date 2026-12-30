import type { DeviceDial, DeviceDefinition } from '@waterfallsim/sdk/parameters'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

/** A rack dial belongs to its slot. A generator can be installed once per track.
 * Only the wiring goes into the global routing tables. Never flatten a patch
 * into the scene defaults or add a second editable copy to Explorer. */
export type DevicePath = `audioDevice.${string}`
export const devicePath = (id: string, field: string, track = 0): DevicePath =>
  `audioDevice.${track}.${id}.${field}`

type Address = { id: string; dial: DeviceDial; track: number; trim: boolean }
type Scale = readonly [string, number, number, number, string]
const addresses = new Map<string, Address>()
const scales = new Map<string, Scale>()
let catalog: object | undefined

// Only nested destinations are sparse. Non-enumerable descriptors let the
// standard range, route and document validators use their exact native units.
export function withDeviceScales<T extends object>(controls: T) {
  catalog = controls
  for (const [name, value] of scales) Object.defineProperty(controls, name, { value })
  return controls
}
export function registerDevice(spec: DeviceDefinition & {title: string}, track = 0, trim?: DeviceDial, tone?: readonly string[]) {
  function add(dial: DeviceDial, master: boolean) {
    if (dial.actionOnly || dial.choices || (dial.hidden && !tone?.includes(dial.key)) || !(dial.max > dial.min)) return
    const id = spec.id
    const key = devicePath(id, master ? '$level' : dial.key, track)
    const title = (track ? 'Track ' + track + ' · ' : '') + spec.title + ' · ' + dial.label
    const value: Scale = [title, dial.min, dial.max, dial.step, dial.unit ?? '']
    if (addresses.has(key)) throw Error('Duplicate device dial ' + key)
    addresses.set(key, {id, track, dial, trim: master})
    scales.set(key, value)
    if (catalog) Object.defineProperty(catalog, key, {value})
  }
  if (trim) add(trim, true)
  for (const dial of spec.dials) add(dial, false)
}
export const deviceAddress = (key: string) => addresses.get(key)

export function deviceRest(s: Settings, path: DevicePath) {
  const target = addresses.get(path)
  if (!target) return
  const { id, dial, track, trim } = target
  if (track) return s[deviceParameter(path)]
  const slot = s.constellation?.[id]
  return (trim ? slot?.level : slot?.patch[dial.key]) ?? dial.value
}

/** Copy only the rack, slots and patches that moved on this frame. */
export function writeDevice(base: Settings, frame: Settings, path: DevicePath, value: number) {
  const target = addresses.get(path)
  if (!target) return
  const { id, track, trim, dial } = target
  const stepped = Math.min(dial.max, Math.max(dial.min,
    Number((dial.min + Math.round((value - dial.min) / dial.step) * dial.step).toFixed(9))))
  if (track) {
    frame[deviceParameter(path)] = stepped
    return
  }
  const original = base.constellation?.[id]
  if (!original?.on) return
  if (frame.constellation === base.constellation) frame.constellation = { ...base.constellation }
  const rack = frame.constellation!
  if (rack[id] === original) rack[id] = { ...original }
  const slot = rack[id]!
  if (trim) slot.level = stepped
  else {
    if (slot.patch === original.patch) slot.patch = { ...original.patch }
    slot.patch[dial.key] = stepped
  }
}
// Keep the sparse, runtime-registered names out of the static Parameter
// union. Only a descriptor in the installed bank can cross this boundary.
export function deviceParameter(path: DevicePath): Parameter {
  if (!addresses.has(path)) throw Error('Unknown device route ' + path)
  return path as Parameter
}
export function devicePathKey(key: string) {
  return key.startsWith('audioDevice.') && addresses.has(key) ? key as DevicePath : undefined
}

// Give shared meters access to the current MIDI patch without retaining
// another copy of an instrument, serializing a reader, or importing Music.
type Reader = (id: string, track: number, key: string) => number | undefined
const readers = new WeakMap<Settings, Reader>()
export function provideDeviceReadings(settings: Settings, read: Reader) {
  readers.set(settings, read)
}
export function routeReading(settings: Settings, key: Parameter) {
  const path = devicePathKey(key)
  if (!path) return settings[key]
  const { id, track, dial } = addresses.get(key)!
  return settings[key] ?? deviceRest(settings, path) ?? readers.get(settings)?.(id,track,dial.key) ?? dial.value
}
