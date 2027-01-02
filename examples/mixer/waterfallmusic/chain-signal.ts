import { generators } from '@waterfallmusic/sdk/generators/bank'
import { defaultsFor, chainDevice, processDevice } from '@waterfallmusic/sdk/devices/bank'
import { listeners } from '@waterfallmusic/sdk/midi-routing'
import { indexNotes } from '@waterfallmusic/sdk/midi-meter'
import { channelHeading, patterns } from '@waterfallmusic/sdk/channel-title'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, sourceKey, type StepSequence } from '@waterfallmusic/sdk/sequence'
import { rollTitle, sourceDevice } from '@waterfallmusic/sdk/track-devices'

/** Something that plays notes into a track. */
export interface NoteSource {
  readonly title: string
  /** `notes` come from one installed Piano Roll. */
  readonly kind: 'px' | 'generator' | 'notes' | 'track' | 'device'
  /** Nothing is written in it yet. */
  readonly empty?: boolean
  /** The track that shows it, and its device there. Absent when no editor can reach it. */
  readonly channel?: number
  readonly key?: string
  readonly uid?: string
  /** The lane that owns the notes, for `notes` alone. */
  readonly track?: number
  readonly owner?: string
}

/** Links in a chain can outlive the device, its track, or the whole song. */
export function canShowSource({ kind, channel, uid, track, owner }: NoteSource, project?: MusicProject) {
  if (kind !== 'notes') return true
  if (!project || !channel || !uid || !project.tracks.midi.includes(channel)) return false
  return project.tracks.midi.some(
    lane =>
      (track === undefined || track === lane) &&
      project.sequence.primary(lane) === channel &&
      project.sequence.hasRoll(lane) &&
      uid === rollUid(channel, lane) &&
      (owner === undefined || project.rollId(channel, lane) === owner),
  )
}
const rollUid = (channel: number, lane: number) => channel + ':roll' + (channel === lane ? '' : '@' + lane)

const px = (n: number) => 'PX ' + String(n).padStart(2, '0')

/** Where the notes on a track come from, in the order they arrive. */
export function noteSources(project: MusicProject, n: number): readonly NoteSource[] {
  const { sequence } = project
  const found = new Map<string, NoteSource>()
  const idle: NoteSource[] = []
  const positions = new Map<NoteSource, string>()
  const add = (source: NoteSource) => found.set(source.kind + source.title, source)
  const other = (channel: number): NoteSource => ({
    kind: 'track',
    title: channelHeading(project, channel),
    channel,
  })
  for (const t of channelNumbers) {
    if (!sequence.playsInto(t, n)) continue
    const { feed, pianoRoll } = sequence.routeSummary(t)
    const overlay = sequence.overlays(t)
    const { active, layer, written, steps, placed, drawn } = sequence.sourceSummary(t, sequence.length)
    for (const id of placed ?? []) {
      if (drawn.includes(id)) continue
      const name = generators[id]!.title
      const title = found.has('generator' + name) ? name + ' · ' + px(t) : name
      const maker: NoteSource = { kind: 'generator', title, ...sourceDevice(project, t, id) }
      positions.set(maker, sourceKey(t, id))
      add(maker)
    }
    if (pianoRoll) {
      const channel = sequence.primary(t)
      const device: NoteSource = {
        kind: 'notes',
        title: rollTitle(n, t),
        channel,
        key: 'roll',
        uid: rollUid(channel, t),
        owner: project.rollId(channel, t),
        track: t,
      }
      add(device)
      if (!overlay) continue
      positions.set(device, sourceKey(t, 'roll'))
    }
    if (feed) {
      if (feed.stage.startsWith('channel')) add(other(feed.source))
      else add({ kind: 'track', title: px(feed.source), channel: feed.source })
    }
    if (!feed || sequence.lite(t)) {
      if (!steps) continue
      if (active && !placed) {
        const name = generators[active]!.title
        const title = found.has('generator' + name) ? name + ' · ' + px(t) : name
        add({ kind: 'generator', title, ...sourceDevice(project, t, true) })
      }
      if (active && !layer) {
        // An implicit follower can still use real PX strikes before the roll.
        if (!overlay || !sequence.sourceStages(t).some(s => s.id === 'px' && !s.bypass)) continue
      }
      const source: NoteSource = { kind: 'px', title: px(t), ...sourceDevice(project, t) }
      if (placed || overlay) positions.set(source, sourceKey(t, 'px'))
      if (written) add(source)
      else if (!active && source.uid) idle.push({ ...source, empty: true })
    }
  }
  const replaced =
    sequence.routeSummary(n).pianoRoll && !sequence.overlays(n) ? sequence.sharedInput(n) : undefined
  for (const s of project.tracks.midi) {
    // An instrument on the sender keeps its notes there.
    // Notes drawn in place of an input are in place of the same MIDI To as well.
    if (replaced === s) continue
    if (sequence.routeSummary(s).to === n && !sequence.channel(s).mute && !listeners(project, s).length)
      add(other(s))
  }
  const chain = sequence.chain(n)
  const copies = new Map<string, number>()
  for (const id of chain.order) {
    const device = chainDevice(id)
    if (device?.kind !== 'generator') continue
    // Count slots in chain order even when a previous copy is bypassed.
    const number = (copies.get(device.id) ?? 0) + 1
    copies.set(device.id, number)
    if (chain.bypassed.includes(id)) continue
    // Ask with nothing coming in. What is left is its own.
    const alone = { ...sequence.score(n, id), notes: [] }
    if (processDevice(device, chain.patches?.[id] ?? defaultsFor(device), alone, id).notes.length) {
      // The catalog key is shared. The header needs one link per slot.
      const source: NoteSource = {
        kind: 'device',
        title: number === 1 ? device.title : device.title + ' ' + number,
        channel: n,
        key: 'chain:' + device.id,
        uid: n + ':chain:' + id,
      }
      if (positions.size) positions.set(source, id)
      add(source)
    }
  }
  if (!found.size) return idle
  const sources = [...found.values()]
  if (!positions.size) return sources
  const order = sequence.noteOrder(n)
  const at = (source: NoteSource) => order.indexOf(positions.get(source) ?? '')
  return sources.sort((a, b) => at(a) - at(b))
}

/** Whether something on this track sounds without a note. */
function playsItself(project: MusicProject, n: number) {
  const { order, bypassed } = project.sequence.chainLayout(n)
  return (
    patterns(project, n).some(p => !p.bypassed) ||
    order.some(id => {
      const device = bypassed.includes(id) ? undefined : chainDevice(id)
      return device?.continuous?.(project.sequence.chain(n).patches?.[id] ?? defaultsFor(device))
    })
  )
}

/** The audio strip to measure for a track that sounds without notes. A strip
 * that other tracks play into would show their sound here, so it does not count. */
export function ownSound(project: MusicProject, n: number) {
  const bus = project.audioTo(n)
  if (bus === 'off' || !playsItself(project, n)) return
  return project.tracks.midi.some(other => other !== n && project.audioTo(other) === bus) ? undefined : bus
}

/** A point to read notes at: what a PX track plays, or what leaves a device,
 * named by the stored device behind it. Without one it is the end of the chain. */
export type Tap = { readonly lane: number } | { readonly before: string | undefined }

const hold = 0.155
const silent = () => 0
/** What passes each device of a chain, in velocity. One set per open view. */
export class ChainLevels {
  private revision = -1
  private lap = 0
  private channel = 0
  private readonly levels = new Map<number | string | undefined, ReturnType<typeof indexNotes>>()
  constructor(private readonly sequence: StepSequence) {}
  /** The loudest note at one point on channel `n`. A note stays readable for a
   * moment, so a slow view never misses it. */
  read(n: number, tap: Tap, position: number | undefined) {
    return this.sample(n, position)(tap)
  }

  /** Collect a chain's readings synchronously in one meter pulse. All the
   * taps see the same lap and clock. A later pulse must check mute and edit
   * state again, even if playback is parked at exactly the same position. */
  sample(n: number, position: number | undefined): (tap: Tap) => number {
    const { sequence } = this
    if (position === undefined || !sequence.channelAudible(n)) return silent
    const lap = sequence.heardLap(position)
    if (this.revision !== sequence.noteVersion || this.lap !== lap || this.channel !== n) {
      this.revision = sequence.noteVersion
      this.lap = lap
      this.channel = n
      this.levels.clear()
    }
    const clock = sequence.patternTime(position)
    return tap => this.level(n, tap, lap, clock)
  }

  private level(n: number, tap: Tap, lap: number, clock: number) {
    const { sequence } = this
    const key = 'lane' in tap ? tap.lane : tap.before
    if (!this.levels.has(key)) {
      if ('lane' in tap) {
        const notes = sequence.laps(() => sequence.tap(tap.lane, 'pre'), lap, lap)[0]!
        this.levels.set(
          key,
          indexNotes(notes, hit => hit.end + hold),
        )
      } else if (!this.levels.has(undefined)) {
        const taps = sequence.laps(() => sequence.chainVelocities(n), lap, lap)[0]!
        let last: ReturnType<typeof indexNotes> | undefined
        let prior: unknown
        for (const [id, notes] of taps) {
          if (!last || prior !== notes) last = indexNotes(notes, hit => hit.end + hold)
          prior = notes
          this.levels.set(id, last)
        }
      }
    }
    const level = this.levels.get(key) ?? this.levels.get(undefined)!
    return level(clock, clock)
  }
}
