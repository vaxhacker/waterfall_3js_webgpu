import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { InstrumentVoice, VoiceNodes } from '@waterfallsim/studio/scene/voice'

/** A short splash, a bubble that rises in pitch as it contracts and two
 * modes of the pipe. The pipe stays in tune while the bubble size varies. */
export function droplet(samples: Float32Array, rate: number, pitch: number, ring: number, size: number, seed: number) {
  const omega = 2 * Math.PI * pitch
  let previous = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    // Subtracting the previous noise sample gives a response magnitude
    // |1−exp(−iω)| = 2|sin(ω/2)|. This cancels DC and favours a sharp splash. Its
    // envelope falls to 1/e in 1/320 s.
    const splash = (noise - previous) * Math.exp(-320 * t)
    previous = noise
    const u = Math.max(0, t - 0.002) / size
    // After the 2 ms onset, differentiating phase and dividing by 2π gives f =
    // pitch·(1 − .48 exp(−120u))/size. A unit drop at 1160 Hz starts near 603 Hz
    // and reaches 1159 Hz about 50 ms later.
    const phase = omega * (u - .004 * (1 - Math.exp(-120 * u)))
    const bubble = Math.sin(phase) * Math.min(1, u * 720) * Math.exp(-32 * u)
    // The pipe uses t, so changing drop size leaves both modes fixed. Subtracting
    // a ring-off drop made with the same seed isolates 336.4 and 1013.84 Hz at the
    // 1160 Hz setting.
    const body = Math.sin(omega * .29 * t) + .42 * Math.sin(omega * .874 * t)
    const tail = body * ring * Math.exp(-t / (.025 + .085 * ring))
    const envelope = Math.min(1, i / 20, (samples.length - 1 - i) / (rate * .018))
    samples[i] = envelope * (.08 * splash + .57 * bubble + .18 * tail)
  }
}

export function createLeakyPipe({ ctx, gain, pan, set }: VoiceNodes, destination: AudioNode): InstrumentVoice {
  const bus = gain(0)
  bus.connect(destination)
  const drops = new Map<AudioBufferSourceNode, number>()
  let settings: AudioDesign | undefined
  let next = Infinity
  let rate = 0
  const bipolar = () => Math.random() * 2 - 1

  function drop(s: AudioDesign, at: number, velocity: number) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .48), ctx.sampleRate)
    droplet(buffer.getChannelData(0), ctx.sampleRate, s.audioLeakyPipePitch, s.audioLeakyPipeRing / 100,
      1 + .11 * bipolar(), Math.random() * 4294967296)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const position = pan(bipolar() * s.audioLeakyPipeWidth / 100)
    const level = gain(1.5 * velocity * (.87 + .12 * bipolar()))
    source.connect(position).connect(level).connect(bus)
    drops.set(source, at)
    source.onended = () => {
      drops.delete(source)
      source.disconnect()
      position.disconnect()
      level.disconnect()
    }
    source.start(at)
  }
  function stop() {
    for (const source of drops.keys()) source.stop()
    drops.clear()
    next = Infinity
    settings = undefined
  }
  return {
    update(s) {
      const hand = !settings?.audioLeakyPipe && !s.audioLeakyPipeRate && s.audioLeakyPipe
      set(bus.gain, s.audioLeakyPipe / 100, hand ? .004 : .035)
      settings = s
      if (!s.audioLeakyPipe || !s.audioLeakyPipeRate) {
        next = Infinity
        for (const [source, at] of drops) if (at > ctx.currentTime) {
          source.stop()
          drops.delete(source)
        }
      }
    },
    schedule(s, now, horizon) {
      if (!s.audioLeakyPipe || !s.audioLeakyPipeRate) return
      if (next < now || next === Infinity) next = now + .02
      // The unfinished fraction of the interval is (next−now)·rate/60. Preserve it
      // through a rate change. Doubling drips per minute halves the remaining
      // wait.
      else if (rate !== s.audioLeakyPipeRate) next = now + (next - now) * rate / s.audioLeakyPipeRate
      rate = s.audioLeakyPipeRate
      while (next < horizon) {
        drop(s, next, 1)
        next += (60 / rate) * (1 + .78 * bipolar() * s.audioLeakyPipeScatter / 100)
      }
    },
    // A press on the droplet can wake a sleeping deck. The mixer delivers
    // this strike once, after the new voice has received its first settings.
    begin() {
      if (!settings?.audioLeakyPipe) return false
      drop(settings, ctx.currentTime, 1)
      return true
    },
    play(_, velocity) {
      if (settings?.audioLeakyPipe) drop(settings, ctx.currentTime, velocity)
    },
    read() {
      const time = ctx.currentTime
      let level = 0
      // The visible drop detaches just before the next scheduled impact.
      let phase = 0
      for (const at of drops.values()) {
        if (at <= time) level = Math.max(level, 1 - (time - at) / .34)
        else phase = Math.max(phase, 1 - (at - time) / .14)
      }
      return { time, level, phase }
    },
    silence: stop,
    close() { stop(); bus.disconnect() },
  }
}
