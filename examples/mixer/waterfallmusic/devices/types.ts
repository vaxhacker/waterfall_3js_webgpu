import type { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import type { TemplateResult, html, svg } from 'lit'
export type Patch = Record<string, number>
export interface Dial {
  key: string
  label: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  choices?: string[]
  /** Stored state that the instrument face normally edits directly. */
  advanced?: boolean
  hidden?: boolean
  /** Values the panel never offers. A saved one reads as the minimum, Off. */
  reserved?: readonly number[]
}
/** New patches opt in. Older songs restore the missing field through legacyValue. */
export const soundVersion = {
  key: 'soundVersion',
  label: 'Sound version',
  min: 0,
  max: 1,
  step: 1,
  value: 1,
  legacyValue: 0,
  hidden: true,
}
/** Upgrade only version fields. The song reader still checks every authored dial. */
export function restoreVersions(
  state: { patches?: Partial<Record<string, Patch>> },
  active: readonly string[],
  lookup: (id: string) => { dials: readonly Dial[] } | undefined,
) {
  for (const id of new Set([...active, ...Object.keys(state.patches ?? {})])) {
    const model = lookup(id)
    if (!model?.dials.includes(soundVersion)) continue
    if (!Object.hasOwn(state, 'patches')) state.patches = {}
    const patches = state.patches!
    if (!Object.hasOwn(patches, id)) {
      patches[id] = Object.fromEntries(model.dials.map(d => [d.key, d.value]))
      patches[id]!.soundVersion = soundVersion.legacyValue
    } else if (!Object.hasOwn(patches[id]!, soundVersion.key))
      patches[id]!.soundVersion = soundVersion.legacyValue
  }
}
export function inputLevel(samples?: Float32Array) {
  if (!samples?.length) return 0
  let power = 0
  for (const x of samples) if (Number.isFinite(x)) power += x * x
  return Math.sqrt(power / samples.length)
}
/** Volume, pan and expression belong to the channel strip. No device may drive them. */
export const stripControllers: readonly number[] = [7, 10, 11]
/** Step past reserved values in the direction of the edit. */
export function openValue({ reserved = [] }: Dial, value: number, from: number) {
  const step = value < from ? -1 : 1
  while (reserved.includes(value)) value += step
  return value
}
/** Notes are paired and expressed in sixteenths from the start of the loop. */
export interface Hit {
  at: number
  length: number
  note: number
  velocity: number
  /** Keep the triggering pad through transposition and velocity changes. */
  lane?: number
  articulation?: string
  curves?: Partial<Record<'bend' | 'pressure' | 'timbre', number[]>>
  bend?: number
  pressure?: number
  timbre?: number
}
export interface Control {
  at: number
  cc: number
  value: number
}
export interface Score {
  notes: readonly Hit[]
  length: number
  tempo: number
  channel: number
  controls: readonly Control[]
  /** A cycle can repeat its pattern over several bars. One if omitted. */
  bars?: number
}
/** A device handles 512 notes and 1024 controls a bar. A longer cycle gets the
 * same room in every bar, so its last bars never go silent. */
export const noteLimit = ({ bars = 1 }: Pick<Score, 'bars'>) => 512 * bars
export const controlLimit = ({ bars = 1 }: Pick<Score, 'bars'>) => 1024 * bars
/** The notes a device reads. Bars share spare room. Only when the whole cycle
 * is overfull does each bar give up its own last notes. */
export function inputNotes(score: Score): readonly Hit[] {
  const { notes, bars = 1 } = score
  if (notes.length <= noteLimit(score)) return notes
  const counts = Array<number>(bars).fill(0)
  return notes.filter(hit => {
    const bar = Math.max(0, Math.min(bars - 1, Math.floor((hit.at * bars) / score.length)))
    return counts[bar]!++ < 512
  })
}
export interface Source {
  id: string
  rate: number
  left: Float32Array
  right: Float32Array
}
export interface Stereo {
  left: Float32Array
  right: Float32Array
}
export interface AudioFrame extends Score {
  /** Use the notes delivered after the channel's MIDI processors. */
  scheduled?: boolean
  /** The transport will repeat this score. */
  loop?: boolean
  rate: number
  root: number
  left: Float32Array
  right: Float32Array
  /** Only for a device that `rings`, while the pass repeats. Arrives silent.
   * Write the first pass here with an uncut end. Add what rings past that end
   * to the start of left and right, which hold every later pass. */
  opening?: Stereo
  sources: readonly Source[]
}
/** A restarting instrument has no tail buffer. Ease only the end of a looping pass. */
export function endLoop(p: Patch, frame: AudioFrame) {
  if (!frame.loop || !p.soundVersion) return
  const count = Math.min(frame.left.length, Math.round(frame.rate * 0.002))
  for (let i = 0; i < count; i++) {
    const u = i / count
    const gain = u * u * (3 - 2 * u)
    for (const side of [frame.left, frame.right]) {
      const j = side.length - 1 - i
      side[j] = side[j]! * gain
    }
  }
}
export interface Face extends Score {
  illustratedDial?: typeof illustratedDial
  html: typeof html
  svg: typeof svg
  patch: Patch
  change: (values: Patch, expected?: Patch) => void
  /** A playable face may audition notes at concert pitch until stop-preview. */
  audition?: { root: number; events: EventTarget } | undefined
  /** Sample transport position at gesture time. Stopped is -1. */
  now?: () => number
  tick: number
  /** The titlebar around it shows the power and the presets. */
  titled?: boolean | undefined
}
export interface Device {
  id: string
  title: string
  kind: 'generator' | 'transform' | 'instrument' | 'effect' | 'monitor'
  wholeCycle?: (patch: Patch) => boolean
  /** A continuous instrument may sound without incoming notes. */
  continuous?: (patch: Patch) => boolean
  help: string
  accent: string
  surface: string
  /** A custom panel edits every parameter, including stored gesture samples. */
  panelOnly?: boolean
  /** Selecting a control to inspect leaves the program identity intact. */
  viewKey?: string
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  /** What a newly added device differs in from the dial defaults. The defaults
   * stay as they are, because older songs may leave them out. */
  start?: Patch
  process?: (patch: Patch, score: Score) => { notes: Hit[]; controls?: Control[] }
  /** Write the full stereo result into frame.left and frame.right. */
  render?: (patch: Patch, frame: AudioFrame) => void
  /** Notes can outlast the pass. The render also fills frame.opening. */
  rings?: boolean | ((patch: Patch) => boolean)
  face: (state: Face) => TemplateResult
}
