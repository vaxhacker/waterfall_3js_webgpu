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
  /** Leave the control out while the patch does not use it, such as a grain
   * length in a mode that sets its own. Its value stays. Always shown if omitted. */
  shown?: (patch: Patch) => boolean
  /** Newer than 1.28. A song leaves it out at `value`, which means the sound of
   * before. So older songs open, and stay as they are when saved again. */
  added?: true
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
/** How many bars a pattern plays before it repeats. The same dial on every
 * device that can run past a bar. Older songs have none and repeat each bar. */
export const patternRun: Dial = {
  key: 'repeats',
  label: 'Repeats',
  added: true,
  min: 0,
  max: 4,
  step: 1,
  value: 0,
  choices: ['Every bar', '2 bars', '4 bars', '8 bars', '16 bars'],
}
/** The same for a device that makes or treats sound. Older songs start it from
 * silence on every pass. The other choices carry its sound across the loop. */
export const soundRun: Dial = {
  ...patternRun,
  max: 5,
  choices: ['Restart', '1 bar', '2 bars', '4 bars', '8 bars', '16 bars'],
}
export const patternBars = (p: Patch) => 2 ** (p.repeats ?? 0)
export const soundBars = (p: Patch) => (p.repeats ? 2 ** (p.repeats - 1) : 1)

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
  /** Nothing has played before this pass. What a device moves from the end of
   * its run to the start belongs in the later passes only. See Device.wraps. */
  first?: true
  /** How far a note may sound, when a device reads some bars out of a longer
   * score. In sixteenths from the start of this score, which is over if omitted. */
  until?: number
  /** Notes from before these bars that still sound. `at` is negative. */
  held?: readonly Hit[]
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
  /** The host joins the ends of this buffer. Leave them uncut, without a fade. */
  open?: boolean
  /** The first frame of each pass in an open buffer, which holds two or more. The
   * last one repeats. They can differ by a frame, because each starts on one. */
  starts?: readonly number[]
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
/** A restarting instrument has no tail buffer. Ease only the end of a looping
 * pass. The host joins the end of an open one. */
export function endLoop(p: Patch, frame: AudioFrame) {
  if (!frame.loop || frame.open || !p.soundVersion) return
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
  /** Bars until the device repeats itself. The song's cycle grows to hold them,
   * up to 16 bars. Its process or render then sees all of them in one score,
   * where one bar lasts score.length / score.bars. One bar if omitted. */
  cycle?: (patch: Patch) => number
  /** Seconds of crossfade at the loop point, for a device that runs on from one
   * pass into the next. The host renders two passes in one go, as a score twice
   * as long, so every voice, filter and echo carries over. Zero starts each
   * pass from silence. */
  carries?: (patch: Patch) => number
  /** Read all bars of the song at once, however many it has, without asking for
   * more. For a process that carries a value from one bar into the next. */
  whole?: (patch: Patch) => boolean
  /** The process moves something from the end of its run to the start, such as an
   * echo that is due after the loop point. The host then plays the first pass
   * from a score of its own, marked `first`. */
  wraps?: (patch: Patch) => boolean
  /** Seconds until a run has all its sound, such as the longest delay before a
   * first echo. When a pass is shorter, the host plays more of them unheard and
   * repeats a later one. Only for a device that carries its sound over the loop. */
  settles?: (patch: Patch, score: Score) => number
  /** Settings that never change the sound, such as the page that a panel shows. */
  silent?: readonly string[]
  /** Notes can outlast the pass. The render also fills frame.opening. */
  rings?: boolean | ((patch: Patch) => boolean)
  face: (state: Face) => TemplateResult
}
