import { chordPitch, moodPitch, writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import { noteOutputs, playableAt } from '@waterfallsim/studio/scene/note-output'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { grainTrim } from '@waterfallsim/studio/scene/audio-water'
import { grainNotes, grainRate, grainRoll, grainWindow } from '@waterfallsim/studio/scene/grain-score'
import type { LiveGrain } from '@waterfallsim/studio/scene/grain-kernel'
import { liveGrains } from '@waterfallsim/studio/scene/live-grains'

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
  // In 2 s of audio a .5 s span starting at 1.125 s ends .375 s before the end.
  // Reversing the recording makes .375 s the offset to that same span.
  const offset = reverse ? region - start : start
  const density = interval === undefined ? s.audioDensity : s.audioTempo * s.audioGrainRoll / (15 * s.audioGrainStride)
  // The slopes have gain sin²θ, so their mean power is the average of sin⁴θ = (3 −
  // 4 cos 2θ + cos 4θ)/8, namely 3/8. A flat fraction h raises it to (1−h)·3/8 + h
  // regardless of how the slopes divide the time. At 12 half-second grains per
  // second with no hold the gain is 1/√(6 × 3/8) = 2/3.
  const power = 0.375 + 0.625 * s.audioGrainHold / 100
  const level = 1 / Math.sqrt(Math.max(1, density * length * power))
  return { length, rate, offset, center, pan: (2 * pan - 1) * spread, level }
}

const harmonics = [3, 4, 6, 8, 9, 12, 15] as const
export function grainPitch(root: number, rate: number, position: number, written = root) {
  // Move the bank up in octaves with the recording. A high transposition
  // leaves very little energy in the lowest harmonics of the water.
  // Select the register before PUREMOODS moves the key. A small rise
  // across a bank boundary would otherwise drop the sound almost an octave.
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
  let serial = 0, live = 0

  // A beat can be queued before a pad press or a source change. Keep only
  // unstarted attacks, with the original random choices shared by both paths.
  type Attack = {
    time: number
    note: LiveGrain
    sample: AudioBuffer
    shape: ReturnType<typeof grainShape>
    amplitude: number
    envelope: typeof hann
    pad: Pad | undefined
    source: AudioBufferSourceNode | undefined
    generation: number
  }
  const pending = new Set<Attack>()
  const beats = new Set<{ time: number; tick: number }>()

  function prune() {
    const now = ctx.currentTime
    const frame = Math.round(now * ctx.sampleRate)
    for (const beat of beats) if (beat.time <= now) beats.delete(beat)
    for (const attack of pending) {
      if (attack.note.frame < frame) pending.delete(attack)
      else if (attack.pad && attack.pad !== held) {
        // The gate fades an existing tail. A future repeat must never start.
        attack.source?.stop()
        pending.delete(attack)
      }
    }
  }

  function route(attack: Attack) {
    // Re-entering a still-warm capture must not double its queued notes.
    if (live && river && attack.generation !== river.generation) {
      river.schedule(attack.note)
      attack.generation = river.generation
    }
    if (held && attack.note.figure) {
      attack.source?.stop()
      attack.source = undefined
    } else if (live < 100 && !attack.source) attack.source = record(attack)
  }

  function refresh() {
    prune()
    for (const attack of pending) route(attack)
  }

  function update(s: AudioDesign) {
    set(level.gain, s.audioGrains * 0.013)
    set(field.gain, Math.cos(s.audioGrainLive * Math.PI / 200), 0.016)
    if (s.audioGrainLive) river ??= liveGrains(nodes, falls, level)
    const released = held && !s.audioGrains
    if (released) stopPad()
    river?.key(held?.id ?? 0)
    river?.update(s)
    const previous = live
    live = s.audioGrainLive
    if ((!previous && live) || (previous === 100 && live < 100) || released) refresh()
  }

  function play(s: AudioDesign, time: number, weight: number, interval?: number, pad?: Pad) {
    const sample = read()
    const reverse = s.audioReverse > 0 && Math.random() * 100 < s.audioReverse
    // Pick the forward slice once. record() mirrors the sampled endpoints.
    const g = grainShape(s, sample.duration, Math.random(), Math.random(), false, interval)
    let hz = 0
    if (pad || (s.audioResonance > 0 && Math.random() * 100 < s.audioResonance)) {
      const written = interval === undefined
        ? grainPitch(s.audioRoot, g.rate, Math.random(), writtenRoot(s))
        : 4 * s.audioRoot * g.rate
      // Only the resonator has a note. Never retime the underlying water.
      hz = interval === undefined ? chordPitch(s, written) : moodPitch(s, written)
    }
    // White noise loses 3 dB each time Q doubles. Replace that loss,
    // and bring individual pitched answers forward over the direct falls.
    const trim = hz ? grainTrim(hz) * Math.sqrt(s.audioGrainQ / 18) : 1
    const amplitude = weight * g.level * trim
    hz = Math.min(ctx.sampleRate * 0.44, hz)
    const note: LiveGrain = {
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
      figure: interval !== undefined && !pad,
    }
    if (rise !== s.audioGrainRise || hold !== s.audioGrainHold) {
      rise = s.audioGrainRise
      hold = s.audioGrainHold
      curve = rise === 50 && !hold ? hann : Float32Array.from({ length: 257 }, (_, i) => grainWindow(s, i / 256))
    }
    const attack: Attack = {
      time, note, sample, shape: g, amplitude, envelope: curve, pad, source: undefined, generation: 0,
    }
    route(attack)
    if (note.frame >= Math.round(ctx.currentTime * ctx.sampleRate)) pending.add(attack)
  }

  function record(attack: Attack) {
    const { sample, shape: g, amplitude, envelope, note, pad } = attack
    const time = playableAt(ctx, attack.time)
    const reverse = note.speed < 0
    const src = ctx.createBufferSource()
    src.buffer = reverse ? library.backwards(sample) : sample
    src.playbackRate.value = g.rate
    let resonator: BiquadFilterNode | undefined
    if (note.hz) {
      resonator = filter('bandpass', note.hz)
      resonator.Q.value = note.q
    }
    const trimLevel = amplitude * (sample === library.noise ? 0.2 : 1)
    grain(src, pad?.gate ?? field, time + g.length, g.pan, trimLevel, resonator).setValueCurveAtTime(envelope, time, g.length)
    // Mirror the actual first and last samples. At slow rates the last
    // valid start can be slightly earlier than the continuous window.
    const span = (note.length - 1) * g.rate / ctx.sampleRate
    const latest = Math.max(0, sample.duration - 1 / sample.sampleRate - span)
    const start = Math.min(latest, g.offset)
    src.start(time, reverse ? latest - start : start)
    src.stop(time + g.length)
    return src
  }

  function roll(s: AudioDesign, time: number, tick: number, pad: Pad, clock = 0) {
    grainRoll(s, (fraction, velocity) => {
      const at = time + fraction * tick
      if (at >= clock) play(s, at, 0.86 * velocity, pad.pitch, pad)
    })
  }

  function stopPad() {
    if (!held) return
    set(held.gate.gain, 0, 0.004)
    river?.key(0)
    held = undefined
  }

  return {
    update,
    hold(s: AudioDesign, interval: number) {
      if (!s.audioGrains || !Number.isFinite(interval)) return
      stopPad()
      const time = ctx.currentTime + 0.008
      const tick = 15 / s.audioTempo
      const gate = gain(1)
      gate.connect(field)
      serial = (serial % 65535) + 1
      const pad = { pitch: interval, id: serial, gate, repeatAt: time + tick * 0.9 }
      held = pad
      river?.key(pad.id)
      refresh()
      roll(s, time, tick, pad)
      for (const beat of beats) if (beat.time >= pad.repeatAt) roll(s, beat.time, beat.tick, pad)
      return () => {
        if (held !== pad) return
        stopPad()
        refresh()
      }
    },
    pulse(s: AudioDesign, step: number, time: number, tick: number, clock = 0) {
      if (!s.audioGrains || step % Math.round(s.audioGrainStride)) return
      if (time > ctx.currentTime) beats.add({ time, tick })
      if (held && time >= held.repeatAt) roll(s, time, tick, held, clock)
      // Keep even a covered figure available for a release before onset.
      if (!s.audioGrainBurst) return
      const amount = Math.sin(s.audioGrainBurst * Math.PI / 200)
      grainNotes(s, step, (fraction, pitch, velocity) => {
        const at = time + fraction * tick
        if (at >= clock) play(s, at, amount * velocity, pitch)
      })
    },
    schedule(s: AudioDesign, now: number, horizon: number) {
      prune()
      nextGrain = Math.max(nextGrain, now)
      while (s.audioGrains && s.audioGrainBurst < 100 && nextGrain < horizon) {
        play(s, nextGrain, Math.cos(s.audioGrainBurst * Math.PI / 200))
        nextGrain += (0.8 + 0.4 * Math.random()) / s.audioDensity
      }
    },
    get ready() { return river?.ready },
    meter: () => river?.read(),
    pause() {
      if (held) {
        stopPad()
        refresh()
      }
      river?.pause()
    },
    close() {
      pending.clear()
      beats.clear()
      river?.close()
    },
  }
}
