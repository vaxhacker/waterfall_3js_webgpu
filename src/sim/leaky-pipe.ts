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
  type Strike = { key: number; velocity: number; pitch: number; ring: number; width: number; refreshed: boolean }
  const drops = new Map<AudioBufferSourceNode, { at: number; strike?: Strike }>()
  const plinks = new Map<number, AudioBuffer>()
  let pitch = 0, ring = 0
  let settings: AudioDesign | undefined
  let next = Infinity
  let rate = 0
  const bipolar = () => Math.random() * 2 - 1

  function sample(s: AudioDesign, key?: number) {
    if (key === undefined) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .48), ctx.sampleRate)
      droplet(buffer.getChannelData(0), ctx.sampleRate, s.audioLeakyPipePitch, s.audioLeakyPipeRing / 100,
        1 + .11 * bipolar(), Math.random() * 4294967296)
      return buffer
    }
    // A struck key keeps the same bubble across a loop and its export.
    // Middle C is Plink. Fold only pitches too high for the output rate.
    if (pitch !== s.audioLeakyPipePitch || ring !== s.audioLeakyPipeRing) {
      pitch = s.audioLeakyPipePitch
      ring = s.audioLeakyPipeRing
      plinks.clear()
    }
    const cached = plinks.get(key)
    if (cached) return cached
    let hz = pitch * 2 ** ((key - 60) / 12)
    while (hz > ctx.sampleRate * .45) hz *= .5
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .48), ctx.sampleRate)
    droplet(buffer.getChannelData(0), ctx.sampleRate, hz, ring / 100, 1, key + 1)
    if (plinks.size >= 16) {
      const oldest = plinks.keys().next()
      if (!oldest.done) plinks.delete(oldest.value)
    }
    plinks.set(key, buffer)
    return buffer
  }
  function drop(s: AudioDesign, at: number, velocity: number, key?: number, refreshed = false) {
    const source = ctx.createBufferSource()
    source.buffer = sample(s, key)
    const place = key === undefined ? bipolar() : Math.sin((key - 60) * 2.4)
    const position = pan(place * s.audioLeakyPipeWidth / 100)
    const level = gain(1.5 * velocity * (key === undefined ? .87 + .12 * bipolar() : .87))
    source.connect(position).connect(level).connect(bus)
    drops.set(source, key === undefined ? { at } : {
      at, strike: { key, velocity, pitch, ring, width: s.audioLeakyPipeWidth, refreshed },
    })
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
        for (const [source, { at, strike }] of drops) if (at > ctx.currentTime && (!strike || !s.audioLeakyPipe)) {
          source.stop()
          drops.delete(source)
        }
      }
      // The track can queue almost a second ahead. Refresh a changed drop
      // once near its attack, without rebuilding an entire roll per frame.
      if (s.audioLeakyPipe) for (const [source, { at, strike }] of drops) {
        const ahead = at - ctx.currentTime
        if (!strike || ahead <= .008 || ahead > .08 || strike.refreshed) continue
        if (strike.pitch === s.audioLeakyPipePitch && strike.ring === s.audioLeakyPipeRing &&
          strike.width === s.audioLeakyPipeWidth) continue
        source.stop()
        drops.delete(source)
        drop(s, at, strike.velocity, strike.key, true)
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
    perform(key, velocity, at) {
      if (!settings?.audioLeakyPipe || !Number.isInteger(key) || key < 0 || key > 127 || !Number.isFinite(velocity) || velocity <= 0) return
      drop(settings, at, Math.min(1, velocity), key)
    },
    cancelNotes(at) {
      for (const [source, hit] of drops) if (hit.at >= at) {
        source.stop(at)
        drops.delete(source)
      }
      next = Infinity
    },
    read() {
      const time = ctx.currentTime
      let level = 0
      // The visible drop detaches just before the next scheduled impact.
      let phase = 0
      for (const { at } of drops.values()) {
        if (at <= time) level = Math.max(level, 1 - (time - at) / .34)
        else phase = Math.max(phase, 1 - (at - time) / .14)
      }
      return { time, level, phase }
    },
    silence: stop,
    close() { stop(); plinks.clear(); bus.disconnect() },
  }
}
