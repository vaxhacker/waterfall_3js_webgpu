import { createEqualizer } from '@waterfallsim/sdk/audio/eq/bands'
import { masterLimiter } from '@waterfallsim/studio/scene/limiter'
import { busGain, type Bus } from '@waterfallsim/studio/scene/mixer'
import type { HapticDevice, HapticSettings } from '@waterfallsim/studio/scene/haptic-mix'

type Connect = (tap: AudioNode, fade: AudioNode, gain: number) => void
export type HapticSources = (sends: ReadonlyMap<Bus, number>, connect: Connect) => void
type Feed = { send: GainNode; weight: GainNode; fade: AudioNode; gain: number; seen: boolean }

/** A parallel send with no connection to the speaker, recorder or detector.
 * Feed the same crossfade control signal into the two deck weights. */
export class HapticGraph {
  private readonly feeds = new Map<AudioNode, Feed>()
  private readonly sum: GainNode
  private readonly output: GainNode
  private readonly meter: AnalyserNode
  private readonly samples = new Float32Array(2048)
  private revision = -1
  readonly eq?: ReturnType<typeof createEqualizer<'audio'>>
  readonly limiter?: ReturnType<typeof masterLimiter>
  private readonly stages: GainNode[] = []

  constructor(readonly context: BaseAudioContext, chain: readonly HapticDevice[]) {
    this.sum = context.createGain()
    let tail: AudioNode = this.sum
    for (const device of chain) {
      if (device === 'EQ') {
        this.eq = createEqualizer(context, 'audio')
        tail.connect(this.eq.input)
        tail = this.eq.output
      } else {
        const input = context.createGain(), output = context.createGain()
        this.stages.push(input, output)
        tail.connect(input)
        this.limiter = masterLimiter(input, output)
        tail = output
      }
    }
    this.output = context.createGain()
    this.meter = context.createAnalyser()
    this.meter.fftSize = this.samples.length
    tail.connect(this.output).connect(this.meter)
  }
  private readonly connect: Connect = (tap, fade, gain) => {
    const current = this.feeds.get(tap)
    if (current) {
      if (current.gain !== gain) {
        current.send.gain.setTargetAtTime(gain, this.context.currentTime, .006)
        current.gain = gain
      }
      current.seen = true
      return
    }
    const send = this.context.createGain(), weight = this.context.createGain()
    send.gain.value = gain
    weight.gain.value = 0
    fade.connect(weight.gain)
    tap.connect(send).connect(weight).connect(this.sum)
    this.feeds.set(tap, { send, weight, fade, gain, seen: true })
  }
  private remove(tap: AudioNode, { fade, send, weight }: Feed) {
    // A retiring deck can have disconnected its own outputs already.
    try { tap.disconnect(send) } catch { /* retired */ }
    try { fade.disconnect(weight.gain) } catch { /* closed */ }
    send.disconnect()
    weight.disconnect()
    this.feeds.delete(tap)
  }
  update(sources: HapticSources, sends: ReadonlyMap<Bus, number>, level: number, settings: HapticSettings, revision: number) {
    if (revision !== this.revision) {
      this.eq?.update(settings)
      this.output.gain.setTargetAtTime(busGain(level), this.context.currentTime, .006)
      this.revision = revision
    }
    // Finish the limiter's short bypass fade even after the last edit.
    this.limiter?.update(settings)
    for (const feed of this.feeds.values()) feed.seen = false
    sources(sends, this.connect)
    for (const [tap, feed] of this.feeds) if (!feed.seen) this.remove(tap, feed)
  }
  read() {
    if (!this.feeds.size || this.context.state !== 'running') return 0
    this.meter.getFloatTimeDomainData(this.samples)
    let power = 0
    for (const sample of this.samples) power += sample * sample
    // Convert the filtered waveform into a bounded motor envelope.
    return Math.min(1, 4 * Math.sqrt(power / this.samples.length)) || 0
  }
  close() {
    for (const [tap, feed] of this.feeds) this.remove(tap, feed)
    this.limiter?.close()
    this.eq?.disconnect()
    for (const node of this.stages) node.disconnect()
    this.sum.disconnect()
    this.output.disconnect()
    this.meter.disconnect()
  }
}
