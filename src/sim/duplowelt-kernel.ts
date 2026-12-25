import { trackKeys, type DuploScene } from './duplowelt-design'

export function duploFrame(s: DuploScene) {
  return {
    tracks: trackKeys.map(({ steps, gain, start, pitch, gate }, i) => ({
      mask: Math.round(s[steps]),
      muted: !!(Math.round(s.audioDuploweltMute) & (1 << i)),
      backwards: !!(Math.round(s.audioDuploweltReverse) & (1 << i)),
      gain: s[gain] / 100,
      start: s[start] / 100,
      speed: 2 ** (s[pitch] / 12),
      seconds: s[gate] / 1000,
    })),
    root: s.audioRoot,
    accent: Math.round(s.audioDuploweltAccent),
    echo: s.audioDuploweltEcho / 100,
    delay: 45 / s.audioTempo,
    sweep: s.audioDuploweltSweep,
    wear: s.audioDuploweltWear / 100,
  }
}
export type DuploFrame = ReturnType<typeof duploFrame>
export interface Hit {
  pcm: Float32Array
  pitch: number
}

/** Shared by the live processor and Print. All time here is in output frames.
 * This function is copied into the worklet and cannot close over the module. */
export function duploKernel(rate: number, sourceRate: number, initial: DuploFrame, samples: Hit[]) {
  let frame = initial
  const channels = frame.tracks.map((lane, i) => ({
    gain: lane.muted ? 0 : lane.gain,
    left: [Math.SQRT1_2, 0.55, 0.83, 0.62][i]!,
    right: [Math.SQRT1_2, 0.83, 0.55, 0.78][i]!,
  }))
  // Four bounded readers per track. Retriggering lets the old hit fade
  // instead of jumping directly from its current sample to the next one.
  const heads = Array.from({ length: 16 }, (_, i) => ({
    lane: i >> 2, pcm: samples[i >> 2]!.pcm, at: 0, step: 0, left: 0, age: 0, level: 0, fall: 0,
  }))
  const ramp = Math.ceil(rate * 0.006)
  const settle = -Math.expm1(-1 / (rate * 0.008))
  const capacity = Math.ceil(1.13 * rate) + 2
  const tapeL = new Float32Array(capacity), tapeR = new Float32Array(capacity)
  let write = 0, echoL = 0, echoR = 0, delay = frame.delay * rate, feedback = frame.echo
  let heldL = 0, heldR = 0, smoothL = 0, smoothR = 0, clock = 0, wobble = 0, drift = 0
  let l1 = 0, l2 = 0, r1 = 0, r2 = 0, middle = frame.sweep, wear = frame.wear

  function hit(i: number, velocity: number) {
    const lane = frame.tracks[i], sample = samples[i]
    if (!lane || !sample || lane.muted || lane.gain === 0) return
    let head = heads[i * 4]!
    for (let j = i * 4; j < i * 4 + 4; j++) {
      const prev = heads[j]!
      if (prev.left < head.left) head = prev
      if (prev.left > ramp) {
        prev.left = ramp
        prev.fall = ramp
      }
    }
    // Unpitched drums retain their original speed. Keys and atmosphere
    // follow the closest octave of the shared root.
    const shift = i < 2 ? 0 : Math.log2(frame.root / sample.pitch)
    const speed = lane.speed * 2 ** (shift - Math.round(shift))
    head.pcm = sample.pcm
    head.at = (lane.backwards ? 1 - lane.start : lane.start) * (head.pcm.length - 1)
    head.step = (lane.backwards ? -speed : speed) * sourceRate / rate
    head.left = Math.min(Math.round(rate * lane.seconds), Math.floor((1 - lane.start) * head.pcm.length * rate / (sourceRate * speed)))
    head.fall = Math.min(Math.ceil(head.left / 3), 4 * ramp)
    head.level = velocity
    head.age = 0
  }
  function tick(step: number) {
    const bit = 1 << (step & 15)
    for (let i = 0; i < 4; i++) if (frame.tracks[i]!.mask & bit) hit(i, frame.accent & bit ? 1 : 0.7)
  }
  function reset() {
    for (const head of heads) {
      head.left = 0
      head.pcm = samples[head.lane]!.pcm
    }
    tapeL.fill(0)
    tapeR.fill(0)
    write = clock = wobble = drift = 0
    l1 = l2 = r1 = r2 = echoL = echoR = heldL = heldR = smoothL = smoothR = 0
  }
  function render(left: Float32Array, right: Float32Array, from = 0, to = left.length) {
    if (to <= from) return
    const smooth = -Math.expm1(-(to - from) / (rate * 0.025))
    middle += (frame.sweep - middle) * smooth
    wear += (frame.wear - wear) * smooth
    // Peaking mid band and one-pole reconstruction after quantization.
    const g = Math.tan(Math.PI * Math.min(middle / rate, 0.42))
    const a = 1 / (1 + g * (g + 0.8))
    const hz = Math.min(rate, sourceRate * 2 ** (-2.4 * wear))
    const level = 2 ** (15 - 8 * wear)
    const low = -Math.expm1(-Math.PI * 0.76 * hz / rate)
    const roll = -Math.expm1(-2 * Math.PI * 3200 / rate)
    const speed = 1 + 0.009 * wear * (Math.sin(wobble) + 0.17 * Math.sin(drift))
    wobble = (wobble + 3.87 * (to - from) / rate) % (Math.PI * 2)
    drift = (drift + 29.4 * (to - from) / rate) % (Math.PI * 2)
    for (let n = from; n < to; n++) {
      let l = 0, r = 0
      for (let j = 0; j < 4; j++) {
        const lane = frame.tracks[j]!, channel = channels[j]!
        channel.gain += ((lane.muted ? 0 : lane.gain) - channel.gain) * settle
      }
      for (let j = 0; j < heads.length; j++) {
        const h = heads[j]!
        if (h.left <= 0) continue
        if (h.at < 0 || h.at >= h.pcm.length) {
          h.left = 0
          h.pcm = samples[h.lane]!.pcm
          continue
        }
        const ch = channels[h.lane]!
        const index = Math.floor(h.at), x = h.pcm[index]!
        const envelope = Math.min(1, h.age / (0.001 * rate), h.left / h.fall)
        const v = (x + ((h.pcm[index + 1] ?? 0) - x) * (h.at - index)) * ch.gain * h.level * envelope
        l += v * ch.left
        r += v * ch.right
        h.at += h.step * speed
        h.age++
        if (--h.left === 0) h.pcm = samples[h.lane]!.pcm
      }
      const ml = (l1 + g * (l - l2)) * a, mr = (r1 + g * (r - r2)) * a
      l2 += 2 * g * ml
      r2 += 2 * g * mr
      l1 = 2 * ml - l1
      r1 = 2 * mr - r1
      clock += hz / rate
      if (clock >= 1) {
        clock -= 1
        heldL = Math.round((l + 0.65 * ml) * level) / level
        heldR = Math.round((r + 0.65 * mr) * level) / level
      }
      smoothL += (heldL - smoothL) * low
      smoothR += (heldR - smoothR) * low
      delay += (frame.delay * rate - delay) * settle * 0.15
      feedback += (frame.echo - feedback) * settle
      const tap = (write + capacity - Math.round(delay)) % capacity
      echoL += (tapeL[tap]! - echoL) * roll
      echoR += (tapeR[tap]! - echoR) * roll
      tapeL[write] = (smoothR + 0.72 * echoR) * feedback
      tapeR[write] = (smoothL + 0.72 * echoL) * feedback
      write = (write + 1) % capacity
      left[n] = 0.59 * Math.tanh(0.9 * (smoothL + 0.85 * echoL))
      right[n] = 0.59 * Math.tanh(0.9 * (smoothR + 0.85 * echoR))
    }
  }
  return {
    hit, tick, render, reset,
    update(next: DuploFrame) { frame = next },
    replace(index: number, sound: Hit) {
      samples[index] = sound
      for (const h of heads) if (h.lane === index && !h.left) h.pcm = sound.pcm
    },
  }
}
