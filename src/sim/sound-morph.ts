import { immediate, mixTiming } from './audio-timing'
import type { MonitoredVoice, VoiceId } from './voice'
import type { EQScope, EQSolo } from './equalizer'
import {insertKeys,isInsert,type ChannelId} from './insert-design'
import type { TapeId } from './tape-design'
import type { EchoTest } from './echo'
import type { HammerBlow } from './forge-bell'
import { audioDefaults } from './audio-design'
import { masterConverter } from './converter'
import { masterLimiter } from './limiter'
import { glueInsert, type KeyReader } from './bus-glue'
import type { EdgeReader } from './scene-sensors'
import type { Crossfader } from './crossfader'
import { riverFlow } from './discharge'
import { areaResponse, type AreaResponse } from './environmental-acoustics'
import { hasMacroRoute } from './macro-dials'
import { type Bus, noSignal, peakReader, type MeterReader, type SpectrumReader } from './mixer'
import type { Parameter, Settings } from './settings'
import type { SlideFrame } from './slides'
import type { SoundScene } from './soundscape'
import { createStudio, soundLibrary } from './sound-studio'

// The renderer owns the two simulations. Read their clocks, listener
// positions and terrain here without importing a renderer into audio.
export type Listen = (
  base: Settings,
  other: boolean,
) =>
  | {
      settings: Settings
      time: number
      distance: number
      area: AreaResponse | undefined
      impact?: HammerBlow | undefined
    }
  | undefined

type Deck = ReturnType<typeof createStudio>
type Passage = {
  from: Settings
  to: Settings
  kind: 'cut' | 'tour' | 'ab'
  progress: number
  complete: boolean
  opened: boolean
  entered: boolean
}
// Glue, Converter and Limiter belong to the common bus. An edit there never
// requires duplicating the sequencers or restarting a room tail.
const onDeck = (key: string) => !key.startsWith('audioGlue') && !key.startsWith('audioConverter') && !key.startsWith('audioLimiter')
const dials = (Object.keys(audioDefaults) as (keyof typeof audioDefaults)[]).filter(onDeck)
const audioDial = (key: Parameter) => onDeck(key) && (Object.hasOwn(audioDefaults, key) || isInsert(key))

// A camera edit or a new landscape under the same music must not restart
// its sequencer. Identical patches can keep following the live simulation.
function samePatch(a: Settings, b: Settings) {
  return (
    a === b ||
    (!a.audioArea &&
      !b.audioArea &&
      !hasMacroRoute(a, audioDial) &&
      !hasMacroRoute(b, audioDial) &&
      insertKeys.every(k=>a[k]===b[k]&&!a.routes[k]&&!b.routes[k]) &&
      dials.every((k) => a[k] === b[k] && !a.routes[k] && !b.routes[k]))
  )
}

function fader(ctx: BaseAudioContext, key?: KeyReader) {
  // Shape one sample-accurate position into complementary gains. Even
  // reversals between display frames retain equal power at the crossover.
  const position = ctx.createConstantSource()
  position.offset.value = 0
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1
    return Math.abs(x) <= 0.68 ? x : Math.sign(x) * (0.68 + 0.02 * Math.tanh(50 * (Math.abs(x) - 0.68)))
  })
  const output = ctx.createGain()
  // A shared Mix key must see the music before its own gain reduction.
  const monitor = ctx.createGain()
  const compressed = ctx.createGain()
  const glue = glueInsert(monitor, compressed, key)
  const converted = ctx.createGain()
  const converter = masterConverter(compressed, converted)
  const limiter = masterLimiter(converted, limit)
  limit.connect(output).connect(ctx.destination)
  function side(reverse: boolean) {
    const curve = ctx.createWaveShaper()
    curve.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const p = Math.max(0, i / 1024 - 1)
      return Math.sin(((reverse ? 1 - p : p) * Math.PI) / 2)
    })
    const gain = ctx.createGain()
    gain.gain.value = 0
    position.connect(curve).connect(gain.gain)
    gain.connect(monitor)
    return gain
  }
  const ports = [side(true), side(false)] as const
  position.start()
  let last = 0,
    end = 0
  function move(target: number, duration: number) {
    if (target === last) return
    const now = ctx.currentTime
    const param = position.offset
    // A finished ramp needs an explicit anchor. Without it, some engines
    // interpolate back to the previous endpoint across an entire hold.
    if (now < end && param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
    else {
      const current = now >= end ? last : param.value
      param.cancelScheduledValues(now)
      param.setValueAtTime(current, now)
    }
    end = now + duration
    param.linearRampToValueAtTime(target, end)
    last = target
  }
  function close() {
    position.stop()
    glue.close()
    converter.close()
    limiter.close()
    monitor.disconnect()
    output.disconnect()
  }
  return { move, output, monitor, glue, converter, limiter, ports, close }
}

// Each cue keeps its own voices, note clock, mixer, effects and room tail.
// Only two can run at once. After a handoff the retiring studio is released,
// while capture and the Mix detector stay wired to one stable stereo output.
export class SoundMixer<C extends AudioContext | OfflineAudioContext> {
  private readonly fade: ReturnType<typeof fader>
  private readonly library: ReturnType<typeof soundLibrary>
  private readonly voices: [Deck | undefined, Deck | undefined] = [undefined, undefined]
  private active: 0 | 1 = 0
  private releaseAt = 0
  private passage: Passage | undefined
  private master: ReturnType<typeof peakReader> | undefined
  private quiet = true
  private eqSolo: EQSolo | undefined
  private readonly view: EQScope
  private listening: { id: Bus } | undefined
  constructor(
    readonly ctx: C,
    private readonly sample?: Listen,
    private readonly key?: KeyReader,
    private readonly edge?: EdgeReader,
  ) {
    this.library = soundLibrary(ctx)
    this.fade = fader(ctx, key)
    // Both sides of a transition hear the same momentary solo request.
    // The editor follows the leading cue, just like the channel meters.
    this.view = {
      sampleRate: ctx.sampleRate,
      monitor: (solo) => {
        this.eqSolo = solo
        for (const voice of this.voices) voice?.eqScope.monitor(solo)
      },
      open: (pre) => {
        let closed = false
        let owner: Deck | undefined
        let reader: ReturnType<EQScope['open']> | undefined
        return {
          read: (bins, left, right) => {
            if (closed) return false
            const cue = this.quiet ? undefined : this.lead
            if (owner !== cue) {
              reader?.close()
              owner = cue
              reader = cue?.eqScope.open(pre)
            }
            return reader?.read(bins, left, right) ?? false
          },
          close() {
            closed = true
            reader?.close()
          },
        }
      },
    }
    this.open(0)
  }
  get output() {
    return this.fade.output
  }
  get eqScope() {
    return this.view
  }
  insert(id:ChannelId){return this.quiet ? undefined : this.lead?.insert(id)}
  get timing(){
    const timing = this.lead?.timing ?? immediate
    return { ...timing, master: this.fade.glue.seconds + this.fade.converter.seconds }
  }
  get keyTap() {
    return this.fade.monitor
  }
  get glue() {
    return this.quiet ? undefined : this.fade.glue.meter
  }
  get converter() {
    return this.quiet ? undefined : this.fade.converter.meter
  }
  get limiter() {
    return this.quiet ? undefined : this.fade.limiter.meter
  }
  get ready() {
    return Promise.all([this.fade.glue.ready, this.fade.converter.ready, this.fade.limiter.ready, ...this.voices.map((deck) => deck?.ready)])
      .then(() => this.library.recording)
  }
  private get other() {
    return this.active === 0 ? 1 : 0
  }
  private open(index: 0 | 1) {
    if (!this.voices[index]) {
      this.voices[index] = createStudio(this.ctx, this.fade.ports[index], this.library, this.edge, this.key)
      this.voices[index].monitor(this.listening?.id)
      this.voices[index].eqScope.monitor(this.eqSolo)
    }
    return this.voices[index]
  }
  private get lead() {
    const p = this.passage
    return this.voices[p?.opened && p.progress > 0.5 ? this.other : this.active]
  }
  readonly readTick = () => this.lead?.readTick()
  readonly readStep = () => this.lead?.readStep() ?? -1
  readonly readVoice = (id: MonitoredVoice) => !this.quiet ? this.lead?.readVoice(id) : undefined
  readonly playVoice = (id: VoiceId, note: number, velocity: number) => {
    if (!this.quiet) this.lead?.playVoice(id, note, velocity)
  }
  readonly holdGrain = (pitch: number) => this.quiet ? undefined : this.lead?.holdGrain(pitch)
  readonly grainMeter = () => this.quiet ? undefined : this.lead?.grainMeter()
  readonly readField = () => this.quiet ? undefined : this.lead?.readField()
  readonly tapeMeter = (id: TapeId) => this.quiet ? undefined : this.lead?.tapeMeter(id)
  readonly tapMeter = () => this.quiet ? undefined : this.lead?.tapMeter()
  readonly meterLevels: MeterReader = (id) => {
    if (this.quiet) return noSignal
    if (id !== 'Master') return this.lead?.meterLevels(id) ?? noSignal
    this.master ??= peakReader(this.ctx, this.output)
    return this.master.peaks()
  }
  readonly spectrum: SpectrumReader = (id, bins) => {
    if (this.quiet) return false
    if (id !== 'Master') return this.lead?.spectrum(id, bins) ?? false
    this.master ??= peakReader(this.ctx, this.output)
    return this.master.spectrum(bins)
  }
  ping(test:EchoTest) {
    return !this.quiet && !!this.lead?.ping(test)
  }
  monitor(id: Bus) {
    const request = { id }
    this.listening = request
    for (const deck of this.voices) deck?.monitor(id)
    return () => {
      // A stale pointer release cannot interrupt a newer audition.
      if (this.listening === request) this.endMonitor()
    }
  }
  private endMonitor() {
    if (!this.listening) return
    this.listening = undefined
    for (const deck of this.voices) deck?.monitor()
  }
  schedule(time: number) {
    if (!this.quiet) for (const voice of this.voices) voice?.schedule(time)
  }
  private settle(incoming: boolean, seconds: number) {
    if (incoming) this.active = this.other
    this.fade.move(this.active, seconds)
    this.releaseAt = this.ctx.currentTime + seconds + 0.012
    this.passage = undefined
  }
  cancelTransition() {
    const p = this.passage
    if (p?.opened) this.settle(p.progress > 0.5, 0.07)
    else this.passage = undefined
  }
  private begin(from: Settings, to: Settings, kind: Passage['kind'], progress: number, complete: boolean) {
    this.endMonitor()
    this.cancelTransition()
    if (!samePatch(from, to))
      this.passage = { from, to, kind, progress, complete, opened: false, entered: false }
  }
  jump(from: Settings, to: Settings) {
    this.begin(from, to, 'cut', 1, true)
  }
  transition(from: Settings, frame: SlideFrame) {
    if (frame.mode === 'Cut') {
      if (frame.swap) this.jump(from, frame.target)
      return
    }
    const p = this.passage
    if (p?.kind === 'tour' && p.to === frame.target) {
      p.progress = frame.progress
      p.complete = frame.complete
    } else if (frame.complete) this.jump(from, frame.target)
    else this.begin(from, frame.target, 'tour', frame.progress, false)
    if (this.passage) this.passage.entered = frame.mode === 'Match' || frame.mode.endsWith('morph') ? frame.complete : frame.incoming
  }
  private scrub(mix: Crossfader) {
    // Swapping A/B labels reverses the dial, but leaves the actual voices
    // and their room tails untouched.
    const flipped = (mix.side === 'A') === mix.reverse
    const from = mix.slot(flipped ? 'B' : 'A').settings
    const to = mix.slot(flipped ? 'A' : 'B').settings
    const progress = flipped ? 1 - mix.position : mix.position
    const p = this.passage
    if (p?.kind === 'ab') {
      p.from = from
      p.to = to
      p.progress = progress
    } else if (progress > 0) this.begin(from, to, 'ab', progress, false)
    if (this.passage) this.passage.entered = mix.reverse
  }
  update(
    flow: number,
    distance: number,
    design: SoundScene,
    time: number,
    area?: AreaResponse,
    mix?: Crossfader,
    impact?: HammerBlow,
  ) {
    this.quiet = false
    this.fade.glue.update(design)
    this.fade.converter.update(design)
    this.fade.limiter.update(design)
    if (mix) this.scrub(mix)
    else if (this.passage?.kind === 'ab') this.cancelTransition()
    const p = this.passage
    if (this.releaseAt > 0) {
      if (this.ctx.currentTime >= this.releaseAt) {
        this.voices[this.other]?.close()
        this.voices[this.other] = undefined
        this.releaseAt = 0
      } else if (p) return // Coalesce rapid skips until the quieter port is free.
    }
    const active = this.open(this.active)
    if (!p) return active.update(flow, distance, design, time, area, impact)
    const incoming = this.open(this.other)
    p.opened = true
    const first = (p.kind !== 'cut' && (!p.entered || p.kind === 'ab')) ? this.sample?.(p.from,p.entered) : undefined
    const second = p.kind === 'cut' ? undefined : this.sample?.(p.to,!p.entered)
    const timing = mixTiming(second?.settings ?? (p.kind === 'cut' ? design : p.to), p.kind !== 'cut' && (!p.entered || p.kind === 'ab')
      ? mixTiming(first?.settings ?? p.from) : active.timing)
    const render = (deck: Deck, base: Settings, stage: typeof first) => {
      const s = stage?.settings ?? base
      const wet = stage?.area ?? (s.audioArea ? areaResponse(s) : undefined)
      deck.update(
        riverFlow(s) * (1 - s.freeze / 100),
        stage?.distance ?? (s.frameRadius || distance),
        s,
        stage?.time ?? time,
        wet,
        stage?.impact,
        timing,
      )
    }
    // A cut or a fade through black can discard the previous stage early.
    // Keep its last listener position and let the old notes ring out.
    if (p.kind === 'cut') incoming.update(flow, distance, design, time, area, impact, timing)
    else {
      if (!p.entered || p.kind === 'ab') render(active, p.from, first)
      render(incoming, p.to, second)
    }
    if (p.complete) this.settle(true, p.kind === 'cut' ? 0.22 : 0.055)
    else this.fade.move(this.active ? 1 - p.progress : p.progress, 0.045)
  }
  silence() {
    this.eqSolo = undefined
    this.endMonitor()
    if (this.quiet) return
    this.quiet = true
    this.fade.converter.unwatch()
    for (const voice of this.voices) voice?.silence()
  }
  retire() {
    this.eqSolo = undefined
    this.endMonitor()
    this.fade.glue.retire()
    this.fade.converter.retire()
    this.fade.limiter.retire()
    for (const voice of this.voices) voice?.close()
    this.voices.fill(undefined)
    this.passage = undefined
    this.releaseAt = 0
  }
  close() {
    this.library.close()
    this.retire()
    this.fade.close()
  }
}
