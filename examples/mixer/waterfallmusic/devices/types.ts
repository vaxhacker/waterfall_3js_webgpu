import type { knobKey, knobTurn } from '@waterfallsim/studio/ui/knob-response'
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
  hidden?: boolean
  /** Values the panel never offers. Raw edits map these to Off. */
  reserved?: readonly number[]
}
export function inputLevel(samples?: Float32Array) {
  if (!samples?.length) return 0
  let power = 0
  for (const x of samples) if (Number.isFinite(x)) power += x * x
  return Math.sqrt(power / samples.length)
}
/** Volume, pan and expression belong to the channel strip. No device may drive them. */
export const stripControllers: readonly number[] = [7, 10, 11]
export const channelNumbers = Array.from({ length: 16 }, (_, i) => i + 1)
/** Step past reserved values in the direction of the edit. */
export function openValue({ reserved = [] }: Dial, value: number, from: number) {
  const step = value < from ? -1 : 1
  while (reserved.includes(value)) value += step
  return value
}
/** How many bars a pattern plays before it repeats. The same dial on every
 * device that can run past a bar. */
export const patternRun: Dial = {
  key: 'repeats',
  label: 'Repeats',
  min: 0,
  max: 4,
  step: 1,
  value: 0,
  choices: ['Every bar', '2 bars', '4 bars', '8 bars', '16 bars'],
}
/** The same for a device that makes or treats sound. Restart begins every pass
 * from silence. The other choices carry its sound across the loop. */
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
  /** An explicit controller stream already sends this slide on the MIDI channel. */
  channelSlide?: boolean
  /** Omitted for sources without a measured key-up velocity. */
  releaseVelocity?: number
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
  /** Strip CC11 for local modulation. This is setup, separate from timed CC events. */
  expression?: number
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
  /** Where a file of chosen bars ends, when `until` lies past that: a key keeps its whole
   * length on the way through the devices. In sixteenths from the start of this score. */
  cut?: number
  /** Notes from before these bars that still sound. `at` is negative. */
  held?: readonly Hit[]
  /** Controllers that the device took over from the track in the bars before these. */
  taken?: ReadonlySet<number>
  /** A file repeats just these bars of a song. `first` is the place of the first
   * one in the song, from 0, and `cycle` the number of bars that the song has. A
   * run of several passes can begin before the song does. `laps` is how often the song
   * plays before the notes of this channel repeat. `song` and `controls` have the notes
   * and controllers reaching each device. Their `at` counts from the start of the song. */
  part?: {
    first: number
    cycle: number
    laps?: number
    song?: Readonly<Record<string, readonly Hit[]>>
    controls?: Readonly<Record<string, readonly Control[]>>
  }
}
/** Where the song ends for a note at `at`, in sixteenths from the start of this score. Bars
 * chosen for a file can end before that, or go on past it from the start of the song. */
export function songEnd({ part, length, bars = 1 }: Pick<Score, 'part' | 'length' | 'bars'>, at: number) {
  if (!part) return length
  const bar = length / bars
  // A rounding error before a bar line still counts as that line.
  const place = part.first + Math.floor(at / bar + 1e-9)
  return (place - (place % part.cycle) + part.cycle - part.first) * bar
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
/** Hosts can supply a sparse or shuffled set of numbered pads. Legacy unnumbered
 * banks still use the order of the takes. Never substitute a different numbered pad. */
export function padSource(sources: readonly Source[], number: number) {
  const id = 'pad-' + number
  return (
    sources.find(s => s.id === id) ??
    (sources.some(s => /^pad-\d+$/.test(s.id)) ? undefined : sources[number - 1])
  )
}
export interface Stereo {
  left: Float32Array
  right: Float32Array
}
/** One device on a track. A track can have several of the same model. */
export interface Slot {
  channel: number
  /** The id of a further copy in the chain, such as 'onewave~2'. The first one has none. */
  copy?: string | undefined
}
/** A name that no other device of this model in the song has. */
export const slotKey = ({ channel, copy }: Slot) => (copy ? channel + '/' + copy : String(channel))
export interface AudioFrame extends Score, Slot {
  /** The same player as the panel. A bounce has a deck of its own, see playerNotes. */
  player?: EventTarget
  /** Use the notes delivered after the channel's MIDI processors. */
  scheduled?: boolean
  /** When successive laps differ, play this score after the opening instead
   * of repeating the first. Both scores have the same length. */
  following?: Score
  /** Only for a device that follows laps. Skip these leading frames when
   * carrying tails to the next pass. Count the earlier, already released
   * strikes without playing them. Held keys are in the regular notes. */
  preroll?: { frames: number; notes: readonly Hit[] }
  /** The transport will repeat this score. */
  loop?: boolean
  /** The host joins the ends of this buffer. Leave them uncut, without a fade. */
  open?: boolean
  /** The first frame of each pass in an open buffer, which holds two or more. The
   * last one repeats. They can differ by a frame, because each starts on one. */
  starts?: readonly number[]
  /** How many passes of an open buffer are played before the one that repeats.
   * Nobody hears the ones after them, in which the sound settles. */
  heard?: number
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
/** What the renders of a device leave for its panel, for each slotKey. The song on the
 * desk has one player. An export or a print renders a copy of the song, and that has
 * another, so nothing it leaves here ever shows on the desk. A render without a player,
 * such as a preview, stays apart from every song. `device` is the id of the model, under
 * which a worker sends what its own renders have left. So a note has to be plain data. */
export function playerNotes<T extends object>(device: string) {
  const players = new WeakMap<EventTarget, Map<string, T>>()
  const alone = new Map<string, T>()
  const notes = (player?: EventTarget) => {
    if (!player) return alone
    const slots = players.get(player) ?? new Map<string, T>()
    players.set(player, slots)
    return slots
  }
  notebooks.set(device, notes as Notebook)
  return notes
}
type Notebook = (player?: EventTarget) => Map<string, object>
const notebooks = new Map<string, Notebook>()
/** Whether renders of this model leave something for its panel. */
export const leavesNotes = (device: string) => notebooks.has(device)
/** All notes of one player on one device. Undefined if the model leaves none. */
export const notebookOf = (device: string, player: EventTarget) => notebooks.get(device)?.(player)
/** A restarting instrument has no tail buffer. Ease only the end of a looping
 * pass. The host joins the end of an open one. */
export function endLoop(frame: AudioFrame) {
  if (!frame.loop || frame.open) return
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
export interface Face extends Score, Slot {
  /** Scheduled messages after the complete chain, requested only by an open output log. */
  outputMessages?: (() => readonly { seconds: number; bytes: readonly number[] }[]) | undefined
  /** Optional host response for faces with custom rotary controls. */
  knobTurn?: typeof knobTurn
  knobKey?: typeof knobKey
  illustratedDial?: typeof illustratedDial
  html: typeof html
  svg: typeof svg
  patch: Patch
  /** Read edits made since this face was drawn, including changes from other views. */
  readPatch?: (() => Patch) | undefined
  /** `jump` says that these are no turn of a dial but another sound, such as a throw of the dice. */
  change: (values: Patch, expected?: Patch, jump?: boolean) => void
  /** A playable face may audition notes at concert pitch until stop-preview. */
  audition?:
    | {
        root: number
        events: EventTarget
        /** With a desk, connect a playable pad directly to its own channel. */
        output?: (stop: () => void) => {
          ctx: AudioContext | undefined
          ready: Promise<GainNode>
          fail?(reason: string): void
          close(): void
        }
      }
    | undefined
  /** The player of the song that the panel belongs to, see AudioFrame.player. */
  player?: EventTarget | undefined
  /** Sample transport position at gesture time. Stopped is -1. */
  now?: () => number
  tick: number
  /** The titlebar around it shows the power and the presets. */
  titled?: boolean | undefined
}
export interface Device {
  /** Restrict a gate to the next attack of this voice, including between runs. */
  retriggerKey?: (patch: Patch, hit: Hit) => number
  id: string
  title: string
  kind: 'generator' | 'transform' | 'instrument' | 'effect' | 'monitor'
  /** Recreate a score-only panel when a worker supplies the sound. The
   * last argument is the number of sample frames in the first pass. The same
   * pass can come again after an edit that it does not hear, such as a fader
   * move. A panel that counts its rounds goes on counting then. */
  panelClock?: (
    patch: Patch,
    score: Score & Slot & { player?: EventTarget; rate: number; heard?: number },
    frames: number,
  ) => void
  /** Packed recordings needed in addition to the standard rack.
   * Checked for every active copy and its current patch before rendering. */
  workerBank?: (patch: Patch) => 'padTakes' | 'breakTakes' | undefined
  /** A continuous instrument may sound without incoming notes. */
  continuous?: (patch: Patch) => boolean
  /** Changes to ordinary notes alone cannot affect this instrument's dry
   * samples or its panel history. Continuous instruments may still use notes. */
  ignoresNotes?: boolean
  help: string
  accent: string
  surface: string
  /** A custom panel edits every parameter, including stored gesture samples. */
  panelOnly?: boolean
  /** Selecting a control to inspect leaves the program identity intact. */
  viewKey?: string
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  process?: (
    patch: Patch,
    score: Score,
  ) => {
    notes: Hit[]
    controls?: Control[]
    /** Controllers it took over from the track, which are its own in the next bars too. */
    taken?: Iterable<number>
  }
  /** Write the full stereo result into frame.left and frame.right. */
  render?: (patch: Patch, frame: AudioFrame) => void
  /** Bars until the device repeats itself. The song's cycle grows to hold them,
   * up to 16 bars. Its process or render then sees all of them in one score,
   * where one bar lasts score.length / score.bars. One bar if omitted. */
  cycle?: (patch: Patch, steps?: number) => number
  /** Seconds of crossfade at the loop point, for a device that runs on from one
   * pass into the next. The host renders two passes in one go, as a score twice
   * as long, so every voice, filter and echo carries over. Zero starts each
   * pass from silence. For a single repeating score a device can skip this
   * work when its last note finishes before the join. */
  carries?: (patch: Patch, score?: Score) => number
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
  /** Seconds until the first return of every delay, without the ones that its
   * feedback adds. The host plays all passes up to there as they are, so that a
   * sound returns when it is due and not a few passes early. The same as
   * `settles` if omitted. */
  due?: (patch: Patch, score: Score) => number
  /** Sixteenths from the start of Play that an effect with Freeze records. After them it
   * records nothing else and plays what it has. Zero or omitted if it always records. */
  keeps?: (patch: Patch, score: Score) => number
  /** Settings that never change the sound, such as the page that a panel shows. */
  silent?: readonly string[]
  /** One pass can take longer to render than the page may stand still. A desk that
   * plays then leaves every pass to its workers and keeps the old sound meanwhile. */
  background?: true
  /** Settings that no hand sweeps, such as a play mode. What workers still send for the value
   * before is not played on the way to the new one, as little as after another program. */
  switches?: readonly string[]
  /** Seconds in which a sound takes over from an earlier one that it does not resemble,
   * after a new program for example. For drones, which have no attack to hide a quick
   * change behind. Sounds that are alike always change places within a few milliseconds. */
  blend?: number
  /** Which settings can affect these scores. Used only for comparing renders. */
  audiblePatch?: (patch: Patch, scores: readonly Score[]) => Patch
  /** Notes can outlast the pass. The render also fills frame.opening. */
  rings?: boolean
  /** Keep a ringing player's strike order for the entire song. Give it the
   * actual next lap in frame.following so new attacks can choke old ones. */
  followsLaps?: boolean
  face: (state: Face) => TemplateResult
}
