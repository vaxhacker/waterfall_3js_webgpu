// The matrix and the player use the same numeric domains. Nothing in this
// module mounts a device face, edits a preset or starts the audio graph.
import { avenueDials } from '@waterfallsim/studio/scene/avenue'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { deviceKeys } from '@waterfallsim/studio/scene/insert-design'
import { destination } from '@waterfallsim/studio/scene/modulation'
import { chainControls } from '@waterfallsim/studio/scene/sidechain-design'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { devices, levelDial } from '@waterfallmusic/sdk/constellation/bank'
import type { DeviceDial } from '@waterfallmusic/sdk/constellation/parameters'
import type { ModDial } from '@waterfallmusic/sdk/device-modulation'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import {
  isBasic,
  midiControls,
  midiDevices,
  midiEffectFields,
  type MidiControl,
} from '@waterfallmusic/sdk/midi-effects'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { midiDials, midiFields } from '@waterfallmusic/sdk/sequence'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

/** A rack device has one patch even when it changes track. A source belongs
 * to its writing lane, which may play through a different MIDI channel. */
export function modUid({ uid, channel, entry: { key } }: TrackDevice) {
  if (key.startsWith('constellation:')) return key
  if (key === 'px' || key === 'midi-effects' || key.startsWith('generator:'))
    return (/@(\d+)$/.exec(uid)?.[1] ?? channel) + ':' + key
  return uid
}

// File and panel limits for the 24 note cells. Suffixes start at one.
const cells: Record<string, [string, number, number, string?]> = {
  baseNote: ['Base note', 0, 127],
  durationMs: ['Duration', 0, 9999, ' ms'],
  note: ['Note', 0, 127],
  velocity: ['Velocity', 0, 127],
  gate: ['Gate', 1, 100, '%'],
  bar: ['Bar', 1, 16],
  shift: ['Shift', 0, 16],
  time: ['Time', 1, 31],
  releaseVelocity: ['Key-up velocity', -1, 127],
  delayMs: ['Delay', 0, 499, ' ms'],
  keyPad: ['Key pad', 0, 16],
}
export function noteDial(key: string, value: number, sampler: boolean): DeviceDial | undefined {
  const field = key.replace(/\d+$/, '')
  const n = key.slice(field.length)
  const spec = cells[field]
  if (!spec) return
  const [name, min, max, unit = ''] = spec
  return {
    key,
    label: n ? 'Step ' + n + ' · ' + name : name,
    min,
    step: 1,
    value,
    unit,
    // Sixteen adjacent sampler pads must fit in the MIDI key range.
    max: sampler && field === 'baseNote' ? 112 : max,
  }
}

const pattern = [
  noteDial('baseNote', 60, false)!,
  noteDial('durationMs', 0, false)!,
  ...Array.from({ length: 24 }, (_, i) =>
    Object.keys(cells)
      .filter(key => key !== 'baseNote' && key !== 'durationMs' && key !== 'keyPad')
      .map(key => noteDial(key + (i + 1), 0, false)!),
  ).flat(),
]
const sampler = [noteDial('baseNote', 36, true)!, noteDial('keyPad', 0, true)!]
const effects = Object.entries(midiEffectFields).map(([key, spec]) => ({ ...spec, key, step: 1 }))
const avenue = Object.entries(avenueDials).flatMap(([key, spec]) => {
  // Links govern paired edits, not the signal. Keep both channels independent.
  if (key === 'power' || key.endsWith('Link')) return []
  const side = /^[LR][a-z]/.test(key) && !key.startsWith('Limiter')
  const label = (side ? key[0] + ' · ' : '') + spec.label + (/(hp|lp)On$/.test(key) ? ' enabled' : '')
  return [{ ...spec, key, label }]
})

type LocalDial = DeviceDial & { reserved?: readonly number[] }
type LocalDevice = {
  id: string
  dials: readonly LocalDial[]
  viewKey?: string
  viewKeys?: readonly string[]
  holds?: readonly string[]
  sound?: readonly string[]
}

// A hidden dial can be a fully editable graphic control, e.g. a point on
// an EQ curve or every slider on Millrace. Leave out editor state, packed
// storage words and one-shot commands, including record and audition.
const deck =
  /^(snapshot|lane|poly|seed|single|pin|region|span|target|trackRec|motionRec|(?:bank|take)\d+Word\d+|vary(?:Loops|Pattern|Fx)|lock\d+)$/
const riffle =
  /^(lane|dice|slot|seed|(?:left|right|leftDir|rightDir|stutter|gate|pitch|shift|pan|amp)\d+|s\d+w\d+)$/
const family = /^(holdTone|holdRhythm|holdSequence|rows|generation|(?:pins|from|cell)\d+)$/
const editorKeys: Record<string, RegExp> = {
  abyssal: /^h\d+_\d+$/,
  bufferbend: /^(lane|slot|all|\w+Steps\d+)$/,
  cascade8: /^(manual|noteSource|node)$/,
  cracklebank: deck,
  darwin: family,
  fourshores: /^(roll|amount|mask|corner)$/,
  frosthold: /^(take|empty|spectrum)$/,
  glaciermill: /^(take|kept)$/,
  hexaflow: /^(row|step|(?:gate|cell)\d+_\d+)$/,
  icesieve: /^size$/,
  prismist: /^size$/,
  highmist: /^(dry|wet)$/,
  legowelt: /\.(unison|detune|width)$/,
  longrapids: /^(copy|digits|seed)$/,
  looptavern: /^feed$/,
  octaslice: deck,
  onedrop: /^(lane|loaded|cue|boundary|origin|quantize|draw|lock)$/,
  onewave: /^bendRange$/,
  patchcreek: /^(row|output|unit|cable|chord|previous\d+)$/,
  pebblegrid: /^(mode|brush|row|draw|lock\d+|pad\d+_\d+)$/,
  riffle,
  rifflelive: riffle,
  roadbook: /^(source|page\d+_\d+)$/,
  sluicebox: /^(take|stored|origin|word\d+)$/,
  spawning: family,
  splitcurrent: /^(caught|stage)$/,
  strataforge: /^(layer|lane|cell|s\d+\w+)$/,
  threeweirs: /^(slot|record\d+)$/,
  undertide: /^(links\d+_|low$|high$)/,
  vitreous: deck,
}
function playable(id: string, { key, min, max, step, actionOnly, hidden }: LocalDial) {
  if (actionOnly || !(min < max) || !(step > 0)) return false
  if (/^(edit|editor|editorMod|page|tab|tool|cursor|copyFrom|copyTo|armed|store|record)$/.test(key))
    return false
  if (key === 'tap' && (hidden || id === 'springheads')) return false
  if (key === 'selected' && id !== 'breakdeck') return false
  if (key === 'focus' && ['pitchpool', 'fourfalls', 'rushcut', 'cirrusbay'].includes(id)) return false
  if (hidden && /^(saved_|bank\d+x|rule\d+x)/.test(key)) return false
  return !editorKeys[id]?.test(key)
}

// Keep the DSP lookup independent of the number of notes or drum pads.
// Only the first use of a definition needs to walk its complete dial bank.
const tables = new WeakMap<LocalDevice, readonly ModDial[]>()
function localDials(spec: LocalDevice, first?: ModDial) {
  const known = tables.get(spec)
  if (known) return known
  const sound = spec.sound && new Set(spec.sound)
  const result: ModDial[] = first ? [first] : []
  for (const d of spec.dials) {
    const { key, min, max, step, reserved } = d
    if (sound && !sound.has(key)) continue
    if (spec.viewKey === key || spec.viewKeys?.includes(key) || spec.holds?.includes(key)) continue
    if (!playable(spec.id, d)) continue
    const span = spec.id === 'millrace' && /\d$/.test(key)
    const label = span ? 'Span ' + (Number(key.slice(-1)) + 1) + ' · ' + d.label : d.label
    // Raw CC selectors may not target the strip's volume, pan or expression.
    const avoid = spec.id === 'legowelt' && /\.route\d+Target$/.test(key) ? [2] : reserved
    if (avoid) {
      const stops = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter(n => !avoid.includes(n))
      result.push({ key, label, min: 0, max: stops.length - 1, step: 1, stops })
    } else result.push({ key, label, min, max, step })
  }
  tables.set(spec, result)
  return result
}

const basic = new Map(
  Object.entries(midiDevices).map(
    ([id, spec]) =>
      [id, spec.fields.map((key: MidiControl) => ({ ...midiControls[key], key, step: 1 }))] as const,
  ),
)
export const mixerDials = midiFields.map(key => ({
  key,
  label: midiDials[key][0],
  min: 0,
  max: 127,
  step: 1,
}))

// A stopped dial travels in index space. Some EQ+ frequency switches have
// nonuniform stops, so their physical min/max would land between positions.
const boards = new Map(
  vintageUnits.map(
    unit =>
      [
        unit.id,
        unit.dials.map(d => (d.stops ? { ...d, min: 0, max: d.stops.length - 1, step: 1 } : d)),
      ] as const,
  ),
)

/** Local routes refer to actual patch keys. EQ+ programs carry a circuit
 * name because different circuits can have different stops for one key. */
export function patchDials(uid: string, patch: object): readonly ModDial[] {
  if (uid.startsWith('constellation:')) {
    const id = uid.slice('constellation:'.length)
    if (!Object.hasOwn(devices, id)) return []
    const spec = devices[id]!
    return tables.get(spec) ?? localDials(spec, { ...levelDial(spec), key: 'slot-level' })
  }
  const [place, bank, id] = uid.split(':')
  if (place === 'strip') {
    if (id === 'Avenue') return avenue
    if (id === 'EQ+' && 'model' in patch && typeof patch.model === 'string')
      return boards.get(patch.model) ?? []
    return []
  }
  if (bank === 'px') return pattern
  if (bank === 'sampler') return sampler
  if (bank === 'mixer') return mixerDials
  if (bank === 'midi-effects') return effects
  if (!id) return []
  if (bank === 'generator' && Object.hasOwn(generators, id)) return localDials(generators[id]!)
  if (bank === 'chain') {
    if (isBasic(id)) return basic.get(id)!
    const spec = deviceBank.get(id)
    if (spec && spec.kind !== 'monitor') return localDials(spec)
  }
  return []
}

// Studio routes must use the receiving strip's address and bounds. The same
// EQ preset on two strips plays into two different sets of destinations.
function studioDials(device: TrackDevice) {
  const keys: Partial<Record<string, Parameter>> | undefined =
    device.bus && device.entry.key.startsWith('strip:') ? deviceKeys(device.bus) : undefined
  const result: ModDial[] = []
  // Sens0R shares a preset bank with simulation-only sensors. Music exposes
  // its detector, compressor and full input EQ, including off-screen bands.
  const fields =
    device.entry.key === 'studio:sensor'
      ? Object.keys(chainControls).filter(key => key.startsWith('chain'))
      : Object.entries(device.settings?.read() ?? {})
          .filter(([, value]) => typeof value === 'number')
          .map(([name]) => name)
  for (const name of fields) {
    const key = keys ? keys[name] : (name as Parameter)
    if (!key || !Object.hasOwn(controls, key) || !assignable(key)) continue
    const [, min, max, step] = controls[key]
    if (!(min < max)) continue
    let label = key === 'chainDepth' ? 'EF depth' : destination(key)
    if (keys) {
      // Retain the lane name on a Mid/Side EQ, even for an old strip address.
      label = Object.hasOwn(controls, name)
        ? controls[name as Parameter][0].replace(/^(Output EQ|Master tape) · /, '')
        : label.replace(/^[^·]+ · [^·]+ · /, '')
    } else if (label.startsWith(device.entry.title + ' · '))
      label = label.slice(device.entry.title.length + 3)
    result.push({ key, label, min, max, step, studioKey: key })
  }
  return result
}

export function modDials(_project: MusicProject, device: TrackDevice): ModDial[] {
  const { key } = device.entry
  if (key === 'wf33' || key.startsWith('studio:')) return studioDials(device)
  if (key.startsWith('strip:') && key !== 'strip:Avenue' && key !== 'strip:EQ+') return studioDials(device)
  const patch = key === 'strip:EQ+' ? (device.settings?.read() ?? {}) : {}
  const rows = patchDials(modUid(device), patch)
  // Several custom faces repeat labels across banks. Keep them unambiguous
  // in the flat list, without changing any dial's key or its source patch.
  const labels = new Set<string>()
  const duplicates = new Set<string>()
  for (const { label } of rows) {
    if (labels.has(label)) duplicates.add(label)
    labels.add(label)
  }
  return rows.map(row => {
    if (!duplicates.has(row.label)) return row
    if (row.key === 'slot-level') return { ...row, label: 'Slot · ' + row.label }
    return { ...row, label: row.label + ' · ' + row.key }
  })
}
