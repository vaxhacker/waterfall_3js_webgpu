import { generators } from '@waterfallmusic/sdk/generators/bank'
import { defaultsFor, deviceBank, processDevice } from '@waterfallmusic/sdk/devices/bank'
import { isBasic, midiDevices } from '@waterfallmusic/sdk/midi-effects'
import { listeners } from '@waterfallmusic/sdk/midi-routing'
import { channelHeading, patterns, players, stripHeading } from '@waterfallmusic/sdk/channel-title'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'
import { sourceDevice } from '@waterfallmusic/sdk/track-devices'

/** Something that plays notes into a track. */
export interface NoteSource {
  readonly title: string
  /** `notes` are the track's own, from the piano roll. */
  readonly kind: 'px' | 'generator' | 'notes' | 'track' | 'device'
  /** Nothing is written in it yet. */
  readonly empty?: boolean
  /** The track that shows it, and its device there. Absent when no editor can reach it. */
  readonly channel?: number
  readonly key?: string
  readonly uid?: string
  /** The PX track that has the notes, for `notes` alone. */
  readonly track?: number
}

const px = (n: number) => 'PX ' + String(n).padStart(2, '0')
const titleOf = (id: string) => (isBasic(id) ? midiDevices[id].name : (deviceBank.get(id)?.title ?? id))

/** Where the notes on a track come from, in the order they arrive. A track
 * without any gets its own empty pattern, which is the place to write some. */
export function noteSources(project: MusicProject, n: number): readonly NoteSource[] {
  const { sequence } = project
  const found = new Map<string, NoteSource>()
  const idle: NoteSource[] = []
  const add = (source: NoteSource) => found.set(source.kind + source.title, source)
  // The track that the editors of this channel open. Others can play into it too.
  const own = sequence.sourceOn(n) ?? n
  const other = (channel: number): NoteSource => ({
    kind: 'track',
    title: channelHeading(project, channel),
    channel,
  })
  for (const t of channelNumbers) {
    const { feed, take } = sequence.routing(t)
    const home = sequence.track(t).channel
    const live = feed && sequence.monitoring(t)
    if ((feed?.onStrip && sequence.listening(t) ? t : home) !== n && !sequence.layerChannels(t).includes(n))
      continue
    if (live) {
      if (feed.stage.startsWith('channel')) add(other(feed.source))
      else add({ kind: 'track', title: px(feed.source), channel: feed.source })
    } else if (take?.active)
      add({ kind: 'notes', title: 'Piano Roll' + (t === own ? '' : ' · ' + px(t)), channel: n, track: t })
    else {
      const { active, layer } = sequence.generator(t)
      if (active) {
        const name = generators[active]!.title
        const title = found.has('generator' + name) ? name + ' · ' + px(t) : name
        add({ kind: 'generator', title, ...sourceDevice(project, t, true) })
      }
      if (active && !layer) continue
      const source: NoteSource = { kind: 'px', title: px(t), ...sourceDevice(project, t) }
      const written = sequence
        .steps(t)
        .slice(0, sequence.length)
        .some(step => step.velocity)
      if (written) add(source)
      else if (!active) idle.push({ ...source, empty: true })
    }
  }
  for (const s of project.tracks.midi) {
    // An instrument on the sender keeps its notes there.
    // Notes drawn in place of an input are in place of the same MIDI To as well.
    if (sequence.routing(n).take?.active && sequence.sharedInput(n) === s) continue
    if (sequence.routing(s).to === n && !sequence.channel(s).mute && !listeners(project, s).length)
      add(other(s))
  }
  const chain = sequence.chain(n)
  for (const id of chain.order) {
    const device = deviceBank.get(id)
    if (device?.kind !== 'generator' || chain.bypassed.includes(id)) continue
    // Ask with nothing coming in. What is left is its own.
    const alone = { ...sequence.score(n, id), notes: [] }
    if (processDevice(device, chain.patches?.[id] ?? defaultsFor(device), alone).notes.length)
      add({ kind: 'device', title: device.title, channel: n, key: 'chain:' + id, uid: n + ':chain:' + id })
  }
  return found.size ? [...found.values()] : idle
}

/** Whether something on this track sounds without a note. */
function playsItself(project: MusicProject, n: number) {
  const { order, bypassed, patches } = project.sequence.chain(n)
  return (
    patterns(project, n).some(p => !p.bypassed) ||
    order.some(id => {
      const device = bypassed.includes(id) ? undefined : deviceBank.get(id)
      return device?.continuous?.(patches?.[id] ?? defaultsFor(device))
    })
  )
}

/** The audio strip to measure for a track that sounds without notes. A strip
 * that other tracks play into would show their sound here, so it does not count. */
export function ownSound(project: MusicProject, n: number) {
  const bus = project.audioTo(n)
  if (bus === 'off' || bus === 'source' || !playsItself(project, n)) return
  return project.tracks.midi.some(other => other !== n && project.audioTo(other) === bus) ? undefined : bus
}

/** Why a playing track makes no sound, or nothing when the engine's own data
 * does not settle it. `external`: its notes also go to a MIDI port. */
export function silence(project: MusicProject, n: number, external = false): string | undefined {
  const { sequence } = project
  const part = sequence.channel(n)
  if (part.mute) return 'Muted'
  if (!sequence.channelAudible(n)) return 'Another track is soloed'
  const { order, bypassed } = sequence.chain(n)
  const working = order.filter(id => !bypassed.includes(id))
  const pattern = patterns(project, n).some(p => !p.bypassed)
  if (!playsItself(project, n) && !sequence.score(n).notes.length) {
    const stops = working.find((id, i) => {
      const next = working[i + 1]
      const after = next === undefined ? sequence.score(n) : sequence.score(n, next)
      return sequence.score(n, id).notes.length && !after.notes.length
    })
    return stops === undefined ? 'No notes' : titleOf(stops) + ' stops every note'
  }
  const heard = pattern || listeners(project, n).length
  if (external || (!heard && sequence.routing(n).to)) return
  if (!heard) {
    const off = players(project, n).map(({ title }) => title)
    return off.length ? off.join(' and ') + ' bypassed' : 'No instrument'
  }
  if (!part.volume) return 'Volume is at zero'
  if (!part.expression) return 'Expression is at zero'
  const bus = project.audioTo(n)
  if (bus === 'off') return 'No audio output'
  if (bus !== 'source' && !project.audible(bus)) return stripHeading(project, bus) + ' is muted or soloed out'
}

/** A point to read notes at: what a PX track plays, or what leaves a device,
 * named by the stored device behind it. Without one it is the end of the chain. */
export type Tap = { readonly lane: number } | { readonly before: string | undefined }

const hold = 0.155
/** What passes each device of a chain, in velocity. One set per open view. */
export class ChainLevels {
  private revision = -1
  private channel = 0
  private readonly notes = new Map<string, readonly { start: number; end: number; velocity: number }[]>()
  constructor(private readonly sequence: StepSequence) {}
  /** The loudest note at one point on channel `n`. A note stays readable for a
   * moment, so a slow view never misses it. */
  read(n: number, tap: Tap, position: number | undefined) {
    if (position === undefined) return 0
    const { sequence } = this
    if (this.revision !== sequence.performanceVersion || this.channel !== n) {
      this.revision = sequence.performanceVersion
      this.channel = n
      this.notes.clear()
    }
    const key = 'lane' in tap ? String(tap.lane) : 'before ' + (tap.before ?? '')
    const notes = this.notes.get(key) ?? this.fetch(n, tap)
    this.notes.set(key, notes)
    if (!sequence.channelAudible(n)) return 0
    const clock = sequence.patternTime(position)
    return notes.reduce(
      (value, { start, end, velocity }) =>
        start <= clock && end + hold > clock ? Math.max(value, velocity) : value,
      0,
    )
  }
  private fetch(n: number, tap: Tap) {
    if ('lane' in tap) return this.sequence.tap(tap.lane, 'pre')
    const tick = 15 / this.sequence.tempo
    return this.sequence.score(n, tap.before).notes.map(({ at, length, velocity }) => ({
      start: at * tick,
      end: (at + length) * tick,
      velocity,
    }))
  }
}
