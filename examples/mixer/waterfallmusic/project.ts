import { SampleLibrary } from '@waterfallmusic/sdk/library'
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
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import {
  provideDeviceReadings,
  registerDevice,
  deviceAddress,
} from '@waterfallsim/studio/scene/device-routes'
import {
  generatorDefaults,
  generators,
  generate,
  type GeneratorState,
} from '@waterfallmusic/sdk/generators/bank'
import {
  rackRoot,
  rackNotes,
  type RackPlayback,
  type Attack,
  type NoteGrid,
} from '@waterfallsim/studio/scene/constellation/types'
import { inMood } from '@waterfallsim/studio/scene/mood-design'
import { applyPatch } from '@waterfallsim/studio/scene/recipe'
import {
  modulate,
  deviceClock,
  respectSourcePower,
  retune,
  sequenceFrame,
  type ChainSignal,
  type MappingEdit,
} from '@waterfallsim/studio/scene/modulation'
import { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
import { mixerBuses, mixKey, type Bus } from '@waterfallsim/studio/scene/mixer'
import { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { Wf33Receiver, decodePart } from '@waterfallmusic/sdk/receiver'
import { StepSequence, channelNumbers } from '@waterfallmusic/sdk/sequence'

for (const spec of Object.values(generators))
  for (let track = 1; track <= 16; track++) registerDevice(spec, track, undefined, spec.routable)

const allowed = new Set(Object.keys(defaults))
/** Studio owns validation for every saved setting. Only the desk's single
 * transport can extend the scene tempo range to 30–300 BPM. */
export function musicPatch(patch: Partial<Settings>) {
  const { audioTempo, tempo, ...values } = patch
  for (const key of Object.keys(patch)) {
    if (!allowed.has(key) || patch[key as keyof Settings] === undefined)
      throw RangeError('Unknown or missing setting ' + key)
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
export class Px24M extends StepSequence {
  constructor(
    private readonly readSwing: () => number = () => 0,
    private readonly routing?: () => { base: Settings; chain: ChainSignal },
  ) {
    super()
  }
  private readonly transportGrid = { ...initialPattern(), sync: true }
  sixteenth(seconds: number) {
    const t = this.patternTime(seconds)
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
    if (!(source instanceof Px24M)) throw TypeError('Expected a PX-24M score')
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
    this.patterns[track - 1] = pattern
    this.changed()
  }
  playhead(track: number, time: number) {
    const seconds = this.patternTime(time)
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
    const t = this.patternTime(seconds)
    return position(this.transportGrid, this.tempo, t, (t * this.tempo) / 15, this.readSwing()) % this.length
  }
  /** Sample the shared clock at swung sixteenths. Keep each attack with
   * its original duration and release even if the next step changes density. */
  override generated(track: number, state: GeneratorState) {
    const id = state.active
    if (!this.routing || !id) return super.generated(track, state)
    const { base, chain } = this.routing()
    const keys: [Parameter, string][] = []
    for (const key of Object.keys(base.routes)) {
      const dest = deviceAddress(key)
      if (dest?.id === id && dest.track === track) keys.push([key as Parameter, dest.dial.key])
    }
    if (!keys.length) return super.generated(track, state)
    const initial = state.patches[id] ?? generatorDefaults(generators[id]!)
    const s = Object.create(base) as Settings
    for (const [key, dial] of keys) s[key] = initial[dial]!
    const clock = deviceClock(s, chain)
    const hits: ReturnType<typeof generate> = []
    for (let step = 0; step < this.length; step++) {
      const frame = clock((this.generatorOnset(step) * 15) / this.tempo)
      const patch = { ...initial }
      for (const [key, dial] of keys) patch[dial] = frame[key]
      const notes = super.generated(track, { active: id, patches: { [id]: patch } })
      for (const n of notes) if (Math.floor(n.at) === step) hits.push(n)
    }
    return hits.slice(0, 512)
  }
  protected override generatorOnset(t: number) {
    // An odd loop has no partner for its last sixteenth. Swinging
    // that step would collapse late notes and their releases onto the seam.
    if (this.length % 2 && t >= this.length - 1) return Math.min(t, this.length)
    const phase = t % 2
    return Math.min(this.length, t + (Math.min(phase, 2 - phase) * this.readSwing()) / 100)
  }
  protected override stepSpacing(track: number) {
    return 4 / this.patterns[track - 1]!.division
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
    const tick = (this.patternTime(seconds) * this.tempo) / 15
    // If two tracks address the same dial the higher track wins.
    this.patterns.forEach((p, i) => {
      if (p.on && this.enabled(i + 1)) sequenceFrame(p, base, out, seconds, input, tick, this.tempo)
    })
  }
  override describe() {
    return { ...super.describe(), patterns: channelNumbers.map(n => this.pattern(n)) }
  }
}

/** A route into a generator dial changes notes that are already queued. */
const modulated = (s: Settings) =>
  Object.keys(s.routes).some(key => s.routes[key as Parameter] && deviceAddress(key)?.track)

export class MusicProject extends EventTarget {
  private channelPan(channel: number) {
    const { pan } = this.sequence.channel(channel)
    return (pan - 64) / (pan < 64 ? 64 : 63)
  }
  readonly sequence: Px24M = new Px24M(
    () => this.settings.audioSwing,
    () => ({ base: this.settings, chain: this.chain }),
  )
  readonly sampler = new MidiSampler(new SampleLibrary([]))
  readonly receiver = new Wf33Receiver(this.sequence)
  readonly audio: FallsAudio = new FallsAudio(undefined, id => this.chain.keyLevel(id))
  readonly chain: Sidechain = new Sidechain(
    () => this.audio.keyTap,
    () => this.settings,
    undefined,
    this.audio.readTick,
    this.audio.readPulse,
  )
  readonly scene = {}
  private inputs = new Map<Bus, number>()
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
    const clean = { ...this.receiver.settings, audioSwing: 0, audioResponse: 0 }
    // Start with an empty score, including on standalone hosts that have no water scene.
    for (const strip of mixerBuses) if (strip.id !== 'Wf33') for (const key of strip.sources) clean[key] = 0
    this.receiver.setScene(clean)
    this.sequence.addEventListener('change', this.changed)
    this.sampler.addEventListener('change', this.changed)
    this.receiver.addEventListener('change', this.changed)
    this.chain.addEventListener('status', this.changed)
  }
  private readonly deviceReading = (id: string, track: number, key: string) =>
    this.sequence.generator(track).patches[id]?.[key]
  get settings() {
    if (!this.cached) {
      this.cached = this.receiver.settings
      provideDeviceReadings(this.cached, this.deviceReading)
    }
    return this.cached
  }
  get performance() {
    return { ...this.settings, ...this.offsets }
  }
  readonly readTime = () => this.at
  private depth = 0
  private pendingChange = false
  /** Coalesce synchronous edits. Callers validate before entering the batch.
   * An in-batch reader must still see changes to the patch immediately. */
  batch(edit: () => void) {
    this.depth++
    try {
      edit()
    } finally {
      this.depth--
      if (!this.depth && this.pendingChange) this.changed()
    }
  }
  private changed = () => {
    this.cached = undefined
    this.pendingChange = this.depth > 0
    if (this.pendingChange) return
    this.dispatchEvent(new Event('change'))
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
      else if (next.audioSwing !== s.audioSwing || modulated(s) || modulated(next))
        this.sequence.timingChanged()
      if (updateProgram && patch.audioWf33Sound !== undefined)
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
  channel(bus: Bus) {
    return bus === 'Wf33' ? this.receiver.channel : (this.inputs.get(bus) ?? 0)
  }
  receive(bus: Bus, channel: number) {
    if (!mixerBuses.some(b => b.id === bus)) throw RangeError('Unknown bus')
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
  private noteGrid?: NoteGrid & { version: number }
  private scoreGrid() {
    const score = this.sequence
    if (this.noteGrid?.version === score.performanceVersion) return this.noteGrid
    const channels = new Map<number, Attack[]>()
    for (const event of score.messages()) {
      const [status, note, velocity] = event.bytes
      if (status >> 4 !== 9 || !velocity) continue
      const ch = (status & 15) + 1
      // Instruments take notes only, so the channel level has to scale the velocity.
      const { volume, expression } = score.channel(ch)
      const level = Math.round((velocity * volume * expression) / 127 ** 2)
      if (!level) continue
      const row = channels.get(ch) ?? []
      const pos = score.generatorPosition(event.seconds)
      row.push({ note, velocity: level, at: Math.abs(pos - Math.round(pos)) < 1e-8 ? Math.round(pos) : pos })
      channels.set(ch, row)
    }
    const pan = new Map(channelNumbers.map(ch => [ch, this.channelPan(ch)] as const))
    this.noteGrid = { version: score.performanceVersion, length: score.length, channels, pan }
    return this.noteGrid
  }
  frame(seconds: number, offline = false, scheduled = false) {
    const s = this.performance
    const out = modulate(s, seconds, offline ? 0 : this.chain)
    this.sequence.automate(out, seconds, offline ? 0 : this.chain, s)
    respectSourcePower(this.settings, out)
    if (this.inputs.size) {
      // Isolated frame readers see the resolved gate. The running desk
      // reserves gain for the audio clock and keeps native pulses alive.
      const messages = scheduled ? undefined : this.sequence.messages()
      for (const [bus, ch] of this.inputs) {
        if (messages) {
          const { notes, volume, expression } = decodePart(ch, messages)
          const phase = this.sequence.patternTime(seconds)
          let velocity = 0
          for (const hit of notes)
            if (hit.start <= phase && phase < hit.start + hit.duration)
              velocity = Math.max(velocity, hit.velocity)
          const gain = (velocity * volume * expression) / 127 ** 3
          for (const key of mixerBuses.find(b => b.id === bus)!.sources) out[key] *= gain
        }
        const key = mixKey(bus, 'Pan')
        const shift = Math.round(this.channelPan(ch) * 100)
        out[key] = Math.max(-100, Math.min(100, out[key] + shift))
      }
    }
    // WF-33 is supplied via the external strip input. Never double its score
    // with the simulator's autonomous voice.
    provideDeviceReadings(out, this.deviceReading)
    this.liveFrame = out
    const frame: Settings & RackPlayback = { ...out, audioWf33: 0 }
    if (out.constellation) frame[rackRoot] = inMood(out).audioRoot * (this.receiver.tuning / standardA)
    if (
      out.constellation &&
      Object.values(out.constellation).some(s => s?.on && (s.channel || s.patch.noteSource))
    )
      frame[rackNotes] = this.scoreGrid()
    return frame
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
      receiver: this.receiver.describe(),
      sampler: this.sampler.describe(),
      settings: structuredClone(this.settings),
      inputs: mixerBuses.map(({ id, name }) => ({
        id,
        name,
        channel: this.channel(id),
        mode: id === 'Wf33' ? 'notes' : 'gate',
      })),
    }
  }
  close() {
    this.sequence.removeEventListener('change', this.changed)
    this.sampler.removeEventListener('change', this.changed)
    this.receiver.removeEventListener('change', this.changed)
    this.chain.removeEventListener('status', this.changed)
    this.chain.disconnect()
    this.sampler.stopAudition()
    this.sampler.library.clear()
    this.clips.stop()
    this.audio.close()
  }
}
