import { moodPitch } from '@waterfallsim/studio/scene/mood-design'
import { twinBass } from '@waterfallsim/studio/scene/twin-bass'
import { bassWaveIndex, setBassWave, twinWave } from '@waterfallsim/studio/scene/bass-waves'
import { acidGate } from '@waterfallsim/studio/scene/acid-patterns'
import type { Hit, Sequence, SynthTone } from '@waterfallsim/studio/scene/sequencer'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

// All oscillators in a chord hear the same movement. Derive the phase
// from absolute audio time, so moving between timbres never resets it.
export function wowCurve(s: SynthTone, time: number, duration: number) {
  return Float32Array.from({ length: Math.ceil(36 * duration) + 2 }, (_, k) => {
    // N samples delimit N−1 intervals. The final point falls at time + duration,
    // so adjacent notes share a sample of the same pitch drift even when their
    // point counts differ.
    const t = time + (duration * k) / (Math.ceil(36 * duration) + 1)
    return s.audioSynthWow * (0.72 * Math.sin(t * 2.41) + 0.19 * Math.sin(t * 5.9) + 0.09 * Math.sin(t * 30.7))
  })
}

export function attackFM(
  { ctx, gain }: VoiceNodes, carrier: OscillatorNode, s: SynthTone,
  hz: number, time: number, duration: number, high: boolean, depth?: GainNode,
) {
  if (!s.audioSynthFM) return
  // Release the previous carrier's frequency input before routing a new
  // attack. Tied bass notes use an independent, single-use FM path.
  depth?.disconnect()
  const mod = ctx.createOscillator(), index = depth ?? gain(0)
  mod.frequency.value = Math.min(hz * (high ? 2.98 : 2.03), ctx.sampleRate * 0.44)
  // This gain sets peak frequency deviation in Hz. Dividing by modulation
  // frequency gives the FM index. At 200 Hz with FM 40 the deviation starts at 200
  // Hz and the low modulator at 406 Hz (index .493). Doubling the carrier
  // preserves that ratio until the frequency cap.
  index.gain.setValueAtTime(hz * s.audioSynthFM * 0.025, time)
  index.gain.exponentialRampToValueAtTime(0.01, time + duration * 0.52)
  mod.connect(index).connect(carrier.frequency)
  mod.start(time)
  const end = time + duration * 0.52
  mod.stop(end)
  return { mod, end }
}

export function createAcidBass(nodes: VoiceNodes, master: GainNode) {
  const { ctx, gain, filter, set } = nodes
  const active = new Set<{
    shape: BiquadFilterNode
    gate: GainNode
    end: number
    sources: AudioScheduledSourceNode[]
    fm: ReturnType<typeof attackFM>
  }>()
  let drive: WaveShaperNode | undefined
  let tied = -1, tailEnd = -1, previous = 0

  // A single soft knee for the resonant peaks. Leave the entire graph
  // unallocated on decks that only play the original Synth patterns.
  function output() {
    if (!drive) {
      drive = ctx.createWaveShaper()
      drive.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.52 * Math.tanh((i - 512) / 310))
      drive.oversample = '2x'
      drive.connect(master)
    }
    return drive
  }

  function update(s: SynthTone) {
    if (!s.audioSynth) {
      tied = -1
      previous = 0
    }
    if (drive && ctx.currentTime > tailEnd + 0.5) {
      drive.disconnect()
      drive = undefined
    }
    for (const voice of active) {
      if (voice.end <= ctx.currentTime) active.delete(voice)
      else {
        // The detune envelope is independent of the live filter controls.
        set(voice.shape.frequency, Math.min(s.audioSynthTone, ctx.sampleRate * 0.44), 0.009)
        set(voice.shape.Q, s.audioSynthPeak, 0.009)
      }
    }
  }

  // A slide is one attack with two pitches. The gate never falls between
  // them, and the second pitch inherits the ongoing filter decay and FM.
  function strike(s: SynthTone, pattern: Sequence, hit: Hit, time: number, tick: number, target?: Hit, swing = 0) {
    const first = tick * (1 + swing)
    const tail = target ? tick * (1 - swing) * acidGate(target[2], s.audioSynthLength) : 0
    // Older scores include long notes. The next strike closes the gate
    // even when a long note or a scene impact would overlap it.
    const duration = target ? first + tail : !pattern.acid
      ? Math.min(8, tick * hit[2] * s.audioSynthLength)
      : first * acidGate(hit[2], s.audioSynthLength)
    const end = time + duration
    const attack = Math.min(0.004, duration * 0.15)
    const amplitude = hit[3]
    // Notes continue while hidden, with no display update to prune them.
    // Keep sounding envelopes until the playhead actually reaches the end.
    const now = ctx.currentTime
    for (const old of active) {
      if (old.end <= now) active.delete(old)
      // Fast impacts and abrupt tempo changes can overtake a scheduled tail.
      else if (old.end > time) {
        if (old.gate.gain.cancelAndHoldAtTime) old.gate.gain.cancelAndHoldAtTime(time)
        else old.gate.gain.cancelScheduledValues(time)
        old.gate.gain.linearRampToValueAtTime(0, time + attack)
        // Closing the gate only silences the note. At 20 hits a second,
        // long notes can leave hundreds of inaudible oscillators running
        // behind it. Replace their scheduled stops at the end of the fade.
        // FM has its own shorter envelope. Never extend it, or a note
        // already due to finish before the new attack is over.
        const cut = time + attack
        if (cut < old.end) {
          for (const source of old.sources) source.stop(cut)
          if (old.fm && cut < old.fm.end) old.fm.mod.stop(cut)
          old.end = cut
        }
      }
    }
    const gate = gain(0)
    gate.gain.setValueAtTime(0, time)
    gate.gain.linearRampToValueAtTime(amplitude, time + attack)
    gate.gain.exponentialRampToValueAtTime(amplitude * 0.46, time + duration * 0.82)
    gate.gain.linearRampToValueAtTime(0, end)
    gate.connect(output())

    const shape = filter('lowpass', Math.min(s.audioSynthTone, ctx.sampleRate * 0.44))
    shape.Q.value = s.audioSynthPeak
    // Detune is in cents. A peak offset of 1200 log₂(A) multiplies the cutoff by A
    // because 2^(peak/1200) = A. A half-strength hit therefore opens the filter an
    // octave lower.
    const peak = 1200 * Math.log2(amplitude)
    const depth = s.audioSynthSweep * 57
    shape.detune.setValueAtTime(peak - depth * 0.37, time)
    shape.detune.linearRampToValueAtTime(peak, time + attack)
    shape.detune.linearRampToValueAtTime(peak - depth * 0.7, time + duration * 0.48)
    shape.detune.linearRampToValueAtTime(peak - depth, end)
    shape.connect(gate)
    const sources: AudioScheduledSourceNode[] = []
    tailEnd = end

    const pitch = (h: Hit) => moodPitch(s, s.audioRoot * 2 ** ((h[1] + s.audioSynthTune) / 12))
    const hz = pitch(hit)
    const carrier = ctx.createOscillator(), body = ctx.createOscillator()
    setBassWave(carrier, s.audioSynthWave, pattern.soft)
    const second = bassWaveIndex(s.audioSynthWave) === twinWave
      ? twinBass(carrier, shape, time, duration, s.audioSynthTone, s.audioSynthSweep, s.audioSynthPeak, sources) : undefined
    if (!second) carrier.connect(shape)
    // Keep a little of the fundamental when the filter closes.
    body.connect(gain(0.21)).connect(gate)
    // Classic phrases glide into the current step. Acid ties glide into
    // their destination without starting another envelope.
    const bend = previous && !pattern.acid ? Math.min(duration * 0.62, s.audioSynthGlide * 0.001) : 0
    for (const o of second ? [carrier, body, second] : [carrier, body]) {
      o.frequency.setValueAtTime(bend ? previous : hz, time)
      if (bend) o.frequency.exponentialRampToValueAtTime(hz, time + bend)
      if (target) {
        const glide = Math.min(tail * 0.78, s.audioSynthGlide * 0.001)
        const boundary = time + first
        if (glide) {
          o.frequency.setValueAtTime(hz, boundary)
          o.frequency.exponentialRampToValueAtTime(pitch(target), boundary + glide)
        } else o.frequency.setValueAtTime(pitch(target), boundary)
      }
      o.start(time)
      o.stop(end)
      sources.push(o)
    }
    previous = pattern.acid ? 0 : hz
    const fm = attackFM(nodes, carrier, s, hz, time, duration, false)
    active.add({ gate, shape, end, sources, fm })
  }

  function pulse(s: SynthTone, pattern: Sequence, step: number, time: number, tick: number) {
    if (step === tied) return
    const at = step % 32
    const index = pattern.bass.findIndex(hit => hit[0] === at)
    const hit = pattern.bass[index]
    if (!hit) return
    const target = pattern.acid?.slides.has(at) ? pattern.bass[index + 1] : undefined
    tied = target ? step + 1 : -1
    strike(s, pattern, hit, time, tick, target, (step % 2 ? -1 : 1) * s.audioSwing / 100)
  }
  return { pulse, strike, update }
}
