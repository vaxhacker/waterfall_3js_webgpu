import { InstrumentInputs, musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import {
  devices as constellationDevices,
  fresh,
  outputChannel,
  readRack,
  type Rack,
} from '@waterfallmusic/sdk/constellation/bank'
import { performancePatch, studioModulators, type StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { DeviceOwners } from '@waterfallmusic/sdk/owners'
import { constellationOn, detachConstellation, detachStudio, detachPlaced } from '@waterfallmusic/sdk/detach'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { MidiSampler } from '@waterfallmusic/sdk/sampler'
import { createClipDeck } from '@waterfallmusic/sdk/clip-transport'
import {
  initialPattern,
  readPattern,
  position,
  stepSwing,
  type Pattern,
} from '@waterfallsim/studio/scene/px24'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { patchView } from '@waterfallsim/studio/scene/recipe'
import {
  modulate,
  respectSourcePower,
  retuneEdit,
  sequenceFrame,
  type ChainSignal,
  type MappingEdit,
} from '@waterfallsim/studio/scene/modulation'
import { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
import {
  checkedSubmix,
  checkedStripFeeds,
  checkedReturns,
  directOutputs,
  reachesChannel,
  type ReturnOutput,
  type StripFeeds,
  type StripTapStage,
  type Submix,
  busAudible,
  mixerBuses,
  mixerOwners,
  mixKey,
  type Bus,
} from '@waterfallsim/studio/scene/mixer'
import {
  insertOwners,
  isReturn,
  type ChannelId,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { analog } from '@waterfallsim/studio/scene/analog-design'
import {
  channelDefaults,
  resetChannels,
  stripReturn,
  unlinkStrip,
} from '@waterfallsim/studio/scene/strip-reset'
import { withoutAvenue } from '@waterfallmusic/sdk/avenue'
import { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { Wf33Receiver, decodePart, songStart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { channelHeading, stripHeading } from '@waterfallmusic/sdk/channel-title'
import type { MidiChain } from '@waterfallmusic/sdk/midi-effects'
import { StepSequence, channelName, channelNumbers, type TakenChannel } from '@waterfallmusic/sdk/sequence'
import {
  checkedSend,
  isReturnId,
  isStudioReturn,
  openReturns,
  plainReturns,
  postSends,
  readReturns,
  readStudioModes,
  returnChannelOf,
  returnGraph,
  returnIds,
  returnOn,
  sendsFrom,
  spareStrips,
  studioReturns,
  withSends,
  type LentId,
  type ReturnId,
  type ReturnLanes,
  type ReturnMode,
  type StudioModes,
  type StudioReturnId,
} from '@waterfallmusic/sdk/returns'

const allowed = new Set(Object.keys(defaults))
/** Studio owns validation for every saved setting. Only the desk's single
 * transport can extend the scene tempo range to 30–300 BPM. */
export function musicPatch(patch: Partial<Settings>) {
  const { audioTempo, tempo, ...values } = patch
  for (const key of Object.keys(patch)) {
    if (!allowed.has(key) || patch[key as keyof Settings] === undefined)
      throw RangeError('Unknown or missing setting ' + key)
    // A host may pass back every setting it read, so Off is always welcome.
    if (Object.hasOwn(withoutSceneEffects, key) && patch[key as keyof Settings])
      throw RangeError(key + ' is a WaterfallSim scene effect. WaterfallMusic does not have it.')
  }
  if (tempo !== undefined && audioTempo !== undefined && tempo !== audioTempo)
    throw RangeError('Conflicting tempos')
  const bpm = audioTempo ?? tempo
  if (bpm !== undefined && (!Number.isInteger(bpm) || bpm < 30 || bpm > 300))
    throw RangeError('Invalid tempo')
  const checked = Object.keys(values).length ? readAppPatch(values, allowed) : {}
  return bpm === undefined ? checked : { ...checked, tempo: bpm, audioTempo: bpm }
}

/** Each MIDI track has its own pair of original PX-24 automation lanes.
 * Selecting a different track never transfers ownership of its program. */
export class Px24XXL extends StepSequence {
  constructor(
    private readonly readSwing: () => number = () => 0,
    private readonly onTrackUse?: (n: number) => void,
    private readonly onDesk?: (n: number) => boolean,
    private readonly missingDial?: (key: Parameter) => boolean,
  ) {
    super()
  }
  override hasTrack(n: number) {
    return this.onDesk?.(n) ?? true
  }
  protected override useTrack(n: number) {
    this.onTrackUse?.(n)
  }
  protected override emptyChannel(n: number) {
    this.patterns[n - 1] = { ...initialPattern(), sync: true }
    super.emptyChannel(n)
  }
  override takeChannel(n: number) {
    this.channel(n)
    const pattern = this.patterns[n - 1]!
    return { ...super.takeChannel(n), pattern }
  }
  override prepareChannel(taken: TakenChannel & { pattern?: Pattern }, same?: (channel: number) => boolean) {
    const restore = super.prepareChannel(taken, same)
    return () => {
      if (taken.pattern) this.patterns[taken.channel - 1] = taken.pattern
      restore()
    }
  }
  private readonly transportGrid = { ...initialPattern(), sync: true }
  sixteenth(seconds: number) {
    const t = this.barTime(seconds)
    return (
      Math.floor(position(this.transportGrid, this.tempo, t, (t * this.tempo) / 15, this.readSwing())) %
      this.length
    )
  }
  /** Moving swing changes the rendered notes and already scheduled strip gates. */
  timingChanged() {
    this.changed()
  }
  private patterns = channelNumbers.map(() => ({ ...initialPattern(), sync: true }))
  protected override rowParts(i: number) {
    return [...super.rowParts(i), this.patterns[i]]
  }
  override replaceFrom(source: StepSequence, edited?: Iterable<number>) {
    if (!(source instanceof Px24XXL)) throw TypeError('Expected a PX-24XXL score')
    this.patterns = structuredClone(source.patterns)
    super.replaceFrom(source, edited)
  }
  pattern(track: number) {
    this.track(track)
    return structuredClone(this.patterns[track - 1]!)
  }
  setPattern(track: number, program: Pattern) {
    this.track(track)
    const pattern = readPattern(program)
    if (!pattern) throw TypeError('Expected a PX-24 pattern')
    for (const lane of pattern.lanes) if (this.missingDial?.(lane.key)) lane.muted = true
    this.useTrack(track)
    this.patterns[track - 1] = pattern
    this.changed()
  }
  playhead(track: number, time: number) {
    const seconds = this.barTime(time)
    // Reset on the PX panel moves free-running automation only. The MIDI
    // row always marks the note that was scheduled on the song clock.
    const pattern = this.patterns[track - 1]!
    return (
      Math.floor(
        position(
          pattern.sync ? pattern : { ...pattern, sync: true },
          this.tempo,
          seconds,
          (seconds * this.tempo) / 15,
          this.readSwing(),
        ),
      ) % this.length
    )
  }
  override generatorPosition(seconds: number) {
    const t = this.barTime(seconds)
    const tick = (t * this.tempo) / 15
    // Match generatorOnset's straight final sixteenth without changing the PX step clock.
    const swing = this.length % 2 && tick >= this.length - 1 ? 0 : this.readSwing()
    return position(this.transportGrid, this.tempo, t, tick, swing) % this.length
  }
  protected override generatorOnset(t: number) {
    // An odd loop has no partner for its last sixteenth. Swinging
    // that step would collapse late notes and their releases onto the seam.
    if (this.length % 2 && t >= this.length - 1) return Math.min(t, this.length)
    const phase = t % 2
    return Math.min(this.length, t + (Math.min(phase, 2 - phase) * this.readSwing()) / 100)
  }
  protected override onset(track: number, step: number) {
    const p = this.patterns[track - 1]!
    // At eight steps per beat, split each swung sixteenth in half.
    const tick = (step * 4) / p.division
    const part = tick % 2
    return tick + (Math.min(part, 2 - part) * stepSwing(p.division, this.readSwing())) / 100
  }
  get hasAutomation() {
    return this.patterns.some((p, i) => p.on && this.enabled(i + 1))
  }
  automate(out: Settings, seconds: number, input: ChainSignal = 0, base: Settings = out) {
    // Only the transport tick wraps. Free-running PX lanes and LFOs
    // still use the elapsed time of the longer recording.
    const tick = (this.barTime(seconds) * this.tempo) / 15
    // If two tracks address the same dial the higher track wins.
    this.patterns.forEach((p, i) => {
      if (p.on && this.enabled(i + 1)) sequenceFrame(p, base, out, seconds, input, tick, this.tempo)
    })
  }
  override describe() {
    return { ...super.describe(), patterns: channelNumbers.map(n => this.pattern(n)) }
  }
}

export const audioStripName = (id: Bus) =>
  'Audio ' + String(mixerBuses.findIndex(bus => bus.id === id) + 1).padStart(2, '0')
/** Where a MIDI channel or a recording plays. */
export type AudioDestination = Bus | 'off'
export const audioDestinations: readonly AudioDestination[] = [...mixerBuses.map(b => b.id), 'off']
export function checkDestination(id: AudioDestination) {
  if (!audioDestinations.includes(id)) throw RangeError('Invalid audio destination')
  return id
}
/** The graph has already been repatched. Update views and invalidate
 * exports without synthesizing a new attack on a playing instrument. */
export class AudioRoutingChange extends Event {
  constructor() {
    super('change')
  }
}
// A note-driven modulator can observe MIDI without converting its channel to audio.
const constellationInstruments = Object.entries(constellationDevices).filter(
  ([, device]) => device.kind === 'instrument' && device.midi,
)

/** The channels an instrument listens to. Each one is a track, whatever a song's layout says. */
export function instrumentChannels(inputs: Iterable<number>, chains: Iterable<MidiChain>, rack: Rack) {
  const assigned = new Set(inputs)
  for (const [index, chain] of [...chains].entries())
    if (
      chain.order.some(id => {
        const d = deviceBank.get(id)
        return d?.render && d.kind !== 'effect' && !chain.bypassed.includes(id)
      })
    )
      assigned.add(index + 1)
  for (const [id] of constellationInstruments) if (rack[id]?.on) assigned.add(rack[id].channel ?? 0)
  assigned.delete(0)
  return assigned
}

export interface MusicTracks {
  readonly midi: readonly number[]
  readonly audio: readonly Bus[]
}

const audioSlots = mixerBuses.map(b => b.id)
// These dials have addresses even when their return is gone. Include the
// incoming sends, which also belong to the strips they leave.
function returnDials(id: StudioReturnId): Partial<Settings> {
  const channel = studioReturns[id]
  const dials = channelDefaults(channel)
  for (const bus of audioSlots) dials[mixKey(bus, channel)] = -60
  return dials
}
const dialsA = returnDials('A')
const dialsB = returnDials('B')
const neither = { ...dialsA, ...dialsB }
/** The most audio tracks in a song. The other addresses are room for returns C and D. */
export const audioTrackLimit = 16
/** Every address open at once, to install the parts of a checked song in any order. */
export const everyTrack = readTrackLayout({ midi: channelNumbers, audio: audioSlots })

/** Track membership is separate from the fixed address space of MIDI and the audio graph. */
export function readTrackLayout(value: unknown): MusicTracks {
  function read<T>(list: unknown, slots: readonly T[]) {
    if (
      !Array.isArray(list) ||
      list.length > slots.length ||
      new Set(list).size !== list.length ||
      list.some(id => !slots.includes(id))
    )
      throw TypeError('Invalid mixer tracks')
    return Object.freeze(slots.filter(id => list.includes(id)))
  }
  if (
    !value ||
    typeof value !== 'object' ||
    Reflect.ownKeys(value).length !== 2 ||
    !Object.hasOwn(value, 'midi') ||
    !Object.hasOwn(value, 'audio')
  )
    throw TypeError('Invalid mixer tracks')
  const input = value as MusicTracks
  return Object.freeze({ midi: read(input.midi, channelNumbers), audio: read(input.audio, audioSlots) })
}

type Slot = number | TrackId | ReturnId
/** A saved writer can come back only to the same dial. Check both owners
 * of a send, including when it was the MIDI track with the writer that left. */
function sameDial(same: (slot: Slot) => boolean) {
  return (key: string) => {
    const owner = mixerOwners.get(key) ?? insertOwners.get(key)?.id ?? analog.owners.get(key)
    if (owner && !same(owner)) return false
    if (Object.hasOwn(dialsA, key)) return same('A')
    if (Object.hasOwn(dialsB, key)) return same('B')
    return true
  }
}
interface RemovedTrack {
  slot: Slot
  label: string
  prepare: () => () => void
}
const alike = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Keep the order of the saved strips, so an undone removal saves the same file. */
function inOrder<T extends Submix | StripFeeds>(now: T, was: T): T {
  const ids = new Set([...Object.keys(was), ...Object.keys(now)] as Bus[])
  return Object.freeze(Object.fromEntries([...ids].filter(id => now[id]).map(id => [id, now[id]]))) as T
}

type StripLinks = { paths: Submix; feeds: StripFeeds }
/** Connect a returning strip link by link, by the same rules as a MIDI track. */
function rejoined(
  now: StripLinks,
  was: StripLinks,
  bus: Bus,
  same: (slot: Slot) => boolean,
  lanes: ReturnLanes,
): StripLinks {
  let next: StripLinks = { paths: now.paths, feeds: now.feeds }
  function attempt(path: Submix, feed: StripFeeds) {
    try {
      const paths = checkedSubmix({ ...next.paths, ...path })
      const feeds = checkedStripFeeds({ ...next.feeds, ...feed }, paths)
      checkedReturns(returnGraph(lanes), paths, feeds)
      next = { paths, feeds }
    } catch {
      // This link would now feed back, so it stays open.
    }
  }
  const to = was.paths[bus]
  if (to && (to === 'sends' || same(to))) attempt({ [bus]: to }, {})
  const feed = was.feeds[bus]
  if (feed && same(feed.bus)) attempt({}, { [bus]: feed })
  for (const id of audioSlots) {
    if (id === bus || !same(id)) continue
    if (was.paths[id] === bus && !now.paths[id]) attempt({ [id]: bus }, {})
    const input = was.feeds[id]
    if (input?.bus === bus && !now.feeds[id]) attempt({}, { [id]: input })
  }
  return { paths: inOrder(next.paths, was.paths), feeds: inOrder(next.feeds, was.feeds) }
}

export class MusicProject extends EventTarget {
  private layout = readTrackLayout({ midi: [], audio: [] })
  /** Stable addresses. A hole after deletion never changes another channel's routes. */
  get tracks(): MusicTracks {
    return this.layout
  }
  private registerMidi(n: number) {
    if (this.layout.midi.includes(n)) return
    this.claim(n)
    const to = this.audioTo(n)
    if (to !== 'off') {
      // Notes can open a track by themselves. With no strip left it starts silent.
      if (this.layout.audio.includes(to) || this.layout.audio.length < audioTrackLimit) this.registerAudio(to)
      else this.destinations[n - 1] = 'off'
    }
    this.layout = readTrackLayout({ midi: [...this.layout.midi, n], audio: this.layout.audio })
    this.tracksChanged()
  }
  /** Open these strips, or none of them when they do not all fit. */
  private registerAudio(...strips: Bus[]) {
    const added = [...new Set(strips)].filter(id => !this.layout.audio.includes(id))
    if (!added.length) return
    for (const bus of added) this.refuseReturn(bus)
    this.checkRoom(added.length)
    for (const bus of added) this.claim(bus)
    this.layout = readTrackLayout({ midi: this.layout.midi, audio: [...this.layout.audio, ...added] })
    this.tracksChanged()
  }
  private checkRoom(added: number) {
    const { length } = this.layout.audio
    if (length + added > audioTrackLimit)
      throw RangeError(`${length}/${audioTrackLimit} audio tracks are in use`)
  }
  /** Restore a checked song after its sequence, mixer and routes have been installed. */
  restoreTracks(tracks: MusicTracks) {
    this.visit = {}
    this.opened++
    this.removed = []
    this.undoIssue = undefined
    // A file does not say who turned an output off. Without an instrument
    // nobody has needed one yet, so the first one still connects it.
    const playing = this.withInstrument()
    this.unrouted.clear()
    for (const n of tracks.midi) if (this.audioTo(n) === 'off' && !playing.has(n)) this.unrouted.add(n)
    this.setTracks(tracks)
  }
  private setTracks(tracks: MusicTracks) {
    this.layout = readTrackLayout(tracks)
    if (!this.layout.midi.includes(this.sequence.selectedChannel))
      this.sequence.selectChannel(this.layout.midi[0] ?? 1)
    this.tracksChanged()
  }

  /** The local Undo buttons and automatic first output belong to the version
   * being edited. None of this bookkeeping goes in a song file. */
  editState() {
    return {
      opened: this.opened,
      owners: [...this.owners],
      unrouted: [...this.unrouted],
      removed: this.removed.slice(),
      input: this.previousInput,
      submix: this.lastPaths,
      wiring: this.sequence.routingUndo(),
    }
  }
  private retracing = false
  get revisiting() {
    return this.retracing
  }
  /** Install a checked revision on the existing desk. The final graph can be
   * valid even if connecting one of its edges to the old graph would loop. */
  revisit(
    tracks: MusicTracks,
    names: readonly string[] | undefined,
    outputs: readonly AudioDestination[],
    clips: [AudioDestination, AudioDestination],
    paths: Submix,
    modes: StudioModes,
    feeds: StripFeeds,
    lanes: ReturnLanes,
    state: ReturnType<MusicProject['editState']>,
    apply: () => void,
  ) {
    const was = this.layout
    const layoutChanged = !alike(tracks, was)
    // Repatch first. The graph checks all edges before it touches any node.
    if (
      !alike(paths, this.paths) ||
      !alike(modes, this.modes) ||
      !alike(feeds, this.feeds) ||
      !alike(clips, this.clipOutputs) ||
      !alike(lanes, this.lanes)
    ) {
      try {
        this.audio.submix(paths, modes, this.activeStripFeeds(feeds, clips), returnGraph(lanes))
      } catch {
        // The running mixer can refuse a connection, e.g. during capture.
        return false
      }
    }
    this.retracing = true
    try {
      this.batch(() => {
        if (layoutChanged) this.layout = tracks
        this.names = audioSlots.map((_, i) => names?.[i] ?? '')
        this.destinations = outputs.slice()
        this.clipOutputs = [...clips]
        this.paths = paths
        this.modes = modes
        this.feeds = feeds
        this.lanes = lanes
        this.opened = state.opened
        this.owners.clear()
        for (const [slot, owner] of state.owners) this.owners.set(slot, owner)
        this.unrouted.clear()
        for (const n of state.unrouted) this.unrouted.add(n)
        this.removed = state.removed.slice()
        this.previousInput = state.input
        this.lastPaths = state.submix
        this.undoIssue = undefined
        this.hold({})
        apply()
        this.sequence.restoreRoutingUndo(state.wiring)
        if (layoutChanged) this.setTracks(tracks)
        for (const n of was.midi)
          if (!tracks.midi.includes(n))
            this.dispatchEvent(new CustomEvent('midi-track-removed', { detail: n }))
        this.announceRoutes('audio-name', 'audio-route', 'gate-change', 'clip-route')
      })
    } finally {
      this.retracing = false
    }
    return true
  }
  addMidiTrack() {
    const n = channelNumbers.find(id => !this.layout.midi.includes(id))
    if (n === undefined) throw RangeError('All MIDI channels are in use')
    const matching = audioSlots[n - 1]!
    const ready = this.layout.audio.includes(matching)
    this.destinations[n - 1] = ready ? matching : 'off'
    this.unrouted[ready ? 'delete' : 'add'](n)
    this.registerMidi(n)
    this.sequence.selectChannel(n)
    return n
  }
  addAudioTrack() {
    this.checkRoom(1)
    // Sixteen tracks and the lent strips never fill the desk, so there is always one left.
    const bus = audioSlots.find(id => !this.layout.audio.includes(id) && !returnOn(this.lanes, id))!
    this.registerAudio(bus)
    return bus
  }
  // The most recent removal comes back first. Each returns a check that
  // changes nothing, and the check returns the edit.
  private removed: RemovedTrack[] = []
  private undoIssue: string | undefined
  // Counts the tracks that have used a slot, so a saved link never reaches
  // a newer track that happens to have the same number.
  private readonly owners = new Map<Slot | TrackId, number>()
  private opened = 0
  /** Tells the track that has this number now from a later one that takes it,
   * and from the one in another song. A track that comes back keeps its own. */
  trackId(slot: number | TrackId | ReturnId) {
    return this.opened + ':' + (this.owners.get(slot) ?? 0)
  }
  private claim(slot: Slot | TrackId) {
    this.owners.set(slot, (this.owners.get(slot) ?? 0) + 1)
    this.removed = this.removed.filter(track => track.slot !== slot)
    this.undoIssue = undefined
  }
  private remove(
    slot: Slot,
    label: string,
    edit: () => void,
    prepare: (same: (other: Slot) => boolean) => () => void,
  ) {
    const owners = new Map(this.owners)
    const same = (other: Slot) =>
      this.owners.get(other) === owners.get(other) && !this.removed.some(track => track.slot === other)
    // Listeners hear about the removal when the batch ends, and can undo it then.
    this.removed.push({ slot, label, prepare: () => prepare(same) })
    this.undoIssue = undefined
    this.batch(edit)
  }
  /** The name of the track that undoRemoveTrack brings back. */
  get removedTrack() {
    return this.removed.at(-1)?.label
  }
  /** Why the last undoRemoveTrack left everything as it was. */
  get undoProblem() {
    return this.undoIssue
  }
  /** Bring the last removed track back. False when there is none, or when it
   * does not fit the song as it is now. It then stays available. */
  undoRemoveTrack() {
    const track = this.removed.at(-1)
    if (!track) return false
    try {
      const restore = track.prepare()
      this.removed.pop()
      this.undoIssue = undefined
      this.batch(restore)
      return true
    } catch (error) {
      if (!this.removed.includes(track)) throw error
      this.undoIssue = track.label + ' cannot come back yet. ' + (error as Error).message
      this.tracksChanged()
      return false
    }
  }
  private announceRoutes(...events: string[]) {
    for (const event of events) this.dispatchEvent(new Event(event))
    this.routingChanged()
  }
  removeMidiTrack(n: number) {
    if (!this.layout.midi.includes(n)) throw RangeError('No such MIDI track')
    const label = channelHeading(this, n).replace(/^CH /, 'MIDI ')
    const to = this.audioTo(n)
    const unrouted = this.unrouted.has(n)
    const receivers = musicInputs.filter(({ id }) => this.channel(id) === n)
    let taken: ReturnType<Px24XXL['takeChannel']>
    let returnSampler: () => void
    let returns: (() => void)[]
    this.remove(
      n,
      label,
      () => {
        returns = [
          ...receivers.map(({ id }) => detachStudio(this, id)),
          ...constellationOn(this, n).map(id => detachConstellation(this, id)),
          ...this.placements.placed
            .filter(d => d.track === n)
            .map(d => detachPlaced(this, d))
            .reverse(),
        ]
        returnSampler = this.sampler.release(n)
        taken = this.sequence.takeChannel(n)
        this.destinations[n - 1] = 'off'
        this.unrouted.delete(n)
        this.clearInputUndo()
        this.setTracks({ midi: this.layout.midi.filter(id => id !== n), audio: this.layout.audio })
        this.dispatchEvent(new CustomEvent('midi-track-removed', { detail: n }))
      },
      same => {
        const keep = sameDial(same)
        // History can restore this removal again on another branch.
        const pattern = structuredClone(taken.pattern)
        for (const lane of pattern.lanes) if (!keep(lane.key)) lane.muted = true
        const restore = this.sequence.prepareChannel({ ...taken, pattern }, same)
        // An external MIDI port stays disarmed. Only a person arms hardware.
        return () => {
          this.setTracks({ midi: [...this.layout.midi, n], audio: this.layout.audio })
          this.destinations[n - 1] = to !== 'off' && same(to) && this.layout.audio.includes(to) ? to : 'off'
          if (unrouted) this.unrouted.add(n)
          restore()
          for (const back of returns) back()
          returnSampler()
          this.sequence.selectChannel(n)
          this.announceRoutes('audio-route', 'gate-change')
        }
      },
    )
  }
  removeAudioTrack(bus: Bus) {
    if (!this.layout.audio.includes(bus)) throw RangeError('No such audio track')
    const index = audioSlots.indexOf(bus) + 1
    const name = this.audioName(index)
    const was = { paths: this.paths, feeds: this.feeds }
    const sends = sendsFrom(this.lanes, bus)
    /** Returns that play into this strip. */
    const played = this.returns.filter(id => this.returnOutput(id) === bus)
    const senders = channelNumbers.filter(n => this.audioTo(n) === bus)
    const takes = ([0, 1] as const).filter(slot => this.clipTo(slot) === bus)
    const before = this.settings
    const scene = this.receiver.authored
    const strip = {
      ...resetChannels(before, bus),
      avenue: withoutAvenue(before.avenue, bus),
      [mixKey(bus, 'TapeB')]: -60,
    }
    const blank = { ...strip, ...unlinkStrip(before, strip) }
    let after: Settings
    let cleared: Settings
    let unmute: (keep: (key: string) => boolean) => void
    this.remove(
      bus,
      stripHeading(this, bus),
      () => {
        const paths = { ...this.paths }
        const feeds = { ...this.feeds }
        for (const id of audioSlots) {
          if (id === bus || paths[id] === bus) delete paths[id]
          if (id === bus || feeds[id]?.bus === bus) delete feeds[id]
        }
        for (const n of senders) this.routeAudio(n, 'off', false)
        for (const slot of takes) this.routeClip(slot, 'off', false)
        this.clearInputUndo()
        this.lanes = withSends(this.lanes, bus, Object.fromEntries(this.returns.map(id => [id, undefined])))
        for (const id of played) this.lanes = this.rerouted(id)
        this.replaceSubmix(paths, false, this.modes, feeds)
        this.renameAudio(index, '')
        this.tune(blank, { keepClock: true })
        unmute = this.muteLanes(blank)
        after = this.settings
        cleared = this.receiver.authored
        this.setTracks({ midi: this.layout.midi, audio: this.layout.audio.filter(id => id !== bus) })
      },
      same => {
        this.checkRoom(1)
        return () => {
          this.setTracks({ midi: this.layout.midi, audio: [...this.layout.audio, bus] })
          const { paths, feeds } = rejoined(
            { paths: this.paths, feeds: this.feeds },
            was,
            bus,
            same,
            this.lanes,
          )
          this.paths = paths
          this.feeds = feeds
          // The last strip routing edit can still be undone, now with this strip in place.
          if (this.lastPaths)
            this.lastPaths = {
              ...this.lastPaths,
              ...rejoined(this.lastPaths, was, bus, same, this.lastPaths.lanes),
            }
          for (const n of senders)
            if (same(n) && this.destinations[n - 1] === 'off') this.destinations[n - 1] = bus
          for (const slot of takes) if (this.clipOutputs[slot] === 'off') this.clipOutputs[slot] = bus
          // A return added since then is not the one this strip sent to.
          for (const id of Object.keys(sends) as LentId[])
            if (same(id)) this.adopt(withSends(this.lanes, bus, { [id]: sends[id] }))
          for (const id of played)
            if (same(id) && this.returnOutput(id) === 'main') this.adopt(this.rerouted(id, bus))
          const keep = sameDial(same)
          this.repatch()
          this.renameAudio(index, name)
          // With no edit since, return to the scene itself.
          if (same('A') && same('B') && alike(this.receiver.authored, cleared)) this.receiver.setScene(scene)
          else this.tune(stripReturn(this.settings, before, after, blank, bus, keep), { keepClock: true })
          unmute(keep)
          this.announceRoutes('clip-route', 'audio-route', 'gate-change')
        }
      },
    )
  }
  // Music owns this rack separately from the receiver's Studio settings.
  // Share a stable snapshot with device panels and the playback scheduler.
  readonly placements: DeviceOwners = new DeviceOwners(this, () => this.changed())
  private resting: readonly StudioModulator[] = Object.freeze([])
  /** The song-wide modulation apps that are switched off. The song keeps their settings. */
  get bypassedApps() {
    return this.resting
  }
  set bypassedApps(apps: readonly StudioModulator[]) {
    this.resting = Object.freeze(studioModulators.filter(id => apps.includes(id)))
    this.changed()
  }
  private rack: Rack = Object.freeze({})
  get constellation() {
    return this.rack
  }
  set constellation(rack: Rack) {
    this.setConstellation(rack)
  }
  setConstellation(rack: Rack) {
    const next = readRack(rack)
    if (!next) throw TypeError('Invalid Constellation rack.')
    for (const slot of Object.values(next)) {
      if (!slot) continue
      Object.freeze(slot.patch)
      Object.freeze(slot.destinations)
      Object.freeze(slot)
    }
    this.batch(() => {
      this.rack = Object.freeze(next)
      this.placements.retain(next)
      this.changed()
    })
  }

  constellationReceivers() {
    return constellationInstruments.map(([id, device]) => {
      const slot = this.rack[id]
      return { id, title: device.title, channel: slot?.on ? (slot.channel ?? 0) : 0 }
    })
  }
  // A note-driven modulator observes a strip without consuming its MIDI
  // output, waking a silent device or turning the strip into an audio bus.
  constellationTriggers() {
    return Object.entries(constellationDevices).flatMap(([id, device]) => {
      if (device.kind !== 'modulator' || !device.midi) return []
      const slot = this.rack[id]
      return [{ id, title: device.title, channel: slot?.patch.noteSource ? (slot.channel ?? 1) : 0 }]
    })
  }

  routeTrigger(id: string, channel: number) {
    const trigger = this.constellationTriggers().find(t => t.id === id)
    if (!trigger) throw RangeError('Unknown Constellation trigger')
    if (channel !== 0) this.sequence.channel(channel)
    if (trigger.channel === channel) return
    const slot = this.rack[id] ?? fresh(id)
    this.setConstellation({
      ...this.rack,
      [id]: { ...slot, channel, patch: { ...slot.patch, noteSource: channel ? 1 : 0, manual: 0 } },
    })
  }
  receiveConstellation(id: string, channel: number) {
    if (!constellationInstruments.some(([key]) => key === id))
      throw RangeError('Unknown Constellation instrument')
    if (channel !== 0) this.sequence.channel(channel)
    const slot = this.rack[id]
    if ((slot?.on ? (slot.channel ?? 0) : 0) === channel) return
    // Removing a receiver must not start its internal pattern. The patch and
    // every modulation connection remain available for the next assignment.
    this.setConstellation({
      ...this.rack,
      [id]: { ...(slot ?? fresh(id)), channel, on: channel !== 0 },
    })
  }

  // What the settings of the scene have no room for: C and D as a whole, and the
  // names, outputs and own sends of all four.
  private lanes: ReturnLanes = plainReturns
  /** Most songs have both returns. Only consult their dial lists when one is missing. */
  private get missingDials() {
    if (this.lanes.A === null) return this.lanes.B === null ? neither : dialsA
    return this.lanes.B === null ? dialsB : undefined
  }
  get returns(): readonly ReturnId[] {
    return openReturns(this.lanes)
  }
  /** What a song saves about its returns. */
  get returnLanes() {
    return this.lanes
  }
  private refuseReturn(bus: Bus) {
    const id = returnOn(this.lanes, bus)
    if (id) throw RangeError(audioStripName(bus) + ' plays Return ' + id)
  }
  private hasReturn(id: ReturnId) {
    if (!this.returns.includes(id)) throw RangeError('No such return')
  }
  /** Is there a track, a return or the Master behind this channel? */
  hasStrip(id: TrackId) {
    return (
      id === 'Master' ||
      this.layout.audio.some(bus => bus === id) ||
      this.returns.some(letter => returnChannelOf(this.lanes, letter) === id)
    )
  }
  /** Do mute and solo leave this strip open? The solo of a return closes no strip. */
  audible(bus: Bus, s: Settings = this.settings, solo?: boolean) {
    const others = () => audioSlots.some(id => !returnOn(this.lanes, id) && s[mixKey(id, 'Solo')] >= 0.5)
    return busAudible(s, bus, solo ?? others())
  }
  /** The settings, effects, meter and tap of a return go by this channel. */
  returnChannel(id: ReturnId): ChannelId {
    this.hasReturn(id)
    return returnChannelOf(this.lanes, id)!
  }
  returnName(id: ReturnId) {
    const channel = this.returnChannel(id)
    return isStudioReturn(id)
      ? (this.lanes[id]?.name ?? '')
      : this.audioName(audioSlots.indexOf(channel as Bus) + 1)
  }
  renameReturn(id: ReturnId, value: string) {
    const name = channelName(value)
    if (this.returnName(id) === name) return
    if (!isStudioReturn(id)) return this.renameAudio(audioSlots.indexOf(this.lanes[id]!.strip) + 1, name)
    this.lanes = readReturns({ ...this.lanes, [id]: { ...this.lanes[id], name } })
    this.dispatchEvent(new Event('audio-name'))
  }
  returnLabel(id: ReturnId) {
    const name = this.returnName(id)
    return 'Return ' + id + (name ? ' · ' + name : '')
  }
  private returnsChanged() {
    this.repatch()
    this.tracksChanged()
    this.routingChanged()
  }
  /** Settings of an empty channel, without the modulation and macros that play
   * it. `more` empties further settings along with it. */
  private clean(channel: ChannelId, more: Partial<Settings> = {}): Partial<Settings> {
    const strip = {
      ...resetChannels(this.settings, channel),
      avenue: withoutAvenue(this.settings.avenue, channel),
      ...(isReturn(channel) ? {} : { [mixKey(channel, 'TapeB')]: -60 }),
      ...more,
    }
    return { ...strip, ...unlinkStrip(this.settings, strip) }
  }
  /** Let go of held controls and mute PX lanes when either end leaves.
   * Undo can restore a lane, but a hold lasts only for this performance. */
  private muteLanes(patch: Partial<Settings>) {
    this.releaseHolds(patch)
    const { sequence } = this
    const aimed = this.layout.midi.flatMap(n =>
      sequence
        .pattern(n)
        .lanes.flatMap(({ key, muted }, i) =>
          !muted && Object.hasOwn(patch, key) ? [{ n, i, key, owner: this.trackId(n) }] : [],
        ),
    )
    const mute = (muted: boolean, keep?: (key: string) => boolean) => {
      for (const { n, i, key, owner } of aimed) {
        if (keep && !keep(key)) continue
        const pattern = this.trackId(n) === owner && this.layout.midi.includes(n) && sequence.pattern(n)
        const lane = pattern && pattern.lanes[i]
        if (!lane || lane.key !== key || lane.muted === muted) continue
        lane.muted = muted
        sequence.setPattern(n, pattern)
      }
    }
    mute(true)
    return (keep: (key: string) => boolean) => mute(false, keep)
  }
  private holds(patch: Partial<Settings>) {
    return (Object.keys(patch) as (keyof Settings)[]).every(key => alike(this.settings[key], patch[key]))
  }
  /** Leave the song's LFO clock alone when there is nothing to change. */
  private settle(patch: Partial<Settings>) {
    if (!this.holds(patch)) this.tune(patch, { keepClock: true })
  }
  private get spareStrip() {
    const sources = this.audioInputSources()
    const free = spareStrips.filter(
      strip => !this.layout.audio.includes(strip) && !returnOn(this.lanes, strip) && !sources.has(strip),
    )
    // A removed track can still come back to its strip. Take that one last.
    return free.find(strip => !this.removed.some(track => track.slot === strip)) ?? free[0]
  }
  /** False with all four in use, and when the audio tracks leave no strip for C or D. */
  get canAddReturn() {
    const id = returnIds.find(id => !this.returns.includes(id))
    return !!id && (isStudioReturn(id) || !!this.spareStrip)
  }
  addReturn(): ReturnId {
    const id = returnIds.find(id => !this.returns.includes(id))
    if (!id) throw RangeError('All returns are in use')
    if (isStudioReturn(id)) {
      this.claim(id)
      // Its devices go by the channel, like those of C and D go by their strip.
      this.claim(studioReturns[id])
      const { [id]: _, ...rest } = this.lanes
      this.lanes = readReturns(rest)
      this.returnsChanged()
      return id
    }
    const strip = this.spareStrip
    if (!strip) throw RangeError('Remove an audio track above 16 to make room for a return')
    this.claim(id)
    this.claim(strip)
    this.batch(() => {
      this.settle(this.clean(strip))
      this.renameAudio(audioSlots.indexOf(strip) + 1, '')
      this.lanes = readReturns({ ...this.lanes, [id]: { strip, mode: 'post', sends: {} } })
      this.returnsChanged()
    })
    return id
  }
  /** The song without this return, and without what it sends to the others. */
  private withoutReturn(id: ReturnId) {
    const others = Object.fromEntries(this.returns.map(other => [other, undefined]))
    const { [id]: _, ...rest } = withSends(this.lanes, id, others)
    return readReturns(isStudioReturn(id) ? { ...rest, [id]: null } : rest)
  }
  /** Put a removed return back with every send that still has both its ends. */
  private rejoin(id: ReturnId, lanes: ReturnLanes, same: (slot: Slot) => boolean) {
    const was = lanes[id]
    const here = (other: ReturnId) => other === id || (same(other) && this.returns.includes(other))
    const track = (bus: Bus) => same(bus) && this.layout.audio.includes(bus)
    const sends = Object.entries(was?.sends ?? {}).filter(([from]) =>
      isReturnId(from) ? here(from) : track(from as Bus),
    )
    const { [id]: _, ...rest } = this.lanes
    const { to: __, ...lane } = was ?? {}
    // Its own send comes back after it, together with those to the other returns.
    const incoming = Object.fromEntries(sends.filter(([from]) => from !== id))
    this.lanes = readReturns({ ...rest, [id]: { ...lane, sends: incoming } })
    for (const [other, db] of Object.entries(sendsFrom(lanes, id)) as [ReturnId, number][])
      if (here(other)) this.lanes = withSends(this.lanes, id, { [other]: db })
  }
  /** Then its output, unless a send that was opened since would now feed back. */
  private rejoinOutput(id: ReturnId, lanes: ReturnLanes, same: (slot: Slot) => boolean) {
    const to = lanes[id]?.to
    if (to && (to === 'sends' || same(to)) && this.canRouteReturn(id, to)) this.lanes = this.rerouted(id, to)
  }
  /** Take these returns unless they would feed back into themselves. */
  private adopt(lanes: ReturnLanes) {
    try {
      checkedReturns(returnGraph(lanes), this.paths, this.feeds)
      this.lanes = lanes
    } catch {
      // This link would now feed back, so it stays open.
    }
  }
  removeReturn(id: ReturnId) {
    this.hasReturn(id)
    if (isStudioReturn(id)) this.removeStudioReturn(id)
    else this.removeLentReturn(id)
  }
  private removeStudioReturn(id: StudioReturnId) {
    const channel = studioReturns[id]
    const mode = this.modes[channel]
    const { lanes } = this
    const before = this.settings
    const blank = this.clean(channel, id === 'A' ? dialsA : dialsB)
    let after: Settings
    let unmute: (keep: (key: string) => boolean) => void
    this.remove(
      id,
      this.returnLabel(id),
      () => {
        const without = this.withoutReturn(id)
        this.settle(blank)
        this.replaceSubmix(this.paths, false, { ...this.modes, [channel]: 'post' }, this.feeds, without)
        unmute = this.muteLanes(blank)
        after = this.settings
        this.tracksChanged()
      },
      same => () => {
        this.rejoin(id, lanes, same)
        // The removal left it at Post. Keep a mode that was set since then.
        if (this.modes[channel] === 'post') this.modes = readStudioModes({ ...this.modes, [channel]: mode })
        if (this.lastPaths?.modes[channel] === 'post')
          this.lastPaths.modes = readStudioModes({ ...this.lastPaths.modes, [channel]: mode })
        const keep = sameDial(same)
        this.settle(stripReturn(this.settings, before, after, blank, channel, keep))
        unmute(keep)
        this.rejoinOutput(id, lanes, same)
        this.returnsChanged()
      },
    )
  }
  private removeLentReturn(id: LentId) {
    const { lanes } = this
    const { strip } = lanes[id]!
    const index = audioSlots.indexOf(strip) + 1
    const name = this.audioName(index)
    const before = this.settings
    const blank = this.clean(strip)
    let after: Settings
    let unmute: (keep: (key: string) => boolean) => void
    this.remove(
      id,
      this.returnLabel(id),
      () => {
        this.renameAudio(index, '')
        this.lanes = this.withoutReturn(id)
        this.settle(blank)
        unmute = this.muteLanes(blank)
        after = this.settings
        this.returnsChanged()
      },
      same => {
        if (this.layout.audio.includes(strip)) throw RangeError(audioStripName(strip) + ' is in use.')
        this.refuseReturn(strip)
        return () => {
          this.rejoin(id, lanes, same)
          this.renameAudio(index, name)
          const keep = sameDial(same)
          this.settle(stripReturn(this.settings, before, after, blank, strip, keep))
          unmute(keep)
          this.rejoinOutput(id, lanes, same)
          this.returnsChanged()
        }
      },
    )
  }
  /** What a strip or a return sends to a return, in dB. */
  sendLevel(from: Bus | ReturnId, to: ReturnId) {
    this.hasReturn(to)
    return isStudioReturn(to) && !isReturnId(from)
      ? this.settings[mixKey(from, studioReturns[to])]
      : (this.lanes[to]?.sends?.[from] ?? -60)
  }
  setSend(from: Bus | ReturnId, to: ReturnId, db: number) {
    this.hasReturn(to)
    const level = checkedSend(db, from)
    if (isReturnId(from)) {
      this.hasReturn(from)
      if (this.sendEnabled(from, to) && this.sendLevel(from, to) === level) return
    } else {
      if (!this.layout.audio.includes(from)) throw RangeError('No such audio track')
      if (this.sendLevel(from, to) === level) return
      if (level > -60 && !this.canSend(from, to)) throw RangeError('Audio routing cycle')
      if (isStudioReturn(to)) return this.tune({ [mixKey(from, studioReturns[to])]: level })
    }
    this.lanes = withSends(this.lanes, from, { [to]: level })
    this.repatch()
    this.routingChanged()
  }
  /** False when this return already plays into the strip. If a return send
   * closes a loop, the mixer can put a limiter and a delay on that send. */
  canSend(from: Bus | ReturnId, to: ReturnId) {
    return isReturnId(from) || !this.reaches(this.returnChannel(to), from)
  }
  /** The send of a return to itself or to another one is off until somebody wants it. */
  sendEnabled(from: ReturnId, to: ReturnId) {
    this.hasReturn(from)
    this.hasReturn(to)
    return this.lanes[to]?.sends?.[from] !== undefined
  }
  enableSend(from: ReturnId, to: ReturnId, on = true) {
    if (this.sendEnabled(from, to) === on) return
    if (on) return this.setSend(from, to, -60)
    this.lanes = withSends(this.lanes, from, { [to]: undefined })
    this.repatch()
    this.routingChanged()
  }
  returnOutput(id: ReturnId): ReturnOutput | 'main' {
    this.hasReturn(id)
    return this.lanes[id]?.to ?? 'main'
  }
  private rerouted(id: ReturnId, to?: ReturnOutput) {
    const { to: _, ...lane } = this.lanes[id] ?? {}
    return readReturns({ ...this.lanes, [id]: { ...lane, ...(to ? { to } : {}) } })
  }
  /** A return can play into Main, into a track, or nowhere but its own sends. */
  canRouteReturn(id: ReturnId, to: ReturnOutput | 'main') {
    if (to === 'main' || to === 'sends') return true
    return this.layout.audio.includes(to) && !this.reaches(to, this.returnChannel(id))
  }
  routeReturn(id: ReturnId, to: ReturnOutput | 'main') {
    if (this.returnOutput(id) === to) return
    if (to !== 'main' && to !== 'sends' && !this.layout.audio.includes(to))
      throw RangeError('No such audio track')
    if (!this.canRouteReturn(id, to)) throw RangeError('Audio routing cycle')
    this.replaceSubmix(
      this.paths,
      true,
      this.modes,
      this.feeds,
      this.rerouted(id, to === 'main' ? undefined : to),
    )
  }
  /** Can sound get from one channel to another, through strips, sends and the
   * outputs of returns? What a return sends on does not count. */
  reaches(from: ChannelId, to: ChannelId, feeds = this.feeds) {
    const graph = returnGraph(this.lanes)
    const open = (bus: Bus) =>
      this.returns.filter(id => this.sendLevel(bus, id) > -60).map(id => this.returnChannel(id))
    return reachesChannel(from, to, id => directOutputs(id, this.paths, feeds, graph, open))
  }
  returnMode(id: ReturnId) {
    this.hasReturn(id)
    return isStudioReturn(id) ? this.modes[studioReturns[id]] : this.lanes[id]!.mode
  }
  setReturnMode(id: ReturnId, mode: ReturnMode) {
    this.hasReturn(id)
    if (isStudioReturn(id)) return this.setSendMode(studioReturns[id], mode)
    if (this.lanes[id]!.mode === mode) return
    const lanes = readReturns({ ...this.lanes, [id]: { ...this.lanes[id], mode } })
    this.replaceSubmix(this.paths, true, this.modes, this.feeds, lanes)
  }
  /** Install the returns of a checked song. Without any it has plain A and B. */
  restoreReturns(lanes: ReturnLanes = plainReturns) {
    const next = readReturns(lanes)
    for (const id of ['A', 'B'] as const) {
      if (next[id] !== null) continue
      const blank = this.clean(studioReturns[id], id === 'A' ? dialsA : dialsB)
      this.settle(blank)
      this.muteLanes(blank)
    }
    this.lanes = next
    this.returnsChanged()
  }

  private names = mixerBuses.map(() => '')
  get audioNames(): readonly string[] {
    return this.names.slice()
  }
  audioName(n: number) {
    const name = this.names[n - 1]
    if (!Number.isInteger(n) || name === undefined) throw RangeError('Invalid audio channel')
    return name
  }
  renameAudio(n: number, value: string) {
    const name = channelName(value)
    if (this.audioName(n) === name) return
    if (name && !returnOn(this.lanes, audioSlots[n - 1]!)) this.registerAudio(audioSlots[n - 1]!)
    this.names = this.names.with(n - 1, name)
    this.dispatchEvent(new Event('audio-name'))
  }
  audioLabel(bus: Bus) {
    const name = this.audioName(mixerBuses.findIndex(b => b.id === bus) + 1)
    const lent = returnOn(this.lanes, bus)
    return (lent ? 'Return ' + lent : audioStripName(bus)) + (name ? ' · ' + name : '')
  }

  private paths: Submix = Object.freeze({})
  private modes = postSends
  private feeds: StripFeeds = Object.freeze({})
  private lastPaths:
    | { paths: Submix; modes: StudioModes; feeds: StripFeeds; lanes: ReturnLanes; owners: string[] }
    | undefined
  get stripFeeds() {
    return this.feeds
  }
  listenTo(
    to: Bus,
    bus?: Bus,
    stage: StripTapStage = 'post',
    monitor?: 'in' | 'auto' | 'off',
    armed?: boolean,
  ) {
    if (!mixerBuses.some(strip => strip.id === to)) throw RangeError('Unknown audio strip')
    if (bus !== undefined && !this.canListen(to, bus)) throw RangeError('Audio routing cycle')
    const next = { ...this.feeds }
    if (bus === undefined) delete next[to]
    else
      next[to] = {
        ...next[to],
        bus,
        stage,
        ...(monitor === undefined ? {} : { monitor }),
        ...(armed === undefined ? {} : { armed }),
      }
    this.replaceSubmix(this.paths, true, this.modes, next)
  }
  // A tap without a monitor field always listens. New audio inputs start
  // Off. Direct Audio To routes never depend on arm.
  activeStripFeeds(feeds = this.feeds, clips = this.clipOutputs): StripFeeds {
    return Object.fromEntries(
      Object.entries(feeds).filter(([id, feed]) => {
        if (feed.monitor === 'off') return false
        if (feed.monitor !== 'auto') return true
        return feed.armed && !clips.some((bus, slot) => bus === id && this.clips.clipBuffer(slot as 0 | 1))
      }),
    )
  }
  private refreshInputs = () => {
    if (Object.values(this.feeds).some(feed => feed.monitor === 'auto')) this.repatch()
  }
  private repatch(paths = this.paths, modes = this.modes, feeds = this.feeds, lanes = this.lanes) {
    this.audio.submix(paths, modes, this.activeStripFeeds(feeds), returnGraph(lanes))
  }
  get sendModes() {
    return this.modes
  }
  setSendMode(which: keyof StudioModes, mode: ReturnMode) {
    if (this.modes[which] === mode) return
    this.replaceSubmix(this.paths, true, { ...this.modes, [which]: mode })
  }
  get submix() {
    return this.paths
  }
  /** The outputs and send modes of the returns as they were, on those that are still there. */
  private get lastLanes() {
    let { lanes } = this
    const { lastPaths: last } = this
    for (const [i, id] of returnIds.entries()) {
      if (!last || last.owners[i] !== this.trackId(id) || !this.returns.includes(id)) continue
      const { to: _, ...lane } = lanes[id] ?? {}
      const was = last.lanes[id]
      const to = was?.to
      const route = to && (to === 'sends' || this.layout.audio.includes(to)) ? { to } : {}
      lanes = { ...lanes, [id]: { ...lane, ...route, ...(was && 'mode' in was ? { mode: was.mode } : {}) } }
    }
    return readReturns(lanes)
  }
  get canUndoSubmix() {
    const { lastPaths: last } = this
    if (!last) return false
    try {
      checkedReturns(returnGraph(this.lastLanes), last.paths, last.feeds)
      return true
    } catch {
      // A send that was opened since then would feed back through the old route.
      return false
    }
  }
  replaceSubmix(value: Submix, remember = false, sends = this.modes, feeds = this.feeds, lanes = this.lanes) {
    const next = checkedSubmix(value)
    const modes = readStudioModes(sends)
    const inputs = checkedStripFeeds(feeds, next)
    checkedReturns(returnGraph(lanes), next, inputs)
    this.registerAudio(
      ...audioSlots.flatMap(bus => {
        const path = next[bus]
        const input = inputs[bus]
        return [
          ...(path || input ? [bus] : []),
          ...(path && path !== 'sends' ? [path] : []),
          ...(input ? [input.bus] : []),
        ]
      }),
    )
    this.repatch(next, modes, inputs, lanes)
    const { paths, modes: before, feeds: heard } = this
    this.lastPaths = remember
      ? {
          paths,
          modes: before,
          feeds: heard,
          lanes: this.lanes,
          owners: returnIds.map(id => this.trackId(id)),
        }
      : undefined
    this.lanes = lanes
    this.feeds = inputs
    this.modes = modes
    this.paths = next
    this.dispatchEvent(new Event('clip-route'))
    this.routingChanged()
  }
  undoSubmix() {
    const { lastPaths: last } = this
    if (last && this.canUndoSubmix)
      this.replaceSubmix(last.paths, false, last.modes, last.feeds, this.lastLanes)
  }
  /** False when `to` already reaches the strip that it would listen to. */
  canListen(to: Bus, from: Bus) {
    return !this.reaches(to, from)
  }
  // Existing paths are acyclic. Reject a destination that already feeds
  // this source, directly or through another group.
  canRouteStrip(from: Bus, to: Bus) {
    return this.feeds[to]?.bus !== from && !this.reaches(to, from)
  }
  routeStrip(from: Bus, to: Bus | 'main' | 'sends') {
    if (!mixerBuses.some(bus => bus.id === from)) throw RangeError('Unknown audio strip')
    if ((this.paths[from] ?? 'main') === to) return
    if (to !== 'main' && to !== 'sends' && this.reaches(to, from)) throw RangeError('Audio routing cycle')
    const next = { ...this.paths }
    if (to === 'main') delete next[from]
    else next[from] = to
    this.replaceSubmix(next, true)
  }
  private previousInput:
    | { channel: number; to: AudioDestination; added?: Bus | undefined }
    | { clip: 0 | 1; to: AudioDestination }
    | undefined
  clearInputUndo() {
    this.previousInput = undefined
  }
  get canUndoInput() {
    return !!this.previousInput
  }
  undoInput() {
    const previous = this.previousInput
    if (!previous) return
    this.clearInputUndo()
    if ('clip' in previous) return this.routeClip(previous.clip, previous.to, false)
    this.batch(() => {
      this.routeAudio(previous.channel, previous.to, false)
      if (previous.added) this.dropBlankStrip(previous.added)
    })
  }
  // Channels that nobody has given or refused an output yet.
  private readonly unrouted = new Set<number>()
  /** Connect a new MIDI channel to the audio channel with its number, or to a
   * new one when something else plays there, or as the picker decided. undoInput
   * takes it back. It works once, for the first instrument, and never for an
   * output somebody chose or turned off. */
  connectFirstOutput(n: number, to?: Bus | 'new') {
    if (!this.unrouted.delete(n) || this.audioTo(n) !== 'off') return
    const own = audioSlots[n - 1]!
    const { midi, audio } = this.layout
    const full = audio.length >= audioTrackLimit
    const taken = this.audioInputs().get(own)?.length || midi.some(other => this.audioTo(other) === own)
    const free = (to ? to === 'new' : taken) && !full && audioSlots.find(id => !audio.includes(id))
    const bus = free || (to === 'new' ? undefined : to) || own
    const added = audio.includes(bus) ? undefined : bus
    if (added && full) return
    this.routeAudio(n, bus)
    this.previousInput = { channel: n, to: 'off', added }
  }
  /** Take an added audio channel back, unless somebody has used it since. */
  private dropBlankStrip(bus: Bus) {
    const { settings } = this
    const strip = {
      ...resetChannels(settings, bus),
      avenue: withoutAvenue(settings.avenue, bus),
      [mixKey(bus, 'TapeB')]: -60,
    }
    const blank: Partial<Settings> = { ...strip, ...unlinkStrip(settings, strip) }
    const used =
      Object.keys(sendsFrom(this.lanes, bus)).length ||
      this.returns.some(id => this.returnOutput(id) === bus) ||
      this.audioName(audioSlots.indexOf(bus) + 1) ||
      this.audioInputs().get(bus)?.length ||
      this.paths[bus] ||
      this.feeds[bus] ||
      Object.values(this.paths).includes(bus) ||
      Object.values(this.feeds).some(feed => feed?.bus === bus) ||
      (Object.keys(blank) as (keyof Settings)[]).some(
        key => JSON.stringify(blank[key]) !== JSON.stringify(settings[key]),
      )
    if (used || !this.layout.audio.includes(bus)) return
    this.setTracks({ midi: this.layout.midi, audio: this.layout.audio.filter(id => id !== bus) })
  }
  private destinations: AudioDestination[] = channelNumbers.map(n => mixerBuses[n - 1]!.id)
  audioTo(n: number) {
    this.sequence.channel(n)
    return this.destinations[n - 1]!
  }
  routeAudio(n: number, id: AudioDestination, remember = true) {
    const to = this.audioTo(n)
    checkDestination(id)
    if (id !== 'off') this.refuseReturn(id)
    this.unrouted.delete(n)
    if (remember && id !== 'off') this.registerAudio(id)
    if (to === id) return
    this.previousInput = remember ? { channel: n, to } : undefined
    this.destinations[n - 1] = id
    this.dispatchEvent(new Event('audio-route'))
    this.dispatchEvent(new Event('gate-change'))
    this.routingChanged()
  }
  /** The strip that the instruments of a MIDI channel play into. */
  destination(n: number): Bus | undefined {
    const id = this.audioTo(n)
    return id === 'off' ? undefined : id
  }
  // Audio strip IDs remain stable settings keys. Nothing is plugged into a
  // numbered strip until an instrument, recording or upstream strip feeds it.
  private clipOutputs: [AudioDestination, AudioDestination] = [mixerBuses[0].id, mixerBuses[1].id]
  clipTo(index: 0 | 1) {
    return this.clipOutputs[index]
  }
  routeClip(index: 0 | 1, bus: AudioDestination, remember = true) {
    if ((index !== 0 && index !== 1) || (bus !== 'off' && !mixerBuses.some(b => b.id === bus)))
      throw RangeError('Unknown recording or audio strip')
    if (bus !== 'off') this.refuseReturn(bus)
    if (this.clipOutputs[index] === bus) return
    this.previousInput = remember ? { clip: index, to: this.clipOutputs[index] } : undefined
    this.clipOutputs[index] = bus
    this.refreshInputs()
    this.dispatchEvent(new Event('clip-route'))
    this.routingChanged()
  }
  audioInputs() {
    const inputs = new Map<Bus, string[]>()
    for (const [bus, sources] of this.audioInputSources())
      inputs.set(
        bus,
        sources.map(source => source.title),
      )
    return inputs
  }
  // Names are user text. Keep source identity separate from punctuation in display labels.
  audioInputSources() {
    const inputs = new Map<Bus, { title: string; label: string; channel: number | undefined; bus?: Bus }[]>()
    const feed = (
      bus: AudioDestination | undefined,
      title: string,
      label = title,
      channel?: number,
      from?: Bus,
    ) => {
      if (!bus || bus === 'off') return
      const sources = inputs.get(bus) ?? []
      sources.push({ title, label, channel, ...(from ? { bus: from } : {}) })
      inputs.set(bus, sources)
    }
    for (const { id } of mixerBuses) {
      const input = this.feeds[id]
      if (input) {
        const stage = input.stage === 'pre' ? 'Pre FX' : input.stage === 'post' ? 'Post FX' : 'Post Mixer'
        feed(id, this.audioLabel(input.bus) + ' · ' + stage, audioStripName(input.bus), undefined, input.bus)
      }
      const to = this.paths[id]
      if (to && to !== 'sends') feed(to, this.audioLabel(id), audioStripName(id), undefined, id)
    }
    const add = (ch: number, name: string) => {
      if (ch)
        feed(
          this.destination(ch),
          this.sequence.channelLabel(ch).replace(/^CH /, 'MIDI ') + ' · ' + name,
          name,
          ch,
        )
    }
    add(this.receiver.channel, 'WF-33')
    add(this.sampler.routing.channel, 'Sampler')
    for (const { id, name } of musicInputs) {
      const ch = this.inputs.get(id)
      if (ch) add(ch, name)
    }
    for (const ch of channelNumbers) {
      const chain = this.sequence.chain(ch)
      for (const id of chain.order) {
        const device = deviceBank.get(id)
        if (device?.render && device.kind !== 'effect' && !chain.bypassed.includes(id)) add(ch, device.title)
      }
    }
    for (const [id, slot] of Object.entries(this.rack)) {
      if (!slot?.on) continue
      const device = constellationDevices[id]!
      if (device.kind === 'effect') feed('Grains', device.title)
      else if (device.kind === 'instrument') {
        const channel = outputChannel(id, slot, this.placements.channel(id))
        if (channel) add(channel, device.title)
        else feed('Synth', device.title)
      }
    }
    for (const slot of [0, 1] as const) {
      if (this.clips.clipBuffer(slot)) feed(this.clipTo(slot), 'Clip ' + (slot + 1))
    }
    return inputs
  }
  routedStrips(): Bus[] {
    const routed = new Set([...this.audioInputs().keys(), ...(Object.keys(this.paths) as Bus[])])
    for (const id of this.returns) {
      const to = this.returnOutput(id)
      if (to !== 'main' && to !== 'sends') routed.add(to)
    }
    return [...routed]
  }
  readonly instruments = new InstrumentInputs()
  readonly sequence = new Px24XXL(
    () => this.settings.audioSwing,
    n => this.registerMidi(n),
    n => this.layout.midi.includes(n),
    key => !!this.missingDials && Object.hasOwn(this.missingDials, key),
  )
  readonly sampler = new MidiSampler(0)
  readonly receiver = new Wf33Receiver(this.sequence, 0)
  readonly audio: FallsAudio = new FallsAudio(
    undefined,
    id => this.chain.keyLevel(id),
    undefined,
    undefined,
    {
      haptics: false,
    },
  )
  readonly chain: Sidechain = new Sidechain(
    () => this.audio.keyTap,
    () => this.settings,
    undefined,
    this.audio.readTick,
    this.audio.readPulse,
    false,
  )
  private visit = {}
  /** A new object for each song. What belongs to one song can be kept under it. */
  get scene(): object {
    return this.visit
  }
  private inputs = new Map<InputId, number>()
  private at = 0
  private cached: Settings | undefined
  private offsets: Partial<Record<Parameter, number>> = {}
  private liveFrame: Settings | undefined
  get live() {
    return this.audio.enabled && this.liveFrame ? this.liveFrame : this.settings
  }
  private releaseHolds(dials: Partial<Settings>) {
    for (const key of Object.keys(this.offsets) as Parameter[])
      if (Object.hasOwn(dials, key)) delete this.offsets[key]
  }
  hold(offsets: Partial<Record<Parameter, number>>) {
    if (!Object.keys(offsets).length && !Object.keys(this.offsets).length) return
    musicPatch(offsets)
    this.offsets = { ...offsets }
    const missing = this.missingDials
    if (missing) this.releaseHolds(missing)
    this.changed()
  }
  constructor(readonly clips = createClipDeck({ allowFileImport: false })) {
    super()
    // Music plays its own sounds only, whichever deck the host passes in.
    this.clips.refuseFiles()
    this.audio.patchSources = this.instruments.patch
    // Play must use the same Post taps as export before the first routing edit.
    this.repatch()
    const { audioSwing, audioResponse } = songStart
    const clean = { ...this.receiver.settings, audioSwing, audioResponse }
    // Start with an empty score, including on standalone hosts that have no water scene.
    for (const strip of mixerBuses) {
      if (strip.id !== 'Wf33') for (const key of strip.sources) clean[key] = 0
      // The simulator's room sends are voiced for particular instruments.
      // A generic audio channel starts dry on both returns.
      clean[mixKey(strip.id, 'TapeB')] = -60
    }
    this.receiver.setScene(clean)
    this.clips.events.addEventListener('clips-change', this.refreshInputs)
    this.sequence.addEventListener('change', this.changed)
    this.sampler.addEventListener('change', this.changed)
    this.receiver.addEventListener('change', this.changed)
    this.chain.addEventListener('status', this.changed)
  }
  get settings() {
    this.cached ??= this.receiver.settings
    return this.cached
  }
  get performance() {
    return { ...performancePatch(this.settings, this.resting), ...this.offsets }
  }
  readonly readTime = () => this.at
  private depth = 0
  private pendingChange = false
  private pendingTracks = false
  private tracksChanged() {
    this.pendingTracks = this.depth > 0
    if (!this.pendingTracks) this.dispatchEvent(new Event('tracks'))
  }
  /** Coalesce synchronous edits. Callers validate before entering the batch.
   * An in-batch reader must still see changes to the patch immediately. */
  batch(edit: () => void) {
    this.depth++
    try {
      edit()
    } finally {
      this.depth--
      if (!this.depth && this.pendingChange) this.changed()
      if (!this.depth && this.pendingTracks) this.tracksChanged()
    }
  }
  private routingChanged() {
    if (this.depth) this.pendingChange = true
    else this.dispatchEvent(new AudioRoutingChange())
  }
  /** The MIDI channels that have an instrument. */
  private withInstrument() {
    return instrumentChannels(
      [this.receiver.channel, this.sampler.routing.channel, ...this.inputs.values()],
      channelNumbers.map(n => this.sequence.chain(n)),
      this.rack,
    )
  }
  private changed = () => {
    this.cached = undefined
    this.pendingChange = this.depth > 0
    if (this.pendingChange) return
    const assigned = this.withInstrument()
    for (const n of assigned) this.registerMidi(n)
    const version = this.sequence.performanceVersion
    this.sequence.setInstrumentChannels(assigned)
    // Parking or restoring a send synchronously publishes the sequence edit
    // through this same handler. A second project notification would repeat it.
    if (version === this.sequence.performanceVersion) this.dispatchEvent(new Event('change'))
    if (!this.retracing) for (const n of assigned) this.connectFirstOutput(n)
  }
  /** When the host has staged its own MIDI program edits it can commit the
   * underlying patch without writing back to the active channel. */
  tune(patch: Partial<Settings>, { updateProgram = true, keepClock = false } = {}) {
    patch = musicPatch(patch)
    const missing = this.missingDials
    if (missing) {
      // A mapped dial can still be turned after its return has gone.
      for (const key of Object.keys(patch) as (keyof Settings)[])
        if (Object.hasOwn(missing, key)) delete patch[key]
      if (!Object.keys(patch).length) return
    }
    const tempo = patch.audioTempo
    // A bypass mask needs a materialized patch. An ordinary drag can use
    // the existing view or read through the receiver's private frame.
    const s = this.cached ?? (this.resting.length ? this.settings : this.receiver.editBase())
    // Removing and restoring a device or strip must not resample the song's modulation clock.
    const playing = performancePatch(s, this.resting)
    const volume = patch.audioLevel !== undefined && Object.keys(patch).length === 1
    // Supplying the assignments explicitly keeps a hand edit of a resting
    // Octopus input from writing through its arms into the saved patch.
    if (!patch.octopus && this.resting.includes('octopus')) patch = { ...patch, octopus: s.octopus }
    // The Studio edit frame owns every derived change too (including
    // linked tape decks and macros). Keep the main fader out of song time.
    const edited = patchView(s, patch)
    if (
      missing &&
      (patch.routes ||
        patch.routeAmounts ||
        patch.routeRanges ||
        patch.chainLanes ||
        patch.macroMap ||
        patch.octopus)
    )
      Object.assign(edited, unlinkStrip(edited, missing))
    const next = keepClock || volume ? edited : retuneEdit(playing, edited, this.at, this.chain)
    const timing = next.audioSwing !== s.audioSwing
    this.batch(() => {
      // The selected MIDI program is a live overlay. Turning a different dial
      // must not overwrite the sound to restore when the overlay is removed.
      if (patch.audioWf33Sound === undefined) next.audioWf33Sound = this.receiver.authoredSound
      this.receiver.editScene(next)
      if (tempo !== undefined && tempo !== this.sequence.tempo) this.sequence.clock(tempo)
      else if (timing) this.sequence.timingChanged()
      if (updateProgram && this.receiver.followsProgram && patch.audioWf33Sound !== undefined)
        this.sequence.setChannel(this.receiver.channel, { program: Math.round(patch.audioWf33Sound) })
    })
  }
  connect(key: Parameter, bit: number, on: boolean) {
    this.tune(setConnection(this.settings, key, bit, on))
  }
  route(change: MappingEdit) {
    this.tune(editRoute(this.settings, change))
  }
  gateRouting() {
    return new Map(this.inputs)
  }
  channel(bus: InputId) {
    return bus === 'Wf33' ? this.receiver.channel : (this.inputs.get(bus) ?? 0)
  }
  receive(bus: InputId, channel: number) {
    if (!musicInputs.some(b => b.id === bus)) throw RangeError('Unknown bus')
    if (bus === 'Wf33') return this.receiver.receive(channel)
    if (channel === 0) this.inputs.delete(bus)
    else {
      this.sequence.channel(channel)
      this.inputs.set(bus, channel)
    }
    this.dispatchEvent(new Event('gate-change'))
    this.changed()
  }
  /** Note receivers synthesize pitch. The other instruments retain their own
   * engine and use the selected MIDI part as a velocity gate plus CC7/10/11. */
  frame(seconds: number, offline = false, scheduled = false) {
    const s = this.performance
    const out = modulate(s, seconds, offline ? 0 : this.chain)
    this.sequence.automate(out, seconds, offline ? 0 : this.chain, s)
    respectSourcePower(this.settings, out)
    Object.assign(out, withoutSceneEffects)
    for (const id of this.returns) {
      if (isStudioReturn(id)) continue
      const strip = this.returnChannel(id)
      for (const key of mixerBuses.find(b => b.id === strip)!.sources) out[key] = 0
    }
    if (this.inputs.size) {
      // Isolated frame readers see the resolved gate. The running desk
      // reserves gain for the audio clock and keeps native pulses alive.
      const lap = this.sequence.lapNumber(seconds)
      const messages = scheduled
        ? undefined
        : this.sequence.laps(() => this.sequence.messages(), lap, lap)[0]!
      for (const [bus, ch] of this.inputs) {
        const { pan } = this.sequence.channel(ch)
        if (messages) {
          const phase = this.sequence.patternTime(seconds)
          const { notes, volume, expression } = decodePart(ch, messages, phase)
          let velocity = 0
          for (const hit of notes)
            if (hit.start <= phase && phase < hit.start + hit.duration)
              velocity = Math.max(velocity, hit.velocity)
          const gain = (velocity * volume * expression) / 127 ** 3
          for (const key of mixerBuses.find(b => b.id === bus)!.sources) out[key] *= gain
        }
        if (scheduled) continue
        const key = mixKey(bus, 'Pan')
        const shift = Math.round(((pan - 64) * 100) / (pan < 64 ? 64 : 63))
        out[key] = Math.max(-100, Math.min(100, out[key] + shift))
      }
    }
    // WF-33 is supplied via the external strip input. Never double its score
    // with the simulator's autonomous voice.
    this.liveFrame =
      s.routes === this.settings.routes && s.octopus === this.settings.octopus
        ? out
        : { ...out, routes: this.settings.routes, octopus: this.settings.octopus }
    const returns = out.avenue?.TapeA?.patch.power || out.avenue?.TapeB?.patch.power
    return {
      ...out,
      audioWf33: 0,
      gateFromFirstSample: true,
      limiterCountsMainCut: true,
      extraOversampling: true,
      alignTapeAndUndertow: true,
      warmthFollowsSteps: true,
      ...(returns ? { feedAvenue: true } : {}),
    }
  }
  update(seconds: number, dt: number, origin?: number) {
    this.at = seconds
    // The Mix tap belongs to a particular playback graph. During a seek
    // the replacement is attached after the first update of the new graph.
    if (this.chain.mode !== 'Mix' || this.audio.keyTap) this.chain.tick(this.settings, dt)
    this.audio.updateScene(
      false,
      this.frame(seconds, false, true),
      seconds,
      undefined,
      undefined,
      false,
      origin,
    )
  }
  describe() {
    return {
      sequence: this.sequence.describe(),
      trackLayout: this.tracks,
      audioTo: this.destinations.slice(),
      clipOutputs: [...this.clipOutputs] as [AudioDestination, AudioDestination],
      audioNames: this.audioNames,
      submix: { ...this.paths },
      stripFeeds: this.feeds,
      sendModes: this.modes,
      ...(this.lanes === plainReturns ? {} : { returns: this.lanes }),
      receiver: this.receiver.describe(),
      sampler: this.sampler.describe(),
      constellation: structuredClone(this.rack),
      ...(this.placements.saved && { devices: structuredClone(this.placements.saved) }),
      bypassedApps: this.resting,
      settings: structuredClone(this.settings),
      inputs: musicInputs.map(({ id, name }) => ({
        id,
        name,
        channel: this.channel(id),
        mode: id === 'Wf33' ? 'notes' : 'gate',
      })),
    }
  }
  close() {
    this.clips.events.removeEventListener('clips-change', this.refreshInputs)
    this.sequence.removeEventListener('change', this.changed)
    this.sampler.removeEventListener('change', this.changed)
    this.receiver.removeEventListener('change', this.changed)
    this.chain.removeEventListener('status', this.changed)
    this.chain.disconnect()
    this.sampler.stopAudition()
    this.clips.stop()
    this.audio.close()
  }
}
