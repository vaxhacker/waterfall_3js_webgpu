import { busAudible } from '@waterfallsim/studio/scene/mixer'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { defaultsFor, deviceBank, processDevice } from '@waterfallmusic/sdk/devices/bank'
import { isBasic, midiDevices } from '@waterfallmusic/sdk/midi-effects'
import { devicesOn, isSource, laneOf } from '@waterfallmusic/sdk/chain-place'
import { listeners } from '@waterfallmusic/sdk/midi-routing'
import { channelHeading, stripHeading } from '@waterfallmusic/sdk/channel-title'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'

/** Something that plays notes into a track. */
export interface NoteSource {
  readonly title: string
  readonly kind: 'px' | 'generator' | 'take' | 'track' | 'device'
  /** Nothing is written in it yet. */
  readonly empty?: boolean
  /** The track that shows it, and its device there. Absent when no editor can reach it. */
  readonly channel?: number
  readonly key?: string
  /** The PX track behind it, when that is not `channel` itself. */
  readonly lane?: number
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
  const other = (channel: number): NoteSource => ({
    kind: 'track',
    title: channelHeading(project, channel),
    channel,
  })
  for (const t of channelNumbers) {
    const { feed, take } = sequence.routing(t)
    const home = sequence.track(t).channel
    const live = feed && sequence.monitoring(t)
    if ((live && feed.onStrip ? t : home) !== n && !sequence.layerChannels(t).includes(n)) continue
    // Its devices stand on the track it plays, if that is on the desk.
    const shown = project.tracks.midi.includes(home)
    const at = (key: string) => (shown ? { channel: home, key, ...(home === t ? {} : { lane: t }) } : {})
    if (live) {
      if (feed.stage.startsWith('channel')) add(other(feed.source))
      else add({ kind: 'track', title: px(feed.source), channel: feed.source })
    } else if (take?.active) add({ kind: 'take', title: 'Take ' + px(t).slice(3), channel: t })
    else {
      const { active, layer } = sequence.generator(t)
      if (active) add({ kind: 'generator', title: generators[active]!.title, ...at('generator:' + active) })
      if (active && !layer) continue
      const source: NoteSource = { kind: 'px', title: px(t), ...at('px') }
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
      add({ kind: 'device', title: device.title, channel: n, key: 'chain:' + id })
  }
  return found.size ? [...found.values()] : idle
}

/** The device behind a source, on the track that shows it. A take, another track
 * and a pattern that is not on the desk have none. */
export function sourceDevice(project: MusicProject, { channel, key, lane = channel }: NoteSource) {
  if (channel === undefined || key === undefined) return
  return devicesOn(project, channel).find(
    device => device.entry.key === key && (!isSource(device) || laneOf(device) === lane),
  )
}

/** Why a playing track makes no sound, or nothing when the engine's own data
 * does not settle it. `external`: its notes also go to a MIDI port. */
export function silence(project: MusicProject, n: number, external = false): string | undefined {
  const { sequence } = project
  const part = sequence.channel(n)
  if (part.mute) return 'Muted'
  if (!sequence.channelAudible(n)) return 'Another track is soloed'
  const { order, bypassed, patches } = sequence.chain(n)
  const working = order.filter(id => !bypassed.includes(id))
  const plays = working.some(id => {
    const device = deviceBank.get(id)
    return device?.continuous?.(patches?.[id] ?? defaultsFor(device))
  })
  if (!plays && !sequence.score(n).notes.length) {
    const stops = working.find((id, i) => {
      const next = working[i + 1]
      const after = next === undefined ? sequence.score(n) : sequence.score(n, next)
      return sequence.score(n, id).notes.length && !after.notes.length
    })
    return stops === undefined ? 'No notes' : titleOf(stops) + ' stops every note'
  }
  const heard = listeners(project, n)
  if (external || (!heard.length && sequence.routing(n).to)) return
  if (!heard.length) {
    const off = bypassed.filter(id => {
      const device = deviceBank.get(id)
      return device?.render && device.kind !== 'effect'
    })
    return off.length ? off.map(titleOf).join(' and ') + ' bypassed' : 'No instrument'
  }
  if (!part.volume) return 'Volume is at zero'
  if (!part.expression) return 'Expression is at zero'
  const bus = project.audioTo(n)
  if (bus === 'off') return 'No audio output'
  if (bus !== 'source' && !busAudible(project.settings, bus))
    return stripHeading(project, bus) + ' is muted or soloed out'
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
