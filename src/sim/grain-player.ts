import { chordPitch, moodPitch, writtenRoot } from './mood-design'
import { noteOutputs, playableAt } from './note-output'
import type { AudioDesign } from './audio-design'
import type { audioNodes } from './audio-nodes'
import { grainTrim } from './audio-water'
import { grainNotes, grainRate, grainRoll, grainWindow } from './grain-score'
import { liveGrains } from './live-grains'

export function grainShape(
  s: AudioDesign, seconds: number, position: number, pan: number, reverse = false, interval?: number,
) {
  const length = s.audioGrainSize / 1000
  const rate = grainRate(s, interval)
  const spread = s.audioSpread / 100
  const center = Math.min(1, Math.max(0, s.audioPlayhead / 100 + (position - 0.5) * spread))
  const region = Math.max(0, seconds - rate * length)
  const start = region * center
  // Mirror the window as well as the source. A stationary playhead must
  // address the same part of the recording in both directions.
  const offset = reverse ? region - start : start
  const density = interval === undefined ? s.audioDensity : s.audioTempo * s.audioGrainRoll / (15 * s.audioGrainStride)
  const power = 0.375 + 0.625 * s.audioGrainHold / 100
  const level = 1 / Math.sqrt(Math.max(1, density * length * power))
  return { length, rate, offset, center, pan: (2 * pan - 1) * spread, level }
}

const harmonics = [3, 4, 6, 8, 9, 12, 15] as const
export function grainPitch(root: number, rate: number, position: number, written = root) {
  // Move the bank up in octaves with the recording. A high transposition
  // leaves very little energy in the lowest harmonics of the water.
  const octave = Math.max(0, Math.ceil(Math.log2((120 * rate) / written)))
  const harmonic = harmonics[Math.floor(position * harmonics.length)] ?? 15
  return root * 2 ** octave * harmonic
}

const hann = Float32Array.from({ length: 129 }, (_, i) => Math.sin((Math.PI * i) / 128) ** 2)

export function createGrains(
  nodes: ReturnType<typeof audioNodes>,
  falls: AudioNode,
  output: AudioNode,
  read: () => AudioBuffer,
  library: { noise: AudioBuffer; backwards: (sample: AudioBuffer) => AudioBuffer },
) {
  const { ctx, set, gain, filter } = nodes
  const grain = noteOutputs(nodes)
  const level = gain(0)
  const field = gain(1)
  field.connect(level).connect(output)
  let river: ReturnType<typeof liveGrains> | undefined
  let nextGrain = 0, rise = 50, hold = 0
  let curve = hann
  type Pad = { pitch: number; id: number; gate: GainNode; repeatAt: number }
  let held: Pad | undefined
  let serial = 0

  function update(s: AudioDesign) {
    set(level.gain, s.audioGrains * 0.013)
    set(field.gain, Math.cos(s.audioGrainLive * Math.PI / 200), 0.016)
    if (s.audioGrainLive) river ??= liveGrains(nodes, falls, level)
    if (!s.audioGrains) release()
    river?.key(held?.id ?? 0)
    river?.update(s)
  }

  function play(s: AudioDesign, time: number, weight: number, interval?: number, pad?: Pad) {
    const sample = read()
    const reverse = s.audioReverse > 0 && Math.random() * 100 < s.audioReverse
    const g = grainShape(s, sample.duration, Math.random(), Math.random(), reverse, interval)
    let hz = 0
    if (pad || (s.audioResonance > 0 && Math.random() * 100 < s.audioResonance)) {
      const written = interval === undefined ? grainPitch(s.audioRoot, g.rate, Math.random(), writtenRoot(s)) : 4 * s.audioRoot * g.rate
      // Only the resonator has a note. Never retime the underlying water.
      hz = interval === undefined ? chordPitch(s, written) : moodPitch(s, written)
    }
    // White noise loses 3 dB each time Q doubles. Replace that loss,
    // and bring individual pitched answers forward over the direct falls.
    const trim = hz ? grainTrim(hz) * Math.sqrt(s.audioGrainQ / 18) : 1
    const amplitude = weight * g.level * trim
    hz = Math.min(ctx.sampleRate * 0.44, hz)
    if (s.audioGrainLive) river?.schedule({
      frame: Math.round(time * ctx.sampleRate),
      length: Math.round(g.length * ctx.sampleRate),
      position: g.center,
      speed: reverse ? -g.rate : g.rate,
      pan: g.pan,
      level: amplitude * (hz && interval !== undefined ? 1.8 : 1),
      q: s.audioGrainQ,
      key: pad?.id ?? 0,
      rise: s.audioGrainRise / 100,
      hold: s.audioGrainHold / 100,
      hz,
    })
    if (s.audioGrainLive === 100) return
    time = playableAt(ctx, time)
    if (rise !== s.audioGrainRise || hold !== s.audioGrainHold) {
      rise = s.audioGrainRise
      hold = s.audioGrainHold
      curve = rise === 50 && !hold ? hann : Float32Array.from({ length: 257 }, (_, i) => grainWindow(s, i / 256))
    }
    const src = ctx.createBufferSource()
    src.buffer = reverse ? library.backwards(sample) : sample
    src.playbackRate.value = g.rate
    let resonator: BiquadFilterNode | undefined
    if (hz) {
      resonator = filter('bandpass', hz)
      resonator.Q.value = s.audioGrainQ
    }
    const trimLevel = amplitude * (sample === library.noise ? 0.2 : 1)
    grain(src, pad?.gate ?? field, time + g.length, g.pan, trimLevel, resonator).setValueCurveAtTime(curve, time, g.length)
    // grainShape mirrors the continuous interval. The last source sample
    // is one input frame before its end, and the last output is one
    // playback step before the end. Align those two sample positions.
    const last = (Math.round(g.length * ctx.sampleRate) - 1) / ctx.sampleRate
    const offset = reverse ? g.offset + (g.length - last) * g.rate - 1 / sample.sampleRate : g.offset
    src.start(time, Math.max(0, offset))
    src.stop(time + g.length)
  }

  function roll(s: AudioDesign, time: number, tick: number, pad: Pad) {
    grainRoll(s, (fraction, velocity) => play(s, time + fraction * tick, 0.86 * velocity, pad.pitch, pad))
  }

  function release() {
    if (!held) return
    set(held.gate.gain, 0, 0.004)
    river?.key(0)
    held = undefined
  }

  return {
    update,
    hold(s: AudioDesign, interval: number) {
      if (!s.audioGrains || !Number.isFinite(interval)) return
      release()
      const time = ctx.currentTime + 0.008
      const tick = 15 / s.audioTempo
      const gate = gain(1)
      gate.connect(field)
      serial = (serial % 65535) + 1
      const pad = { pitch: interval, id: serial, gate, repeatAt: time + tick * 0.9 }
      held = pad
      river?.key(pad.id)
      roll(s, time, tick, pad)
      return () => {
        if (held === pad) release()
      }
    },
    pulse(s: AudioDesign, step: number, time: number, tick: number) {
      if (!s.audioGrains) return
      if (held) {
        if (time >= held.repeatAt && step % Math.round(s.audioGrainStride) === 0) roll(s, time, tick, held)
        return
      }
      if (!s.audioGrainBurst) return
      const amount = Math.sin(s.audioGrainBurst * Math.PI / 200)
      grainNotes(s, step, (fraction, pitch, velocity) => {
        play(s, time + fraction * tick, amount * velocity, pitch)
      })
    },
    schedule(s: AudioDesign, now: number, horizon: number) {
      nextGrain = Math.max(nextGrain, now)
      while (s.audioGrains && s.audioGrainBurst < 100 && nextGrain < horizon) {
        play(s, nextGrain, Math.cos(s.audioGrainBurst * Math.PI / 200))
        nextGrain += (0.8 + 0.4 * Math.random()) / s.audioDensity
      }
    },
    get ready() { return river?.ready },
    meter: () => river?.read(),
    pause() {
      release()
      river?.pause()
    },
    close: () => river?.close(),
  }
}
