import { InstrumentInputs, musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import {
  devices as constellationDevices,
  fresh,
  readRack,
  type Rack,
} from '@waterfallmusic/sdk/constellation/bank'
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
import { applyPatch } from '@waterfallsim/studio/scene/recipe'
import {
  modulate,
  respectSourcePower,
  retune,
  sequenceFrame,
  type ChainSignal,
  type MappingEdit,
} from '@waterfallsim/studio/scene/modulation'
import { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
import {
  checkedSubmix,
  checkedStripFeeds,
  checkedReturns,
  stripReaches,
  type StripFeeds,
  type StripTapStage,
  type Submix,
  checkedSends,
  legacySends,
  type SendModes,
  mixerBuses,
  resetStrip,
  mixKey,
  type Bus,
} from '@waterfallsim/studio/scene/mixer'
import { isReturn, type ChannelId } from '@waterfallsim/studio/scene/insert-design'
import { resetChannels } from '@waterfallsim/studio/scene/strip-reset'
import { anchorReset } from '@waterfallsim/studio/scene/octopus'
import { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { Wf33Receiver, decodePart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { StepSequence, channelName, channelNumbers, type TakenChannel } from '@waterfallmusic/sdk/sequence'
import {
  checkedSend,
  isStudioReturn,
  noneLent,
  readReturns,
  returnGraph,
  returnIds,
  returnOn,
  sendsFrom,
  spareStrips,
  studioReturns,
  withSends,
  type LentId,
  type LentReturns,
  type ReturnId,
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
  ) {
    super()
  }
  override hasTrack(n: number) {
    return this.onDesk?.(n) ?? true
  }
  protected override useTrack(n: number) {
    this.onTrackUse?.(n)
  }
  override clearChannel(n: number) {
    this.channel(n)
    this.patterns[n - 1] = { ...initialPattern(), sync: true }
    super.clearChannel(n)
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

// Keep the existing SDK constructor name available to older hosts and scripts.
export { Px24XXL as Px24M }

export const audioStripName = (id: Bus) =>
  'Audio ' + String(mixerBuses.findIndex(bus => bus.id === id) + 1).padStart(2, '0')
export type ClipDestination = Bus | 'off'
export const legacyClipOutputs = Object.freeze(['Field', 'Grains'] as const)
export type AudioDestination = ClipDestination | 'source'
export const audioDestinations: readonly AudioDestination[] = ['source', ...mixerBuses.map(b => b.id), 'off']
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

export interface MusicTracks {
  readonly midi: readonly number[]
  readonly audio: readonly Bus[]
}

const audioSlots = mixerBuses.map(b => b.id)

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

type Slot = number | Bus | ReturnId
interface RemovedTrack {
  slot: Slot
  label: string
  prepare: () => () => void
}
const alike = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Give a device back only what the removal took. Leave a later edit alone. */
function reconnected(now: Rack[string], after: Rack[string], was: NonNullable<Rack[string]>) {
  if (!now || !after || now.channel !== after.channel) return now
  const { channel: _, ...slot } = now
  const patch = { ...now.patch }
  for (const key of ['noteSource', 'manual']) {
    if (patch[key] !== after.patch[key]) continue
    if (was.patch[key] === undefined) delete patch[key]
    else patch[key] = was.patch[key]
  }
  return {
    ...slot,
    ...(was.channel !== undefined && { channel: was.channel }),
    on: now.on === after.on ? was.on : now.on,
    patch,
  }
}

type StripLinks = { paths: Submix; feeds: StripFeeds }
/** Connect a returning strip link by link, by the same rules as a MIDI track. */
function rejoined(now: StripLinks, was: StripLinks, bus: Bus, same: (slot: Slot) => boolean): StripLinks {
  let next: StripLinks = { paths: now.paths, feeds: now.feeds }
  function attempt(path: Submix, feed: StripFeeds) {
    try {
      const paths = checkedSubmix({ ...next.paths, ...path })
      next = { paths, feeds: checkedStripFeeds({ ...next.feeds, ...feed }, paths) }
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
  return next
}

/** The settings that give a strip its sound back. Three of them hold an entry
 * for every strip, and the Octopus belongs to the whole desk. */
function stripReturn(
  now: Settings,
  before: Settings,
  after: Settings,
  blank: Partial<Settings>,
  bus: ChannelId,
) {
  const keys = Object.keys(blank) as (keyof Settings)[]
  const patch: Partial<Settings> = Object.fromEntries(keys.map(key => [key, before[key]]))
  for (const key of ['effectChains', 'vintageEQ', 'vintageFX'] as const) {
    const old = { ...before[key] } as Record<string, unknown>
    const current = { ...now[key] } as Record<string, unknown>
    // Keep the order of the saved strips, so an undone removal saves the same file.
    const ids = [...new Set([...Object.keys(old), ...Object.keys(current)])]
    const bank = ids.filter(id => (id === bus ? old : current)[id] !== undefined)
    const kept = Object.fromEntries(bank.map(id => [id, (id === bus ? old : current)[id]]))
    Object.assign(patch, { [key]: bank.length ? kept : defaults[key] })
  }
  delete patch.octopus
  if (alike(now.octopus, after.octopus)) patch.octopus = before.octopus
  else anchorReset(now, patch)
  return patch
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
    if (to !== 'source' && to !== 'off') this.registerAudio(to)
    this.layout = readTrackLayout({ midi: [...this.layout.midi, n], audio: this.layout.audio })
    this.tracksChanged()
  }
  private registerAudio(bus: Bus) {
    if (this.layout.audio.includes(bus)) return
    this.refuseReturn(bus)
    this.claim(bus)
    this.layout = readTrackLayout({ midi: this.layout.midi, audio: [...this.layout.audio, bus] })
    this.tracksChanged()
  }
  /** Restore a checked song after its sequence, mixer and routes have been installed. */
  restoreTracks(tracks: MusicTracks) {
    this.removed = []
    this.undoIssue = undefined
    this.setTracks(tracks)
  }
  private setTracks(tracks: MusicTracks) {
    this.layout = readTrackLayout(tracks)
    if (!this.layout.midi.includes(this.sequence.selectedChannel))
      this.sequence.selectChannel(this.layout.midi[0] ?? 1)
    this.tracksChanged()
  }
  addMidiTrack() {
    const n = channelNumbers.find(id => !this.layout.midi.includes(id))
    if (n === undefined) throw RangeError('All MIDI channels are in use')
    const matching = audioSlots[n - 1]!
    this.destinations[n - 1] = this.layout.audio.includes(matching) ? matching : 'off'
    this.registerMidi(n)
    this.sequence.selectChannel(n)
    return n
  }
  addAudioTrack() {
    const bus = audioSlots.find(id => !this.layout.audio.includes(id) && !returnOn(this.lent, id))
    if (!bus) throw RangeError('All audio strips are in use')
    this.registerAudio(bus)
    return bus
  }
  // The most recent removal comes back first. Each returns a check that
  // changes nothing, and the check returns the edit.
  private removed: RemovedTrack[] = []
  private undoIssue: string | undefined
  // Counts the tracks that have used a slot, so a saved link never reaches
  // a newer track that happens to have the same number.
  private readonly owners = new Map<Slot, number>()
  private claim(slot: Slot) {
    this.owners.set(slot, (this.owners.get(slot) ?? 0) + 1)
    this.removed = this.removed.filter(track => track.slot !== slot)
    this.undoIssue = undefined
  }
  private remove(slot: Slot, label: string, edit: () => void, prepare: RemovedTrack['prepare']) {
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
    const label = this.sequence.channelLabel(n).replace(/^CH /, 'MIDI ')
    const to = this.audioTo(n)
    const receivers = musicInputs.filter(({ id }) => this.channel(id) === n)
    const devices = [...this.constellationReceivers(), ...this.constellationTriggers()]
      .filter(slot => slot.channel === n)
      .map(({ id }) => ({ id, was: this.rack[id]! }))
    let taken: ReturnType<Px24XXL['takeChannel']>
    let rack: Rack
    this.remove(
      n,
      label,
      () => {
        for (const { id } of receivers) this.receive(id, 0)
        this.sampler.setPresent(n, false)
        for (const slot of this.constellationReceivers())
          if (slot.channel === n) this.receiveConstellation(slot.id, 0)
        for (const slot of this.constellationTriggers()) if (slot.channel === n) this.routeTrigger(slot.id, 0)
        rack = this.rack
        taken = this.sequence.takeChannel(n)
        this.destinations[n - 1] = 'off'
        this.clearInputUndo()
        this.setTracks({ midi: this.layout.midi.filter(id => id !== n), audio: this.layout.audio })
        this.dispatchEvent(new CustomEvent('midi-track-removed', { detail: n }))
      },
      same => {
        const restore = this.sequence.prepareChannel(taken, same)
        // An external MIDI port stays disarmed. Only a person arms hardware.
        return () => {
          this.setTracks({ midi: [...this.layout.midi, n], audio: this.layout.audio })
          this.destinations[n - 1] =
            to === 'source' || to === 'off' || (same(to) && this.layout.audio.includes(to)) ? to : 'off'
          restore()
          for (const { id } of receivers) if (!this.channel(id)) this.receive(id, n)
          this.sampler.setPresent(n, true)
          const returned = { ...this.rack }
          for (const { id, was } of devices) returned[id] = reconnected(this.rack[id], rack[id], was)
          this.setConstellation(returned)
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
    const sends = sendsFrom(this.lent, bus)
    const senders = channelNumbers.filter(n => this.audioTo(n) === bus)
    const takes = ([0, 1] as const).filter(slot => this.clipTo(slot) === bus && !this.instruments.legacy)
    const before = this.settings
    const blank = { ...resetChannels(before, bus), [mixKey(bus, 'TapeB')]: -60 }
    let after: Settings
    this.remove(
      bus,
      this.audioLabel(bus),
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
        for (const id of Object.keys(sends) as LentId[]) this.lent = withSends(this.lent, bus, { [id]: -60 })
        this.replaceSubmix(paths, false, this.modes, feeds)
        this.renameAudio(index, '')
        this.tune(blank)
        after = this.settings
        this.setTracks({ midi: this.layout.midi, audio: this.layout.audio.filter(id => id !== bus) })
      },
      same => () => {
        this.setTracks({ midi: this.layout.midi, audio: [...this.layout.audio, bus] })
        const { paths, feeds } = rejoined({ paths: this.paths, feeds: this.feeds }, was, bus, same)
        this.paths = paths
        this.feeds = feeds
        // The last strip routing edit can still be undone, now with this strip in place.
        if (this.lastPaths)
          this.lastPaths = { ...this.lastPaths, ...rejoined(this.lastPaths, was, bus, same) }
        for (const n of senders)
          if (same(n) && this.destinations[n - 1] === 'off') this.destinations[n - 1] = bus
        for (const slot of takes) if (this.clipOutputs[slot] === 'off') this.clipOutputs[slot] = bus
        // A return added since then is not the one this strip sent to.
        const open = (Object.keys(sends) as LentId[]).filter(id => same(id))
        this.lent = withSends(this.lent, bus, Object.fromEntries(open.map(id => [id, sends[id]!])))
        const closed = (['A', 'B'] as const).filter(id => !same(id))
        this.repatch()
        this.renameAudio(index, name)
        this.tune({
          ...stripReturn(this.settings, before, after, blank, bus),
          ...Object.fromEntries(closed.map(id => [mixKey(bus, studioReturns[id]), -60])),
        })
        this.announceRoutes('clip-route', 'audio-route', 'gate-change')
      },
    )
  }
  // Music owns this rack separately from the receiver's Studio settings.
  // Share a stable snapshot with device panels and the playback scheduler.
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
    this.rack = Object.freeze(next)
    this.changed()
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

  // C and D hold their send levels here, because Studio has settings for two returns only.
  private lent: LentReturns = noneLent
  private closed: readonly ReturnId[] = []
  get returns(): readonly ReturnId[] {
    return returnIds.filter(id => (isStudioReturn(id) ? !this.closed.includes(id) : this.lent[id]))
  }
  /** Returns C and D with the strip that each one borrows. */
  get lentReturns() {
    return this.lent
  }
  private refuseReturn(bus: Bus) {
    const id = returnOn(this.lent, bus)
    if (id) throw RangeError(audioStripName(bus) + ' plays Return ' + id)
  }
  private hasReturn(id: ReturnId) {
    if (!this.returns.includes(id)) throw RangeError('No such return')
  }
  /** The settings, effects, meter and tap of a return go by this channel. */
  returnChannel(id: ReturnId): ChannelId {
    this.hasReturn(id)
    return isStudioReturn(id) ? studioReturns[id] : this.lent[id]!.strip
  }
  returnLabel(id: ReturnId) {
    const channel = this.returnChannel(id)
    return isStudioReturn(id) ? 'Return ' + id : this.audioLabel(channel as Bus)
  }
  private returnsChanged() {
    this.repatch()
    this.tracksChanged()
    this.routingChanged()
  }
  private clean(channel: ChannelId): Partial<Settings> {
    const closed = isReturn(channel) ? {} : { [mixKey(channel, 'TapeB')]: -60 }
    return { ...resetChannels(this.settings, channel), ...closed }
  }
  private holds(patch: Partial<Settings>) {
    return (Object.keys(patch) as (keyof Settings)[]).every(key => alike(this.settings[key], patch[key]))
  }
  /** Leave the song's LFO clock alone when there is nothing to change. */
  private settle(patch: Partial<Settings>) {
    if (!this.holds(patch)) this.tune(patch)
  }
  addReturn(): ReturnId {
    const id = returnIds.find(id => !this.returns.includes(id))
    if (!id) throw RangeError('All returns are in use')
    if (isStudioReturn(id)) {
      this.claim(id)
      this.closed = this.closed.filter(other => other !== id)
      this.returnsChanged()
      return id
    }
    const sources = this.audioInputSources()
    const free = spareStrips.filter(
      strip => !this.layout.audio.includes(strip) && !returnOn(this.lent, strip) && !sources.has(strip),
    )
    // A removed track can still come back to its strip. Take that one last.
    const strip = free.find(strip => !this.removed.some(track => track.slot === strip)) ?? free[0]
    if (!strip) throw RangeError('Remove an audio track above 16 to make room for a return')
    this.claim(id)
    this.claim(strip)
    this.batch(() => {
      this.settle(this.clean(strip))
      this.renameAudio(audioSlots.indexOf(strip) + 1, '')
      this.lent = readReturns({ ...this.lent, [id]: { strip, mode: 'post', sends: {} } })
      this.returnsChanged()
    })
    return id
  }
  removeReturn(id: ReturnId) {
    this.hasReturn(id)
    if (isStudioReturn(id)) this.removeStudioReturn(id)
    else this.removeLentReturn(id)
  }
  private removeStudioReturn(id: StudioReturnId) {
    const channel = studioReturns[id]
    const mode = this.modes[channel]
    const before = this.settings
    const sends = audioSlots.map(bus => ({ bus, key: mixKey(bus, channel) }))
    const blank = {
      ...this.clean(channel),
      ...Object.fromEntries(sends.map(({ key }) => [key, -60])),
    }
    let after: Settings
    this.remove(
      id,
      this.returnLabel(id),
      () => {
        this.closed = [...this.closed, id]
        this.replaceSubmix(this.paths, false, { ...this.modes, [channel]: 'legacy' })
        this.settle(blank)
        after = this.settings
        this.tracksChanged()
      },
      same => () => {
        this.closed = this.closed.filter(other => other !== id)
        if (this.modes[channel] === 'legacy') this.modes = checkedSends({ ...this.modes, [channel]: mode })
        if (this.lastPaths?.modes[channel] === 'legacy')
          this.lastPaths.modes = checkedSends({ ...this.lastPaths.modes, [channel]: mode })
        const patch = stripReturn(this.settings, before, after, blank, channel)
        for (const { bus, key } of sends)
          if (!same(bus) || this.settings[key] !== after[key]) delete patch[key]
        this.settle(patch)
        this.returnsChanged()
      },
    )
  }
  private removeLentReturn(id: LentId) {
    const was = this.lent[id]!
    const { strip } = was
    const index = audioSlots.indexOf(strip) + 1
    const name = this.audioName(index)
    const before = this.settings
    const blank = this.clean(strip)
    let after: Settings
    this.remove(
      id,
      this.returnLabel(id),
      () => {
        const { [id]: _, ...rest } = this.lent
        this.renameAudio(index, '')
        this.lent = readReturns(rest)
        this.settle(blank)
        after = this.settings
        this.returnsChanged()
      },
      same => {
        if (this.layout.audio.includes(strip)) throw RangeError(audioStripName(strip) + ' is in use.')
        this.refuseReturn(strip)
        return () => {
          const senders = Object.entries(was.sends).filter(
            ([bus]) => same(bus as Bus) && this.layout.audio.includes(bus as Bus),
          )
          this.lent = readReturns({ ...this.lent, [id]: { ...was, sends: Object.fromEntries(senders) } })
          this.renameAudio(index, name)
          this.settle(stripReturn(this.settings, before, after, blank, strip))
          this.returnsChanged()
        }
      },
    )
  }
  sendLevel(from: Bus, to: ReturnId) {
    this.hasReturn(to)
    return isStudioReturn(to)
      ? this.settings[mixKey(from, studioReturns[to])]
      : (this.lent[to]!.sends[from] ?? -60)
  }
  setSend(from: Bus, to: ReturnId, db: number) {
    this.hasReturn(to)
    if (!this.layout.audio.includes(from)) throw RangeError('No such audio track')
    const level = checkedSend(db)
    if (this.sendLevel(from, to) === level) return
    if (isStudioReturn(to)) return this.tune({ [mixKey(from, studioReturns[to])]: level })
    this.lent = withSends(this.lent, from, { [to]: level })
    this.repatch()
    this.routingChanged()
  }
  returnMode(id: ReturnId) {
    this.hasReturn(id)
    return isStudioReturn(id) ? this.modes[studioReturns[id]] : this.lent[id]!.mode
  }
  setReturnMode(id: ReturnId, mode: SendModes[keyof SendModes]) {
    this.hasReturn(id)
    if (isStudioReturn(id)) return this.setSendMode(studioReturns[id], mode)
    if (this.lent[id]!.mode === mode) return
    this.lent = readReturns({ ...this.lent, [id]: { ...this.lent[id], mode } })
    this.repatch()
    this.routingChanged()
  }
  /** Install the returns of a checked song. A and B are always there at first. */
  restoreReturns(lent: LentReturns = noneLent) {
    this.lent = readReturns(lent)
    this.closed = []
    this.returnsChanged()
  }
  /** The part of C and D that a song needs. An untouched return holds nothing. */
  get usedReturns(): LentReturns {
    const used = (Object.keys(this.lent) as LentId[]).filter(id => {
      const { strip, mode, sends } = this.lent[id]!
      return (
        Object.keys(sends).length > 0 ||
        mode !== 'post' ||
        this.audioName(audioSlots.indexOf(strip) + 1) !== '' ||
        !this.holds(this.clean(strip))
      )
    })
    return readReturns(Object.fromEntries(used.map(id => [id, this.lent[id]])))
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
    if (name && !returnOn(this.lent, audioSlots[n - 1]!)) this.registerAudio(audioSlots[n - 1]!)
    this.names = this.names.with(n - 1, name)
    this.dispatchEvent(new Event('audio-name'))
  }
  audioLabel(bus: Bus) {
    const name = this.audioName(mixerBuses.findIndex(b => b.id === bus) + 1)
    const lent = returnOn(this.lent, bus)
    return (lent ? 'Return ' + lent : audioStripName(bus)) + (name ? ' · ' + name : '')
  }

  private paths: Submix = Object.freeze({})
  private modes = legacySends
  private feeds: StripFeeds = Object.freeze({})
  private lastPaths: { paths: Submix; modes: SendModes; feeds: StripFeeds } | undefined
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
  // Older projects with a tap but no monitor field always listened. New
  // audio inputs start Off. Direct Audio To routes never depend on arm.
  activeStripFeeds(feeds = this.feeds): StripFeeds {
    return Object.fromEntries(
      Object.entries(feeds).filter(([id, feed]) => {
        if (feed.monitor === 'off') return false
        if (feed.monitor !== 'auto') return true
        return (
          feed.armed &&
          !this.clipOutputs.some((bus, slot) => bus === id && this.clips.clipBuffer(slot as 0 | 1))
        )
      }),
    )
  }
  private refreshInputs = () => {
    if (Object.values(this.feeds).some(feed => feed.monitor === 'auto')) this.repatch()
  }
  private repatch(paths = this.paths, modes = this.modes, feeds = this.feeds) {
    this.audio.submix(paths, modes, this.activeStripFeeds(feeds), returnGraph(this.lent))
  }
  get sendModes() {
    return this.modes
  }
  setSendMode(which: keyof SendModes, mode: SendModes[keyof SendModes]) {
    if (this.modes[which] === mode) return
    this.replaceSubmix(this.paths, true, { ...this.modes, [which]: mode })
  }
  get submix() {
    return this.paths
  }
  get canUndoSubmix() {
    return !!this.lastPaths
  }
  replaceSubmix(value: Submix, remember = false, sends = this.modes, feeds = this.feeds) {
    const next = checkedSubmix(value)
    const modes = checkedSends(sends)
    const inputs = checkedStripFeeds(feeds, next)
    checkedReturns(returnGraph(this.lent), next, inputs)
    for (const bus of audioSlots) {
      const path = next[bus]
      const input = inputs[bus]
      if (path || input) this.registerAudio(bus)
      if (path && path !== 'sends') this.registerAudio(path)
      if (input) this.registerAudio(input.bus)
    }
    this.repatch(next, modes, inputs)
    this.lastPaths = remember ? { paths: this.paths, modes: this.modes, feeds: this.feeds } : undefined
    this.feeds = inputs
    this.modes = modes
    this.paths = next
    this.dispatchEvent(new Event('clip-route'))
    this.routingChanged()
  }
  undoSubmix() {
    if (this.lastPaths)
      this.replaceSubmix(this.lastPaths.paths, false, this.lastPaths.modes, this.lastPaths.feeds)
  }
  // Existing paths are acyclic. Reject a destination that already feeds
  // this source, directly or through another group.
  canRouteStrip(from: Bus, to: Bus) {
    return this.feeds[to]?.bus !== from && !stripReaches(this.paths, this.feeds, to, from)
  }
  routeStrip(from: Bus, to: Bus | 'main' | 'sends') {
    if (!mixerBuses.some(bus => bus.id === from)) throw RangeError('Unknown audio strip')
    if ((this.paths[from] ?? 'main') === to) return
    const next = { ...this.paths }
    if (to === 'main') delete next[from]
    else next[from] = to
    this.replaceSubmix(next, true)
  }
  private previousInput:
    | { channel: number; to: AudioDestination }
    | { clip: 0 | 1; to: ClipDestination }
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
    if ('channel' in previous) this.routeAudio(previous.channel, previous.to, false)
    else this.routeClip(previous.clip, previous.to, false)
  }
  private destinations: AudioDestination[] = channelNumbers.map(n => mixerBuses[n - 1]!.id)
  audioTo(n: number) {
    this.sequence.channel(n)
    return this.destinations[n - 1]!
  }
  routeAudio(n: number, id: AudioDestination, remember = true) {
    const to = this.audioTo(n)
    checkDestination(id)
    if (id !== 'source' && id !== 'off') this.refuseReturn(id)
    if (remember && id !== 'source' && id !== 'off') this.registerAudio(id)
    if (to === id) return
    this.previousInput = remember ? { channel: n, to } : undefined
    this.destinations[n - 1] = id
    this.dispatchEvent(new Event('audio-route'))
    this.dispatchEvent(new Event('gate-change'))
    this.routingChanged()
  }
  destination(n: number, source: Bus): Bus | undefined {
    const id = this.audioTo(n)
    // A borrowed strip no longer plays the instrument it is named after.
    if (id === 'source') return returnOn(this.lent, source) ? undefined : source
    return id === 'off' ? undefined : id
  }
  // Audio strip IDs remain stable settings keys. Nothing is plugged into a
  // numbered strip until an instrument, recording or upstream strip feeds it.
  private clipOutputs: [ClipDestination, ClipDestination] = [mixerBuses[0].id, mixerBuses[1].id]
  clipTo(index: 0 | 1) {
    return this.clipOutputs[index]
  }
  routeClip(index: 0 | 1, bus: ClipDestination, remember = true) {
    if ((index !== 0 && index !== 1) || (bus !== 'off' && !mixerBuses.some(b => b.id === bus)))
      throw RangeError('Unknown recording or audio strip')
    if (this.instruments.legacy && bus !== legacyClipOutputs[index])
      throw RangeError('Legacy clip outputs must match the original patch.')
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
    const inputs = new Map<Bus, { title: string; label: string; channel: number | undefined }[]>()
    const feed = (bus: ClipDestination | undefined, title: string, label = title, channel?: number) => {
      if (!bus || bus === 'off') return
      const sources = inputs.get(bus) ?? []
      sources.push({ title, label, channel })
      inputs.set(bus, sources)
    }
    for (const { id } of mixerBuses) {
      const input = this.feeds[id]
      if (input) {
        const stage = input.stage === 'pre' ? 'Pre FX' : input.stage === 'post' ? 'Post FX' : 'Post Mixer'
        feed(id, this.audioLabel(input.bus) + ' · ' + stage, audioStripName(input.bus))
      }
      const to = this.paths[id]
      if (to && to !== 'sends') feed(to, this.audioLabel(id), audioStripName(id))
    }
    const add = (ch: number, bus: Bus, name: string) => {
      if (ch)
        feed(
          this.destination(ch, bus),
          this.sequence.channelLabel(ch).replace(/^CH /, 'MIDI ') + ' · ' + name,
          name,
          ch,
        )
    }
    add(this.receiver.channel, 'Wf33', 'WF-33')
    add(this.sampler.routing.channel, 'Grains', 'Sampler')
    for (const { id, name } of musicInputs) {
      const ch = this.inputs.get(id)
      if (ch) add(ch, id, name)
    }
    for (const ch of channelNumbers) {
      const chain = this.sequence.chain(ch)
      for (const id of chain.order) {
        const device = deviceBank.get(id)
        if (device?.render && device.kind !== 'effect' && !chain.bypassed.includes(id))
          add(ch, 'Synth', device.title)
      }
    }
    for (const [id, slot] of Object.entries(this.rack)) {
      if (!slot?.on) continue
      const device = constellationDevices[id]!
      if (device.kind === 'effect') feed('Grains', device.title)
      else if (device.kind === 'instrument') {
        if (device.midi && slot.channel) add(slot.channel, 'Synth', device.title)
        else feed('Synth', device.title)
      }
    }
    for (const slot of [0, 1] as const) {
      if (!this.clips.clipBuffer(slot)) continue
      const source = legacyClipOutputs[slot]
      const gate = this.instruments.legacy && this.channel(source)
      feed(gate ? this.destination(gate, source) : this.clipTo(slot), 'Clip ' + (slot + 1))
    }
    if (this.instruments.legacy) {
      for (const { id, name, sources } of mixerBuses)
        if (id !== 'Wf33' && !this.channel(id) && sources.some(key => this.settings[key] > 0))
          feed(id, name + ' (legacy)')
    }
    return inputs
  }
  routedStrips(): Bus[] {
    return [...new Set([...this.audioInputs().keys(), ...(Object.keys(this.paths) as Bus[])])]
  }
  readonly instruments = new InstrumentInputs()
  readonly sequence = new Px24XXL(
    () => this.settings.audioSwing,
    n => this.registerMidi(n),
    n => this.layout.midi.includes(n),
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
  readonly scene = {}
  private inputs = new Map<InputId, number>()
  private at = 0
  private cached: Settings | undefined
  private offsets: Partial<Record<Parameter, number>> = {}
  private liveFrame: Settings | undefined
  get live() {
    return this.audio.enabled && this.liveFrame ? this.liveFrame : this.settings
  }
  hold(offsets: Partial<Record<Parameter, number>>) {
    if (!Object.keys(offsets).length && !Object.keys(this.offsets).length) return
    musicPatch(offsets)
    this.offsets = { ...offsets }
    this.changed()
  }
  constructor(readonly clips = createClipDeck({ allowFileImport: false })) {
    super()
    // Music plays its own sounds only, whichever deck the host passes in.
    this.clips.refuseFiles()
    this.audio.patchSources = this.instruments.patch
    const clean = { ...this.receiver.settings, audioSwing: 0, audioResponse: 0 }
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
    return { ...this.settings, ...this.offsets }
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
  private changed = () => {
    this.cached = undefined
    this.pendingChange = this.depth > 0
    if (this.pendingChange) return
    const assigned = new Set([this.receiver.channel, this.sampler.routing.channel, ...this.inputs.values()])
    for (const n of channelNumbers) {
      const chain = this.sequence.chain(n)
      if (
        chain.order.some(id => {
          const d = deviceBank.get(id)
          return d?.render && d.kind !== 'effect' && !chain.bypassed.includes(id)
        })
      )
        assigned.add(n)
    }
    for (const { channel } of this.constellationReceivers()) if (channel) assigned.add(channel)
    for (const n of assigned) if (n) this.registerMidi(n)
    const version = this.sequence.performanceVersion
    this.sequence.setInstrumentChannels(assigned)
    // Parking or restoring a send synchronously publishes the sequence edit
    // through this same handler. A second project notification would repeat it.
    if (version === this.sequence.performanceVersion) this.dispatchEvent(new Event('change'))
  }
  /** When the host has staged its own MIDI program edits it can commit the
   * underlying patch without writing back to the active channel. */
  tune(patch: Partial<Settings>, { updateProgram = true } = {}) {
    patch = musicPatch(patch)
    const tempo = patch.audioTempo
    const s = this.settings
    const next = retune(s, applyPatch(s, patch), this.at, this.chain)
    this.batch(() => {
      // The selected MIDI program is a live overlay. Turning a different dial
      // must not overwrite the sound to restore when the overlay is removed.
      if (patch.audioWf33Sound === undefined) next.audioWf33Sound = this.receiver.authoredSound
      this.receiver.setScene(next)
      if (tempo !== undefined && tempo !== this.sequence.tempo) this.sequence.clock(tempo)
      else if (next.audioSwing !== s.audioSwing) this.sequence.timingChanged()
      if (updateProgram && this.receiver.channel && patch.audioWf33Sound !== undefined)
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
    for (const { strip } of Object.values(this.lent))
      for (const key of mixerBuses.find(b => b.id === strip)!.sources) out[key] = 0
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
    this.liveFrame = out
    return { ...out, audioWf33: 0 }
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
      clipOutputs: [...this.clipOutputs] as [ClipDestination, ClipDestination],
      legacySources: this.instruments.legacy,
      audioNames: this.audioNames,
      submix: { ...this.paths },
      stripFeeds: this.feeds,
      sendModes: this.modes,
      ...(this.lent === noneLent ? {} : { returns: this.lent }),
      receiver: this.receiver.describe(),
      sampler: this.sampler.describe(),
      constellation: structuredClone(this.rack),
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
