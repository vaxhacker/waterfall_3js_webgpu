import type { Settings } from './settings'

export const chainDefaults = {
  chainDepth: 22,
  chainGain: 6,
  chainGate: -54,
  chainAttack: 25,
  chainRelease: 310,
  chainLow: 35,
  chainHigh: 9000,
  chainCurve: 1,
}
export const chainControls = {
  chainDepth: ['Sidechain depth', -100, 100, 0.1, '%'],
  chainGain: ['Input trim', -36, 48, 0.1, 'dB'],
  chainGate: ['Noise floor', -90, -6, 1, 'dB'],
  chainAttack: ['Rise time', 1, 1500, 1, 'ms'],
  chainRelease: ['Fall time', 5, 4000, 1, 'ms'],
  chainLow: ['Low cut', 10, 6000, 1, 'Hz'],
  chainHigh: ['High cut', 50, 20000, 1, 'Hz'],
  chainCurve: ['Level curve', 0.2, 3, 0.01, '×'],
} as const
export const chainAdvice = {
  chainDepth: 'Scale the input envelope. Negative depth turns peaks into dips.',
  chainGain: 'Amplify the analysis signal without changing the speaker volume.',
  chainGate: 'Ignore sound quieter than this threshold.',
  chainAttack: 'Smooth the rising edge of each beat.',
  chainRelease: 'Control how slowly movement subsides after a beat.',
  chainLow: 'Remove rumble before measuring energy.',
  chainHigh: 'Reduce treble to follow the bass. If the cuts cross, the band opens between them.',
  chainCurve: 'Lower values bring out quiet sounds. Raise this to isolate the loudest peaks.',
}
export function follow(s: Settings, rms: number, previous: number, dt: number) {
  const floor = 10 ** (s.chainGate / 20)
  const level =
    Math.max(0, Math.min(1, (rms * 10 ** (s.chainGain / 20) - floor) / (1 - floor))) ** s.chainCurve
  const time = level > previous ? s.chainAttack : s.chainRelease
  return previous + (level - previous) * -Math.expm1((-1000 * Math.max(0, dt)) / time)
}

// Analysis has a separate graph. Never route the microphone or file to
// the speakers, the recording bus or the saved scene.
type Source = 'Mic' | 'File' | 'Mix'
export class Sidechain extends EventTarget {
  private serial = 0
  private owned: AudioContext | undefined
  private media: MediaStream | undefined
  private source: AudioNode | undefined
  private low: BiquadFilterNode | undefined
  private high: BiquadFilterNode | undefined
  private analyser: AnalyserNode | undefined
  private buffer = new Float32Array(2048)
  mode: Source | undefined
  message = ''
  level = 0
  value = 0
  constructor(private readonly mix: () => AudioNode | undefined) {
    super()
  }
  private notify(text: string) {
    this.message = text
    this.dispatchEvent(new Event('status'))
  }
  disconnect() {
    ++this.serial
    this.media?.getTracks().forEach((track) => track.stop())
    if (this.source && this.high) this.source.disconnect(this.high)
    if (this.owned) void this.owned.close()
    this.media = this.source = this.high = this.low = this.owned = this.analyser = undefined
    this.mode = undefined
    this.level = this.value = 0
    this.notify('')
  }
  async connect(mode: Source, file?: File) {
    this.disconnect()
    const id = this.serial
    this.mode = mode
    this.notify('Connecting…')
    try {
      const mix = mode === 'Mix' ? this.mix() : undefined
      if (mode === 'Mix' && !mix) {
        this.mode = undefined
        this.notify('Enable Cascɐdè audio first.')
        return
      }
      const ctx = mix?.context ?? (this.owned = new AudioContext())
      if (this.owned) await this.owned.resume()
      if (id !== this.serial) return
      let source = mix
      if (mode === 'Mic') {
        const media = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        })
        if (id !== this.serial) {
          media.getTracks().forEach((track) => track.stop())
          return
        }
        this.media = media
        media.getTracks().forEach((track) =>
          track.addEventListener('ended', () => {
            if (id === this.serial) this.disconnect()
          }),
        )
        source = this.owned!.createMediaStreamSource(media)
      } else if (mode === 'File' && file) {
        const buffer = await ctx.decodeAudioData(await file.arrayBuffer())
        if (id !== this.serial) return
        const player = ctx.createBufferSource()
        player.buffer = buffer
        player.loop = true
        player.start()
        source = player
      }
      if (!source) throw Error()
      const high = (this.high = ctx.createBiquadFilter()),
        low = (this.low = ctx.createBiquadFilter())
      high.type = 'highpass'
      low.type = 'lowpass'
      high.Q.value = low.Q.value = -3
      const analyser = (this.analyser = ctx.createAnalyser())
      analyser.fftSize = this.buffer.length
      this.source = source
      source.connect(high).connect(low).connect(analyser)
      this.notify(mode === 'File' ? file!.name : mode === 'Mix' ? 'Cascɐdè mix' : 'Microphone active')
    } catch {
      if (id !== this.serial) return
      this.disconnect()
      this.notify(
        mode === 'Mic'
          ? 'Mic unavailable. Check permission and the selected input.'
          : 'Could not open this source.',
      )
    }
  }
  tick(s: Settings, dt: number) {
    const meter = this.analyser
    if (!meter) return
    const now = meter.context.currentTime
    this.high!.frequency.setTargetAtTime(Math.min(s.chainLow, s.chainHigh), now, 0.012)
    this.low!.frequency.setTargetAtTime(Math.max(s.chainLow, s.chainHigh), now, 0.012)
    meter.getFloatTimeDomainData(this.buffer)
    let sum = 0
    for (let i = 0; i < this.buffer.length; i++) sum += this.buffer[i]! ** 2
    this.level = follow(s, Math.sqrt(sum / this.buffer.length), this.level, dt)
    this.value = (this.level * s.chainDepth) / 100
  }
}
