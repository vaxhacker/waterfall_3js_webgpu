import { holeName } from '@waterfallsim/studio/scene/blkhole'
import { holdsSound, retireHeldSounds, returnHeldSounds } from '@waterfallsim/studio/scene/held-sound'
import { captureName, freezeName } from '@waterfallsim/studio/scene/ir-lab'
import { InstrumentInputs, musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import { closeLiveMonitor } from '@waterfallmusic/sdk/live-monitor'
import {
  devices as constellationDevices,
  fresh,
  inputChannel,
  outputChannel,
  readRack,
  type Rack,
} from '@waterfallmusic/sdk/constellation/bank'
import { retireReels } from '@waterfallmusic/sdk/constellation/threeweirs'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import {
  emptyCopies,
  musicProcessing,
  readCopies,
  type Copies,
  type EffectCopy,
} from '@waterfallmusic/sdk/effect-copies'
import { StripProcessors } from '@waterfallmusic/sdk/constellation/inserts'
import { performancePatch, studioModulators, type StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { DeviceOwners } from '@waterfallmusic/sdk/owners'
import { constellationOn, detachConstellation, detachStudio, detachPlaced } from '@waterfallmusic/sdk/detach'
import { chainDevice } from '@waterfallmusic/sdk/devices/bank'
import { musicOutput, openPreview } from '@waterfallmusic/sdk/output'
import { openOutput } from '@waterfallsim/studio/scene/audio-output'
import { createClipDeck } from '@waterfallmusic/sdk/clip-transport'
import {
  initialPattern,
  readPattern,
  position,
  stepSwing,
  type Pattern,
} from '@waterfallsim/studio/scene/px24'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { copyValues, draftFrame } from '@waterfallsim/studio/scene/frames'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { patchView } from '@waterfallsim/studio/scene/recipe'
import { feedsBack } from '@waterfallsim/studio/scene/route-plan'
import {
  carryFeedback,
  modulate,
  modulationFrame,
  respectSourcePower,
  retuneEdit,
  sequenceFrame,
  snapshotLfo,
  type ChainSignal,
  type MappingEdit,
} from '@waterfallsim/studio/scene/modulation'
import { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
import {
  checkedSubmix,
  checkedStripFeeds,
  checkedReturns,
  type ReturnOutput,
  type StripFeeds,
  type StripTapStage,
  type Submix,
  busAudible,
  mixerBuses,
  mixKey,
  type Bus,
} from '@waterfallsim/studio/scene/mixer'
import {
  channelIds,
  insertOwners,
  isReturn,
  type ChannelId,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { channelDefaults, resetChannels, unlinkStrip } from '@waterfallsim/studio/scene/strip-reset'
import { withoutAvenue } from '@waterfallmusic/sdk/avenue'
import { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { Wf33Receiver, decodePart, songStart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import type { MidiChain } from '@waterfallmusic/sdk/midi-effects'
import { StepSequence, channelName, channelNumbers } from '@waterfallmusic/sdk/sequence'
import { defaultPx19, px19Frame, px19VoiceTarget, readPx19, type Px19Program } from '@waterfallmusic/sdk/px19'
import {
  applyMaq,
  assignMaq,
  defaultMaq,
  type Maq16,
  maqMidi,
  maqRack,
  maqTarget,
  readMaq,
} from '@waterfallmusic/sdk/maq16'
import {
  canReach,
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
  sendLevel,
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

export { musicProcessing } from '@waterfallmusic/sdk/effect-copies'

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
  if (patch.vintageEQ) throw RangeError('EQ+ goes into the chain of its strip.')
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
    private readonly px19Available?: (key: Parameter) => boolean,
  ) {
    super()
  }
  override hasTrack(n: number) {
    return this.onDesk?.(n) ?? true
  }
  protected override useTrack(n: number) {
    this.onTrackUse?.(n)
  }
  protected override automated(n: number) {
    return this.pattern(n).on
  }
  protected override emptyChannel(n: number) {
    this.patterns[n - 1] = { ...initialPattern(), sync: true }
    super.emptyChannel(n)
  }
  private modulation = defaultMaq()
  get maq16() {
    return structuredClone(this.modulation)
  }
  /** Release live assignments in the same edit as the removed device.
   * Saved memories remain available for an explicit recall. */
  private releaseMaq(matches: (target: string) => boolean) {
    const { rows } = this.modulation
    if (!rows.some(row => row.target && matches(row.target))) return false
    this.modulation = {
      ...this.modulation,
      rows: rows.map(row => (row.target && matches(row.target) ? assignMaq(row, '') : row)),
    }
    return true
  }
  setMaq16(pattern: Maq16) {
    const next = readMaq(pattern)
    if (JSON.stringify(next) === JSON.stringify(this.modulation)) return
    this.modulation = next
    this.changed()
  }
  rackModulation(rack: Rack, tick: number) {
    if (!this.modulation.enabled) return {}
    return maqRack(rack, this.modulation, this.maqTick(this.exportTime(0, this.stepTime(tick))))
  }
  protected override midiModulation(n: number) {
    if (
      !this.modulation.enabled ||
      !this.modulation.rows.some(r => !r.muted && r.target.startsWith('midi/' + n + '/'))
    )
      return
    return (id: string, seconds: number) => maqMidi(this.modulation, n, id, this.maqTick(seconds))
  }
  protected override releaseMidiMapping(n: number, id?: string) {
    const prefix = 'midi/' + n + '/' + (id ? id + '/' : '')
    this.releaseMaq(target => target.startsWith(prefix))
  }
  releaseMaqDials(patch: Partial<Settings>) {
    if (this.releaseMaq(target => Object.hasOwn(patch, target))) this.changed()
  }
  releaseMaqRack(previous: Rack, next: Rack, detached?: string) {
    const removed = (key: string) => {
      if (!key.startsWith('rack/')) return false
      const id = key.split('/')[1]!
      return id === detached || (!!previous[id] && !next[id])
    }
    if (this.releaseMaq(removed)) this.changed()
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
  private px19Program = defaultPx19()

  /** Parameter edits stay independent of the MIDI score's timing and render revision. */
  px19(): Px19Program {
    return structuredClone(this.px19Program)
  }
  setPx19(program: Px19Program) {
    const next = readPx19(program)
    if (alike(next, this.px19Program)) return
    this.px19Program = next
    this.dispatchEvent(new Event('px19-change'))
  }
  get hasPx19() {
    return this.px19Program.on && this.px19Program.mappings.some(mapping => !mapping.muted)
  }
  get hasPx19Voice() {
    return (
      this.px19Program.on &&
      this.px19Program.mappings.some(({ key, muted }) => !muted && px19VoiceTarget(key))
    )
  }
  /** The voice and the mixer read the same clock, each with its own destinations. */
  automatePx19(out: Settings, seconds: number, base: Settings, mode: 'voice' | 'mixer' = 'voice') {
    const available = mode === 'voice' ? px19VoiceTarget : this.px19Available
    px19Frame(this.px19Program, base, out, (seconds * this.tempo) / 60, available)
  }
  usesPx19(dials: Partial<Settings>) {
    return this.px19Program.mappings.some(mapping => !mapping.muted && Object.hasOwn(dials, mapping.key))
  }
  /** Removed strips can return under the same settings keys. Keep their sequence edits parked. */
  mutePx19(removed: (key: string) => boolean) {
    const { on, mappings } = this.px19Program
    const next = mappings.map(mapping =>
      !mapping.muted && removed(mapping.key) ? { ...mapping, muted: true } : mapping,
    )
    if (next.some((mapping, i) => mapping !== mappings[i])) this.setPx19({ on, mappings: next })
  }
  protected override rowParts(i: number) {
    return [...super.rowParts(i), this.patterns[i]]
  }
  override replaceFrom(source: StepSequence, edited?: Iterable<number>, live = false) {
    if (!(source instanceof Px24XXL)) throw TypeError('Expected a PX19Lite score')
    this.patterns = structuredClone(source.patterns)
    this.px19Program = source.px19()
    this.modulation = source.maq16
    super.replaceFrom(source, edited, live)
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
    const lite = this.lite(track)
    if (lite) {
      const tick = this.unswung((this.patternTime(time) * this.tempo) / 15)
      return Math.floor((tick * lite.clock) / 16 + 1e-9) % lite.length
    }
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
  override generatorPosition(seconds: number, percent = this.readSwing()) {
    const t = this.barTime(seconds)
    const tick = (t * this.tempo) / 15
    // Match generatorOnset's straight final sixteenth without changing the PX step clock.
    const swing = this.length % 2 && tick >= this.length - 1 ? 0 : percent
    return position(this.transportGrid, this.tempo, t, tick, swing) % this.length
  }
  protected override generatorOnset(t: number) {
    // An odd loop has no partner for its last sixteenth. Swinging
    // that step would collapse late notes and their releases onto the seam.
    if (this.length % 2 && t >= this.length - 1) return Math.min(t, this.length)
    const phase = t % 2
    return Math.min(this.length, t + (Math.min(phase, 2 - phase) * this.readSwing()) / 100)
  }
  protected override straight(t: number) {
    if (this.length % 2 && t >= this.length - 1) return Math.min(t, this.length)
    // Each pair of sixteenths lasts 1 + s and 1 − s. s stays at or below a half.
    const s = this.readSwing() / 100
    const phase = t % 2
    return t - phase + (phase <= 1 + s ? phase / (1 + s) : (phase - 2 * s) / (1 - s))
  }
  protected override onset(track: number, step: number) {
    const p = this.patterns[track - 1]!
    // At eight steps per beat, split each swung sixteenth in half.
    const tick = (step * 4) / p.division
    const part = tick % 2
    return tick + (Math.min(part, 2 - part) * stepSwing(p.division, this.readSwing())) / 100
  }
  private get maqActive() {
    return (
      this.modulation.enabled &&
      this.modulation.rows.some(row => !row.muted && maqTarget(row.target) && !this.missingDial?.(row.target))
    )
  }
  get hasAutomation() {
    return (
      this.maqActive || this.patterns.some((p, i) => p.on && this.pxEnabled(i + 1) && this.enabled(i + 1))
    )
  }
  automate(out: Settings, seconds: number, input: ChainSignal = 0, base: Settings = out) {
    // Only the transport tick wraps. Free-running PX lanes and LFOs
    // still use the elapsed time.
    const tick = (this.barTime(seconds) * this.tempo) / 15
    // If two tracks address the same dial the higher track wins.
    this.patterns.forEach((p, i) => {
      if (p.on && this.pxEnabled(i + 1) && this.enabled(i + 1))
        sequenceFrame(p, base, out, seconds, input, tick, this.tempo)
    })
    if (this.maqActive) applyMaq(this.modulation, this.maqTick(seconds), out, this.missingDial)
  }
  override describe() {
    return { ...super.describe(), patterns: channelNumbers.map(n => this.pattern(n)), px19: this.px19() }
  }
}

export const audioStripName = (id: Bus) =>
  'Audio ' + String(mixerBuses.findIndex(bus => bus.id === id) + 1).padStart(2, '0')
/** Where a MIDI channel plays. */
export type AudioDestination = Bus | 'off'
/** The levels of each Studio sound at the moment its device was added. They fit
 * what the song played then, and Default brings them back. */
export type Arrivals = Readonly<Partial<Record<Bus, Partial<Settings>>>>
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
export function instrumentChannels(
  inputs: Iterable<number>,
  chains: Iterable<Pick<MidiChain, 'order' | 'bypassed'>>,
  rack: Rack,
) {
  const assigned = new Set(inputs)
  for (const [index, chain] of [...chains].entries())
    if (
      chain.order.some(id => {
        const d = chainDevice(id)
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
/** The fader, the sends and the effects of every strip, about 750 dials each. */
const stripDials = new Map(audioSlots.map(bus => [bus, channelDefaults(bus)]))
/** A song can use any sixteen of the audio graph’s strip addresses. */
export const audioTrackLimit = 16
/** All addresses are available while installing a song or preparing a render. */
export const everyTrack = readAddresses({ midi: channelNumbers, audio: audioSlots })

/** Track membership is separate from the fixed address space of MIDI and the audio graph. */
export function readTrackLayout(value: unknown): MusicTracks {
  const tracks = readAddresses(value)
  if (tracks.audio.length > audioTrackLimit) throw TypeError('Too many audio tracks')
  return tracks
}

function readAddresses(value: unknown): MusicTracks {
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
const alike = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Settings of an empty channel, without the modulation and macros that play
 * it. `more` empties further settings along with it. */
function emptied(settings: Settings, channel: ChannelId, more: Partial<Settings> = {}): Partial<Settings> {
  const strip = {
    ...resetChannels(settings, channel),
    avenue: withoutAvenue(settings.avenue, channel),
    ...(isReturn(channel) ? {} : { [mixKey(channel, 'TapeB')]: -60 }),
    ...more,
  }
  return { ...strip, ...unlinkStrip(settings, strip) }
}
/** What removing Return A or B leaves of its dials, its effects, the sends to it and the links to them. */
export const withoutStudioReturn = (settings: Settings, id: StudioReturnId) =>
  emptied(settings, studioReturns[id], id === 'A' ? dialsA : dialsB)
/** Are all of these settings as they are here already? */
export const holds = (settings: Settings, patch: Partial<Settings>) =>
  (Object.keys(patch) as (keyof Settings)[]).every(key => alike(settings[key], patch[key]))

/** The names under which a Reverb and a BLKH0LE keep what they hold. The place is their
 * strip, or the name of a further copy. */
const studioHolds = (place: string) => [holeName(place), freezeName(place), captureName(place)]
/** Those of a further copy, whichever effect it is. */
const copyHolds = (uid: string) => [uid, ...studioHolds(uid)]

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
  /** Open the graph's addresses while a file or an offline render installs its routes. */
  prepareTracks() {
    this.layout = everyTrack
  }
  /** Restore membership once the sequence, mixer and routes are in place. */
  restoreTracks(
    tracks: MusicTracks,
    scene: object = {},
    { noOutput = [], arrivals = {} }: { noOutput?: readonly number[]; arrivals?: Arrivals } = {},
  ) {
    this.arrivals = arrivals
    this.setTracks(tracks, scene, noOutput)
  }
  arrivals: Arrivals = {}
  private setTracks(tracks: MusicTracks, opening?: object, noOutput: readonly number[] = []) {
    this.layout = readTrackLayout(tracks)
    if (opening) {
      this.liveFeedback = undefined
      this.visit = opening
      this.opened = ++this.nextOwner
      this.wf33Program = undefined
      this.outputOwners.clear()
      // A file has no ownership history. Keep its unclaimed audio strips
      // separate even when their old MIDI channel number becomes available.
      for (const bus of tracks.audio)
        if (!tracks.midi.some(n => this.audioTo(n) === bus)) this.outputOwners.set(bus, null)
      // An instrumentless track can still connect its first instrument automatically.
      // The file names the other ones. Their No Output was chosen, and the instrument
      // that was there at the time can be off or gone by now.
      const playing = this.withInstrument()
      this.unrouted.clear()
      for (const n of tracks.midi)
        if (this.audioTo(n) === 'off' && !playing.has(n) && !noOutput.includes(n)) this.unrouted.add(n)
    }
    if (!this.layout.midi.includes(this.sequence.selectedChannel))
      this.sequence.selectChannel(this.layout.midi[0] ?? 1)
    this.tracksChanged()
  }

  /** The track gets its own program back when WF-33 leaves. */
  wf33Program: { readonly channel: number; readonly track: string; readonly program: number } | undefined

  /** Track identities, recordings, automatic first outputs and starting levels belong to the current branch. */
  editState() {
    return {
      scene: this.visit,
      opened: this.opened,
      wf33Program: this.wf33Program,
      owners: [...this.owners],
      outputOwners: [...this.outputOwners],
      unrouted: [...this.unrouted],
      arrivals: this.arrivals,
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
      !alike(lanes, this.lanes)
    ) {
      try {
        this.audio.submix(paths, modes, feeds, returnGraph(lanes))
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
        this.paths = paths
        this.modes = modes
        this.feeds = feeds
        this.lanes = lanes
        if (this.visit === state.scene) {
          const next = new Map(state.owners)
          for (const [slot, owner] of this.owners)
            if (typeof slot === 'string' && !isReturnId(slot) && next.get(slot) !== owner)
              this.releaseStrip(slot)
        }
        if (this.visit !== state.scene) this.liveFeedback = undefined
        this.visit = state.scene
        this.opened = state.opened
        this.wf33Program = state.wf33Program
        this.owners.clear()
        for (const [slot, owner] of state.owners) this.owners.set(slot, owner)
        this.outputOwners.clear()
        for (const [bus, owner] of state.outputOwners) this.outputOwners.set(bus, owner)
        this.unrouted.clear()
        for (const n of state.unrouted) this.unrouted.add(n)
        this.arrivals = state.arrivals
        this.hold({})
        apply()
        if (layoutChanged) this.setTracks(tracks)
        for (const n of was.midi)
          if (!tracks.midi.includes(n))
            this.dispatchEvent(new CustomEvent('midi-track-removed', { detail: n }))
        this.announceRoutes('audio-name', 'audio-route', 'gate-change')
      })
    } finally {
      this.retracing = false
    }
    return true
  }
  // Only a strip created by adding a device belongs to its MIDI track.
  // A surviving strip is independent (null). Reusing a number cannot claim it.
  // Old songs carry no ownership information, so keep their strips independent.
  private readonly outputOwners = new Map<Bus, number | null>()
  private inUse(bus: Bus) {
    return (
      this.layout.midi.some(n => this.audioTo(n) === bus) ||
      this.audioInputSources().has(bus) ||
      Object.values(this.feeds).some(feed => feed?.bus === bus)
    )
  }
  independentOutput(bus: Bus) {
    return this.outputOwners.get(bus) === null
  }
  connectDeviceOutput(n: number, to: Bus | 'new') {
    const created = to === 'new' || !this.layout.audio.includes(to)
    const bus = to === 'new' ? this.addAudioTrack() : to
    this.routeAudio(n, bus)
    if (created) this.outputOwners.set(bus, n)
  }
  private hasInserts(bus: Bus) {
    return !!(
      this.settings.avenue?.[bus] ||
      this.inserts.order[bus]?.length ||
      rackOrder(this.settings, bus).length
    )
  }
  /** An empty input list alone does not make a hand-mixed strip available. */
  private defaultMix(bus: Bus) {
    if (
      this.names[audioSlots.indexOf(bus)] ||
      this.paths[bus] ||
      this.hasInserts(bus) ||
      this.returns.some(id => this.sendLevel(bus, id) > -60)
    )
      return false
    const initial = this.clean(bus)
    if (this.sequence.usesPx19(initial)) return false
    const maq = this.sequence.maq16
    if (maq.enabled && maq.rows.some(row => !row.muted && Object.hasOwn(initial, row.target))) return false
    if (this.sequence.hasAutomation)
      for (const n of this.layout.midi) {
        const pattern = this.sequence.pattern(n)
        // The automation of a PX that is off or was removed moves nothing.
        if (
          this.sequence.pxEnabled(n) &&
          pattern.on &&
          pattern.lanes.some(lane => !lane.muted && Object.hasOwn(initial, lane.key))
        )
          return false
      }
    return holds(this.settings, initial)
  }
  canMatchOutput(bus: Bus) {
    return !this.independentOutput(bus) && !this.inUse(bus) && this.defaultMix(bus)
  }
  addMidiTrack() {
    const n = channelNumbers.find(id => !this.layout.midi.includes(id))
    if (n === undefined) throw RangeError('All MIDI channels are in use')
    const matching = audioSlots[n - 1]!
    const ready = this.layout.audio.includes(matching) && this.canMatchOutput(matching)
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
  // History restores the identities it recorded, but never rewinds the
  // allocator. A sibling branch can use the same slot for a different track.
  private nextOwner = 0
  private readonly owners = new Map<Slot | TrackId, number>()
  private opened = 0
  /** Tells the track that has this number now from a later one that takes it,
   * and from the one in another song. A track that comes back keeps its own. */
  trackId(slot: number | TrackId | ReturnId) {
    return this.opened + ':' + (this.owners.get(slot) ?? 0)
  }
  /** A roll and its lane can each be removed and replaced independently. */
  rollId(channel: number, track: number) {
    return this.trackId(channel) + '/' + this.trackId(track) + '/' + this.sequence.rollOwner(track)
  }
  private claim(slot: Slot | TrackId) {
    this.owners.set(slot, ++this.nextOwner)
  }
  private announceRoutes(...events: string[]) {
    for (const event of events) this.dispatchEvent(new Event(event))
    this.routingChanged()
  }
  removeMidiTrack(n: number) {
    if (!this.layout.midi.includes(n)) throw RangeError('No such MIDI track')
    this.batch(() => {
      for (const { id } of musicInputs) if (this.channel(id) === n) detachStudio(this, id)
      if (this.wf33Program?.channel === n) this.wf33Program = undefined
      for (const id of constellationOn(this, n)) detachConstellation(this, id)
      for (const row of this.placements.placed.filter(d => d.track === n)) detachPlaced(this, row)
      this.sequence.clearChannel(n)
      const bus = this.destination(n)
      this.destinations[n - 1] = 'off'
      this.unrouted.delete(n)
      if (bus && this.layout.audio.includes(bus)) {
        const owner = this.outputOwners.get(bus)
        if (owner === n && !this.inUse(bus)) this.removeAudioTrack(bus)
        else if (owner === n || owner === undefined) this.outputOwners.set(bus, null)
      }
      this.setTracks({ midi: this.layout.midi.filter(id => id !== n), audio: this.layout.audio })
      this.dispatchEvent(new CustomEvent('midi-track-removed', { detail: n }))
    })
  }
  removeAudioTrack(bus: Bus) {
    if (!this.layout.audio.includes(bus)) throw RangeError('No such audio track')
    const index = audioSlots.indexOf(bus) + 1
    /** Returns that play into this strip. */
    const played = this.returns.filter(id => this.returnOutput(id) === bus)
    const senders = channelNumbers.filter(n => this.audioTo(n) === bus)
    const before = this.settings
    const strip = {
      ...resetChannels(before, bus),
      avenue: withoutAvenue(before.avenue, bus),
      [mixKey(bus, 'TapeB')]: -60,
    }
    const blank = { ...strip, ...unlinkStrip(before, strip) }
    this.batch(() => {
      const paths = { ...this.paths }
      const feeds = { ...this.feeds }
      for (const id of audioSlots) {
        if (id === bus || paths[id] === bus) delete paths[id]
        if (id === bus || feeds[id]?.bus === bus) delete feeds[id]
      }
      for (const n of senders) this.routeAudio(n, 'off', false)
      this.lanes = withSends(this.lanes, bus, Object.fromEntries(this.returns.map(id => [id, undefined])))
      for (const id of played) this.lanes = this.rerouted(id)
      this.replaceSubmix(paths, this.modes, feeds)
      this.renameAudio(index, '')
      this.outputOwners.delete(bus)
      this.takeInserts(bus)
      this.tune(blank, { keepClock: true })
      this.muteLanes(blank)
      this.setTracks({ midi: this.layout.midi, audio: this.layout.audio.filter(id => id !== bus) })
    })
  }
  /** A removed strip takes its inserts with it. History brings both back. */
  private releaseStrip(strip: TrackId) {
    const names = studioHolds(strip)
    for (const [id, slot] of Object.entries(this.rack)) if (slot?.strip === strip) names.push(id)
    if (names.some(name => holdsSound(this.scene, name))) this.dispatchEvent(new Event('before-change'))
    retireHeldSounds(this.scene, names)
  }
  takeInserts(strip: TrackId) {
    this.releaseStrip(strip)
    const copies = Object.entries(this.copies).filter(([, copy]) => copy.strip !== strip)
    if (copies.length !== Object.keys(this.copies).length) this.copies = Object.fromEntries(copies)
    const rest = { ...this.rack }
    for (const [id, slot] of Object.entries(rest)) if (slot?.strip === strip) delete rest[id]
    if (Object.keys(rest).length < Object.keys(this.rack).length) this.setConstellation(rest)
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
    this.feedbackTicks.length = 0
    this.changed()
  }
  private copiesById: Copies = emptyCopies
  private lastCopy = 0
  get copies() {
    return this.copiesById
  }
  set copies(value: Copies) {
    this.restoreCopies(value, true)
  }
  /** Opening a document replaces the table. Only a removal in the current
   * song should retire its audio, so Swap back can still play the old song. */
  restoreCopies(value: Copies, retireRemoved = false) {
    const next = readCopies(value, this.copiesById)
    // Undo never recycles an ID into an unrelated window on a new branch.
    for (const key of Object.keys(next)) this.lastCopy = Math.max(this.lastCopy, Number(key.slice(5)))
    const removed = Object.keys(this.copiesById).filter(key => !next[key])
    if (retireRemoved && removed.length) {
      this.dispatchEvent(new Event('before-change'))
      retireHeldSounds(this.scene, removed.flatMap(copyHolds))
      retireReels(this.scene, removed)
    }
    this.copiesById = next
    this.changed()
  }
  /** History goes to other copies of a song. One that comes back is the same device as before,
   * also for a frozen sound or a take that is still on its way. */
  revisitCopies(value: Copies) {
    const now = this.copiesById
    const gone = Object.keys(now).filter(uid => !value[uid])
    const back = Object.keys(value).filter(uid => !now[uid])
    retireHeldSounds(this.scene, gone.flatMap(copyHolds))
    retireReels(this.scene, gone)
    returnHeldSounds(this.scene, back.flatMap(copyHolds))
    this.restoreCopies(value)
  }
  /** A new branch must never recycle an address from an opened score. */
  restoreScore(score: Px24XXL) {
    for (const n of channelNumbers) {
      for (const id of score.chainLayout(n).order) {
        const suffix = id.indexOf('~')
        if (suffix >= 0) this.lastCopy = Math.max(this.lastCopy, Number(id.slice(suffix + 1)))
      }
    }
    this.sequence.replaceFrom(score)
  }
  nextChainId(channel: number, model: string) {
    const { order } = this.sequence.chainLayout(channel)
    let id: string
    do id = model + '~' + ++this.lastCopy
    while (order.includes(id))
    return id
  }
  addCopy(copy: EffectCopy) {
    const uid = 'copy:' + ++this.lastCopy
    this.copies = { ...this.copies, [uid]: copy }
    return uid
  }
  editCopy(uid: string, change: (copy: EffectCopy) => EffectCopy) {
    const copy = this.copies[uid]
    if (copy) this.copies = { ...this.copies, [uid]: change(copy) }
  }
  private rack: Rack = Object.freeze({})
  readonly inserts = new StripProcessors(
    () => this.rack,
    () => ({
      root: this.readLive('audioRoot') * (this.receiver.tuning / standardA),
      tempo: this.sequence.tempo,
    }),
    () => this.visit,
    () => this.copies,
  )
  get constellation() {
    return this.rack
  }
  set constellation(rack: Rack) {
    this.setConstellation(rack)
  }
  setConstellation(rack: Rack, detached?: string) {
    const next = readRack(rack)
    if (!next) throw TypeError('Invalid Constellation rack.')
    for (const slot of Object.values(next)) {
      if (!slot) continue
      if (slot.strip && slot.strip !== 'Master' && !channelIds.includes(slot.strip))
        throw RangeError('Unknown audio strip')
      Object.freeze(slot.patch)
      Object.freeze(slot.destinations)
      Object.freeze(slot)
    }
    this.batch(() => {
      for (const [id, slot] of Object.entries(next)) {
        const channel = slot && inputChannel(id, slot)
        if (channel) this.registerMidi(channel)
      }
      const previous = this.rack
      this.rack = Object.freeze(next)
      // Removing an instrument can leave its patch parked in the rack.
      // Bypass and a change of input keep the assignment.
      this.sequence.releaseMaqRack(previous, next, detached)
      this.placements.retain(next)
      this.changed()
    })
  }

  constellationReceivers(assignedTo?: number) {
    // A bypassed instrument keeps its place on the strip, even while it
    // receives no notes. Strip labels need only that channel's instruments.
    const instruments =
      assignedTo === undefined
        ? constellationInstruments
        : constellationInstruments.filter(([id]) => this.rack[id]?.channel === assignedTo)
    return instruments.map(([id, device]) => {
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
      return [{ id, title: device.title, channel: slot ? inputChannel(id, slot) : 0 }]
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
      // Without a track it rests, as it has nowhere to stand.
      [id]: {
        ...slot,
        channel,
        on: !!slot.on && channel !== 0,
        patch: { ...slot.patch, noteSource: channel ? 1 : 0, manual: 0 },
      },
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
  private gone?: { layout: MusicTracks; lanes: ReturnLanes; dials: Partial<Settings> }
  /** Dials that keep their address after what they belong to has gone. A mapped
   * fader can still turn them. It would edit a strip that nobody sees, and the
   * next track that takes the strip would start muted or turned down.
   * Kept until the tracks or the returns change. */
  private get missingDials() {
    const { layout, lanes } = this
    if (this.gone?.layout !== layout || this.gone.lanes !== lanes) {
      const dials = { ...(lanes.A === null && dialsA), ...(lanes.B === null && dialsB) }
      for (const [bus, own] of stripDials) if (!this.hasStrip(bus)) Object.assign(dials, own)
      this.gone = { layout, lanes, dials }
    }
    return this.gone.dials
  }
  /** Runtime ownership follows the actual mixer and its installed native processors. */
  readonly px19TargetPresent = (key: string): boolean => {
    if (Object.hasOwn(this.missingDials, key) || Object.hasOwn(withoutSceneEffects, key)) return false
    if (px19VoiceTarget(key)) return !!this.receiver.channel
    const owner = insertOwners.get(key)
    return !owner || rackOrder(this.settings, owner.id).includes(owner.device)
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
  private clean(channel: ChannelId) {
    return emptied(this.settings, channel)
  }
  /** Release controls and MAQ16 assignments and mute their PX lanes. A reused
   * strip must not inherit them from the removed one. */
  private muteLanes(patch: Partial<Settings>) {
    this.releaseHolds(patch)
    this.sequence.mutePx19(key => Object.hasOwn(patch, key))
    this.sequence.releaseMaqDials(patch)
    for (const n of this.layout.midi) {
      const pattern = this.sequence.pattern(n)
      let changed = false
      for (const lane of pattern.lanes) {
        if (lane.muted || !Object.hasOwn(patch, lane.key)) continue
        lane.muted = true
        changed = true
      }
      if (changed) this.sequence.setPattern(n, pattern)
    }
  }
  /** Leave the song's LFO clock alone when there is nothing to change. */
  private settle(patch: Partial<Settings>) {
    if (!holds(this.settings, patch)) this.tune(patch, { keepClock: true })
  }
  private get spareStrip() {
    const sources = this.audioInputSources()
    const free = spareStrips.filter(
      strip => !this.layout.audio.includes(strip) && !returnOn(this.lanes, strip) && !sources.has(strip),
    )
    return free[0]
  }
  /** False with all four in use, or when no strip is free for C or D. */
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
    if (!strip) throw RangeError('No strip is free for another return')
    this.claim(id)
    this.claim(strip)
    const blank = this.clean(strip)
    this.batch(() => {
      this.renameAudio(audioSlots.indexOf(strip) + 1, '')
      this.lanes = readReturns({ ...this.lanes, [id]: { strip, mode: 'post', sends: {} } })
      // The strip answers to its dials again, and to nothing that was held before.
      this.settle(blank)
      this.releaseHolds(blank)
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
  removeReturn(id: ReturnId) {
    this.hasReturn(id)
    if (isStudioReturn(id)) this.removeStudioReturn(id)
    else this.removeLentReturn(id)
  }
  private removeStudioReturn(id: StudioReturnId) {
    const channel = studioReturns[id]
    const blank = withoutStudioReturn(this.settings, id)
    this.batch(() => {
      this.takeInserts(channel)
      const without = this.withoutReturn(id)
      this.settle(blank)
      this.replaceSubmix(this.paths, { ...this.modes, [channel]: 'post' }, this.feeds, without)
      this.muteLanes(blank)
      this.tracksChanged()
    })
  }
  private removeLentReturn(id: LentId) {
    const { strip } = this.lanes[id]!
    const blank = this.clean(strip)
    this.batch(() => {
      this.renameAudio(audioSlots.indexOf(strip) + 1, '')
      this.takeInserts(strip)
      // Reset the strip while it still answers to all its dials.
      this.settle(blank)
      this.muteLanes(blank)
      this.lanes = this.withoutReturn(id)
      this.returnsChanged()
    })
  }
  /** What a strip or a return sends to a return, in dB. */
  sendLevel(from: Bus | ReturnId, to: ReturnId) {
    this.hasReturn(to)
    return sendLevel(this.lanes, this.settings, from, to)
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
    if (isReturnId(from)) return true
    const channel = this.returnChannel(to)
    if (channel === from) return false
    // Only a return routed into a strip has any successors in directOutputs.
    const output = this.lanes[to]?.to
    return !output || output === 'sends' || !this.reaches(channel, from)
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
    this.replaceSubmix(this.paths, this.modes, this.feeds, this.rerouted(id, to === 'main' ? undefined : to))
  }
  /** Can sound get from one channel to another, through strips, sends and the
   * outputs of returns? What a return sends on does not count. */
  reaches(from: ChannelId, to: ChannelId, feeds = this.feeds, settings = this.settings) {
    return canReach(from, to, { lanes: this.lanes, paths: this.paths, feeds, settings })
  }
  /** A script, a controller or a macro can turn a send that the mixer refuses.
   * It stays shut while its return plays into the strip it comes from. */
  private shutLoops(before: Settings, edited: Settings) {
    const opened = (['A', 'B'] as const).flatMap(id => {
      const channel = studioReturns[id]
      return audioSlots.flatMap(bus => {
        const key = mixKey(bus, channel)
        return edited[key] > -60 && before[key] <= -60 ? [{ bus, channel, key, level: edited[key] }] : []
      })
    })
    // Open them one after the other, as two sends can close a loop together.
    for (const { key } of opened) edited[key] = -60
    for (const { bus, channel, key, level } of opened)
      if (!this.reaches(channel, bus, this.feeds, edited)) edited[key] = level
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
    this.replaceSubmix(this.paths, this.modes, this.feeds, lanes)
  }
  /** Install the returns of a checked song. Without any it has plain A and B. */
  restoreReturns(lanes: ReturnLanes = plainReturns) {
    this.lanes = readReturns(lanes)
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
  get stripFeeds() {
    return this.feeds
  }
  listenTo(to: Bus, bus?: Bus, stage: StripTapStage = 'post') {
    if (!mixerBuses.some(strip => strip.id === to)) throw RangeError('Unknown audio strip')
    if (bus !== undefined && !this.canListen(to, bus)) throw RangeError('Audio routing cycle')
    const next = { ...this.feeds }
    if (bus === undefined) delete next[to]
    else next[to] = { bus, stage }
    this.replaceSubmix(this.paths, this.modes, next)
  }
  private repatch(paths = this.paths, modes = this.modes, feeds = this.feeds, lanes = this.lanes) {
    this.audio.submix(paths, modes, feeds, returnGraph(lanes))
  }
  get sendModes() {
    return this.modes
  }
  setSendMode(which: keyof StudioModes, mode: ReturnMode) {
    this.hasReturn(which === 'TapeA' ? 'A' : 'B')
    if (this.modes[which] === mode) return
    this.replaceSubmix(this.paths, { ...this.modes, [which]: mode })
  }
  get submix() {
    return this.paths
  }
  replaceSubmix(value: Submix, sends = this.modes, feeds = this.feeds, lanes = this.lanes) {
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
    this.lanes = lanes
    this.feeds = inputs
    this.modes = modes
    this.paths = next
    this.routingChanged()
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
    this.replaceSubmix(next)
  }
  // Channels that nobody has given or refused an output yet.
  private readonly unrouted = new Set<number>()
  /** The MIDI tracks without an output that do not get one with their next instrument.
   * A track with an instrument that plays never does, so a file need not name it. */
  get noOutput(): readonly number[] {
    const playing = this.withInstrument()
    return this.layout.midi.filter(n => this.audioTo(n) === 'off' && !this.unrouted.has(n) && !playing.has(n))
  }
  /** At capacity, prefer a free audible strip. A first instrument can
   * share a clean one, but it must never inherit a previous chain. */
  cleanOutput(n: number) {
    const { midi, audio } = this.layout
    const own = audioSlots[n - 1]
    const inputs = this.audioInputSources()
    // An instrument can share a route at capacity. An insert would also
    // change the sound of a downstream tap, even on a strip without inputs.
    const taps = new Set(Object.values(this.feeds).map(feed => feed?.bus))
    const users = (bus: Bus) =>
      (inputs.get(bus)?.length ?? 0) +
      midi.filter(id => this.audioTo(id) === bus).length +
      Number(taps.has(bus))
    // At capacity an unused default strip can also be borrowed from a
    // reopened song. Leave its ownership alone. Prefer it to sharing.
    const match = audio
      .map(bus => ({ bus, count: users(bus) }))
      .filter(({ bus, count }) => !count || !this.independentOutput(bus))
      .sort((a, b) => a.count - b.count || Number(b.bus === own) - Number(a.bus === own))
      .find(({ bus }) => this.defaultMix(bus))
    return match && { to: match.bus, shared: match.count > 0 }
  }
  /** Connect a new MIDI channel to the audio channel with its number, or to a
   * new one when something else plays there, or as the picker decided. It works once, for the first instrument, and never for an
   * output somebody chose or turned off. */
  connectFirstOutput(n: number, to?: Bus | 'new') {
    if (!this.unrouted.delete(n) || this.audioTo(n) !== 'off') return
    const own = audioSlots[n - 1]!
    const { audio } = this.layout
    const full = audio.length >= audioTrackLimit
    // A direct chain edit has no picker result. Use the same choice in both paths.
    if (!to) {
      if (full) to = this.cleanOutput(n)?.to ?? 'new'
      else to = !audio.includes(own) || this.canMatchOutput(own) ? own : 'new'
    }
    if (to === 'new' && full) return
    this.connectDeviceOutput(n, to)
  }
  private destinations: AudioDestination[] = channelNumbers.map(n => mixerBuses[n - 1]!.id)
  audioTo(n: number) {
    this.sequence.channel(n)
    return this.destinations[n - 1]!
  }
  routeAudio(n: number, id: AudioDestination, register = true) {
    const to = this.audioTo(n)
    checkDestination(id)
    if (id !== 'off') this.refuseReturn(id)
    if (register && id !== 'off') this.registerAudio(id)
    // A refused strip leaves the first instrument free to choose an output.
    this.unrouted.delete(n)
    if (to === id) return
    if (to !== 'off' && this.outputOwners.get(to) === n) this.outputOwners.set(to, null)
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
  /** What plays into each strip. Strip IDs remain stable settings keys, and nothing
   * is plugged into a numbered strip until an instrument or upstream strip feeds it. */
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
    }
    // List the selected tap before the routes that play here independently.
    for (const { id } of mixerBuses) {
      const to = this.paths[id]
      if (to && to !== 'sends') feed(to, this.audioLabel(id), audioStripName(id), undefined, id)
    }
    for (const id of this.returns) {
      const to = this.returnOutput(id)
      if (to !== 'main' && to !== 'sends') feed(to, this.returnLabel(id))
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
    for (const { id, name } of musicInputs) {
      const ch = this.inputs.get(id)
      if (ch) add(ch, name)
    }
    for (const ch of channelNumbers) {
      const chain = this.sequence.chainLayout(ch)
      for (const id of chain.order) {
        const device = chainDevice(id)
        if (device?.render && device.kind !== 'effect' && !chain.bypassed.includes(id)) add(ch, device.title)
      }
    }
    for (const [id, slot] of Object.entries(this.rack)) {
      if (!slot?.on) continue
      const device = constellationDevices[id]!
      if (device.kind === 'instrument') {
        const channel = outputChannel(id, slot, this.placements.channel(id))
        if (channel) add(channel, device.title)
        else feed('Synth', device.title)
      }
    }
    return inputs
  }
  /** A knock, a reel or a frozen sound can play even without an incoming route.
   * On a return, it belongs in one of the files of the tracks that feed it. */
  playsAlone(strip: ChannelId) {
    const frozen = (place: string) =>
      holdsSound(this.scene, holeName(place)) || holdsSound(this.scene, freezeName(place))
    return (
      frozen(strip) ||
      Object.entries(this.copies).some(
        ([key, copy]) =>
          copy.strip === strip &&
          ('module' in copy
            ? copy.on && (constellationDevices[copy.module]?.playsAlone || holdsSound(this.scene, key))
            : frozen(key)),
      ) ||
      Object.entries(this.rack).some(
        ([id, slot]) =>
          slot?.on &&
          slot.strip === strip &&
          (constellationDevices[id]?.playsAlone || holdsSound(this.scene, id)),
      )
    )
  }
  routedStrips(): Bus[] {
    const strips = new Set([...this.audioInputs().keys(), ...(Object.keys(this.paths) as Bus[])])
    for (const bus of this.layout.audio) if (this.playsAlone(bus)) strips.add(bus)
    return [...strips]
  }
  readonly instruments = new InstrumentInputs()
  readonly sequence: Px24XXL = new Px24XXL(
    () => this.settings.audioSwing,
    n => this.registerMidi(n),
    n => this.layout.midi.includes(n),
    key => Object.hasOwn(this.missingDials, key),
    this.px19TargetPresent,
  )
  readonly receiver: Wf33Receiver = new Wf33Receiver(this.sequence, 0)
  readonly audio: FallsAudio = new FallsAudio(
    undefined,
    id => this.chain.keyLevel(id),
    undefined,
    undefined,
    {
      haptics: false,
      output: () => musicOutput.value,
      song: () => this.scene,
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
  /** One object for each song, also after Undo or Swap back. What belongs to a song, such
   * as its recordings, can be kept under it. */
  get scene(): object {
    return this.visit
  }
  private inputs = new Map<InputId, number>()
  private at = 0
  private cached: Settings | undefined
  private liveFeedback: Settings | undefined
  private readonly defaultHeld = this.chain.held
  private feedbackInput: { song: Settings; copy: Settings } | undefined
  private readonly feedbackTicks: Settings['lfoClock'][] = []
  private feedbackTime = 0
  private offlineFeedback: Settings | undefined
  private offsets: Partial<Record<Parameter, number>> = {}
  private liveFrame: Settings | undefined
  private pendingLive:
    | { base: Settings; changes: Settings; authored: Settings; stripView?: Settings }
    | undefined
  private handPanel: MusicProject['pendingLive']
  /** Read a single control without building a whole panel snapshot. The
   * rack needs the current tuning on every refill, including between paints.
   * A pending frame inherits unchanged controls from this tick's base. */
  readLive<K extends keyof Settings>(key: K): Settings[K] {
    if (!this.audio.enabled) return this.settings[key]
    const pending = this.pendingLive
    if (!pending) return (this.liveFrame ?? this.settings)[key]
    // The panel displays authored routing even when a modulator is bypassed.
    const source = key === 'routes' || key === 'octopus' ? pending.authored : pending.changes
    return source[key]
  }
  /** Internal read-only view for the running desk. Its strips read named
   * values and get the full authored scene separately for edits and Undo.
   * Copy the tick's own changes: the next manual input can reuse that
   * delta before Lit compares the two views. Never send this to Save. */
  get mixerReadout() {
    const pending = this.pendingLive
    if (!this.audio.enabled || !pending || this.manualVersion !== this.version) return this.live
    const { base, changes, authored } = pending
    pending.stripView ??= Object.assign(draftFrame(base), changes, {
      routes: authored.routes,
      octopus: authored.octopus,
    })
    return pending.stripView
  }
  get live() {
    if (!this.audio.enabled) return this.settings
    // Several audio ticks can pass between draws. Flatten just the one a
    // panel actually reads, preserving the route map from that same tick.
    if (this.pendingLive) {
      const { base, changes, authored } = this.pendingLive
      this.liveFrame = Object.assign(copyValues(base), changes, {
        routes: authored.routes,
        octopus: authored.octopus,
      })
      this.pendingLive = undefined
    }
    return this.liveFrame ?? this.settings
  }
  private releaseHolds(dials: Partial<Settings>) {
    for (const key of Object.keys(this.offsets) as Parameter[])
      if (Object.hasOwn(dials, key)) delete this.offsets[key]
  }
  hold(offsets: Partial<Record<Parameter, number>>) {
    if (!Object.keys(offsets).length && !Object.keys(this.offsets).length) return
    musicPatch(offsets)
    // A held controller is sampled every frame. Compare the effective
    // overrides, including a held value equal to its authored setting.
    const next = { ...offsets }
    const missing = this.missingDials
    for (const key of Object.keys(next) as Parameter[]) if (Object.hasOwn(missing, key)) delete next[key]
    const keys = Object.keys(next) as Parameter[]
    const old = Object.keys(this.offsets) as Parameter[]
    if (keys.length === old.length && keys.every(key => next[key] === this.offsets[key])) return
    // Controller holds change the performed rate without editing the saved clock.
    if (
      this.feedbackTicks.length &&
      [...old, ...keys].some(key => next[key] !== this.offsets[key] && feedsBack(this.settings, key))
    )
      this.feedbackTicks.length = 0
    this.offsets = next
    this.changed()
  }
  /** Two takes to listen to. They never play in the song. The deck belongs to
   * this project alone and takes no audio from outside. */
  readonly clips = createClipDeck({
    allowFileImport: false,
    open: () => openPreview({ sampleRate: 48000 }),
    resume: openOutput,
  })
  constructor() {
    super()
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
    this.sequence.addEventListener('change', this.changed)
    this.sequence.addEventListener('px19-change', this.changed)
    this.receiver.addEventListener('change', this.changed)
    this.chain.addEventListener('status', this.changed)
    this.chain.hearMix()
  }
  get settings() {
    this.cached ??= this.receiver.settings
    return this.cached
  }
  /** Read the song in another tempo, see `StepSequence.atTempo`. */
  atTempo<T>(tempo: number, read: () => T) {
    // These stay until the next edit, so they must have the tempo of the score.
    if (tempo !== this.sequence.tempo) this.cached ??= this.receiver.settings
    return this.sequence.atTempo(tempo, read)
  }
  /** A meter or bookmark only needs one authored control. Do not publish
   * mutable objects from the receiver's private edit frame. */
  readAuthored<K extends keyof Settings>(key: K): Settings[K] {
    return this.receiver.readAuthored(key)
  }
  private rested: { base: Settings; off: readonly StudioModulator[]; patch: Settings } | undefined
  /** The song without the modulation apps that are switched off. Leaving them out copies
   * about 30,000 values, so that happens once per edit and not once per update. */
  private get playing() {
    const base = this.settings
    if (!this.resting.length) return base
    if (this.rested?.base !== base || this.rested.off !== this.resting)
      this.rested = { base, off: this.resting, patch: performancePatch(base, this.resting) }
    return this.rested.patch
  }
  private heardPatch: { song: Settings; patch: Settings } | undefined
  /** The same in the tempo that `atTempo` reads in, for the mixer. Its modulators keep their
   * clocks with this patch, so it stays the same one until the next edit. */
  private get heard() {
    const song = this.playing
    const { tempo } = this.sequence
    if (song.audioTempo === tempo) return song
    if (this.heardPatch?.song !== song || this.heardPatch.patch.audioTempo !== tempo)
      this.heardPatch = { song, patch: Object.assign(draftFrame(song), { tempo, audioTempo: tempo }) }
    return this.heardPatch.patch
  }
  /** Checking whether a receiver changed reads only its sound and routing.
   * Never flatten the whole desk just to compare two playback patches. */
  get receiverVoice() {
    const base = this.playing
    const scene = Object.keys(this.offsets).length ? Object.assign(draftFrame(base), this.offsets) : base
    return this.receiver.staticVoice(scene)
  }
  get receiverPatch() {
    const voice = this.receiverVoice
    return voice && JSON.stringify(voice)
  }
  get performance() {
    return Object.assign(copyValues(this.playing), this.offsets)
  }
  readonly readTime = () => this.at
  private depth = 0
  // A new graph, a different edit or a change listener making its own edit
  // must get a full playback frame before we touch the strip again.
  private version = 0
  get revision() {
    return this.version
  }
  private manualVersion = -1
  private pendingChange = false
  private pendingTracks = false
  private tracksChanged() {
    this.version++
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
    this.version++
    if (this.depth) this.pendingChange = true
    else this.dispatchEvent(new AudioRoutingChange())
  }
  /** The MIDI channels that have an instrument. */
  private withInstrument() {
    return instrumentChannels(
      [this.receiver.channel, ...this.inputs.values()],
      channelNumbers.map(n => this.sequence.chainLayout(n)),
      this.rack,
    )
  }
  private changed = (event?: Event) => {
    // Only the clock and WF-33 program cross from the sequence into the
    // Studio settings. Moving a MIDI fader can keep the full scene copy.
    if (
      event?.target !== this.sequence ||
      this.cached?.tempo !== this.sequence.tempo ||
      this.cached.audioTempo !== this.sequence.tempo ||
      this.cached.audioWf33Sound !== this.receiver.currentSound
    )
      this.cached = undefined
    this.feedbackInput = undefined
    this.offlineFeedback = undefined
    // MIDI volume and pan belong to the scheduled gates, not the static
    // scene. Keep notifying the transport so it updates those gates.
    if (
      !this.cached ||
      this.depth ||
      this.chain.held !== this.defaultHeld ||
      this.steady?.noteVersion !== this.sequence.noteVersion
    )
      this.steady = undefined
    this.pendingChange = this.depth > 0
    if (this.pendingChange) return
    this.version++
    const assigned = this.withInstrument()
    for (const n of assigned) this.registerMidi(n)
    const version = this.sequence.performanceVersion
    this.sequence.setInstrumentChannels(assigned)
    // Parking or restoring a send synchronously publishes the sequence edit
    // through this same handler. A second project notification would repeat it.
    if (version === this.sequence.performanceVersion) {
      // A playing device takes the edit during 'change'. History first keeps what it held.
      this.dispatchEvent(new Event('before-change'))
      this.dispatchEvent(new Event('change'))
    }
    if (!this.retracing) for (const n of assigned) this.connectFirstOutput(n)
  }
  /** When the host has staged its own MIDI program edits it can commit the
   * underlying patch without writing back to the active channel. */
  tune(patch: Partial<Settings>, { updateProgram = true, keepClock = false } = {}) {
    patch = musicPatch(patch)
    const missing = this.missingDials
    // A mapped dial can still be turned after its return or track has gone.
    const stray = (Object.keys(patch) as (keyof Settings)[]).filter(key => Object.hasOwn(missing, key))
    for (const key of stray) delete patch[key]
    if (stray.length && !Object.keys(patch).length) return
    const tempo = patch.audioTempo
    // A bypass mask needs a materialized patch. An ordinary drag can use
    // the existing view or read through the receiver's private frame.
    const s = this.cached ?? (this.resting.length ? this.settings : this.receiver.editBase())
    // Removing and restoring a device or strip must not resample the song's modulation clock.
    const playing = performancePatch(s, this.resting)
    // A note edit or a fader move replaces the settings but keeps the clock.
    // Retune from the last played phase even after one of those edits.
    if (this.liveFeedback && this.liveFeedback !== playing && this.liveFeedback.lfoClock === playing.lfoClock)
      carryFeedback(this.liveFeedback, playing)
    const keys = Object.keys(patch)
    const volume = patch.audioLevel !== undefined && keys.length === 1
    const version = this.version
    const key = !this.depth && version === this.manualVersion && keys.length === 1 ? keys[0] : undefined
    // Supplying the assignments explicitly keeps a hand edit of a resting
    // Octopus input from writing through its arms into the saved patch.
    if (!patch.octopus && this.resting.includes('octopus')) patch = { ...patch, octopus: s.octopus }
    // The Studio edit frame owns every derived change too (including
    // linked tape decks and macros). Keep the main fader out of song time.
    const edited = patchView(s, patch)
    if (
      patch.routes ||
      patch.routeAmounts ||
      patch.routeRanges ||
      patch.chainLanes ||
      patch.macroMap ||
      patch.octopus
    ) {
      const cut = unlinkStrip(edited, missing)
      Object.assign(edited, cut)
      // A link to a strip that has gone was all there was to this edit.
      if (
        Object.keys(cut).length &&
        holds(s, Object.fromEntries(Object.keys(patch).map(key => [key, edited[key as keyof Settings]])))
      )
        return
    }
    this.shutLoops(s, edited)
    const next = keepClock || volume ? edited : retuneEdit(playing, edited, this.at, this.chain)
    const timing = next.audioSwing !== s.audioSwing
    this.batch(() => {
      // The selected MIDI program is a live overlay. Turning a different dial
      // must not overwrite the sound to restore when the overlay is removed.
      if (patch.audioWf33Sound === undefined) next.audioWf33Sound = this.receiver.authoredSound
      if (patch.effectChains)
        this.sequence.mutePx19(key => {
          const owner = insertOwners.get(key)
          return (
            !!owner &&
            rackOrder(s, owner.id).includes(owner.device) &&
            !rackOrder(next, owner.id).includes(owner.device)
          )
        })
      this.receiver.editScene(next)
      if (tempo !== undefined && tempo !== this.sequence.tempo) this.sequence.clock(tempo)
      else if (timing) this.sequence.timingChanged()
      if (updateProgram && this.receiver.followsProgram && patch.audioWf33Sound !== undefined)
        this.sequence.setChannel(this.receiver.channel, { program: Math.round(patch.audioWf33Sound) })
    })
    // Keep validation, Undo and the saved song on the normal path. Only a
    // single control on an unmodulated running desk can skip the tick wait.
    // Do not compare with the last frame. The user may have reversed a move.
    if (
      key &&
      this.version === version + 1 &&
      (volume || this.layout.audio.some(id => key === mixKey(id, 'Dry') || key === mixKey(id, 'Pan'))) &&
      this.audio.manualMix(key, next[key as Parameter])
    ) {
      this.manualVersion = this.version
      // The first move starts on the last tick's cached, stable settings.
      // Keep a private delta across reads and reversals. A panel must
      // never get a writable reference to the song between ticks.
      this.handPanel ??= this.pendingLive ?? { base: s, changes: draftFrame(s), authored: s }
      Object.assign(this.handPanel.changes, { [key]: next[key as Parameter] })
      delete this.handPanel.stripView
      this.pendingLive = this.handPanel
      this.liveFrame = undefined
    }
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
    if (bus === 'Wf33') {
      if (channel || !this.receiver.channel) return this.receiver.receive(channel)
      return this.batch(() => {
        this.sequence.mutePx19(px19VoiceTarget)
        this.receiver.receive(0)
      })
    }
    if (channel === 0) this.inputs.delete(bus)
    else {
      this.sequence.channel(channel)
      this.inputs.set(bus, channel)
    }
    this.dispatchEvent(new Event('gate-change'))
    this.changed()
  }
  /** Studio keeps the latest completed tick. On the return of a Ping-Pong loop
   * that tick lies ahead of the cursor. Give it a nearby earlier tick instead
   * of asking it to reconstruct the phase from the start of a long song. */
  private playbackClock(s: Settings, seconds: number) {
    if (!this.liveFeedback || this.liveFeedback.lfoClock !== s.lfoClock) {
      this.liveFeedback = this.settings
      this.feedbackTicks.length = 0
    }
    carryFeedback(this.liveFeedback, s)
    const previous = this.feedbackTime
    this.feedbackTime = seconds
    if (!(seconds >= 0 && seconds < this.sequence.seconds)) return
    // Four small clocks per second, bounded by the song (at most 192 seconds).
    const slot = Math.floor(seconds * 4)
    if (seconds < previous) {
      for (let i = Math.min(slot, this.feedbackTicks.length - 1); i >= 0; i--) {
        const saved = this.feedbackTicks[i]
        if (!saved || saved.time > seconds) continue
        if (saved.time >= s.lfoClock.time || seconds < s.lfoClock.time) s.lfoClock = saved
        break
      }
    }
    // A loop can start partway through a quarter-second slot. If Play
    // entered a little later, its first checkpoint is in the future on
    // every wrap. Keep the earlier completed tick we are about to compute
    // so the next lap need not integrate the whole song again at 120 Hz.
    // Forward entry from another slot still refreshes the live input.
    const current = this.feedbackTicks[slot]
    if (!current || previous < slot / 4 || (seconds < previous && current.time > seconds)) return slot
  }
  /** Note receivers synthesize pitch. The other instruments retain their own
   * engine and use the selected MIDI part as a velocity gate plus CC7/10/11. */
  frame(seconds: number, offline = false, scheduled = false) {
    return this.sampleFrame(seconds, offline, scheduled, false)
  }
  private sampleFrame(seconds: number, offline: boolean, scheduled: boolean, internal: boolean) {
    const song = this.heard
    const feeds = scheduled && Object.keys(song.routes).some(key => feedsBack(song, key))
    const plain = scheduled && !Object.keys(this.offsets).length
    let s: Settings
    if (plain && !offline && feeds && this.chain.held === this.defaultHeld) {
      // Only modulation's input can be shared. Its clock may have been
      // moved to an earlier checkpoint on a Ping-Pong return.
      if (this.feedbackInput?.song !== song) this.feedbackInput = { song, copy: copyValues(song) }
      s = this.feedbackInput.copy
      s.lfoClock = song.lfoClock
    } else s = plain && !feeds ? song : Object.assign(copyValues(song), this.offsets)
    // Fresh writable frames must share the patch's feedback checkpoint.
    // Otherwise every tick replays up to 30 seconds and then looks like a
    // long seek. Keep a separate clock for a bounce and none for isolated reads.
    let saveTick: number | undefined
    if (feeds) {
      if (offline) {
        if (this.offlineFeedback) carryFeedback(this.offlineFeedback, s)
        else this.offlineFeedback = s
      } else saveTick = this.playbackClock(s, seconds)
    }
    // A cue can be later than the next loop start in this same slot.
    // Only request the boundary across a gap in the history. Ordinary
    // playback already has a nearby tick and should keep capturing the
    // latest live input. The visible frame still uses the exact cursor.
    const checkpoint: { time: number; clock?: Settings['lfoClock'] } | undefined =
      saveTick && !this.feedbackTicks[saveTick - 1] ? { time: saveTick / 4 } : undefined
    const sampled = internal
      ? modulationFrame(s, seconds, this.chain, checkpoint)
      : modulate(s, seconds, offline ? 0 : this.chain, undefined, checkpoint)
    // Edits below must never reach the song or a shared input.
    const out = plain && sampled === s ? copyValues(s) : sampled
    // The visible phase may be between control ticks. Read only the completed
    // tick through a light frame, without copying another desk of settings.
    if (saveTick !== undefined)
      this.feedbackTicks[saveTick] =
        checkpoint?.clock ?? snapshotLfo(carryFeedback(s, draftFrame(s)), seconds).lfoClock
    const base = s === this.feedbackInput?.copy ? song : s
    this.sequence.automate(out, seconds, offline ? 0 : this.chain, base)
    // An active song-level sequence drives a shared dial after the older per-track lanes.
    this.sequence.automatePx19(out, seconds, base, 'mixer')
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
      const schedule = scheduled
        ? undefined
        : this.sequence.laps(() => this.sequence.midiSchedule(), lap, lap)[0]!
      for (const [bus, ch] of this.inputs) {
        const { pan } = this.sequence.channel(ch)
        if (schedule) {
          const phase = this.sequence.patternTime(seconds)
          const { notes, volume, expression } = decodePart(ch, schedule.channel(ch), phase)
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
    // An offline or isolated read may be at a different time with different
    // gates. Only the running desk can publish its controls to the panels.
    if (internal) {
      this.steady = undefined
      this.handPanel = undefined
      this.pendingLive = { base: s, changes: out, authored: this.settings }
    } else if (!offline && scheduled) {
      this.steady = undefined
      this.handPanel = undefined
      this.pendingLive = undefined
      this.liveFrame =
        s.routes === this.settings.routes && s.octopus === this.settings.octopus
          ? out
          : Object.assign(copyValues(out), { routes: this.settings.routes, octopus: this.settings.octopus })
    }
    // WF-33 is supplied via the external strip input. Never double its score
    // with the simulator's autonomous voice.
    const returns = out.avenue?.TapeA?.patch.power || out.avenue?.TapeB?.patch.power
    // A deck can keep this sample. Give it independent changes over the
    // same base, never a prototype pointing at an editable panel snapshot.
    const design = internal ? Object.assign(draftFrame(s), out) : copyValues(out)
    return Object.assign(design, {
      audioWf33: 0,
      ...musicProcessing,
      hostedChains: this.inserts.order,
      ...(returns ? { feedAvenue: true } : {}),
    })
  }
  private steady:
    | {
        offline: boolean
        light: boolean
        noteVersion: number | undefined
        lanes: ReturnLanes
        design: ReturnType<MusicProject['frame']>
      }
    | undefined
  /** What the mixer plays now. Do not write to it, the next update can share it. */
  playbackFrame(seconds: number, offline = false) {
    return this.playback(seconds, offline, false)
  }
  private movingControls(s: Settings) {
    return (
      this.sequence.hasAutomation ||
      this.sequence.hasPx19 ||
      Object.keys(this.offsets).length ||
      Object.keys(s.routes).length ||
      s.octopus?.mix ||
      s.octopus?.targets.length ||
      s.px24?.on
    )
  }
  private playback(seconds: number, offline: boolean, internal: boolean) {
    // The audio clock still advances every tick. Between edits an unmodulated
    // desk can share its private patch instead of copying every dial twice.
    // Public frame() calls always build their own writable result.
    const s = this.heard
    if (this.movingControls(s) || seconds < s.lfoClock.time)
      return this.sampleFrame(seconds, offline, true, internal && this.chain.held === this.defaultHeld)
    const saved = this.steady
    if (
      saved &&
      (internal || !saved.light) &&
      saved.offline === offline &&
      saved.lanes === this.lanes &&
      saved.design.hostedChains === this.inserts.order
    )
      return saved.design
    // After a direct fader move the next audio tick still needs a fresh
    // scene, but copying every unchanged dial twice can miss the next
    // paint. Use the same private view as a running modulator. Public
    // readers and export always get a fully enumerable frame.
    const light = internal && this.manualVersion === this.version && this.chain.held === this.defaultHeld
    const design = this.sampleFrame(seconds, offline, true, light)
    const noteVersion =
      !offline && this.chain.held === this.defaultHeld ? this.sequence.noteVersion : undefined
    this.steady = { offline, light, noteVersion, lanes: this.lanes, design }
    return design
  }
  /** `tempo` is the one that sounds, if an edit is ahead of it. `seconds` is always as the score
   * counts them. */
  update(seconds: number, dt: number, origin?: number | (() => number), tempo = this.sequence.tempo) {
    // The same beat in the tempo that sounds. A free-running LFO counts seconds, and those of the
    // score would pass faster or slower than they do.
    if (tempo !== this.sequence.tempo) seconds = (seconds * this.sequence.tempo) / tempo
    this.at = seconds
    // The Mix tap belongs to a particular playback graph. During a seek
    // the replacement is attached after the first update of the new graph.
    if (this.chain.mode !== 'Mix' || this.audio.keyTap) this.chain.tick(this.settings, dt)
    const version = this.version
    if (this.steady?.design.audioTempo !== tempo) this.steady = undefined
    const design = this.atTempo(tempo, () => this.playback(seconds, false, true))
    this.audio.updateScene(false, design, seconds, undefined, undefined, false, origin)
    // On the first tick after wrapping a loop the clock must be resampled.
    // With no modulation or automation this still leaves the fader in charge.
    this.manualVersion =
      this.audio.state === 'running' &&
      !this.resting.length &&
      (this.steady?.design === design || !this.movingControls(this.playing))
        ? version
        : -1
  }
  describe() {
    return {
      sequence: this.sequence.describe(),
      trackLayout: this.tracks,
      audioTo: this.destinations.slice(),
      audioNames: this.audioNames,
      submix: { ...this.paths },
      stripFeeds: this.feeds,
      sendModes: this.modes,
      ...(this.lanes === plainReturns ? {} : { returns: this.lanes }),
      receiver: this.receiver.describe(),
      constellation: structuredClone(this.rack),
      copies: structuredClone(this.copies),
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
    this.feedbackInput = undefined
    this.liveFeedback = this.offlineFeedback = undefined
    this.feedbackTicks.length = 0
    this.sequence.removeEventListener('change', this.changed)
    this.sequence.removeEventListener('px19-change', this.changed)
    this.receiver.removeEventListener('change', this.changed)
    this.chain.removeEventListener('status', this.changed)
    this.chain.disconnect()
    this.clips.stop()
    closeLiveMonitor(this)
    this.audio.close()
  }
}
