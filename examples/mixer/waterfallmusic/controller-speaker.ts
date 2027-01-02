import { controllerOutput, selectPlaybackOutput } from '@waterfallsim/studio/scene/audio-output'
import type { MusicProject } from '@waterfallmusic/sdk/project'

type Source = 'Pad notes' | 'Main mix'
type Output = {
  ctx: AudioContext
  input: GainNode
  meter: AnalyserNode
  selected: () => boolean
}

/** One local stereo output per physical port. The browser chooses an audio
 * endpoint separately from the gamepad and WebHID. Never move Main or use
 * the actuator channels. The device ID stays only in the verified context. */
export class ControllerSpeaker extends EventTarget {
  private output?: Output
  private pending?: AudioContext
  private generation = 0
  private tap?: { context: AudioContext; release: () => void }
  private readonly samples = new Float32Array(256)
  muted = false
  level = -12
  busy = false
  status = 'Choose USB'

  constructor(
    readonly port: number,
    readonly pad: object,
    private readonly project: MusicProject,
    private readonly stopPad: () => void,
    private readonly taken: (id: string) => boolean,
    public source: Source = 'Main mix',
  ) {
    super()
  }

  private changed() {
    this.dispatchEvent(new Event('change'))
  }

  get active() {
    return !!this.output
  }
  get sink() {
    const context = this.output?.ctx ?? this.pending
    return (context as (AudioContext & { sinkId?: string }) | undefined)?.sinkId
  }

  get notes() {
    return this.source === 'Pad notes' && this.output?.selected() ? this.output : undefined
  }

  setLevel(db: number, mute = this.muted) {
    if (!Number.isFinite(db)) return
    this.level = Math.min(0, Math.max(-60, db))
    this.muted = mute
    const out = this.output
    if (out) out.input.gain.setTargetAtTime(this.gain(), out.ctx.currentTime, 0.008)
    this.changed()
  }

  private gain() {
    return this.muted || this.level <= -60 ? 0 : 10 ** (this.level / 20)
  }

  peak() {
    if (!this.output || this.muted) return 0
    this.output.meter.getFloatTimeDomainData(this.samples)
    let peak = 0
    for (const value of this.samples) peak = Math.max(peak, Math.abs(value))
    return peak
  }

  async connect() {
    if (this.busy || this.output) return
    const request = ++this.generation
    this.busy = true
    this.status = 'Choosing…'
    this.changed()
    try {
      const device = await selectPlaybackOutput()
      if (request !== this.generation) return
      if (!device || !controllerOutput(device)) return this.close('Select DualSense USB')
      const sinkId = device.deviceId
      if (this.taken(sinkId)) return this.close('Already in use')
      const options = { sinkId, latencyHint: 'interactive' as const }
      const ctx = new AudioContext(options)
      this.pending = ctx
      const selected = () =>
        (ctx as AudioContext & { sinkId?: string }).sinkId === sinkId &&
        ctx.destination.maxChannelCount >= 2 &&
        ctx.destination.channelCount === 2 &&
        ctx.destination.channelInterpretation === 'discrete'
      const lost = () => {
        if (this.generation === request) this.close('Check USB output')
      }
      ctx.destination.channelCount = 2
      ctx.destination.channelInterpretation = 'discrete'
      if (!selected()) return lost()
      ctx.addEventListener('error', lost)
      ctx.addEventListener('sinkchange', () => {
        if (!selected()) lost()
      })
      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'closed' || (!this.busy && ctx.state !== 'running')) lost()
      })
      const timer = setTimeout(lost, 3000)
      try {
        await ctx.resume()
      } finally {
        clearTimeout(timer)
      }
      if (request !== this.generation) return
      if (!selected() || ctx.state !== 'running') return lost()
      const input = ctx.createGain()
      input.gain.value = this.gain()
      const meter = ctx.createAnalyser()
      meter.fftSize = this.samples.length
      input.connect(meter)
      meter.connect(ctx.destination)
      if (this.source === 'Pad notes') this.stopPad()
      this.output = { ctx, input, meter, selected }
      delete this.pending
      this.busy = false
      this.status = 'USB linked'
      this.sync()
      this.changed()
    } catch {
      if (request === this.generation) this.close('Choose USB')
    }
  }

  select(source: Source) {
    if (this.source === source) return
    if (this.active) this.stopPad()
    this.source = source
    this.sync()
    this.changed()
  }

  /** Monitor the post-fader output using the desk's existing capture tap.
   * The song's output may be rebuilt when the sample rate changes. */
  sync() {
    const out = this.output
    if (!out) return
    if (!out.selected()) return this.close('Check USB output')
    const audio = this.project.audio
    const context = this.source === 'Main mix' && audio.enabled ? audio.context : undefined
    if (this.tap?.context === context) return
    this.detach()
    if (!context) return
    let capture: ReturnType<typeof audio.capture> | undefined
    try {
      capture = audio.capture()
    } catch {
      /* A lost output may have closed the graph. */
    }
    if (!capture) return this.close('Tap unavailable')
    const tap = capture
    try {
      const source = out.ctx.createMediaStreamSource(new MediaStream([capture.track]))
      source.connect(out.input)
      this.tap = {
        context,
        release() {
          source.disconnect()
          tap.detach()
          tap.track.stop()
        },
      }
    } catch {
      capture.detach()
      capture.track.stop()
      this.close('Tap unavailable')
    }
  }

  private detach() {
    this.tap?.release()
    delete this.tap
  }

  close(status = 'Choose USB') {
    this.generation++
    if (this.output && this.source === 'Pad notes') this.stopPad()
    this.detach()
    const ctx = this.output?.ctx ?? this.pending
    this.output?.input.disconnect()
    this.output?.meter.disconnect()
    delete this.output
    delete this.pending
    this.busy = false
    this.status = status
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
    this.changed()
  }
}
