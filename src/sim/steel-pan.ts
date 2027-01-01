import { moodStep } from '@waterfallsim/studio/scene/mood-design'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { steelAngle, steelPitch, steelStroke } from '@waterfallsim/studio/scene/steel-pan-design'
import type { VoiceBuilder } from '@waterfallsim/studio/scene/voice'

const tau = 2 * Math.PI

/** A free, damped three-mode oscillator after a mallet impulse. Each
 * rotating complex coordinate carries both phase and amplitude. The
 * quadratic products that feed the octave and twelfth remove the same
 * energy from their driving modes, up to the integration step. */
export function ringSteel(samples: Float32Array, rate: number, hz: number, velocity: number, s: AudioDesign) {
  const tip = s.audioSteelMallet / 100
  const force = velocity * (0.38 + 0.62 * tip)
  // With no coupling, exp(−ln(1000)/N) applied N times leaves .001 of the initial
  // amplitude. The octave and twelfth lose 85.2 and 129.6 dB over the same span,
  // before the final fade.
  const damping = Math.log(1000) / samples.length
  const w = tau * hz / rate
  const octave = w * (2.007 + 0.002 * Math.sin(hz * 0.31))
  const twelfth = w * (2.994 + 0.003 * Math.cos(hz * 0.15))
  const d1 = Math.exp(-damping)
  const d2 = Math.exp(-1.42 * damping)
  const d3 = Math.exp(-2.16 * damping)
  const c1 = d1 * Math.cos(w), s1 = d1 * Math.sin(w)
  const c2 = d2 * Math.cos(octave), s2 = d2 * Math.sin(octave)
  const c3 = d3 * Math.cos(twelfth), s3 = d3 * Math.sin(twelfth)
  const g = (0.24 + 0.38 * force) * s.audioSteelBloom / rate
  const h = 0.53 * g
  let a = velocity, b = 0, c = force * 0.18, d = 0, e = 0, f = force * 0.09

  // Brief untuned flexure and filtered contact noise disappear well before
  // the pitched modes. Keep the upper partial below the Nyquist limit.
  const skirt = Math.exp(-82 / rate)
  const k = 2 * skirt * Math.cos(Math.min(0.87 * Math.PI, 4.43 * w))
  const decay = skirt * skirt
  let first = 0, last = 0.12 * force * Math.sin(Math.min(0.87 * Math.PI, 4.43 * w))
  let seed = Math.round(hz * 32768)
  let noise = 0, impact = force * (0.08 + 0.36 * tip)
  const release = Math.exp(-430 / rate)
  const attack = 1 / (rate * (0.0037 - 0.0029 * tip))
  const fade = 1 / (rate * 0.007)
  const contact = rate * 0.09
  for (let i = 0; i < samples.length; i++) {
    let value = b + d + f
    if (i < contact) {
      const next = k * first - decay * last
      last = first
      first = next
      seed = (Math.imul(1664525, seed) + 1013904223) | 0
      noise += 0.54 * (seed / 2147483648 - noise)
      value += next + noise * impact
      impact *= release
    }
    samples[i] = 0.31 * value * Math.min(1, i * attack, (samples.length - 1 - i) * fade)

    // With A=a+ib, B=c+id and C=e+if the two resonant products are
    // A² → B and AB → C. Integrate their slow exchange before rotating.
    // Write v = (a,b,c,d,e,f) and Δ for this update alone. The products pair off
    // so v·Δ = 0. Thus |v+Δ|² − |v|² = |Δ|². The exchange has a small positive
    // energy error before damping. Doubling the sample rate halves g and h and
    // quarters this error for the same starting state.
    const ar = a - g * (a * c + b * d) - h * (c * e + d * f)
    const ai = b - g * (a * d - b * c) - h * (c * f - d * e)
    const br = c + g * (a * a - b * b) - h * (a * e + b * f)
    const bi = d + 2 * g * a * b - h * (a * f - b * e)
    const cr = e + 2 * h * (a * c - b * d)
    const ci = f + 2 * h * (a * d + b * c)
    a = c1 * ar - s1 * ai
    b = s1 * ar + c1 * ai
    c = c2 * br - s2 * bi
    d = s2 * br + c2 * bi
    e = c3 * cr - s3 * ci
    f = s3 * cr + c3 * ci
  }
}

const soundingNote = (s: AudioDesign, note: number) => Math.min(24, moodStep(s, note))
const position = (note: number) => -Math.sin(steelAngle(note) * tau / 360) * (note < 12 ? 0.6 : 0.33)

// Every pitch in this pentatonic scale lies on or to the right of the
// centreline. Keep the player's stereo perspective for hand strikes. For
// the generated part, centre each four-bar phrase on its sounding fields.
// In an equal-power panner the difference in channel energies is sin(xπ/2).
function phraseCentre(s: AudioDesign, start: number) {
  let across = 0, forward = 0
  for (let step = start; step < start + 64; step++) {
    const hit = steelStroke(s, step)
    if (!hit) continue
    const note = soundingNote(s, hit.note)
    const angle = position(note) * Math.PI / 2
    // Velocity sets amplitude and higher fields ring for less time. Estimate each
    // hit's energy as amplitude² × relative duration.
    const energy = hit.velocity ** 2 * 2 ** (-note / 36)
    across += energy * Math.sin(angle)
    forward += energy * Math.cos(angle)
  }
  // Subtracting the angle of the sum rotates the weighted sine total to zero. This
  // balances the modelled left and right energies. A plain mean of the pan values
  // left up to 1.3% imbalance in a sweep over hit counts and reach.
  return Math.atan2(across, forward) * 2 / Math.PI
}

type Strike = {
  source: AudioBufferSourceNode
  gate: GainNode
  at: number
  end: number
  note: number
  midiKey?: number
  hz: number
  mallet: number
  bloom: number
  velocity: number
  automatic: boolean
}

export const createSteelPan: VoiceBuilder = (nodes, destination) => {
  const { ctx, set, gain, pan } = nodes
  const output = gain(0)
  // Soft knee for a chord played on top of the automatic part. Put Level
  // after this stage so a quiet mix stays quiet even under rapid glissandi.
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.8 * Math.tanh((i / 512 - 1) / 0.8))
  limit.connect(output).connect(destination)
  const ringing = new Set<Strike>()
  let current: AudioDesign | undefined
  let closed = false
  let rhythmic = false
  let phrase = -1, hits = -1, reach = -1, mood = -1, centre = 0

  /** The first moment from then on when a stroke that rings can start to fade. */
  const fadeFrom = (time: number) => Math.max(time, ctx.currentTime + nodes.lead)
  function damp(hit: Strike, now: number) {
    // A stroke still to come never sounds.
    const waits = hit.at >= now, start = waits ? now : fadeFrom(now)
    if (hit.end <= start) return
    hit.end = start
    if (!waits) hit.gate.gain.setTargetAtTime(0, start, 0.003)
    hit.source.stop(waits ? start : start + 0.024)
  }
  function silence() {
    for (const hit of ringing) damp(hit, ctx.currentTime)
    ringing.clear()
    current = undefined
  }
  function strike(s: AudioDesign, note: number, velocity: number, at: number, automatic: boolean, key?: number) {
    if (!Number.isInteger(note) || note < 0 || note > 24 || !Number.isFinite(velocity) || velocity <= 0) return
    velocity = Math.min(1, velocity)
    // A fast sweep can overlap several long strokes. Retire the oldest
    // member smoothly. Short-lived sources belong only to this instrument.
    if (ringing.size >= 10) {
      let count = 0, oldest: Strike | undefined
      for (const hit of ringing) {
        if (hit.end <= fadeFrom(at)) continue
        count++
        if (!oldest || hit.at < oldest.at) oldest = hit
      }
      if (count >= 10 && oldest) damp(oldest, at)
    }
    if (key === undefined) note = soundingNote(s, note)
    const hz = steelPitch(s.audioRoot, key === undefined ? note : key - 57)
    const life = s.audioSteelRing * 2 ** (-note / 36)
    // Keep the twelfth below Nyquist on high MIDI keys. The buffer source
    // converts the oversampled strike back to the output rate.
    const rate = key === undefined ? ctx.sampleRate : Math.max(ctx.sampleRate, Math.min(96000, Math.ceil(7 * hz)))
    const length = Math.ceil(rate * life)
    const { audioSteelMallet: mallet, audioSteelBloom: bloom } = s
    // Contact noise is seeded by pitch. An identical stroke can use the
    // samples of a ringing note without keeping a cache after it ends.
    let buffer: AudioBuffer | undefined
    for (const hit of ringing) {
      if (hit.hz === hz && hit.velocity === velocity && hit.mallet === mallet &&
          hit.bloom === bloom && hit.source.buffer?.length === length) {
        buffer = hit.source.buffer
        break
      }
    }
    if (!buffer) {
      buffer = ctx.createBuffer(1, length, rate)
      ringSteel(buffer.getChannelData(0), rate, hz, velocity, s)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gate = gain(1)
    const x = position(note) - (automatic ? centre : 0)
    source.connect(gate).connect(pan(x)).connect(limit)
    const hit = { source, gate, note, at, end: at + life, hz, mallet, bloom, velocity, automatic,
      ...(key === undefined ? {} : { midiKey: key }) }
    ringing.add(hit)
    source.onended = () => ringing.delete(hit)
    source.start(at)
  }

  return {
    update(s) {
      if (closed) return
      if (!s.audioSteel) {
        if (current) silence()
        set(output.gain, 0, 0.006)
        return
      }
      if (!Math.round(s.audioSteelHits) && rhythmic) {
        for (const hit of ringing) if (hit.automatic && hit.at > ctx.currentTime) damp(hit, ctx.currentTime)
      }
      rhythmic = Math.round(s.audioSteelHits) > 0
      current = s
      set(output.gain, s.audioSteel / 100, 0.008)
    },
    pulse(s, step, when) {
      if (!current || !s.audioSteel) return
      const hit = steelStroke(s, step)
      if (!hit) return
      const start = step - step % 64
      const count = Math.round(s.audioSteelHits)
      const span = Math.round(s.audioSteelReach)
      if (phrase !== start || hits !== count || reach !== span || mood !== s.audioMood) {
        phrase = start
        hits = count
        reach = span
        mood = s.audioMood
        centre = phraseCentre(s, start)
      }
      strike(s, hit.note, hit.velocity, when, true)
    },
    play(note, velocity) {
      if (current) strike(current, note, velocity, ctx.currentTime + 0.004, false)
    },
    perform(key, velocity, at) {
      if (!current || !Number.isInteger(key) || key < 0 || key > 127) return
      // At the default root the pan spans A3–A5. Outside it, keep the
      // key's actual pitch and borrow the matching field for pan and decay.
      const offset = key - 57
      const field = offset < 0 ? (offset % 12 + 12) % 12 : offset > 24 ? 12 + offset % 12 : offset
      strike(current, field, velocity, at, false, key)
    },
    cancelNotes(at) {
      for (const hit of ringing) if (hit.at >= at) {
        damp(hit, at)
        ringing.delete(hit)
      }
    },
    read() {
      if (!current) return
      const time = ctx.currentTime
      const points: [number, number][] = []
      let latest: Strike | undefined
      let level = 0
      for (const hit of ringing) {
        if (hit.at > time || hit.end <= time) continue
        const duration = hit.source.buffer?.duration ?? (hit.end - hit.at)
        const strength = hit.velocity * Math.exp(-4 * (time - hit.at) / duration)
        if (strength < 0.025) continue
        if (!latest || hit.at >= latest.at) latest = hit
        points.push([hit.note, strength])
        level = Math.max(level, strength)
      }
      if (!latest) return { time, points, level }
      const { note, midiKey } = latest
      return { time, points, note, level, ...(midiKey === undefined ? {} : { midiKey }) }
    },
    silence,
    close() {
      if (closed) return
      closed = true
      silence()
      limit.disconnect()
      output.disconnect()
    },
  }
}
