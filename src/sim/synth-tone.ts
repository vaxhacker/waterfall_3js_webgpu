import { moodPitch } from './mood-design'
import { twinBass } from './twin-bass'
import { bassWaveIndex, setBassWave, twinWave } from './bass-waves'
import { acidGate } from './acid-patterns'
import type { Hit, Sequence, SynthTone } from './sequencer'
import type { VoiceNodes } from './voice'

// All oscillators in a chord hear the same movement. Derive the phase
// from absolute audio time, so moving between timbres never resets it.
export function wowCurve(s: SynthTone, time: number, duration: number) {
  return Float32Array.from({ length: Math.ceil(36 * duration) + 2 }, (_, k) => {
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
  let tied = -1, tailEnd = -1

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
    if (!s.audioSynth) tied = -1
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
  function strike(s: SynthTone, hit: Hit, time: number, tick: number, target?: Hit, swing = 0) {
    const first = tick * (1 + swing)
    const tail = target ? tick * (1 - swing) * acidGate(target[2], s.audioSynthLength) : 0
    const duration = target ? first + tail : first * acidGate(hit[2], s.audioSynthLength)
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
    setBassWave(carrier, s.audioSynthWave)
    const second = bassWaveIndex(s.audioSynthWave) === twinWave
      ? twinBass(carrier, shape, time, duration, s.audioSynthTone, s.audioSynthSweep, s.audioSynthPeak, sources) : undefined
    if (!second) carrier.connect(shape)
    // Keep a little of the fundamental when the filter closes.
    body.connect(gain(0.21)).connect(gate)
    const wow = wowCurve(s, time, duration)
    for (const o of second ? [carrier, body, second] : [carrier, body]) {
      o.frequency.setValueAtTime(hz, time)
      if (target) {
        const glide = Math.min(tail * 0.78, s.audioSynthGlide * 0.001)
        const boundary = time + first
        if (glide) {
          o.frequency.setValueAtTime(hz, boundary)
          o.frequency.exponentialRampToValueAtTime(pitch(target), boundary + glide)
        } else o.frequency.setValueAtTime(pitch(target), boundary)
      }
      o.detune.setValueCurveAtTime(wow, time, duration)
      o.start(time)
      o.stop(end)
      sources.push(o)
    }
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
    strike(s, hit, time, tick, target, (step % 2 ? -1 : 1) * s.audioSwing / 100)
  }
  return { pulse, strike, update }
}
