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
import { deviceKeys } from '@waterfallsim/studio/scene/insert-design'
import { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { Wf33Receiver, decodePart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { channelHeading, stripHeading } from '@waterfallmusic/sdk/channel-title'
import { StepSequence, channelName, channelNumbers } from '@waterfallmusic/sdk/sequence'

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
  ) {
    super()
  }
  protected override useTrack(n: number) {
    this.onTrackUse?.(n)
  }
  override clearChannel(n: number) {
    this.channel(n)
    const pattern = this.patterns[n - 1]!
    this.patterns[n - 1] = { ...initialPattern(), sync: true }
    const restore = super.clearChannel(n)
    return () => {
      this.patterns[n - 1] = pattern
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
  override replaceFrom(source: StepSequence) {
    if (!(source instanceof Px24XXL)) throw TypeError('Expected a PX-24XXL score')
    this.patterns = structuredClone(source.patterns)
    super.replaceFrom(source)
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
/** New tracks stop here. Older songs can hold a strip for every address and keep them all. */
export const audioTrackLimit = 16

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

export class MusicProject extends EventTarget {
  private layout = readTrackLayout({ midi: [], audio: [] })
  /** Stable addresses. A hole after deletion never changes another channel's routes. */
  get tracks(): MusicTracks {
    return this.layout
  }
  private registerMidi(n: number) {
    if (this.layout.midi.includes(n)) return
    this.forgetRemoved(n)
    const to = this.audioTo(n)
    const audio =
      to === 'source' || to === 'off' || this.layout.audio.includes(to)
        ? this.layout.audio
        : [...this.layout.audio, to]
    this.layout = readTrackLayout({ midi: [...this.layout.midi, n], audio })
    this.tracksChanged()
  }
  private registerAudio(bus: Bus) {
    if (this.layout.audio.includes(bus)) return
    this.forgetRemoved(bus)
    this.layout = readTrackLayout({ midi: this.layout.midi, audio: [...this.layout.audio, bus] })
    this.tracksChanged()
  }
  /** Restore a checked song after its sequence, mixer and routes have been installed. */
  restoreTracks(tracks: MusicTracks) {
    this.removed = []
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
    const { audio } = this.layout
    const bus = audioSlots.find(id => !audio.includes(id))
    if (!bus || audio.length >= audioTrackLimit)
      throw RangeError(`${audio.length}/${audioTrackLimit} audio tracks are in use`)
    this.registerAudio(bus)
    return bus
  }
  // The most recent removal comes back first. A number used again belongs to
  // its new track, so the old one can no longer return.
  private removed: { slot: number | Bus; label: string; restore: () => void }[] = []
  private forgetRemoved(slot: number | Bus) {
    this.removed = this.removed.filter(track => track.slot !== slot)
  }
  /** The name of the track that undoRemoveTrack brings back. */
  get removedTrack() {
    return this.removed.at(-1)?.label
  }
  undoRemoveTrack() {
    const track = this.removed.at(-1)
    if (track) this.batch(track.restore)
  }
  removeMidiTrack(n: number) {
    if (!this.layout.midi.includes(n)) throw RangeError('No such MIDI track')
    const label = channelHeading(this, n).replace(/^CH /, 'MIDI ')
    const to = this.audioTo(n)
    const receivers = musicInputs.filter(({ id }) => this.channel(id) === n)
    const sampler = this.sampler.routing.channel === n
    const slots = [...this.constellationReceivers(), ...this.constellationTriggers()]
      .filter(slot => slot.channel === n)
      .map(({ id }) => [id, this.rack[id]!] as const)
    let restorePart = () => {}
    this.batch(() => {
      for (const { id } of musicInputs) if (this.channel(id) === n) this.receive(id, 0)
      if (this.sampler.routing.channel === n) this.sampler.route({ channel: 0 })
      for (const slot of this.constellationReceivers())
        if (slot.channel === n) this.receiveConstellation(slot.id, 0)
      for (const slot of this.constellationTriggers()) if (slot.channel === n) this.routeTrigger(slot.id, 0)
      restorePart = this.sequence.clearChannel(n)
      this.destinations[n - 1] = 'off'
      this.clearInputUndo()
      this.setTracks({ midi: this.layout.midi.filter(id => id !== n), audio: this.layout.audio })
      this.dispatchEvent(new CustomEvent('midi-track-removed', { detail: n }))
    })
    this.removed.push({
      slot: n,
      label,
      // An external MIDI port stays disarmed. Only a person arms hardware.
      restore: () => {
        this.destinations[n - 1] =
          to === 'source' || to === 'off' || this.layout.audio.includes(to) ? to : 'off'
        this.registerMidi(n)
        restorePart()
        for (const { id } of receivers) if (!this.channel(id)) this.receive(id, n)
        if (sampler && !this.sampler.routing.channel) this.sampler.route({ channel: n })
        for (const [id, slot] of slots) {
          const now = this.rack[id]
          if (!now || now.channel) continue
          const { noteSource, manual } = slot.patch
          this.setConstellation({
            ...this.rack,
            [id]: {
              ...now,
              channel: n,
              on: slot.on,
              patch: {
                ...now.patch,
                ...(noteSource === undefined ? {} : { noteSource }),
                ...(manual === undefined ? {} : { manual }),
              },
            },
          })
        }
        this.sequence.selectChannel(n)
        this.dispatchEvent(new Event('audio-route'))
        this.routingChanged()
      },
    })
  }
  removeAudioTrack(bus: Bus) {
    if (!this.layout.audio.includes(bus)) throw RangeError('No such audio track')
    const index = audioSlots.indexOf(bus) + 1
    const label = stripHeading(this, bus)
    const name = this.audioName(index)
    const before = { paths: this.paths, feeds: this.feeds }
    const senders = channelNumbers.filter(n => this.audioTo(n) === bus)
    const takes = ([0, 1] as const).filter(slot => this.clipTo(slot) === bus && !this.instruments.legacy)
    const inserts = Object.fromEntries(Object.values(deviceKeys(bus)).map(key => [key, defaults[key]]))
    const blank = { ...inserts, ...resetStrip(bus), [mixKey(bus, 'TapeB')]: -60 }
    const settings = this.settings
    const mix = Object.fromEntries((Object.keys(blank) as Parameter[]).map(key => [key, settings[key]]))
    this.batch(() => {
      const paths = { ...this.paths }
      const feeds = { ...this.feeds }
      for (const id of audioSlots) {
        if (id === bus || paths[id] === bus) delete paths[id]
        if (id === bus || feeds[id]?.bus === bus) delete feeds[id]
      }
      for (const n of channelNumbers) if (this.audioTo(n) === bus) this.routeAudio(n, 'off', false)
      for (const slot of [0, 1] as const)
        if (this.clipTo(slot) === bus && !this.instruments.legacy) this.routeClip(slot, 'off', false)
      this.clearInputUndo()
      this.replaceSubmix(paths, false, this.modes, feeds)
      this.renameAudio(index, '')
      this.tune(blank)
      this.setTracks({ midi: this.layout.midi, audio: this.layout.audio.filter(id => id !== bus) })
    })
    this.removed.push({
      slot: bus,
      label,
      restore: () => {
        this.registerAudio(bus)
        this.renameAudio(index, name)
        this.tune(mix)
        const present = (id: unknown) => this.layout.audio.some(track => track === id)
        const paths = { ...this.paths }
        const feeds = { ...this.feeds }
        for (const id of this.layout.audio) {
          const to = before.paths[id]
          const feed = before.feeds[id]
          if (to && !paths[id] && (id === bus ? to === 'sends' || present(to) : to === bus)) paths[id] = to
          if (feed && !feeds[id] && (id === bus ? present(feed.bus) : feed.bus === bus)) feeds[id] = feed
        }
        try {
          this.replaceSubmix(paths, false, this.modes, feeds)
        } catch {
          // Strips joined since the removal would now feed back. Keep those connections.
        }
        for (const n of senders) if (this.audioTo(n) === 'off') this.routeAudio(n, bus, false)
        for (const slot of takes) if (this.clipTo(slot) === 'off') this.routeClip(slot, bus, false)
      },
    })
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
    if (name) this.registerAudio(audioSlots[n - 1]!)
    this.names = this.names.with(n - 1, name)
    this.dispatchEvent(new Event('audio-name'))
  }
  audioLabel(bus: Bus) {
    const name = this.audioName(mixerBuses.findIndex(b => b.id === bus) + 1)
    return audioStripName(bus) + (name ? ' · ' + name : '')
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
    if (Object.values(this.feeds).some(feed => feed.monitor === 'auto'))
      this.audio.submix(this.paths, this.modes, this.activeStripFeeds())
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
    for (const bus of audioSlots) {
      const path = next[bus]
      const input = inputs[bus]
      if (path || input) this.registerAudio(bus)
      if (path && path !== 'sends') this.registerAudio(path)
      if (input) this.registerAudio(input.bus)
    }
    this.audio.submix(next, modes, this.activeStripFeeds(inputs))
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
    return id === 'source' ? source : id === 'off' ? undefined : id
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
      bus: ClipDestination | undefined,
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
