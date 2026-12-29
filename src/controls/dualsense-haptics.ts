import { controllerOutput, selectPlaybackOutput } from '@waterfallsim/studio/scene/audio-output'
import type { SenseOutput } from '@waterfallsim/studio/controls/sense-types'

type Pulse = 'impact' | 'spray' | 'beat'

// USB exposes two playback channels followed by two linear actuators.
// Each pulse decays on its own if a scene stalls. Keep channels 1 and 2
// silent and cap the total drive even when all three effects coincide.
function envelope(ctx: AudioContext, kind: Pulse, cues: boolean) {
  const duration = kind === 'impact' ? .09 : kind === 'spray' ? .065 : .075
  const buffer = ctx.createBuffer(cues ? 2 : 4, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate)
  for (const side of [0, 1]) {
    const data = buffer.getChannelData(cues ? side : 2 + side)
    for (let i = 0; i < data.length; i++) {
      const t = i / buffer.sampleRate, u = i / data.length
      // Separate, short speaker cues. A dull knock, filtered spray and
      // a clock tick occupy only the two audible channels.
      if (cues) {
        const noise = Math.sin(127.1 * (i + 1)) * 43758.5453
        const tone = kind === 'spray' ? .16 * (noise - Math.floor(noise) - .5) :
          Math.sin(2 * Math.PI * t * (kind === 'beat' ? 860 : 385 - 140 * u))
        data[i] = tone * .28 * Math.min(1, t * 640) * (1 - u) ** 3
        continue
      }
      const frequency = kind === 'spray' ? 138 + 31 * side : kind === 'beat' ? 54 : 113 - 38 * u + 4 * side
      const force = kind === 'spray' ? .10 * Math.sin(Math.PI * u) ** 2 :
        .28 * Math.min(1, t * 800) * (1 - u) ** 2
      data[i] = force * Math.sin(2 * Math.PI * t * frequency)
    }
  }
  return buffer
}

/** Optional USB actuator endpoint. A separate destination keeps the mix,
 * recording, speaker selection and master volume entirely independent. */
export class ControllerAudio {
  constructor(private readonly cues = false) {}
  private get lost() {
    return this.cues ? 'Controller sound off. Check the selected audio output.' :
      'Four-channel USB output unavailable. Using standard vibration.'
  }
  private context: AudioContext | undefined
  private selected: (() => boolean) | undefined
  private generation = 0
  private buffers = new Map<Pulse, AudioBuffer>()
  private pulses = new Map<Pulse, AudioBufferSourceNode>()
  private lastSpray = -Infinity
  private cueHeld = false
  status = ''
  busy = false
  get active() { return !!this.context && !this.busy }

  async enable() {
    if (this.context || this.busy) return
    const generation = ++this.generation
    this.busy = true
    this.status = this.cues ? 'Choose the controller speaker.' : 'Choose the USB controller output.'
    const fallback = this.lost
    try {
      const device = await selectPlaybackOutput()
      if (generation !== this.generation) return
      if (!device || !device.deviceId || device.kind !== 'audiooutput' || ['default','communications'].includes(device.deviceId) ||
        (!this.cues && !controllerOutput(device))) return this.close(fallback)
      const sinkId = device.deviceId
      const options = { sinkId, latencyHint:'interactive' as const }
      const ctx = new AudioContext(options)
      this.context = ctx
      const destination = ctx.destination
      const selected = () => (ctx as AudioContext & { sinkId?: string }).sinkId === sinkId &&
        (this.cues ? destination.maxChannelCount >= 2 : destination.maxChannelCount === 4)
      // Older engines may silently ignore the sinkId option. Never connect
      // actuators to a default device, stereo downmix or surround speakers.
      if (!selected()) return this.close(fallback)
      destination.channelCount = this.cues ? 2 : 4
      destination.channelInterpretation = 'discrete'
      const lost = () => { if (this.context === ctx) this.close(fallback) }
      this.selected = selected
      ctx.addEventListener('sinkchange', () => { if (!selected()) lost() })
      ctx.addEventListener('error', lost)
      ctx.addEventListener('statechange', () => { if (!this.busy && ctx.state !== 'running') lost() })
      const timer = setTimeout(lost, 2000)
      try { await ctx.resume() } finally { clearTimeout(timer) }
      if (generation !== this.generation) return
      if (ctx.state !== 'running' || !selected() || destination.channelCount !== (this.cues ? 2 : 4)) return this.close(fallback)
      this.busy = false
      this.status = this.cues ? `Cues on · ${device.label}` : 'USB haptics on. Sound output unchanged.'
    } catch {
      if (generation === this.generation) this.close(fallback)
    }
  }

  private pulse(ctx: AudioContext, kind: Pulse, strength: number) {
    if (!Number.isFinite(strength) || strength <= 0) return
    if (kind === 'spray' && ctx.currentTime - this.lastSpray < .025) return
    if (kind === 'spray') this.lastSpray = ctx.currentTime
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    const buffer = this.buffers.get(kind) ?? envelope(ctx, kind, this.cues)
    this.buffers.set(kind, buffer)
    source.buffer = buffer
    gain.gain.value = Math.min(1, strength)
    source.connect(gain)
    gain.connect(ctx.destination)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      if (this.pulses.get(kind) === source) this.pulses.delete(kind)
    }
    source.start()
    this.pulses.get(kind)?.stop()
    this.pulses.set(kind, source)
  }

  play(frame: SenseOutput) {
    const ctx = this.context
    if (!ctx || !this.active) return false
    try {
      if (!this.selected?.() || ctx.state !== 'running' || ctx.destination.channelCount !== (this.cues ? 2 : 4)) throw Error('Output changed')
      if (frame.strong === undefined && frame.weak === undefined) this.silence()
      // A sustained slider or an SC tail makes one knock, never a new
      // audio source every frame. Re-arm independently on each speaker.
      const cue = this.cues ? frame.cue ?? 0 : 0
      const onset = this.cueHeld ? 0 : cue
      this.cueHeld = cue > 0
      this.pulse(ctx, 'impact', Math.max(frame.impact ?? frame.strong ?? 0, onset))
      this.pulse(ctx, 'beat', Math.max(frame.beat ?? 0, this.cues ? 0 : frame.haptic ?? 0))
      this.pulse(ctx, 'spray', frame.weak ?? 0)
      return true
    } catch {
      this.close(this.cues ? this.lost : 'USB output lost. Using standard vibration.')
      return false
    }
  }

  silence() {
    for (const source of this.pulses.values()) source.stop()
    this.pulses.clear()
    this.cueHeld = false
    this.lastSpray = -Infinity
  }
  close(status = '') {
    this.generation++
    this.silence()
    this.buffers.clear()
    const ctx = this.context
    this.context = undefined
    this.selected = undefined
    this.busy = false
    this.status = status
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
  }
}
